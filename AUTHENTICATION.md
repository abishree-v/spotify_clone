# Authentication and permissions

The API uses one-hour JWT bearer tokens. Set `JWT_SECRET` in `.env` to a
private random value at least 32 characters long. Generate one with:

```sh
openssl rand -base64 32
```

## Accounts

- `POST /api/auth/register` accepts `displayName`, `email`, and `password`.
- `POST /api/auth/login` accepts `email` and `password`.
- User accounts and roles are stored in PostgreSQL.
- Both successful responses include a token. Send it on protected routes as
  `Authorization: Bearer <token>`.
- `GET /api/auth/me` returns the authenticated user ID and role.
- Registration always creates a regular `user`; clients cannot choose a role.

### Move existing accounts from MongoDB

If you already have accounts in MongoDB, rebuild the API image, apply the new
users-table migration, and run the one-time transfer before registering new
accounts:

```sh
docker compose --env-file .env.docker up -d --build app
docker compose --env-file .env.docker exec postgres \
  psql -U spotify -d spotify \
  -f /docker-entrypoint-initdb.d/002_create_users.sql
docker compose --env-file .env.docker exec app npm run migrate:users
```

The transfer preserves MongoDB user IDs so existing MongoDB playlist ownership
continues to work. It runs in a transaction and stops rather than overwriting
conflicting PostgreSQL accounts. MongoDB remains in use for MongoDB songs and
playlists.

To grant catalog-admin permission, first register the account, then promote it
through trusted PostgreSQL administration:

```sh
docker compose --env-file .env.docker exec postgres \
  psql -U spotify -d spotify \
  -c "UPDATE users SET role = 'admin' WHERE email = 'admin@example.com';"
```

The promoted user must log in again to receive a token with the new role.

## Song API guide

When the Compose stack is running, send requests to `http://localhost:3000`.
Both song catalogs can be read without a token. Creating or updating catalog
songs requires an admin token.

| Database | Read/search | Create | Update | Delete |
|---|---|---|---|---|
| PostgreSQL | `GET /api/songs` | `POST /api/songs` (admin) | `PUT /api/songs/:id` (admin) | Not available through the API yet |
| MongoDB | `GET /api/mongo/songs` | `POST /api/mongo/songs` (admin) | `PUT /api/mongo/songs/:id` (admin) | `DELETE /api/mongo/songs?title=...&artist=...` (admin) |

### Get songs

```sh
# All PostgreSQL songs
curl 'http://localhost:3000/api/songs'

# Search PostgreSQL songs
curl --get --data-urlencode 'artist=Ed Sheeran' \
  'http://localhost:3000/api/songs'

# All MongoDB songs
curl 'http://localhost:3000/api/mongo/songs'

# Search MongoDB songs
curl --get --data-urlencode 'title=Shape of You' \
  'http://localhost:3000/api/mongo/songs'
```

### Get an admin token

Register an account, then promote it in PostgreSQL:

```sh
curl -X POST 'http://localhost:3000/api/auth/register' \
  -H 'Content-Type: application/json' \
  -d '{"displayName":"Admin","email":"admin@example.com","password":"a-secure-password"}'

docker compose --env-file .env.docker exec postgres \
 psql -U spotify -d spotify \
 -c "UPDATE users SET role = 'admin' WHERE email = 'admin@example.com';"
```

Log in again and copy `data.token` from the response. In the following
examples, set it in your terminal as `ADMIN_TOKEN`.

```sh
export ADMIN_TOKEN='paste the token value here'
```

### Create or update a song

Use the same JSON fields for either database. `duration` is an integer number
of seconds. PostgreSQL uses a numeric song ID; MongoDB uses the `_id` returned
when the song is created.

```sh
# Create in PostgreSQL
curl -X POST 'http://localhost:3000/api/songs' \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"title":"Example Song","artist":"Example Artist","duration":180}'

# Create in MongoDB
curl -X POST 'http://localhost:3000/api/mongo/songs' \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"title":"Example Song","artist":"Example Artist","duration":180}'

# Update PostgreSQL song with numeric ID 1
curl -X PUT 'http://localhost:3000/api/songs/1' \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"title":"Updated Song","artist":"Example Artist","duration":200}'

# Update MongoDB song (replace the ID with its returned _id)
curl -X PUT 'http://localhost:3000/api/mongo/songs/MONGO_SONG_ID' \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"title":"Updated Song","artist":"Example Artist","duration":200}'
```

### Delete a MongoDB song

MongoDB deletion currently matches the exact title and artist:

```sh
curl -X DELETE \
  'http://localhost:3000/api/mongo/songs?title=Example%20Song&artist=Example%20Artist' \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

The PostgreSQL API does not currently have a delete route. Deleting a
PostgreSQL song over HTTP will require adding one; the MongoDB delete example
does not delete the PostgreSQL record.

For local development only, you can delete a PostgreSQL row directly:

```sh
docker compose --env-file .env.docker exec postgres psql -U spotify -d spotify
```

Replace `spotify` with the configured `DB_USER` and `DB_NAME` if they differ.
At the `psql` prompt, verify the row and delete by its numeric ID:

```sql
SELECT id, title, artist FROM songs WHERE id = 1;
DELETE FROM songs WHERE id = 1;
```

Direct SQL access bypasses the API's admin-token check.

## Permissions

- Song reads remain public.
- Creating, updating, or deleting songs through `/api/songs` and
  `/api/mongo/songs` requires the `admin` role.
- All `/api/playlists` routes require a token. Users can list, view, create,
  update, and delete only their own playlists, and add or remove songs in
  those playlists.
- Playlist ownership is taken from the verified token, never from request
  data. Attempts to access another user's playlist return `404`.

## Run the full stack with Docker Compose

The API uses both PostgreSQL (the SQL song API) and MongoDB (authentication,
playlists, and the Mongo song API). Create a local Compose environment file,
replace its sample password and JWT secret, then start the services:

```sh
cp .env.docker.example .env.docker
# Set DB_PASSWORD and JWT_SECRET in .env.docker before starting.
docker compose --env-file .env.docker up --build
```

The API is available at `http://localhost:3000`. Compose waits for both
databases to become healthy before starting the API. The databases are only
exposed on Compose's private network, so their ports won't conflict with
services already running on your machine. PostgreSQL migrations in
`migrations/` initialize a new database volume. The database volumes persist
when the containers stop; the initialization scripts do not rerun on an
existing volume.

To connect to PostgreSQL from the host, add a localhost port mapping to the
`postgres` service in `compose.yaml` using an available host port. To access
the database from the container, use `docker compose exec postgres psql`.

Stop the stack with:

```sh
docker compose --env-file .env.docker down
```
