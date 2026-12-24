# SOP-08: Test with your own Facebook, WhatsApp and Instagram

**State:** built and tested against a stand-in for Meta. Never yet run with a real account. Use only your own test accounts, never a customer's.

**Never paste a key into a chat, a document or GitHub.** Keys go only into the file `.env` in the project folder. Git ignores it.

## 1. Once, for all three

1. Create a Meta developer account and an app at [developers.facebook.com/apps](https://developers.facebook.com/apps). Type: **Business**.
2. Give your PC a public address. `ngrok` is already on it, and it needs a free ngrok account:

   ```powershell
   ngrok http 8787
   ```

   Copy the `https://…` address. Through it people see only the buyers' pages. The studio, the demo and the admin pages stay on this PC.
3. Create `.env` and fill in only what you have:

   ```
   SITE_URL=https://the-address-from-ngrok
   META_APP_ID=
   META_APP_SECRET=
   META_VERIFY_TOKEN=any-long-word-you-make-up

   META_FACEBOOK_TOKEN=

   META_WHATSAPP_TOKEN=
   META_WHATSAPP_PHONE_ID=
   META_WHATSAPP_BUSINESS_ID=

   META_INSTAGRAM_TOKEN=
   META_INSTAGRAM_SECRET=
   ```
4. Start the app again with `npm run demo`.
5. In the Meta app, set the callback address to `https://the-address-from-ngrok/api/meta` and the verify token to your word.
6. Open `http://localhost:8787/studio` and make a **new shop**. A shop with pretend chats refuses a real account.

A channel with an empty key stays pretend, so you can add them one by one.

## 2. One channel at a time

| | Where the key is | News to switch on in the Meta app |
|---|---|---|
| **1. WhatsApp** | WhatsApp, API Setup. Meta gives a free test number. Add your own phone under **To** | `messages` |
| **2. Facebook** | A **Page** key, not your personal one | `messages`, `message_echoes`, `feed` |
| **3. Instagram** | Instagram, API setup, **Generate token**. Works 60 days | `messages`, `comments` |

Then press **Connect** under More, Instagram, Facebook, WhatsApp. The real account name must appear.

## 2b. The Connect button that sellers will use

Do this after section 2 works. It needs `META_APP_ID` and `META_APP_SECRET`.

1. In the Meta app, add **Facebook Login for Business**. Under its settings, add this return address: `https://the-address-from-ngrok/api/meta/back`
2. Make one **configuration** for each channel. Copy its number into `.env`:

   ```
   META_INSTAGRAM_LOGIN=
   META_FACEBOOK_LOGIN=
   META_WHATSAPP_LOGIN=
   ```
3. Start the app again, open **your shop on `http://localhost:8787`**, and press **Connect**. Meta sends you back to this PC.
4. Press **Turn off**, then **Connect again**. The old chats must still be there.
5. Remove our app inside Instagram's settings. Within a day the channel says **Needs you**.

**WhatsApp is the uncertain one.** Meta describes its sign-in with a script, and we use a link. If it does not ask for your WhatsApp Business number, stop and tell me.

## 3. The same test for each

- [ ] Write from another phone: "Do you stitch blouses?" It appears in Chats with the right name.
- [ ] Approve the prepared reply. It arrives in the same chat.
- [ ] Send a photo. It appears in Chats.
- [ ] Send a price. The link opens on the phone.
- [ ] Ask something on the order page. The answer stays in the app and does **not** go to the channel.
- [ ] Instagram and Facebook: reply in their own app. It appears in Chats too.
- [ ] Take a message back. It says "Message deleted" here.

## 4. What will not work before Meta's review

- **Instagram comments.** They need Advanced Access.
- **People without a role in your Meta app.** Add your second account as a tester.
- **Names on Facebook** may be missing.
- **Order alerts from our own number.** They need approved templates and stay pretend.

## 5. Afterwards

Stop ngrok, delete the keys from `.env`, and revoke them on Meta's website.
