# syntax=docker/dockerfile:1

# --- Front ---
FROM oven/bun:1 AS build
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .
RUN bun run build

# --- Serveur : PocketBase sert l'API et le front statique ---
FROM alpine:3.22

ARG PB_VERSION=0.43.3
ARG TARGETARCH=amd64

RUN apk add --no-cache ca-certificates curl unzip \
	&& curl -fsSL -o /tmp/pb.zip "https://ganigeorgiev.com/meta/pocketbase/pocketbase/download/v${PB_VERSION}/pocketbase_${PB_VERSION}_linux_${TARGETARCH}.zip" \
	&& unzip -o /tmp/pb.zip pocketbase -d /usr/local/bin \
	&& rm /tmp/pb.zip \
	&& chmod +x /usr/local/bin/pocketbase

WORKDIR /pb
COPY --from=build /app/build ./pb_public
COPY backend/pb_migrations ./pb_migrations
COPY backend/pb_hooks ./pb_hooks

EXPOSE 8090
VOLUME ["/pb/pb_data"]

ENTRYPOINT ["/usr/local/bin/pocketbase", "serve", "--http=0.0.0.0:8090"]
