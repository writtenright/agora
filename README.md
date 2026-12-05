# Agora

Agora is a React + TypeScript + Vite campus marketplace frontend with a small Node.js + Express API.

## Start the app locally

Install dependencies once:

```sh
npm install
```

Start the API in one terminal:

```sh
npm run dev:api
```

Start the frontend in a second terminal:

```sh
npm run dev
```

Open the Vite URL shown in the frontend terminal. Vite forwards `/api` requests to the local API at `http://127.0.0.1:3001`.

## First API slice: marketplace listings

- `GET /api/health` returns API status.
- `GET /api/listings` returns seeded products and services.
- `POST /api/listings` validates and adds a product, service, or task listing.
- Optional filters: `type` (`product`, `service`, or `task`), `category`, `hall`, `q`, and `limit` (1–100).

Example:

```text
GET /api/listings?type=product&q=calculator
```

Listing data currently comes from `server/data/listings.js`; newly created listings live in the API process memory and reset when it restarts. Routes call `server/listings-repository.js`, which is the seam for switching to Supabase later. The frontend calls the API through `src/services/listings.ts`; screen components do not need to know where records are stored.

The create endpoint is an early development step. Add sign-in and server-side ownership checks before exposing listing writes publicly.

## Configuration

Copy `.env.example` to `.env` only if you need to change the local API proxy target. The API listens on port `3001` by default; you can override it with the `PORT` environment variable. The current API does not need credentials or a database. Do not put private Supabase keys in frontend `VITE_` variables; when Supabase is added, server-only secrets belong on the server.

