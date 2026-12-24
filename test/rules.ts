// Runs db/schema.check.sql on an empty database of its own.
import { readFileSync } from 'node:fs'
import pg from 'pg'
import { PORT } from '../db/local.ts'

const at = (name: string) => new pg.Client(`postgres://postgres@127.0.0.1:${PORT}/${name}`), NAME = 'thezeroapp_test_rules'
const admin = at('postgres')
await admin.connect()
await admin.query(`drop database if exists ${NAME} with (force)`); await admin.query(`create database ${NAME}`)
const db = at(NAME)
await db.connect()
await db.query(readFileSync('db/schema.sql', 'utf8'))
await db.query(readFileSync('db/schema.check.sql', 'utf8').replace(/^\\echo.*$/gm, ''))
await db.end(); await admin.end()
console.log('ℹ pass 1\nℹ fail 0')
