# DevPilot frontend

React application built with Vite, React Router, and Tailwind CSS 4.

## Run locally

1. Copy `.env.example` to `.env.local` and set `VITE_API_BASE_URL` to the backend URL.
2. Run `npm install`.
3. Run `npm run dev`.

The API client sends credentialed requests to the configured backend. Configure the backend to allow the frontend origin and credentials when they run on different origins.

## Production

- `npm run build` creates the static site in `dist/`.
- `npm run preview` serves the production build locally.

The web server hosting the static files must serve `index.html` for application routes so React Router can load nested URLs.
