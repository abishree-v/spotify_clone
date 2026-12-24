# Accounts, playlists, and catalog permissions

## Data model

- `users` stores account credentials (bcrypt password hashes) and a server-assigned `role`.
- `songs` is the shared catalog. It is not owned by an individual account.
- `playlists.owner_id` points to the account that owns the playlist.
- `playlist_songs` links existing catalog songs to playlists; it does not duplicate song records.

The API derives the playlist owner from the verified bearer token. Playlist reads and writes are always scoped to that user, so a client cannot access another user's playlist by changing an ID. Song selection only accepts IDs already present in the shared catalog.

## Account and role flow

1. A visitor registers or logs in through `/api/auth/register` or `/api/auth/login`.
2. Registration always creates a `user` role. The request schema rejects a client-supplied role.
3. The app returns a short-lived access token. The frontend sends it as `Authorization: Bearer <token>` for protected API requests.
4. Ordinary users can create and manage only their own playlists.
5. Catalog changes require the `admin` role on the server. Hiding the catalog form in the frontend is only a usability choice; the API is the security boundary.

## Provision the single catalog admin

From the repository root, enter `backend/` and apply pending migrations against the target database:

```sh
cd backend
npm run build && npm run migrate
```

Then create the intended admin's account through the normal registration flow and promote that account using a trusted database administrator connection:

```sql
UPDATE users
SET role = 'admin', updated_at = now()
WHERE email = lower('admin@example.com');
```

Confirm that the statement reports exactly one updated row. Migration `004_enforce_single_admin.sql` adds a unique partial index so PostgreSQL rejects a second admin account. If it fails because an admin already exists, do not remove the constraint; use the existing admin account or deliberately demote it through a trusted database connection first. Have the promoted account sign in again so its access token contains the updated role.

Never expose database credentials or an admin-registration endpoint to end users. Only grant trusted operators access to the database credential used for this one-time promotion.

## Main API routes

- `POST /api/auth/register`, `POST /api/auth/login`: public account flows.
- `GET /api/auth/me`: current authenticated account.
- `GET|POST /api/playlists`, `GET|PATCH|DELETE /api/playlists/:playlistId`: authenticated, owner-scoped playlist operations.
- `POST|DELETE /api/playlists/:playlistId/songs/:songId`: add/remove an existing catalog song from an owned playlist.
- `GET /api/songs`: shared catalog search.
- `POST /api/songs`, `PUT /api/songs/:id`, `DELETE /api/songs`: admin-only catalog management.