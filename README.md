<p align="center"><a href="https://laravel.com" target="_blank"><img src="https://raw.githubusercontent.com/laravel/art/master/logo-lockup/5%20SVG/2%20CMYK/1%20Full%20Color/laravel-logolockup-cmyk-red.svg" width="400" alt="Laravel Logo"></a></p>

## About Laravel

Laravel for Go is a full-stack web framework built for ambitious applications. We believe building software should be a productive, rewarding experience from day one. Laravel gives you everything you need out of the box by handling the foundational pieces of modern web development, such as:

- [Simple, fast routing engine](https://laravel.com/go/docs/routing).
- Expressive [request validation](https://laravel.com/go/docs/validation).
- Multiple back-ends for [session](https://laravel.com/go/docs/session) and [cache](https://laravel.com/go/docs/cache) storage.
- Expressive, intuitive [database ORM](https://laravel.com/go/docs/models).
- Database agnostic [schema migrations](https://laravel.com/go/docs/migrations).
- [Robust background job processing](https://laravel.com/go/docs/queues).
- [Concurrent task management](https://laravel.com/go/docs/tasks).
- [Durable, fault-tolerant workflows](https://laravel.com/go/docs/workflows).
- [Real-time event broadcasting](https://laravel.com/go/docs/broadcasting).
- Modern full-stack frontend integration with [Inertia](https://laravel.com/go/docs/inertia).

Laravel is accessible, powerful, and provides tools required for large, robust applications.

## Local PostgreSQL

With Docker Desktop running, start the database from this directory:

```sh
docker compose up -d --wait
```

The Compose service creates a `laravel` database on `127.0.0.1:5432` with
username `postgres` and password `laravel_local` for local development.
These settings match `DATABASE_URL` in `.env.example`. Use the same settings
in pgAdmin, with `laravel` as the maintenance database.

Database data is stored in a persistent Docker volume. Stop the service with
`docker compose down`; this preserves the data. Credentials and database
initialization apply only when the volume is empty.

## Deploy to Render

Push the project to a Git repository, then choose **New → Blueprint** in
[Render](https://dashboard.render.com/) and select that repository. Render reads
`render.yaml` and provisions a paid Starter web service, a 1 GB persistent disk
for uploads, and a paid PostgreSQL database in Singapore. Review the resources
and charges in the Blueprint preview before creating them.

The Docker build compiles the frontend and Go binary. Render generates the
application and Reverb secrets, supplies the internal database URL, runs
migrations before startup, and uses the service's Render URL as `APP_URL`.
The web server, Reverb, queue worker, and scheduler run in the same service.

Email uses the log mailer by default. To deliver mail, set `MAIL_MAILER=smtp`,
`MAIL_FROM_ADDRESS`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, and
`SMTP_PASSWORD` in the web service's environment. Use `SMTP_ENCRYPTION=starttls`
for port 587 or `SMTP_ENCRYPTION=tls` for port 465. If you attach a custom
domain, set `APP_URL` to its HTTPS URL.

## Deploy to a DigitalOcean Droplet

Use an Ubuntu Droplet with Docker Engine and the Docker Compose plugin. Point
your domain's DNS A record at the Droplet and allow inbound TCP on ports 80 and
443. Keep SSH access open for administration. Copy or clone this repository
onto the Droplet.

Create a dedicated deployment environment file once, replacing
`tasks.example.com` with your domain. Reuse this file on subsequent deployments.

```bash
(
    umask 077
    set -C
    cat > .env.production <<EOF
APP_DOMAIN=tasks.example.com
APP_KEY=base64:$(openssl rand -base64 32)
POSTGRES_PASSWORD=$(openssl rand -hex 24)
REVERB_APP_SECRET=$(openssl rand -hex 32)
EOF
)
```

Use the same command for the first deploy and for updates after copying or
pulling new code.

```bash
docker compose --env-file .env.production -f compose.production.yaml up -d --build
```

Compose starts PostgreSQL, runs migrations, and serves the app at
`127.0.0.1:8091` on the Droplet. Set `SAHAKARYA_HTTP_PORT` in
`.env.production` if that port is in use.

Configure an Nginx virtual host for `APP_DOMAIN` with a TLS certificate.
Add this location inside its HTTPS server block, using the configured
loopback port. The upgrade headers let Reverb WebSockets pass through.

```nginx
location / {
    proxy_pass http://127.0.0.1:8091;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-For $remote_addr;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
}
```

For attendance network restrictions, set `CADDY_TRUSTED_PROXIES` in
`.env.production` to the exact address Caddy sees for the trusted Nginx
connection. For the loopback Docker publish shown above this is typically
the Docker network gateway for the web container. Inspect the network and
verify the client address shown in HR settings before enabling restrictions.
Enter the office Wi-Fi's public internet egress IP or CIDR in HR.

Run `sudo nginx -t` before reloading Nginx. Back up the PostgreSQL and
uploads volumes before upgrades.

Email uses the log mailer by default. For live delivery over HTTPS with
[Mailtrap Email Sending](https://docs.mailtrap.io/getting-started), verify your
sending domain and add these settings to `.env.production`:

```dotenv
MAIL_MAILER=mailtrap
MAILTRAP_API_KEY=your-mailtrap-sending-token
MAIL_FROM_ADDRESS=notifications@your-verified-domain.com
```

Run the Compose command again, or update the Jenkins
`sahakarya-production-env` secret file and deploy the new image.

### Deploy through Jenkins

Build and publish the Linux amd64 image from your machine.

```bash
docker login --username ayushnoob
docker buildx build --platform linux/amd64 --tag ayushnoob/sahakarya:production --push .
```

If you have the local `sahakarya` launcher on your PATH, run
`sahakarya push` from a clean `main` checkout to publish the image and
push `main`. The local launcher at `deploy/sahakarya` can store a
fine-grained GitHub PAT with **Contents: Read and write** access to
`Ayushnoobb/sahakarya`.

1. Configure a trusted Linux Jenkins executor on the Droplet with Docker Engine,
   and Docker Compose. Every executor eligible for this job must use
   the production Docker engine.
2. Add `.env.production` as a **Secret file** credential named
   `sahakarya-production-env`. Jenkins can pull the public Docker Hub image
   anonymously.
3. Create a **Multibranch Pipeline** for this repository, configured to discover
   only `main`. Use `Jenkinsfile` as the script path. The initial branch build
   also deploys, so publish the image before enabling branch discovery.
4. After pushing a new image, run **Build with Parameters** for `main`. The
   defaults are `IMAGE_REPOSITORY=ayushnoob/sahakarya` and
   `IMAGE_TAG=production`. Jenkins pulls that image, runs migrations, and
   updates the app.

## Learning Laravel

Laravel for Go has extensive and thorough [documentation](https://laravel.com/go/docs), making it a breeze to get started with the framework. If you're new to Laravel for Go, start with the [installation guide](https://laravel.com/go/docs/installation).

## Code of Conduct

In order to ensure that the Laravel community is welcoming to all, please review and abide by the [Code of Conduct](https://laravel.com/docs/contributions#code-of-conduct).

## Security Vulnerabilities

If you discover a security vulnerability within Laravel, please send an e-mail to Taylor Otwell via [taylor@laravel.com](mailto:taylor@laravel.com). All security vulnerabilities will be promptly addressed.

## License

Laravel for Go is open-sourced software licensed under the [MIT license](https://opensource.org/licenses/MIT).
