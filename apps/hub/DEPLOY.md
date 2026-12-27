# Jemphub VPS Deployment

**Aktualisieren:** `VPS_HOST=187.124.190.130 ./deploy/publish.sh` baut den Hub (inkl. Schriften aus `packages/fonts`) und lädt `dist/` nach `/var/www/jemphub`. Die Anleitung unten beschreibt die Ersteinrichtung.

Die Website besteht aus fertigen Seiten in `dist/` (Aufbau und Befehle: [README.md](README.md)). Immer den ganzen Ordner `dist/` hochladen, am einfachsten mit `deploy/publish.sh`.

## Target setup

- `jemphub.com` and `www.jemphub.com` serve this hub page
- `stemplayer.jemphub.com` points to your StemPlayer app
- `earjemp.jemphub.com` points to your EarJemp app
- `notejemp.jemphub.com` serves the NoteJemp app from `/var/www/notejemp`

## 1. DNS records

Create these DNS records at your domain provider:

- `@` -> `A` -> `YOUR_VPS_IP`
- `www` -> `A` -> `YOUR_VPS_IP`
- `stemplayer` -> `A` -> `YOUR_VPS_IP`
- `earjemp` -> `A` -> `YOUR_VPS_IP`
- `notejemp` -> `A` -> `YOUR_VPS_IP`

## 2. Upload the website

```bash
VPS_HOST=YOUR_VPS_IP ./deploy/publish.sh
```

## 3. Install Nginx

Ubuntu/Debian:

```bash
sudo apt update
sudo apt install -y nginx
```

## 4. Install the Nginx config

A ready-to-adapt config is provided in `deploy/nginx/jemphub.conf`.

Copy it to the VPS:

```bash
scp deploy/nginx/jemphub.conf user@YOUR_VPS_IP:/tmp/
```

Then on the VPS:

```bash
sudo cp /tmp/jemphub.conf /etc/nginx/sites-available/jemphub.conf
sudo ln -s /etc/nginx/sites-available/jemphub.conf /etc/nginx/sites-enabled/jemphub.conf
sudo nginx -t
sudo systemctl reload nginx
```

If there is still an old default config serving EarJemp on the root domain, disable it first:

```bash
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx
```

## 5. Enable HTTPS

Install Certbot:

```bash
sudo apt install -y certbot python3-certbot-nginx
```

Request certificates (including NoteJemp after its DNS record resolves):

```bash
sudo certbot --nginx -d jemphub.com -d www.jemphub.com -d stemplayer.jemphub.com -d earjemp.jemphub.com -d notejemp.jemphub.com
```

## 6. StemPlayer routing

The supplied Nginx config assumes StemPlayer runs locally on port `3001`:

```text
http://127.0.0.1:3001
```

If your StemPlayer app runs on another port, change `proxy_pass` in the config.

The supplied Nginx config serves NoteJemp's static build from `/var/www/notejemp`.
After adding the `notejemp` DNS record, install or update the Nginx config and request its HTTPS certificate.

## 7. Projektlinks

Alle Projekte und Adressen stehen in `src/daten/projekte.json`. Der Build bricht ab, wenn ein aktives Projekt keine Adresse hat.

## 8. Webserver-Regeln der Website

`deploy/nginx/jemphub.conf` liefert für unbekannte Adressen ein echtes 404 und für `/blog/<slug>/` die Artikelseite.
Der automatische Deploy ändert nginx **nicht**. Mit der bisherigen Regel (alles Unbekannte → Startseite) funktioniert die Website auch, dann leitet die Startseite selbst weiter. Beim Umstellen nur den Block für `jemphub.com` anpassen, die HTTPS-Zeilen von certbot behalten.
