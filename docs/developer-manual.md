# Developer Manual

## 1. System Overview

Global Student Toolkit is a three-page web application for currency conversion, book discovery, and interactive location exploration. It uses HTML, CSS, and browser JavaScript on the frontend. An Express application running on Node.js serves the frontend and provides three application API routes. Supabase stores a history of user actions.

The frontend does not call Frankfurter or Open Library directly. It sends Fetch API requests to the Express backend, and the backend makes the external requests. Leaflet loads OpenStreetMap map tiles for the map display.

## 2. Requirements

- Node.js 20 or newer
- npm
- A Supabase project
- A GitHub repository
- A Vercel account for deployment

## 3. Installation

1. Clone the team's GitHub repository.
2. Open the project directory in a terminal.
3. Install dependencies:

   ```bash
   npm install
   ```

4. Copy `.env.example` to `.env`.
5. Add the Supabase project URL and a Supabase secret key to `.env`:

   ```text
   SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
   SUPABASE_SECRET_KEY=YOUR_SUPABASE_SECRET_KEY
   PORT=3000
   ```

   The secret key must remain on the server. Do not put it in frontend JavaScript or commit `.env` to GitHub.

## 4. Supabase Setup

1. Create a Supabase project.
2. Open the SQL Editor in the Supabase dashboard.
3. Run the SQL in `docs/setup-supabase.sql`.
4. Copy the project URL and server-side secret key into the local `.env` file.
5. Restart the Node.js server after changing environment variables.

The application uses the `activity_history` table. It stores an activity type, a short description, optional JSON details, and the creation time. Row Level Security is enabled. The backend uses a server-only Supabase secret key, which bypasses RLS; never expose this key to the browser.

## 5. Running the Application

For normal local use:

```bash
npm start
```

For development with automatic restarts:

```bash
npm run dev
```

Open `http://localhost:3000` in a browser. The three pages are:

- `/` or `/index.html` - Home
- `/about.html` - About
- `/explore.html` - Explore

The backend health endpoint is `GET /api/health`.

## 6. Backend API Documentation

All frontend application requests use same-origin Fetch API calls to the Express backend.

### GET `/api/history`

Retrieves the 20 most recent records from `activity_history`, ordered newest first.

Successful response: JSON array of records containing `id`, `activity_type`, `description`, `details`, and `created_at`.

If Supabase environment variables are missing, the route returns HTTP 503 with an explanatory JSON error.

### POST `/api/history`

Saves an activity record to Supabase.

Example request body:

```json
{
  "activityType": "currency",
  "description": "100 USD converted to 92 EUR",
  "details": {
    "base": "USD",
    "quote": "EUR",
    "amount": 100,
    "convertedAmount": 92
  }
}
```

Allowed `activityType` values are `currency`, `book`, and `location`. The description must contain 1 to 200 characters. The `details` value must be a JSON object. A successful insert returns HTTP 201 and the saved row.

### GET `/api/external?type=...`

Gets data from external providers. The frontend calls this endpoint for all currency and book data.

Supported query types:

- `type=currencies` - retrieves supported currencies from Frankfurter v2.
- `type=convert&from=USD&to=EUR&amount=100` - retrieves a currency-pair rate and calculates the converted amount.
- `type=trend&base=USD&quote=EUR&days=30` - retrieves an exchange-rate time series. `days` must be 30, 60, or 90.
- `type=books&title=The%20Great%20Gatsby` - searches Open Library and returns up to 10 results with title, author, first publication year, and cover ID when available.

Invalid query values return HTTP 400. If an external provider fails, the backend returns HTTP 502 with a JSON error.

### GET `/api/health`

Returns application health and whether Supabase environment variables are configured. This route is provided for deployment checks and is not one of the three graded data routes.

## 7. Frontend Structure

- `public/index.html` and `public/js/home.js`: home page and recent activity display.
- `public/about.html`: project purpose, audience, and technology overview.
- `public/explore.html` and `public/js/explore.js`: currency conversion, exchange-rate chart, book search, map, and saved activity.
- `public/css/style.css`: responsive styles shared across all pages.

The two frontend JavaScript libraries are Chart.js, used for the exchange-rate line chart, and Leaflet, used for the interactive map. The frontend uses the Fetch API to call `/api/history` and `/api/external`, and uses POST `/api/history` to save activities.

## 8. Testing

Run the automated smoke tests with:

```bash
npm test
```

The smoke tests verify the health route and basic API validation. They do not require Supabase credentials or external network access.

Manual integration checks:

1. Confirm `GET /api/health` returns `status: ok`.
2. Confirm Supabase is configured in the health response.
3. On Explore, check that currencies load.
4. Convert an amount such as 100 USD to EUR and confirm a result and rate chart appear.
5. Search for a known book title and confirm results appear.
6. Click the map and confirm the selected coordinates are shown.
7. Confirm each successful action is added to recent activity and remains after refreshing the page.
8. Test the same deployed pages on current Chrome, Firefox, Safari, and Edge desktop browsers, and on mobile Safari and Chrome.

## 9. Deployment to Vercel

1. Push the complete project to the team's public GitHub repository.
2. In Vercel, import the GitHub repository as a new project.
3. Use the repository root as the Root Directory.
4. Add these environment variables in Vercel Project Settings:
   - `SUPABASE_URL`
   - `SUPABASE_SECRET_KEY`
5. Deploy the project.
6. Open `/api/health` on the deployed domain and confirm the response reports `status: ok` and `supabaseConfigured: true`.
7. Test the Home, About, and Explore pages on the deployed domain.

After changing Vercel environment variables, redeploy so the new values are applied.

## 10. Known Limitations and Bugs

- Frankfurter provides reference exchange rates, not live trading prices. Rates can be updated by the source providers during the day.
- The Open Library search catalog can contain incomplete or missing author and publication-year fields. The UI displays a fallback when those fields are missing.
- Map tiles require an internet connection and are provided by OpenStreetMap. Follow the OpenStreetMap tile usage policy and keep the attribution visible.
- Saved activity requires valid Supabase environment variables and the `activity_history` table.
- The application currently has no user authentication. Activity history is shared by visitors to the deployed application. Do not store private or sensitive data in this demo.
- External API availability and response speed depend on the providers.

## 11. Roadmap

1. Add user authentication so each student can have a private activity history.
2. Add filters and pagination to activity history.
3. Add more currency pairs and historical chart ranges.
4. Add book cover images and more search filters.
5. Allow users to save named map locations.
6. Add additional automated tests for the database and external-provider routes.
7. Improve accessibility testing and add automated browser tests.

## 12. Environment Variable Reference

| Variable | Purpose | Required |
|---|---|---|
| `SUPABASE_URL` | Supabase project URL | Yes, for database routes |
| `SUPABASE_SECRET_KEY` | Server-side Supabase secret key | Yes, for database routes |
| `PORT` | Local Express port; defaults to 3000 | No |

Never commit `.env` or a Supabase secret key to the repository.
