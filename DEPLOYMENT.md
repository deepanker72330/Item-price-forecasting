# Vercel deployment preparation

Deploy `Client` and `Server` as two Vercel projects from the same repository. The React client is a static frontend; Django is the API. The Django app uses SQLite locally unless `DATABASE_URL` is set, and uses PostgreSQL when that variable points to Neon.

## 1. Create the Vercel projects

Import this repository twice in Vercel:

- Frontend project root directory: `Client`
- Backend project root directory: `Server`

Use the default Create React App build settings for `Client`; its package manifest selects Node 22 and `react-scripts` 5.0.1. Vercel should detect Django from `Server/manage.py` and `Server/requirements.txt`. The backend project's `vercel.json` schedules the daily price update at 14:00 UTC.

## 2. Configure the Neon database

Connect Neon to the backend Vercel project through the Vercel Marketplace, or add a Neon connection string as the backend project's `DATABASE_URL` environment variable. Use the pooled connection string for serverless deployments and keep it private. Do not commit it to `.env`, source code, or this repository.

The supplied connection string has been exposed in chat. Rotate its password in Neon, then use the replacement as `DATABASE_URL` in Vercel. Do not reuse the exposed password.

After the first deployment, run Django migrations against Neon from a trusted local terminal with the production environment variables loaded:

```sh
cd Server
python manage.py migrate
```

This creates the `ProductForecast` table used by the background forecast worker. Apply this migration before deploying the backend code that reads forecasts from that table.

Create an administrator when needed with `python manage.py createsuperuser`.

## 3. Configure backend environment variables

Set these for **Production**, and also for Preview if preview deployments should use their own database/secrets:

- `DATABASE_URL`: rotated Neon pooled connection string
- `SECRET_KEY`: newly generated, private Django secret
- `JWT_SECRET`: a separate newly generated secret used to sign login tokens
- `DEBUG`: `False`
- `ALLOWED_HOSTS`: backend Vercel hostname (for example, `your-api.vercel.app`)
- `CORS_ALLOWED_ORIGINS`: exact frontend origin (for example, `https://your-client.vercel.app`)
- `CRON_SECRET`: long random secret; Vercel sends it as a bearer token to the scheduled endpoint
- `ZENROWS_API_KEY` (optional): enables the ZenRows scraping relay for product pages. Vercel's direct outbound requests can be rate-limited by retailers; when this key is set, product pages are fetched through ZenRows using its adaptive mode and India geolocation. Keep the key private and set it on the backend project only.
- `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD`, and `DEFAULT_FROM_EMAIL`: SMTP sender account for password reset codes. For Gmail, use a newly generated app password, not the account password. A previous SMTP password was committed in the old scraper; revoke it and do not reuse it.
- `EMAIL_HOST=smtp.gmail.com`, `EMAIL_PORT=587`, and `EMAIL_USE_TLS=True` for Gmail SMTP.

Password reset sends a one-time code that expires after 10 minutes. Codes are hashed in Neon, limited to five requests per account per hour, and allow at most five verification attempts.

The cron endpoint is `GET /api/cron/update-prices`. It returns 401 unless the request has `Authorization: Bearer <CRON_SECRET>`. Each daily run attempts each distinct product ID once and updates that day's price row, so a retry does not create duplicate rows for the same product and date.

## 4. Run forecasts in GitHub Actions

The Vercel API no longer fits the model in a request. A scheduled GitHub Actions job installs `Server/requirements-worker.txt` (which adds statsmodels only to the worker), fits the existing ARIMA(1, 0, 0) model once per product, and stores the next seven days in Neon. The Vercel API reads those stored rows. Vercel continues refreshing prices daily at 14:00 UTC; the worker is scheduled for 15:17 UTC.

Before enabling the workflow, open the GitHub repository's **Settings → Secrets and variables → Actions** and add these repository secrets:

- `DATABASE_URL`: the rotated Neon pooled connection string
- `DJANGO_SECRET_KEY`: the same Django `SECRET_KEY` value configured for the backend
- `JWT_SECRET`: the same JWT signing secret configured for the backend

Do not add these values to the workflow YAML or commit them. Push the workflow on the repository's default branch; GitHub schedule events only run from that branch. You can also start a run manually from **Actions → Generate product forecasts → Run workflow**. Scheduled runs can be delayed by GitHub, so the time is approximate. The workflow runs database migrations before generating forecasts; until its first successful run, the prediction endpoint returns an empty list.

The job uses a GitHub-hosted runner, so model fitting and statsmodels do not consume Vercel function memory or bundle size. GitHub-hosted runner minutes may count against the repository's Actions allowance depending on whether the repository is public or private and the account plan.

## 5. Configure frontend environment variables

Set `REACT_APP_API_URL` on the frontend Vercel project to the backend origin, for example `https://your-api.vercel.app`. This is a build-time variable, so redeploy the frontend after changing it. Do not include a trailing slash (the client also normalizes one).

## 6. Deploy and verify

Deploy the backend, apply migrations, then deploy the frontend. Open the frontend and check registration/login, product add, wishlist, tracked prices, and prediction endpoints. In Vercel, confirm the scheduled cron appears for the backend project and inspect its invocation logs after it runs. The current product scraper relies on retailer HTML and may receive retailer validation/403 pages even when the Vercel deployment and database are healthy.

For local development, keep `Server/.env` private and set `SECRET_KEY` and `JWT_SECRET`; SQLite remains the default. Copy `Server/.env.example` and `Client/.env.example` as starting points. To exercise Neon locally, set `DATABASE_URL` to the rotated Neon connection string in `Server/.env` and run migrations.
