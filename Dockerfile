FROM node:26-trixie-slim AS web
WORKDIR /src/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
COPY fixtures/ ../fixtures/
RUN npm run build

FROM rust:1.100-trixie AS api
WORKDIR /src/backend
COPY backend/ ./
RUN --mount=type=cache,target=/usr/local/cargo/registry \
    --mount=type=cache,target=/src/backend/target \
    cargo build --release --locked && cp target/release/recipe-manager /usr/local/bin/

FROM debian:trixie-slim
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates \
    && rm -rf /var/lib/apt/lists/*
RUN useradd --system --uid 10001 app
COPY --from=api /usr/local/bin/recipe-manager /usr/local/bin/
COPY --from=web /src/frontend/dist /srv/web
ENV LISTEN_ADDR=0.0.0.0:3000 STATIC_DIR=/srv/web IMAGES_DIR=/data/images
EXPOSE 3000
# Docker makes the mounted folder as root. Hand it over, then run as an ordinary user.
CMD ["sh", "-c", "mkdir -p /data/images && chown app /data/images && exec setpriv --reuid=app --regid=app --clear-groups recipe-manager"]
