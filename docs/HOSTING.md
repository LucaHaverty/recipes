# Running the app

Needs only Docker. Run these in the project folder, in Git Bash on Windows.

## First time
1. Copy `.env.example` to `.env` and set `POSTGRES_PASSWORD` to a long random string of letters and
   numbers.
2. `docker compose up -d --build`, then open http://localhost:3000.

It starts again by itself with Docker. To update: `git pull && docker compose up -d --build`.

## From your phone, at home
Set `APP_BIND=0.0.0.0` in `.env` and run `docker compose up -d`. On the same network, open
`http://<this computer's address>:3000`. Find the address with `ipconfig` or `ip addr`.

Everyone on that network can then use the app unless you add an account.

## Accounts
Add one before the app can be reached from the internet. Until there is one, there is no login.

```
docker compose exec -T app recipe-manager account add NAME --admin
```

Type a password of at least 8 characters and press Enter. It shows on screen as you type. Leave out
`--admin` for somebody who can see everything but only change what they add themselves.

- Adding a name again gives it a new password and role, and logs it out everywhere.
- `account list` shows them all, and `account remove NAME` removes one. What it added stays.
- Removing the last account turns the login off again.

## On a server, with HTTPS
HTTPS also makes installing the app, and keeping the screen on while cooking, work on phones.

1. Add an account, and leave `APP_BIND=127.0.0.1` so that only the proxy can reach the app.
2. Point your (sub)domain at the server.
3. Put a proxy in front. With [Caddy](https://caddyserver.com), which gets certificates itself, the
   whole `Caddyfile` is:

   ```
   recipes.example.com {
       reverse_proxy 127.0.0.1:3000
   }
   ```

   Another proxy has to send `X-Forwarded-Proto: https` and allow uploads of 40 MB.

To move existing recipes there, copy a backup into `data/backups` on the server and restore it.

## Deploying by itself
recipes.lucahaverty.com runs what is on `main`. After a merge, the `check` workflow tests it and
publishes `ghcr.io/lucahaverty/recipes:latest`. The server looks for a new one every two minutes and
runs it. It does not build anything itself, as it has only 1 GB of memory.

These are only on the server:

- `~/recipes`: the app and its `data/`. It has to stay on `main` without local changes.
- `~/recipes/docker-compose.override.yml`: uses the published image, with memory limits.
- `/usr/local/bin/recipes-deploy`, run by `recipes-deploy.timer`. To see what it did:
  `journalctl -u recipes-deploy`. To pause it: `sudo systemctl stop recipes-deploy.timer`.
- `/etc/nginx/conf.d/recipes.conf`: the proxy. Certbot gets and renews the certificate.

## Backups
The app makes `data/backups/recipes-<date>.zip` once a day, with the database and all photos, and
keeps the last 14. Settings shows when the last one was made and has a download button. They are on
the same disk as the app, so download one now and then and keep it somewhere else.

To go back to one:

```
scripts/restore                          # list them
scripts/restore recipes-2026-03-01.zip
```

This replaces everything entered since. What was there is first saved as
`data/backups/before-restore-<time>.sql`. An error changes nothing.
