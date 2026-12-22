# Baiol relay

NestJS relay in front of the host app. It stores no lists, items, or users. Guest share-link requests are forwarded to the host device while Baiol is open there.

## Setup

Copy `.env.example` to `.env`.

```bash
npm install
npm run start:dev
```

`GET http://localhost:3000/` returns `Hello World!` when the process is up. `GET http://localhost:3000/health` returns `{ ok: true }`.

## Share links

Guests open `GET /join/:token` in a browser. The page talks to `GET /shared/:token` (JSON) and Socket.io with `auth.role = guest`. Guests can switch the page between English, Portuguese, and Spanish. The host connects with `auth.role = host` and registers share tokens from local storage.

If the host is connected, the list is **online**. If the host is gone, the list is **offline**. If the host deleted the list or reset the link, the old token is **deleted**.

## Main routes

- `GET /join/:token` — guest page for a browser
- `GET /shared/:token/status` — `online`, `offline`, or `deleted`
- `GET /shared/:token` — public list JSON (browsers are redirected to `/join/:token`)
- `PATCH /shared/:token` — guest rename
- `POST|PATCH|DELETE /shared/:token/items/:itemId`
- `DELETE /shared/:token` — rejected; only the host can delete a list
