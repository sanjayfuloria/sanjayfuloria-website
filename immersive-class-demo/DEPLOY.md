# Immersive class demo: deploying on sanjayfuloria.tech

Static pages at `https://www.sanjayfuloria.tech/immersive-class-demo/`, plus a small Node service on port 8790 for the live 3D class.
The live `index.html` has edits that are not in this repository, so add the card in place and do not overwrite it.

Paste into the hPanel VPS Web Console. It is safe to run again, and it is also how to update:

```bash
cd /var/www/sanjayfuloria.tech && git fetch origin && git checkout origin/main -- immersive-class-demo && bash immersive-class-demo/server/install.sh
```

For a change to the pages only (such as `demo.html`, the class that plays by itself), leave out the last `&& bash …` part.

The first run asks for a presenter key. To change it later, run `bash immersive-class-demo/server/install.sh --new-key`.
To add the card to the home page: `python3 immersive-class-demo/add-card.py`.

The faculty poll (`faculty.html`) uses the same service and the same presenter key. Its answers are in `/var/lib/immersive-live-class/faculty-poll.json`, outside the website folder.

To go back to the version before the poll:
`git checkout 63aa35e -- immersive-class-demo && bash immersive-class-demo/server/install.sh`

To switch the live class off, run `systemctl disable --now immersive-live-class`. The rest of the demo keeps working.
