# Admin product management

The admin page is available at `/admin`. Sign in with the credentials configured in
`ADMIN_USERNAME` and `ADMIN_PASSWORD`; the backend refuses to start if either value is
missing. Set these values in the environment or your untracked `.env` file, and do not
commit real credentials.

The backend stores the administrator as an in-memory account with a BCrypt-encoded
password. Admin authentication uses a server-side session cookie and CSRF tokens.
Product catalogue reads remain public, while creating, updating, deleting, uploading
product images, and reading the admin product list require an admin session.
The frontend Nginx proxy also rate-limits admin sign-in requests to reduce password
guessing attempts. If another trusted reverse proxy is placed in front of Nginx, configure
Nginx's real-IP trust list for that proxy so limits use the actual client address.

For a production HTTPS deployment, set `SESSION_COOKIE_SECURE=true` and terminate TLS
at the public reverse proxy. Keep it `false` only for local HTTP development.

The backend uses only the MinIO service account in `.env`. Create the bucket before
starting the application, and scope that account to `GetObject`, `PutObject`, and
`DeleteObject` for that bucket. The backend does not need MinIO administrator credentials
or a public bucket policy; product images are served through the public application API.

Hibernate SQL logging is disabled by default. To inspect SQL during local development,
override `SPRING_JPA_SHOW_SQL=true` in the development environment only.
