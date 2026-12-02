# TaskFlow viva notes

## How the application works

### Architecture and request flow

The React app renders the page and handles a button click. A component uses the shared Axios client to send JSON to an Express route. The route validates the input and, for private routes, checks the JWT in the `Authorization` header. The controller performs the operation using a Mongoose model. MongoDB stores or returns the document; the controller sends JSON back through Express; Axios resolves the promise and React updates component state to show the result.

### JWT authentication

After registration or login, the backend signs a token with the user's ID as its subject and a seven-day expiry. The frontend stores it in local storage and the Axios request interceptor adds `Authorization: Bearer <token>` to later requests. Authentication middleware verifies the signature and expiry, then places the user ID on `req.user`. Task queries always include that ID. A token is not a password; anyone who obtains it can use it until it expires, so the signing secret and browser session should be protected.

### Password hashing

Registration runs the password through bcryptjs with a work factor of 12 and stores only the resulting hash. Bcrypt salts each hash, so equal passwords do not need to produce equal stored values. Login uses `bcrypt.compare` to verify the submitted password against the stored hash. The raw password and hash are never returned by API responses; the User model also hides its password field by default.

### Frontend-to-backend connection

`frontend/src/api/axios.js` creates one Axios client with `VITE_API_URL` as its base URL. During local development the example value is `http://localhost:5000/api`; in production Vercel sets it to the Render URL ending in `/api`. The browser makes requests from the Vercel origin, so the Express CORS configuration must allow that exact origin. The Axios interceptor attaches the token and clears the local session when the server responds with 401.

### Environment variables and secrets

Environment variables let the same code use different settings on a laptop and in production. Backend variables are read by dotenv in development and set in Render in production. Vite variables beginning with `VITE_` are deliberately public because they are embedded into the browser bundle; this is only an API address, never a secret. `.env` is ignored by Git so database passwords and token signing keys do not end up in the public repository. `.env.example` contains safe placeholders to explain which values are needed.

### Schema design

User stores a name, unique lowercase email, and hidden password hash. Task stores its owner as a reference to User and keeps the fields that belong together: title, description, workflow status, priority, category, and due date. Timestamps help sort tasks and understand when records were created or changed. The owner reference enables each query to filter by the signed-in user and prevents users from reading or editing another person's tasks.

### Deployment: Render and Vercel

Render runs the Node/Express API and connects to Atlas. Vercel builds and serves the React static files. They use different root directories because their build tools and entry points differ: Render's root is `backend`, while Vercel's root is `frontend`. `render.yaml` describes the API service and health check; `frontend/vercel.json` sends browser routes to the SPA entry point so refresh works. `VITE_API_URL` points from the browser to the Render API, and `CLIENT_URL` tells the API which browser origin to allow.

## File-by-file walkthrough

- `backend/server.js` loads configuration, checks the JWT secret, connects MongoDB, and starts Express on `0.0.0.0`.
- `backend/app.js` configures Helmet, CORS, JSON parsing, request logs, auth rate limiting, health endpoints, routes, and final error handlers.
- `backend/config/db.js` validates the database URI and opens the Mongoose connection, reporting a useful connection error.
- `backend/models/User.js` defines account validation and hides the password hash from normal queries.
- `backend/models/Task.js` defines allowed task fields, statuses, priorities, ownership, and timestamps.
- `backend/controllers/authController.js` hashes passwords, checks credentials, creates tokens, and returns only public user fields.
- `backend/controllers/taskController.js` contains task list, read, create, update, delete, ownership, search, sort, and stats logic.
- `backend/routes/authRoutes.js` declares registration, login, and current-user routes with input validation.
- `backend/routes/taskRoutes.js` protects task routes and validates filters and task fields before calling controllers.
- `backend/middleware/authMiddleware.js` verifies a bearer token and attaches the user's ID to the request.
- `backend/middleware/validate.js` turns express-validator failures into clear 400 responses.
- `backend/middleware/errorMiddleware.js` handles missing routes and centralizes common API errors.
- `backend/utils/generateToken.js` signs seven-day JWTs in one small reusable helper.
- `backend/tests/api.test.js` runs endpoint tests against a temporary MongoDB memory server without touching Atlas.
- `frontend/src/main.jsx` mounts React, the router, and the auth provider.
- `frontend/src/App.jsx` maps browser paths to pages and wraps the dashboard in the route guard.
- `frontend/src/api/axios.js` sets the API address and handles auth headers and expired sessions.
- `frontend/src/context/AuthContext.jsx` provides user/token/loading state and restores a saved session from `/auth/me`.
- `frontend/src/components/ProtectedRoute.jsx` prevents unauthenticated users from opening the dashboard.
- `frontend/src/components/AuthForm.jsx` shares the accessible register/login form and displays validation/server errors.
- `frontend/src/components/Navbar.jsx` shows the app identity and current user's sign-out action.
- `frontend/src/components/TaskForm.jsx` creates and edits tasks in a modal with required and optional fields.
- `frontend/src/components/TaskCard.jsx` shows task details and exposes edit, delete, and quick-status actions.
- `frontend/src/components/Loader.jsx` and `EmptyState.jsx` provide reusable loading and no-results states.
- `frontend/src/pages/Register.jsx` and `Login.jsx` select the correct mode of the shared auth form.
- `frontend/src/pages/Dashboard.jsx` loads tasks and stats, applies filters, and coordinates task actions.
- `frontend/src/pages/NotFound.jsx` provides a friendly unknown-route page.
- `frontend/src/index.css` defines the responsive layout, colors, forms, cards, and modal styles.
- `render.yaml` is the Render Blueprint; `frontend/vercel.json` configures SPA route rewrites.
- `DEPLOYMENT.md` records the Atlas, Render, and Vercel setup steps.

