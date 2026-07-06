# Deployment Guide

## Docker

```bash
docker compose up --build
```

## Kubernetes

```bash
kubectl apply -f k8s/
```

## Production Notes

- Put the backend behind Cloud Run, GKE, or any ASGI-capable container platform.
- Serve the frontend through Vercel, Cloud Run, or Firebase Hosting.
- Use BigQuery for analytical tables and SQLite only for local demos.
- Store uploaded crop images in Cloud Storage.
- Keep `GEMINI_API_KEY` and Google credentials in Secret Manager.
- Use a GPU node pool for RAPIDS workloads when running the benchmark at production scale.
