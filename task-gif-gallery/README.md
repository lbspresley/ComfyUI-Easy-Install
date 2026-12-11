# Task GIF Gallery

Upload, view, and download GIFs keyed by `task-id`. Built with Next.js App Router, local filesystem storage, and Docker.

## Features

- `POST /api/tasks/{taskId}/upload` — multipart GIF upload (min 12 / max 20, configurable)
- Response includes `viewUrl` + QR (`qrCodeDataUrl`)
- `GET /t/{taskId}` — responsive tile gallery
- Single GIF + ZIP download APIs
- Retention job deletes task directories after `RETENTION_DAYS` (default 30)

## Quick start (local)

```bash
cp .env.example .env.local
# For local dev, point DATA_ROOT at a writable absolute path:
mkdir -p "$(pwd)/.data/gifs"
export DATA_ROOT="$(pwd)/.data/gifs"
export PUBLIC_BASE_URL="http://localhost:3000"
export MIN_FILES=12
export MAX_FILES=20

npm install
npm run dev
```

Health: [http://localhost:3000/api/health](http://localhost:3000/api/health)

### Upload example

```bash
# Create 12 tiny GIFs then upload (adjust paths)
curl -X POST "http://localhost:3000/api/tasks/demo-task-01/upload" \
  -F "files=@1.gif" -F "files=@2.gif" ... # through 12
```

Gallery: `http://localhost:3000/t/demo-task-01`

## Docker

```bash
cd task-gif-gallery
docker compose up --build
```

Retention (manual / cron):

```bash
# Dry-run
docker compose --profile manual-retention run --rm \
  -e RETENTION_DRY_RUN=1 retention

# Real delete
docker compose --profile manual-retention run --rm retention
```

Schedule hourly with host cron, ofelia, or systemd timer. Keep a single retention replica.

Set `PUBLIC_BASE_URL` to the externally reachable HTTPS URL so QR codes are useful.

## Configuration

See `.env.example`:

| Variable | Default | Notes |
|----------|---------|-------|
| `DATA_ROOT` | `/data/gifs` | Absolute path |
| `PUBLIC_BASE_URL` | `http://localhost:3000` | No trailing slash |
| `MIN_FILES` / `MAX_FILES` | `12` / `20` | Upload batch bounds |
| `RETENTION_DAYS` | `30` | Whole task dir deleted |
| `MAX_FILE_BYTES` | `20MB` | Per file |
| `MAX_UPLOAD_BYTES` | `400MB` | Whole request |

## Tests

```bash
npm test
```

## API summary

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/health` | Liveness + writable check |
| POST | `/api/tasks/{taskId}/upload` | Multipart `files` |
| GET | `/t/{taskId}` | HTML gallery |
| GET | `/api/tasks/{taskId}/files/{n}` | Inline GIF (`?download=1` attachment) |
| GET | `/api/tasks/{taskId}/zip` | All GIFs as ZIP |

Filenames on disk: `{n}-{YYYYMMDD}.gif` (UTC date, upload order).
