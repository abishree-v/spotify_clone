# Soundwave Frontend

Single-page React app for creating an account, searching the shared song catalog, and managing private playlists. Catalog administration is shown to the one provisioned catalog admin. The backend remains responsible for authorization and playlist ownership.

## Run locally

Start the backend and PostgreSQL first. Then run:

```sh
npm install
npm run dev
```

The development server proxies `/api` requests to `http://localhost:3000`.

To use a different backend origin, set `VITE_API_BASE_URL` to its origin, for example `http://localhost:3000`.

## User and admin flow

- Users register and sign in from the app. Registration creates a regular user account.
- Users can create playlists, search existing catalog songs, and add or remove songs in their own playlists.
- A trusted operator provisions the one catalog admin through the database. See [AUTHENTICATION.md](../backend/AUTHENTICATION.md).

## Build

```sh
npm run build
```

The production build is written to `dist/`. Building does not require the backend to be running.
