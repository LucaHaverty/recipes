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
RUN useradd --system --uid 10001 app
COPY --from=api /usr/local/bin/recipe-manager /usr/local/bin/
COPY --from=web /src/frontend/dist /srv/web
ENV LISTEN_ADDR=0.0.0.0:3000 STATIC_DIR=/srv/web
USER app
EXPOSE 3000
CMD ["recipe-manager"]
