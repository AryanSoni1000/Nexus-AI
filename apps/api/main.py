"""FastAPI application entry point for NEXUS.ai."""

import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from apps.api.routers import health
from apps.api.routers import kpis
from apps.api.routers import insights

app = FastAPI(
    title="NEXUS.ai API",
    description="Enterprise KPI Intelligence-to-Action Engine",
    version="0.1.0",
)

# CORS: Read allowed origins from environment variable
# Format: comma-separated list of origins
# Example: "https://nexus-web.onrender.com,https://nexus-ai.com"
allowed_origins = os.getenv("ALLOWED_ORIGINS", "http://localhost:3000").split(",")
allowed_origins = [origin.strip() for origin in allowed_origins if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(kpis.router)
app.include_router(insights.router)


@app.get("/")
def root() -> dict[str, str]:
    return {"message": "NEXUS.ai API — see /health or /docs"}
