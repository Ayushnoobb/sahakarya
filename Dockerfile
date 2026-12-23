FROM node:24.15.0-bookworm-slim AS frontend
WORKDIR /src
COPY package.json package-lock.json ./
RUN npm ci
COPY vite.config.ts tsconfig.json ./
COPY resources ./resources
COPY public ./public
ENV VITE_REVERB_SAME_ORIGIN=true VITE_REVERB_APP_KEY=sahakarya
RUN npm run build

FROM golang:1.27.4-bookworm AS backend
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 go build -trimpath -o /out/sahakarya .

FROM caddy:2-alpine AS proxy

FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates tzdata \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=frontend /src/public ./public
COPY --from=backend /out/sahakarya /usr/local/bin/sahakarya
COPY --from=proxy /usr/bin/caddy /usr/local/bin/caddy
COPY deploy ./deploy
ENV APP_ENV=production APP_DEBUG=false INERTIA_SSR=false
EXPOSE 10000
CMD ["/app/deploy/start.sh"]
