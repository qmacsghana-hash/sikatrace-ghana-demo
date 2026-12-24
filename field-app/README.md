# SikaTrace Field (demonstration build)

One app for GoldBod buyers, verifiers, inspectors and the command desk.

| Folder | What it is |
|---|---|
| `app/` | The app itself (installable web app / PWA). Works offline. |
| `server/` | SikaTrace messaging service: in-app chat, delivery ticks, offline delivery and voice-call signalling. Node.js + `ws`. |
| `native/` | Capacitor project that wraps `app/` as an Android app (`android/`). |

## Get the Android APK
GitHub builds it for you: **Actions → "Build SikaTrace Field Android app" → Run workflow**.
When it finishes, the APK is attached to the release **field-app-latest** (Releases page) and as a build artifact.
Open the APK on an Android phone and allow installs from your browser or files app.
(This is a debug-signed build for testing. A Play Store release needs your own signing key.)

## Messaging service
```
cd server
npm ci
SIKA_CODE=2027 PORT=8080 node server.js
```
Put it behind HTTPS (for example Render, Fly.io, Railway or a VPS with Caddy) so phones connect with `wss://your-host`.
Then enter that address and the access code in the app: **More → Messaging service**, or set `server` and `code` in `app/config.js`.
**Easiest:** on render.com choose New → Blueprint and pick this repository; `render.yaml` sets up the service and asks you for the access code. Render gives you an `https://…onrender.com` address; enter it as `wss://…onrender.com` in the app. The free plan sleeps when idle, so the first connection can take about a minute.
A `Dockerfile` is also included. For reliable in-app voice calls on mobile networks, add a TURN server to `ice` in `app/config.js`.

## Chat, voice and video calls
The app has WhatsApp-style chat (ticks, photos, voice notes, typing, offline queue) and in-app voice and video calls (mute, camera off, flip camera), all through the messaging service above.

## Phone, SMS and WhatsApp
Messages → Contacts / Dial can call any number with the phone's dialer, and open SMS or WhatsApp with the number and text filled in.
Set `whatsapp:false` in `app/config.js` to hide the WhatsApp buttons. Put real numbers in `app/config.js` (`commandPhone`, `phones`). Numbers marked "demo number" are placeholders.

All data and licence numbers are invented. Prepared by Midstrom – Technology Services.
