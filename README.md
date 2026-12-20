# Global Student Toolkit

## Project Description

Global Student Toolkit is a student-focused web application that brings together three useful tools: currency conversion, book discovery, and interactive location exploration. Users can convert currencies and review recent exchange-rate trends, search the Open Library catalog, and select locations on an interactive map. The application can save recent activity to a Supabase database.

The project uses HTML, CSS, and JavaScript in the browser, an Express and Node.js backend, Supabase for persistent storage, Frankfurter for exchange-rate data, and Open Library for book-search data. The frontend uses Chart.js for currency trend visualization and Leaflet for the interactive map.

## Target Browsers

The application is designed for current versions of Google Chrome, Mozilla Firefox, Microsoft Edge, and Safari on desktop. The layout is responsive and intended to work on current iOS Safari and Android Chrome browsers. A live deployment should be tested in each target browser before release.

## Developer Manual

See [docs/developer-manual.md](docs/developer-manual.md) for installation, environment setup, Supabase configuration, local server instructions, API endpoint documentation, testing, deployment, known limitations, and the future development roadmap.

---

# Developer Manual

The detailed Developer Manual is maintained in [`docs/developer-manual.md`](docs/developer-manual.md).

For a quick start:

1. Install Node.js 20 or newer.
2. Run `npm install` in the project root.
3. Copy `.env.example` to `.env` and set `SUPABASE_URL` and `SUPABASE_SECRET_KEY`.
4. Run the SQL in `docs/setup-supabase.sql` in the Supabase SQL Editor.
5. Run `npm start` and open `http://localhost:3000`.
6. Run tests with `npm test`.

The application API routes are `GET /api/history`, `POST /api/history`, and `GET /api/external?type=...`. Full request parameters and response descriptions are in the Developer Manual.
