# Soundwave

A Spotify-style app with a React frontend, an Express/PostgreSQL API, private user playlists, and an admin-managed shared song catalog.

## Project structure

```text
spotify/
├── frontend/
│   ├── src/
│   └── package.json
├── backend/
│   ├── src/
│   ├── tests/
│   ├── migrations/
│   └── package.json
└── README.md
```

The backend directory also contains its deployment files, environment examples, and backend-specific documentation.

## Run locally

Start the backend and PostgreSQL first. From the backend directory:

```sh
cd backend
npm install
npm run start
```

Configure the database and JWT settings in `backend/.env` before starting the API. To use the Docker Compose app service instead, prepare its environment file and run Compose from `backend/`:

```sh
cd backend
cp .env.docker.example .env.docker
docker compose --env-file .env.docker up --build
```

That Compose file expects the `spotify-local` network and a PostgreSQL service named `spotify-postgres`; it does not create a database container.

Then, in another terminal, start the frontend:

```sh
cd frontend
npm install
npm run dev
```

The frontend is served at `http://localhost:5173/` and proxies `/api` requests to `http://localhost:3000`.

## Features

- Account registration and login.
- Search the shared song catalog with bounded, paginated results.
- Create private playlists and add or remove existing catalog songs.
- Admin-only song catalog management, enforced by the backend.

See [backend/AUTHENTICATION.md](./backend/AUTHENTICATION.md) for role provisioning and [backend/DEPLOYMENT_AWS.md](./backend/DEPLOYMENT_AWS.md) for AWS deployment.

Do not commit environment files, AWS credentials, database passwords, JWT signing secrets, or private keys.
