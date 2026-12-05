# Run the SCAMSHIELD authentication module locally

Use Node.js 22.12 or newer, npm, and a local MongoDB instance. The repository root is the Express API. The React client is in client/.

1. In the repository root, run npm ci and copy .env.example to .env. Set MONGODB_URI to your local MongoDB URI. Generate a local JWT_SECRET with:

   ```powershell
   node -p "require('node:crypto').randomBytes(48).toString('hex')"
   ```

2. Run npm start in the repository root. In a separate terminal, run npm --prefix client ci and npm --prefix client run dev. Open the URL printed by Vite. Vite proxies /api and /auth to Express. If you changed the API port, set SC_SERVER_ORIGIN in client/.env.local to the local Express origin.
3. Create a member account through /signup. To exercise the admin page locally, create a separate test account and change its role to admin in the local users collection through mongosh or MongoDB Compass. Restart the browser session or sign in with the admin account. The app only assigns the user role during registration.
4. Run npm --prefix client test -- --reporter=verbose for the Sign In and Sign Up unit tests. Run npm test for the API integration tests. Those tests require local MongoDB, create an isolated database, and remove it afterwards. Set TEST_MONGODB_URI to the loopback server URI without a database name if you use a different port.
5. Run npm --prefix client run build to build the React client. If the front end and API are served from different origins, set VITE_API_BASE_URL before building the client.

The React home page provides an entry point for the authentication module. The report API and its existing paths are available for the team to connect to its report pages. The original GET /auth/signout still returns the Part 1 response for older clients. Current clients sign out through POST /auth/signout so Express revokes the session.
