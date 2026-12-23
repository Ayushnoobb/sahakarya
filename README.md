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

## Learning Laravel

Laravel for Go has extensive and thorough [documentation](https://laravel.com/go/docs), making it a breeze to get started with the framework. If you're new to Laravel for Go, start with the [installation guide](https://laravel.com/go/docs/installation).

## Code of Conduct

In order to ensure that the Laravel community is welcoming to all, please review and abide by the [Code of Conduct](https://laravel.com/docs/contributions#code-of-conduct).

## Security Vulnerabilities

If you discover a security vulnerability within Laravel, please send an e-mail to Taylor Otwell via [taylor@laravel.com](mailto:taylor@laravel.com). All security vulnerabilities will be promptly addressed.

## License

Laravel for Go is open-sourced software licensed under the [MIT license](https://opensource.org/licenses/MIT).
