# FDP Dashboard live companion: deploying on sanjayfuloria.tech

The app lives at `https://www.sanjayfuloria.tech/fdp-dashboard/`. It is three static
files plus a small live-room service, the same setup as Engage Lab
(virtual-classrooms). No new subdomain or DNS record is needed.

- Participants: https://www.sanjayfuloria.tech/fdp-dashboard/
- Presenter screen: https://www.sanjayfuloria.tech/fdp-dashboard/presenter.html

The activities work on their own. Without the service, each person's answers are
kept on their own phone. With it, polls, walls, the group gallery, the quiz
leaderboard and the 15-minute timer are shared live.

Paste each block into the hPanel VPS browser terminal.

## 1. Get the files and the Projects card onto the VPS

The live folder has local edits, so `git pull` fails. This fetches only the new
folder and adds the card to the live `index.html` in place (with a backup first):

```bash
cd /var/www/sanjayfuloria.tech
git fetch origin
git checkout origin/main -- fdp-dashboard
cp index.html index.html.bak-$(date +%F-%H%M)
grep -q '/fdp-dashboard/' index.html && echo "card already there" || python3 - <<'PY'
s = open('index.html').read()
card = open('fdp-dashboard/server/project-card.html').read()
a = '<div class="projects-grid">'
i = s.index(a) + len(a)
open('index.html', 'w').write(s[:i] + '\n' + card.rstrip('\n') + s[i:])
print('card added')
PY
```

Check that https://www.sanjayfuloria.tech/fdp-dashboard/ opens (it shows
"Offline mode" until step 3) and the card shows first under Projects.

## 2. Start the live-room service (one time)

Replace `YOUR-KEY` with a presenter key of your choice:

```bash
cp fdp-dashboard/server/fdp-dashboard.service /etc/systemd/system/
sed -i 's/PRESENTER_KEY=change-me/PRESENTER_KEY=YOUR-KEY/' /etc/systemd/system/fdp-dashboard.service
systemctl daemon-reload
systemctl enable --now fdp-dashboard
curl -s http://127.0.0.1:8789/state; echo     # should print {"now":"" ...
```

## 3. Connect it through Nginx (one time)

Open the Nginx site file and paste the two blocks from
`fdp-dashboard/server/nginx-snippet.conf` inside the `server { }` block, next to
the virtual-classrooms blocks:

```bash
cat fdp-dashboard/server/nginx-snippet.conf
nano /etc/nginx/sites-enabled/sanjayfuloria.tech   # the file nginx actually reads on this VPS
nginx -t && systemctl reload nginx
curl -s https://www.sanjayfuloria.tech/fdp-dashboard/api/state; echo
```

The green dot and "N joined" in the app's top bar mean a phone is connected.
"Offline mode" in amber means it is not.

## Running the session

1. Open the presenter screen, enter your key, and show its Join screen on slide 3
   (QR code, link, number joined, states). Paste the link in the Meet chat too.
2. On each slide with an amber GO TO APP badge, pick that code on the presenter
   screen and press "Send participants here". Every phone shows a yellow bar
   with a Go button.
3. At the group activity, press "Start 15 min". Every phone shows the countdown.
   Open 5A afterwards to show the gallery and pick 2-3 groups.
4. Points leaderboard: pick "Points leaderboard" (the star) on the presenter
   screen at any time, and press "Send participants here" to open it on every
   phone. Each phone also shows its own points and rank in the top bar and the
   Points tab. Points are worked out on the server from the answers it holds.
5. Before the real session, press "Reset all data" (type RESET) to clear tests.

## Updating to a newer version

```bash
cd /var/www/sanjayfuloria.tech
git fetch origin
git checkout origin/main -- fdp-dashboard
systemctl restart fdp-dashboard
```

Responses already collected are kept (they live in /var/lib/fdp-dashboard).

## Useful commands

```bash
systemctl status fdp-dashboard
journalctl -u fdp-dashboard -n 50
systemctl restart fdp-dashboard     # after updating server.js
```
