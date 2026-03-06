#!/usr/bin/env bash
set -euo pipefail

# ============================================================
# Note Researcher Cowork – Deploy to Google Cloud Run
# ============================================================
# Usage:
#   ./deploy.sh                        # interactive – prompts for project & region
#   ./deploy.sh my-gcp-project-id      # provide project, default region us-central1
#   ./deploy.sh my-gcp-project-id us-east1
# ============================================================

PROJECT_ID="${1:-}"
REGION="${2:-us-central1}"
SERVICE_NAME="note-researcher"
IMAGE_NAME="gcr.io/${PROJECT_ID}/${SERVICE_NAME}"

# ---------- helpers ----------
info()  { printf '\033[1;34m▸ %s\033[0m\n' "$*"; }
ok()    { printf '\033[1;32m✔ %s\033[0m\n' "$*"; }
fail()  { printf '\033[1;31m✖ %s\033[0m\n' "$*" >&2; exit 1; }

# ---------- pre-flight checks ----------
command -v gcloud >/dev/null 2>&1 || fail "gcloud CLI not found. Install: https://cloud.google.com/sdk/docs/install"
command -v docker >/dev/null 2>&1 || fail "docker not found."

if [ -z "$PROJECT_ID" ]; then
  read -rp "Enter your GCP project ID: " PROJECT_ID
  [ -z "$PROJECT_ID" ] && fail "Project ID is required."
  IMAGE_NAME="gcr.io/${PROJECT_ID}/${SERVICE_NAME}"
fi

info "Project:  $PROJECT_ID"
info "Region:   $REGION"
info "Service:  $SERVICE_NAME"
info "Image:    $IMAGE_NAME"
echo

# ---------- set project ----------
info "Setting active project..."
gcloud config set project "$PROJECT_ID" --quiet

# ---------- enable APIs ----------
info "Enabling required APIs (run, cloudbuild, containerregistry)..."
gcloud services enable \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  containerregistry.googleapis.com \
  --quiet
ok "APIs enabled."

# ---------- build image with Cloud Build ----------
info "Building container image with Cloud Build..."
gcloud builds submit \
  --tag "$IMAGE_NAME" \
  --timeout=1200 \
  --quiet
ok "Image built: $IMAGE_NAME"

# ---------- deploy to Cloud Run ----------
info "Deploying to Cloud Run..."
gcloud run deploy "$SERVICE_NAME" \
  --image "$IMAGE_NAME" \
  --platform managed \
  --region "$REGION" \
  --allow-unauthenticated \
  --port 8080 \
  --memory 1Gi \
  --cpu 1 \
  --min-instances 0 \
  --max-instances 3 \
  --timeout 300 \
  --set-env-vars "NODE_ENV=production" \
  --quiet
ok "Deployed!"

# ---------- get URL ----------
URL=$(gcloud run services describe "$SERVICE_NAME" \
  --region "$REGION" \
  --format='value(status.url)')

echo
ok "Your app is live at: $URL"
echo
echo "To set LLM API keys, run:"
echo "  gcloud run services update $SERVICE_NAME --region $REGION --set-env-vars OPENAI_API_KEY=sk-..."
echo "  gcloud run services update $SERVICE_NAME --region $REGION --set-env-vars ANTHROPIC_API_KEY=sk-ant-..."
