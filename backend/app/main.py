"""REMARKABLE Python API starter.

This service is intentionally separate from the Cloudflare Pages frontend.
Keep wallet signing and private keys in the user's browser wallet.
"""

import os
from typing import Any

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware


def _allowed_origins() -> list[str]:
    configured = os.getenv(
        "FRONTEND_ORIGINS",
        "https://remarkable-1ry.pages.dev,http://localhost:5173",
    )
    return [origin.strip().rstrip("/") for origin in configured.split(",") if origin.strip()]


app = FastAPI(
    title="REMARKABLE API",
    description="Backend API for REMARKABLE onchain launchpad.",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins(),
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)


@app.get("/", tags=["system"])
def root() -> dict[str, str]:
    return {"service": "remarkable-api", "status": "ready", "docs": "/docs"}


@app.get("/health", tags=["system"])
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/v1/status", tags=["system"])
def api_status() -> dict[str, Any]:
    return {
        "service": "remarkable-api",
        "status": "ready",
        "version": app.version,
        "frontend": "Cloudflare Pages",
        "database": "not configured",
    }
