# Baiol

Baiol is a grocery-list app. You create a list on this device, add items with a price and a grocery type, and share a link. Someone with the link can open and edit the list without an account, while the host device has Baiol open.

The repo has two parts:

- `mobile` — Expo app (iOS, Android, and web)
- `api` — NestJS relay that forwards share-link traffic to the host device

There is no login and no database. Lists are saved on the host device. Grocery types, currencies, and placeholders come from [`mobile/data/catalog.json`](mobile/data/catalog.json). The relay stores no list contents.

## Requirements

- Node.js 22.13 or newer
- npm

## Install

Copy the env examples:

```bash
cp api/.env.example api/.env
cp mobile/.env.example mobile/.env
```

In `api/.env`:

- `PORT` — API listen port
- `APP_SCHEME` — app URL scheme, matching `scheme` in `mobile/app.json`
- `API_PUBLIC_URL` — public address of this API
- `WEB_APP_URL` — optional Expo web origin; browser share links open on the API at `/join/:token`

In `mobile/.env`:

- `EXPO_PUBLIC_API_URL` — API address the phone or browser can reach

On a physical phone, `EXPO_PUBLIC_API_URL` must be your computer’s LAN address, for example `http://192.168.0.10:3000`, not `localhost`. The Android emulator uses `http://10.0.2.2:3000`.

Install dependencies in both apps:

```bash
npm install --prefix api
npm install --prefix mobile
```

## Run

Open two terminals in this repo folder (the folder that contains `api` and `mobile`). Leave both running.

Terminal 1, the relay:

```bash
npm run start:dev --prefix api
```

Wait until it says it is listening. It uses port 3000. Open `http://localhost:3000/health` in the browser. You should see `{ "ok": true }`.

Terminal 2, the app in the browser:

```bash
npm run web --prefix mobile
```

Expo opens `http://localhost:8081`. Create a list and use Share to copy a link. Keep this window open so guests can reach the list.

To use a phone or emulator instead of the browser, run one of these in terminal 2:

```bash
npm start --prefix mobile
npm run android --prefix mobile
npm run ios --prefix mobile
```

`npm start --prefix mobile` prints a QR code for Expo Go. On a physical phone, set `EXPO_PUBLIC_API_URL` in `mobile/.env` to this computer’s LAN address before you start Expo, for example `http://192.168.0.10:3000`. The Android emulator uses `http://10.0.2.2:3000`.

More API routes are listed in [`api/README.md`](api/README.md).

To install Baiol on iPhone or Android, or to publish it to the stores, follow [`BUILD.md`](BUILD.md).

## How sharing works

- The host device owns the list and auto-saves every change.
- A guest opens `/join/:token` on the relay, or in the Baiol app.
- Guests can change the language on that shared list screen.
- The guest screen shows **Online**, **Offline**, or **Deleted**.
- Guests can add, edit, check, and remove items, and rename the list, while the host is online.
- Only the host can delete the list or reset the share link.
- If the host closes or backgrounds Baiol, guests see Offline until the host opens the app again.

## Test

```bash
npm test --prefix api
npm run test:e2e --prefix api
npm test --prefix mobile
```

To test the running app, start the relay and open the web app (`npm run web --prefix mobile`). `GET http://localhost:3000/health` should return `{ "ok": true }`.

1. Create a list, add an item, reload: the list is still there.
2. Rename the list: the new name stays after leaving the screen.
3. Open the share link in a private window. The guest should see Online and be able to edit items and rename the list. The copied web link is `EXPO_PUBLIC_API_URL/join/:token`.
4. Close the host tab. The guest should see Offline.
5. Delete the list on the host. The guest should see Deleted.
