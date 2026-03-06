# ---- Stage 1: Build the Next.js frontend ----
FROM node:20-alpine AS frontend-builder

WORKDIR /app

# Copy workspace root files
COPY package.json package-lock.json ./

# Copy workspace packages
COPY shared/ shared/
COPY frontend/ frontend/

# Install dependencies (workspaces)
RUN npm ci --workspace=frontend --workspace=shared --include-workspace-root

# Build frontend – point API at same origin (backend is co-located)
ENV NEXT_PUBLIC_API_URL=/api/v1
RUN npm -w frontend run build

# ---- Stage 2: Production image ----
FROM python:3.11-slim

# Install Node.js (needed to run Next.js standalone server)
RUN apt-get update && \
    apt-get install -y --no-install-recommends curl && \
    curl -fsSL https://deb.nodesource.com/setup_20.x | bash - && \
    apt-get install -y --no-install-recommends nodejs && \
    apt-get purge -y curl && \
    apt-get autoremove -y && \
    rm -rf /var/lib/apt/lists/*

# Install supervisord to run both processes
RUN pip install --no-cache-dir supervisor

WORKDIR /app

# ---- Backend setup ----
COPY backend/ backend/
RUN pip install --no-cache-dir ./backend

# ---- Frontend setup ----
# Copy Next.js standalone output
COPY --from=frontend-builder /app/frontend/.next/standalone ./frontend-standalone/
COPY --from=frontend-builder /app/frontend/.next/static ./frontend-standalone/frontend/.next/static/
COPY --from=frontend-builder /app/frontend/public ./frontend-standalone/frontend/public/

# ---- Supervisord config ----
COPY supervisord.conf /etc/supervisord.conf

# Create data directory
RUN mkdir -p /data

ENV NR_DATA_DIR=/data
ENV NR_DATABASE_PATH=/data/data.db
ENV PORT=8080
ENV NODE_ENV=production

EXPOSE 8080

CMD ["supervisord", "-c", "/etc/supervisord.conf"]