## 25 likely viva questions

1. **What does MERN stand for?** MongoDB, Express, React, and Node.js.
2. **Why is this app split into frontend and backend?** The browser UI and data/API service have separate responsibilities and can be deployed independently.
3. **What is an API?** A defined way for two programs to exchange requests and responses.
4. **What does Express do here?** It maps HTTP requests to middleware and controller functions.
5. **What is Mongoose?** An ODM that maps JavaScript models to MongoDB documents and provides schemas and validation.
6. **What is a schema?** A description of the fields and rules a document should follow.
7. **Why is `user` stored on every task?** It links a task to its owner so queries can enforce privacy.
8. **What is a JWT?** A signed token containing claims that the server can verify without storing a server-side session.
9. **What does the JWT middleware do?** It checks the bearer token and makes its user ID available to protected controllers.
10. **Why does the token expire?** It limits how long a stolen token remains useful.
11. **Why hash passwords?** A database leak should not reveal users' original passwords.
12. **What is bcrypt salt/work factor?** Salt makes hashes unique; the work factor makes guessing more computationally expensive.
13. **Why is `select: false` set on password?** It prevents accidental inclusion in ordinary user queries.
14. **What is CORS?** A browser rule that controls which origins may read responses from another origin.
15. **Why does `CLIENT_URL` need the exact URL?** The browser sends the page's origin and the server compares it with its allowlist.
16. **What is `VITE_API_URL`?** A build-time frontend variable holding the API base address.
17. **Why must Vite variables not contain secrets?** They are included in browser code and are visible to users.
18. **What is middleware?** A function that runs during the request/response path before or after a route handler.
19. **What is validation?** Checking that incoming values have the expected format and allowed values before using them.
20. **How does task ownership get checked?** Every database lookup/update/delete filters by both task ID and the authenticated user ID.
21. **What does HTTP 401 mean?** Authentication is missing or invalid; 403 means the request is understood but forbidden.
22. **Why use a central error handler?** It keeps error responses consistent and avoids duplicating response logic.
23. **What is a health check?** A small endpoint that tells a hosting provider whether the service is responding.
24. **Why use Render and Vercel roots separately?** Each platform builds only its own application from its relevant folder.
25. **What does the in-memory database test do?** It starts a temporary MongoDB for tests, then stops it without using production data.

## Five small live changes to demonstrate

1. **Add an `isPinned` task field:** Add a Boolean with `default: false` to `backend/models/Task.js`; add a checkbox to `frontend/src/components/TaskForm.jsx`; include the value in its form state and save payload; show a pin marker in `TaskCard.jsx`. Run backend tests and the frontend build.
2. **Add a task-count API route:** Add a protected route in `backend/routes/taskRoutes.js`, write a small aggregation in `backend/controllers/taskController.js`, then call it in `Dashboard.jsx` and render the returned count.
3. **Change a status color:** Find `.priority-*` or add `.status-*` styles in `frontend/src/index.css`; use the class in `TaskCard.jsx`. Rebuild to verify the CSS is included.
4. **Add a category filter:** Add a category query validator in `taskRoutes.js`, add the category constraint to `taskFilter` in `taskController.js`, then add a controlled select to `Dashboard.jsx`.
5. **Change the password minimum:** Update the registration rule in `backend/routes/authRoutes.js` and the matching `minLength` and hint in `frontend/src/components/AuthForm.jsx`; update the validation test and run `npm test`.
