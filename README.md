# EloLink

The browser app connects to the EloLink REST API. It does not connect to Supabase directly.

## Local development

Prerequisites: Node.js and access to the API's Supabase project.

1. Configure the API by copying `backend/.env.example` to `backend/.env`. Set the project URL, server-only Supabase key, a random `JWT_SECRET` of at least 32 characters, and `CORS_ORIGIN=http://localhost:3000` for local development. In Render, set `CORS_ORIGIN=https://elolink-pi.vercel.app` (include the local origin too, comma-separated, if needed). Never expose the server key to Vite or commit it.
2. Review and apply `backend/migrations/001_match_integrity.sql` and then `backend/migrations/002_atomic_matchmaking.sql` to the intended database. The migrations stop if duplicate interests, matches, or event registrations need manual resolution.
3. In `backend/`, run `npm install` and `npm run dev`. The API listens on port `3001` by default.
4. Copy `.env.example` to `.env` if you need to change `VITE_API_URL`; the default is the published API at `https://backend-elolink-vn0k.onrender.com`. Set it to `http://localhost:3001` to use the local API. For Vercel, set `VITE_API_URL` to the published API URL in the project's environment variables and redeploy.
5. In the project root, run `npm install` and `npm run dev`. The frontend runs on port `3000`.

The production build includes a PWA manifest and an automatically updated service worker for the app shell and static assets. Run `npm run build` and `npm run preview` to test installation and offline loading; service workers require HTTPS outside localhost. API functionality still requires a network connection, and API responses are not cached.

The API currently documents account creation/login, profiles, matchmaking, posts, conversations with text messages, event listing, and admin event creation. Event registration is not documented by the published API. Match and conversation creation is atomic after both parties express interest. Feed likes, comments, profile reviews, avatar uploads, and chat attachments/audio are not yet provided by the API and are not persisted by the frontend.

Do not run `backend`'s existing Jest suite against production: its current tests call Supabase-backed endpoints and are not isolated from configured data.
