// Photos. Phones write the place a photo was taken inside the file. For someone who bakes at home that is their address,
// so everything except the picture itself is cut out before saving.
import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { AppError, pool, withStore } from '../../db.ts'

// shortcut: photos are saved on this computer, S3 takes over when the app moves to AWS.
const FOLDER = process.env.PHOTO_FOLDER ?? '.local/photos'
export const PHOTO_LIMIT = 10_000_000
export type Purpose = 'offering' | 'logo' | 'brief' | 'proof' | 'deliverable' | 'chat'

const u16 = (n: number) => Buffer.from([n >> 8, n & 255])
/** Only the "which way is up" number from the camera's notes, so photos do not turn sideways. */
function turn(exif: Buffer): Buffer | undefined {
  if (exif.toString('latin1', 0, 6) !== 'Exif\0\0') return
  const t = exif.subarray(6), little = t.toString('latin1', 0, 2) === 'II', r16 = (at: number) => little ? t.readUInt16LE(at) : t.readUInt16BE(at)
  const at = little ? t.readUInt32LE(4) : t.readUInt32BE(4)
  for (let i = 0, n = r16(at); i < n; i++) if (r16(at + 2 + i * 12) === 0x112) {
    const way = r16(at + 2 + i * 12 + 8)
    if (way < 2 || way > 8) return
    return Buffer.concat([Buffer.from([0xff, 0xe1]), u16(34), Buffer.from('Exif\0\0MM\0*\0\0\0\x08\0\x01\x01\x12\0\x03\0\0\0\x01\0', 'latin1'), Buffer.from([way, 0, 0, 0, 0, 0, 0])])
  }
}
function cleanJpeg(b: Buffer): Buffer {
  const keep: Buffer[] = [b.subarray(0, 2)]
  for (let i = 2; ;) {
    while (b[i] === 0xff && b[i + 1] === 0xff) i++
    const kind = b[i + 1]!
    if (b[i] !== 0xff || i + 4 > b.length && kind !== 0xd9) throw new Error('broken')
    if (kind === 0xd9) { keep.push(Buffer.from([0xff, 0xd9])); return Buffer.concat(keep) }      // the end. A second picture hidden after it is dropped
    let end = i + 2 + b.readUInt16BE(i + 2)
    if (end > b.length || end < i + 4) throw new Error('broken')
    const part = b.subarray(i, end)
    if (kind === 0xe1) { try { const t = turn(part.subarray(4)); if (t) keep.push(t) } catch { /* unreadable notes are dropped */ } }
    else if (kind === 0xda) {
      while (end < b.length && !(b[end] === 0xff && b[end + 1] !== 0 && b[end + 1] !== 0xff && !(b[end + 1]! >= 0xd0 && b[end + 1]! <= 0xd7))) end++
      if (end >= b.length) throw new Error('broken')
      keep.push(b.subarray(i, end))
    }
    // Kept: the picture's own parts, its colours (E2 with an ICC profile) and Adobe's colour mark. Notes, comments and thumbnails are dropped.
    else if (kind === 0xe0 || kind === 0xee || (kind === 0xe2 && part.toString('latin1', 4, 15) === 'ICC_PROFILE') || !(kind >= 0xe0 && kind <= 0xef || kind === 0xfe)) keep.push(part)
    i = end
  }
}
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
function cleanPng(b: Buffer): Buffer {
  const keep: Buffer[] = [PNG]
  for (let i = 8; ;) {
    const end = i + 12 + b.readUInt32BE(i), name = b.toString('latin1', i + 4, i + 8)
    if (end > b.length) throw new Error('broken')
    if (/^(IHDR|PLTE|IDAT|IEND|tRNS|gAMA|cHRM|sRGB|iCCP|pHYs|sBIT|bKGD)$/.test(name)) keep.push(b.subarray(i, end))
    if (name === 'IEND') return Buffer.concat(keep)
    i = end
  }
}
export function clean(b: Buffer): { type: 'image/jpeg' | 'image/png'; body: Buffer } {
  try {
    if (b[0] === 0xff && b[1] === 0xd8) return { type: 'image/jpeg', body: cleanJpeg(b) }
    if (b.subarray(0, 8).equals(PNG)) return { type: 'image/png', body: cleanPng(b) }
  } catch { /* falls through */ }
  throw new AppError('NOT_A_PHOTO', 415)
}

/** Photos from strangers and photos never used are deleted after 30 days. */
export async function savePhoto(storeId: string, purpose: Purpose, raw: Buffer): Promise<{ id: string }> {
  const { type, body } = clean(raw), id = randomUUID()
  await mkdir(FOLDER, { recursive: true })
  await writeFile(`${FOLDER}/${id}`, body)
  await withStore(storeId, db => db.query(`insert into media (id, store_id, purpose, s3_key, is_private, content_type, delete_after) values ($1, $2, $3, $6, $4, $5, now() + interval '30 days')`,
    [id, storeId, purpose, purpose !== 'offering' && purpose !== 'logo', type, id]))
  return { id }
}
export type Photo = { type: string; body: Buffer; isPrivate: boolean }
/** With only an ID, a photo opens if it is meant for everyone. Private ones need `allowed` to say yes. */
export async function openPhoto(id: string, storeId?: string, allowed?: string[]): Promise<Photo> {
  const store = storeId ?? (await pool.query(`select find_store('public_photo', $1) s`, [id])).rows[0].s
  const m = store && (!allowed || allowed.includes(id)) && await withStore(store, async db => (await db.query('select s3_key, content_type, is_private from media where id = $1', [id])).rows[0])
  if (!m || (m.is_private && !storeId)) throw new AppError('NOT_FOUND', 404)
  return { type: m.content_type, isPrivate: m.is_private, body: await readFile(`${FOLDER}/${m.s3_key}`).catch(() => { throw new AppError('NOT_FOUND', 404) }) }
}
export async function deletePhotoFiles(keys: string[]) { for (const k of keys) await rm(`${FOLDER}/${k}`, { force: true }) }
