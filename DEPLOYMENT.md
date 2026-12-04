p# TaskFlow deployment guide

This project uses MongoDB Atlas for the database, Render for the Express API, and Vercel for the Vite frontend. Create the backend first so you can set the API URL in Vercel.

## 1. Create a MongoDB Atlas database

1. Visit [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register), create a free account, and sign in.
2. Select **Build a Database**. Choose the **M0 Free** shared cluster, choose a provider/region near your Render region, name it (for example `taskflow-cluster`), and create it.
3. In **Database Access**, choose **Add New Database User**. Create a username and a strong password, select **Read and write to any database**, then save. Keep these credentials private.
4. In **Network Access**, choose **Add IP Address**, enter `0.0.0.0/0`, and confirm. This allows Render's changing outbound addresses to reach the cluster; use a least-accessible option if your hosting setup supports fixed egress IPs.
5. From **Database**, click **Connect** on the cluster, choose **Drivers**, choose Node.js, and copy the connection string.
6. Replace `<password>` with the database user's password (URL-encode special characters) and replace the database name portion with `taskflow`, for example:

   ```text
   mongodb+srv://<db-user>:<encoded-password>@<cluster-host>/taskflow?retryWrites=true&w=majority
   ```

7. Store this value for the Render `MONGO_URI` variable. Do not put it in Git or in the Vercel project.

## 2. Deploy the API to Render

1. Push this repository to your GitHub account (see the README local workflow / final checklist).
2. Sign in at [Render](https://render.com/) and select **New + → Blueprint**.
3. Connect GitHub if needed, select your TaskFlow repository, then create the Blueprint.
4. Render reads `render.yaml`. Confirm the service is named `taskflow-api`, the root directory is `backend`, the build command is `npm install`, the start command is `npm start`, and the health check is `/api/health`. Keep the free plan selected.
5. Enter the secret environment values when prompted:
   - `MONGO_URI`: the Atlas string from step 1.
   - `JWT_SECRET`: a unique random secret (generate one locally with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`).
   - `CLIENT_URL`: leave temporarily unset if Render permits; otherwise enter `http://localhost:5173` for initial creation. Set the exact production Vercel URL after step 3.
6. Create the service and wait for its first deploy to finish. Copy its public URL, such as `https://taskflow-api.onrender.com`.
7. Visit `<render-url>/api/health`. A healthy service returns JSON containing `"status":"ok"`.

The backend also includes `http://localhost:5173` in its CORS allowlist and falls back to it if `CLIENT_URL` is empty.

## 3. Deploy the frontend to Vercel

1. Sign in at [Vercel](https://vercel.com/) and choose **Add New → Project**.
2. Import the same GitHub repository.
3. In project settings before deploying, set **Root Directory** to `frontend` and confirm it. Vercel should detect **Vite** as the framework.
4. Add an environment variable:
   - Name: `VITE_API_URL`
   - Value: `https://<your-render-service>.onrender.com/api` (replace the hostname with your actual Render URL; keep `/api`).
   - Apply it to **Production** (and Preview if you want preview deployments to use the same API).
5. Select **Deploy**. After the build completes, copy the exact production URL, such as `https://taskflow-abc.vercel.app`.

## 4. Connect CORS and redeploy

1. In Render, open the `taskflow-api` service and choose **Environment**.
2. Set `CLIENT_URL` to the exact Vercel origin, including `https://` and without a trailing slash or path. Example: `https://taskflow-abc.vercel.app`.
3. Save changes. Render will restart or redeploy the backend.
4. In Vercel, open the project **Settings → Environment Variables** and verify `VITE_API_URL` equals your Render URL plus `/api`, for example `https://taskflow-api.onrender.com/api`.
5. If you changed the Vercel variable after its deployment, use **Deployments → ⋯ → Redeploy** on the latest production deployment. Vite environment variables are compiled into the frontend build.
6. Open the Vercel URL, register a test account, create a task, refresh the page, and verify the task and signed-in session remain.

## Final checklist

- [ ] MongoDB Atlas cluster is available; DB username/password are encoded in `MONGO_URI`.
- [ ] Atlas Network Access includes `0.0.0.0/0` for Render.
- [ ] Render deploy is healthy at `/api/health`.
- [ ] Render `JWT_SECRET` is a private random value and `CLIENT_URL` is the exact Vercel origin without a trailing slash.
- [ ] Vercel root directory is `frontend` and `VITE_API_URL` is `https://<render-host>/api`.
- [ ] Latest Vercel build was redeployed after changing frontend environment variables.
- [ ] Registration, login, task CRUD, refresh, and logout work on the deployed frontend.
- [ ] No `.env` file or real secret was committed.

## Troubleshooting

| Symptom | Likely cause | What to check |
| --- | --- | --- |
| Browser reports a CORS error | `CLIENT_URL` doesn't exactly match the browser's Vercel origin | Set it to `https://your-project.vercel.app` with no trailing slash; save and redeploy/restart Render. |
| Backend fails to connect to the database | Wrong Atlas URI/credentials, unencoded password, or Atlas IP access | Check Render `MONGO_URI`, DB Access user credentials, and Network Access. Read Render logs for the startup error. |
| Frontend still calls localhost | Vercel built with the local example URL or a stale build | Set Vercel `VITE_API_URL` to the Render `/api` URL, then redeploy. `.env.example` is only for local use. |
| Refreshing a nested frontend page gives 404 | SPA rewrite is missing or Vercel is using the wrong root | Keep `frontend/vercel.json`, confirm root directory `frontend`, and redeploy. |
| First API request is slow | Render free service is waking after inactivity | Wait about 50 seconds and retry; the app displays a wake-up notice on longer requests. |
