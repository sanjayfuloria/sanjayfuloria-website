# Engage Lab: deploying on sanjayfuloria.tech

The app lives at `https://www.sanjayfuloria.tech/virtual-classrooms/`. It is one static page plus a small live-room service. It follows the same setup as the Research Excellence Arena, so no new subdomain or DNS record is needed.

The games work on their own. Without the service, each person's score is kept on their own phone. With the service running, everyone shares one live leaderboard, and the word wall, polls and class design wall fill up on the presenter screen.

## 1. Get the files onto the VPS (2 minutes)

```bash
ssh root@YOUR_VPS_IP
cd /var/www/sanjayfuloria-website      # the folder you used for research-excellence
sudo cp index.html index.html.bak-$(date +%F)
sudo git pull
```

Check that https://www.sanjayfuloria.tech/virtual-classrooms/ opens and the Engage Lab card shows in Projects.

## 2. Start the live-room service (one time)

```bash
sudo cp virtual-classrooms/server/engage-lab.service /etc/systemd/system/
sudo nano /etc/systemd/system/engage-lab.service
```

Set `RESET_PIN` to a PIN of your choice. Correct the path to `server.js` if your site is not in `/var/www/sanjayfuloria-website`. Save, then:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now engage-lab
curl -s http://127.0.0.1:8788/state     # should print {"players":[] ...
```

## 3. Connect it through Nginx (one time)

Open the Nginx site file and paste the two blocks from `virtual-classrooms/server/nginx-snippet.conf` inside the `server { }` block, next to the research-excellence blocks.

```bash
sudo nano /etc/nginx/sites-available/sanjayfuloria.tech
sudo nginx -t && sudo systemctl reload nginx
curl -s https://www.sanjayfuloria.tech/virtual-classrooms/api/state
```

The green dot in the app's top bar means a phone is connected to the live room. Red means offline mode.

## Running the session

- Show the QR code (`virtual-classrooms/qr.png`) or project `https://www.sanjayfuloria.tech/virtual-classrooms/#presenter` on the shared screen. The presenter screen shows the QR code, the top ten, institution standings, the chat waterfall word wall, poll results and the class design wall. It refreshes every 3 seconds.
- In a Zoom, Meet or Teams class, also paste the link in the chat. Participants on laptops can click it.
- Before the session, open Instructor controls at the bottom of the presenter screen, type your PIN and reset the room to clear test entries.
- After the session, use Download results CSV for every score, word, poll answer and class plan.
- Only the first attempt at each game counts. Replays are practice.

## Suggested flow in the 90-minute session

| When | Activity | Deck slide |
|---|---|---|
| Warm-up | Chat Waterfall | 4 |
| After section 1 | Engagement Lens and ICAP Ladder | 7, 10 |
| After section 2 | Match Masters and Tool Choice | 6, 8, 9, 12 to 17, 22 |
| After section 3 | Rescue the Class | 20, 21, 23 |
| Hands-on block | Build a 60-Minute Class | 18, 27 |
| Wrap-up | Lightning Quiz, Room Pulse, Leaderboard | All |

## Points

| Activity | Max |
|---|---|
| Chat Waterfall | 100 |
| Lightning Quiz (12 questions, speed bonus) | 780 |
| Engagement Lens (9 cards) | 540 |
| ICAP Ladder (12 cards) | 720 |
| Match Masters (12 pairs) | 720 |
| Tool Choice (15 cards) | 600 |
| Rescue the Class (7 moments) | 700 |
| Build a 60-Minute Class | 600 |
| Room Pulse (3 polls) | 300 |
| **Total** | **5,060** |
