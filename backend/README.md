# REMARKABLE Python API

This is the first FastAPI backend service for REMARKABLE. The existing React + Vite website remains hosted on Cloudflare Pages; this Python service is deployed separately to a Python-capable host.

## Included endpoints

- `GET /` — service identity
- `GET /health` — health check
- `GET /api/v1/status` — API status and current integration state
- `GET /docs` — interactive API documentation

This starter does not yet replace existing Cloudflare Pages Functions, token registry, market feed, or wallet launch flow. Those integrations should be migrated or connected in separate, tested steps.

## Run locally

```bash
cd backend
python -m venv .venv
```

Activate the environment, then install and run:

```bash
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Open `http://localhost:8000/health` or `http://localhost:8000/docs`.

## Environment

`FRONTEND_ORIGINS` is a comma-separated list of exact frontend origins allowed by CORS. Set it to the production and preview origins used by REMARKABLE. Do not use `*` for a production wallet-connected application.

## Deployment

### Deploy with Render Blueprint

A root-level `render.yaml` has been added for a Render web service named `remarkable-python-api`. It points to `backend/`, installs the requirements, starts Uvicorn, and uses `/health` as the health check. The Blueprint selects the Singapore region and Free plan for initial testing.

To deploy it, open Render Dashboard, create a **Blueprint** from the `musclank/Remarkable` GitHub repository, select the `main` branch, and apply the Blueprint. Render will build and deploy the Python service. After the first deployment, copy its HTTPS `onrender.com` URL and check `/health` and `/docs`.

Render Free web services can spin down after 15 minutes without traffic and may take about a minute to wake up, so this is suitable for testing, not a reliable always-on production API.

### Manual deployment

Deploy this `backend` directory as a Python web service on a host that supports FastAPI / Uvicorn or Docker. Set the start command to:

```bash
uvicorn app.main:app --host 0.0.0.0 --port $PORT
```

Set `FRONTEND_ORIGINS` in the host's environment settings. After the service is deployed and its HTTPS URL is confirmed, configure the frontend's public API base URL and connect individual frontend features in a separate change. Do not add backend secrets to `VITE_*` variables.

## Security boundary

Wallet transactions must be constructed and signed in the user's browser wallet. Never send private keys, seed phrases, or wallet recovery material to this API. Add authentication, rate limits, input validation, and database access before exposing write endpoints.
