# Immersive class demo: deploying on sanjayfuloria.tech

Static files only, at `https://www.sanjayfuloria.tech/immersive-class-demo/`. No service, Nginx change or DNS record.
The live `index.html` has edits that are not in this repository, so add the card in place and do not overwrite it.

Paste into the hPanel VPS browser terminal:

```bash
cd /var/www/sanjayfuloria.tech && git fetch origin && git checkout origin/main -- immersive-class-demo && cp index.html index.html.bak-$(date +%F-%H%M) && python3 immersive-class-demo/add-card.py
```

It is safe to run again, and it is also how to update to a newer version.
