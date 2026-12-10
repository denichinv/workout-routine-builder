# Workout Routine Builder

![Tests](https://github.com/denichinv/workout-routine-builder/actions/workflows/test.yml/badge.svg)

Plan a week of workouts. Search the exercise library, add your own exercises, and set the sets and reps for each day.

- As a guest, use the shared exercise library and save your weekly plan in your browser.
- Sign in with Google to get a personal exercise library and a weekly plan that saves automatically to your account.
- Sign out to return to your guest plan.

## Tech stack

React, Vite and Tailwind CSS on the frontend. Node.js, Express and Turso on the backend. Google Identity Services handles sign-in.

## Run locally

Use Node.js 24. You’ll also need a Turso development database and a Google OAuth web client ID.

```bash
git clone https://github.com/denichinv/workout-routine-builder.git
cd workout-routine-builder
npm ci
```

Create a `.env` file in the project root. Use the same Google client ID in both entries.

```dotenv
APP_ORIGIN=http://localhost:5173
GOOGLE_CLIENT_ID=your-web-client-id.apps.googleusercontent.com
VITE_GOOGLE_CLIENT_ID=your-web-client-id.apps.googleusercontent.com
TURSO_DATABASE_URL=your-turso-database-url
TURSO_AUTH_TOKEN=your-turso-database-token
```

Add `http://localhost` and `http://localhost:5173` to the Google web client’s authorized JavaScript origins.

On a fresh checkout, run these commands once to populate an empty development database with starter exercises for guests.

```bash
node server/seed.js
node --env-file=.env server/migrate-to-turso.js
```

Run `npm run dev:server` in one terminal and `npm run dev` in another. Open [http://localhost:5173](http://localhost:5173).

## Testing

```bash
npm test
npm run test:watch
npm run test:cov
```

## License

[MIT](./LICENSE)
