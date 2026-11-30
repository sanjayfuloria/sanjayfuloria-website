# Research Excellence Arena: deploying on sanjayfuloria.tech

The app lives at `https://www.sanjayfuloria.tech/research-excellence/`. It is one static page plus a small leaderboard service. No new subdomain or DNS record is needed.

The games work on their own. Without the service, each person's score is kept on their own phone. With the service running, everyone shares one live leaderboard, the polls show room results, and the design sprint wall fills up on the presenter screen.

## 1. Get the files onto the VPS

SSH into the VPS and go to the folder that holds the live website (the one with the site's `index.html`).

```bash
ssh root@YOUR_VPS_IP
grep -rl "projects-grid" /var/www --include=index.html   # finds the live site folder
cd /var/www/YOUR_SITE
sudo cp index.html index.html.bak-$(date +%F)
```

If that folder is a git clone of `sanjayfuloria-website`, run `sudo git pull`. If it is not, copy two things from GitHub: the `research-excellence` folder and the updated `index.html`.

Check that https://www.sanjayfuloria.tech/research-excellence/ opens and the new card shows in Projects.

## 2. Start the leaderboard service (one time)

Check Node is installed: `node --version` should print v16 or later. If not: `sudo apt install -y nodejs`.

```bash
sudo cp research-excellence/server/research-arena.service /etc/systemd/system/
sudo nano /etc/systemd/system/research-arena.service
```

In the editor, set `RESET_PIN` to a PIN of your choice, and correct the path to `server.js` if your site is not in `/var/www/sanjayfuloria-website`. Save, then:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now research-arena
curl -s http://127.0.0.1:8787/state     # should print {"players":[] ...
```

## 3. Connect it through Nginx (one time)

Open the Nginx site file for www.sanjayfuloria.tech and paste the two blocks from `research-excellence/server/nginx-snippet.conf` inside its `server { }` block (the HTTPS one, if there are two).

```bash
sudo nano /etc/nginx/sites-available/sanjayfuloria.tech
sudo nginx -t && sudo systemctl reload nginx
curl -s https://www.sanjayfuloria.tech/research-excellence/api/state
```

The green dot in the app's top bar means a phone is connected to the live leaderboard. Red means offline mode.

## Running the session

- Project `https://www.sanjayfuloria.tech/research-excellence/#presenter` on the big screen. It shows a QR code, the top ten, school standings, poll results and the sprint wall, refreshing every 3 seconds.
- Before the session, open Facilitator controls at the bottom of the presenter screen, type your PIN and reset the room to clear test scores.
- After the session, use Download results CSV for the full record of scores, polls and sprint canvases.
- Only the first attempt at each game counts. Replays are practice.

## Points

| Game | Max |
|---|---|
| Lightning Quiz (15 questions, speed bonus) | 975 |
| Guess the Number (6 figures) | 990 |
| Match Masters (14 pairs) | 980 |
| Put It in Order (4 puzzles) | 960 |
| Red Flag or Green Light (16 cards) | 960 |
| Room Pulse (3 polls) | 300 |
| Design Sprint | 400 |
| **Total** | **5,565** |
