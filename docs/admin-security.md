# Admin product management

The admin page is available at `/admin`. Sign in with the credentials configured in
`ADMIN_USERNAME` and `ADMIN_PASSWORD`; the backend refuses to start if either value is
missing. Set these values in the environment or your untracked `.env` file, and do not
commit real credentials.

The backend stores the administrator as an in-memory account with a BCrypt-encoded
password. Admin authentication uses a server-side session cookie and CSRF tokens.
Product and project catalogue reads remain public, while creating, updating, deleting,
uploading images, and reading the admin lists require an admin session. New image uploads
use folders in the backend's `web_image` directory: product images are
`products/{productId}.{ext}`, and website slot images are `content/{imageKey}.{ext}`.
Project images also use `content/`, named with a readable normalized project name and
project ID.
Project images have no bundled local defaults; upload them from the admin projects section.
Website images are managed separately in the admin page's **Ảnh website** section. It
lists the fixed site image slots (logo, page banners, company/story images, and category
images); upload or replace an image for a slot, or delete it to restore that slot's
empty state. These objects use readable keys under the same `content/` prefix, and the
public website uses the uploaded image immediately.
Contact page, homepage, and product quote forms save inquiries to PostgreSQL through
`POST /api/contact-inquiries`. Admins can review, mark read/unread, and delete inquiries
in the **Liên hệ** section; the inquiry-management API requires an admin session.
The frontend Nginx proxy also rate-limits admin sign-in requests to reduce password
guessing attempts. If another trusted reverse proxy is placed in front of Nginx, configure
Nginx's real-IP trust list for that proxy so limits use the actual client address.

For a production HTTPS deployment, set `SESSION_COOKIE_SECURE=true` and terminate TLS
at the public reverse proxy. Keep it `false` only for local HTTP development.

The Compose stack bind-mounts `./web_image` on the host into `/app/web_image` in the
backend container. Back up this directory along with PostgreSQL when moving or restoring
a deployment. Set `IMAGE_STORAGE_DIRECTORY` if running the backend outside Compose or
using a different storage location. Images from a previous deployment are not imported
automatically; re-upload them from the admin page.

Hibernate SQL logging is disabled by default. To inspect SQL during local development,
override `SPRING_JPA_SHOW_SQL=true` in the development environment only.
