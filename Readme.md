# 📱 WhatsApp Issue Tracker Bot

Logs every WhatsApp group message starting with `#issue` into a formatted Excel sheet — running 24/7 with no browser window needed.

---

## 📁 Project Structure

```
whatsapp-issue-tracker/
│
├── bot.js               ← Main bot (run this)
├── list-groups.js       ← Helper to find your group's JID
├── package.json         ← Dependencies
├── issues_tracker.xlsx  ← Auto-created on first run
└── auth_session/        ← Auto-created — stores your WA login session
```

---

## ⚙️ Prerequisites

| Requirement | Version  | Install                              |
|-------------|----------|--------------------------------------|
| Node.js     | ≥ 18     | https://nodejs.org                   |
| npm         | ≥ 8      | Comes with Node.js                   |
| PM2 (optional, for 24/7) | any | `npm install -g pm2`       |

---

## 🚀 Setup (One-Time)

### Step 1 — Install dependencies
```bash
cd whatsapp-issue-tracker
npm install
```

### Step 2 — Start the bot & scan QR
```bash
node bot.js
```
A QR code will appear in your terminal. Open WhatsApp on your phone:
> **Settings → Linked Devices → Link a Device** → Scan the QR code

✅ After scanning, the bot connects and you **never need to scan again** (session is saved in `auth_session/`)

### Step 3 — Find your target group's JID (optional but recommended)
In a **new terminal** (keep bot.js running), run:
```bash
node list-groups.js
```
This prints all your WhatsApp groups with their JIDs. Copy the JID of your target group.

### Step 4 — Set target group (optional)
Open `bot.js` and set `TARGET_GROUP_JID`:
```js
TARGET_GROUP_JID: "120363XXXXXXXXXX@g.us",   // ← paste your group JID here
```
Leave empty `""` to monitor ALL groups you're in.

### Step 5 — Restart the bot
```bash
# Stop with Ctrl+C, then:
node bot.js
```

---

## 🔄 Running 24/7 (No Browser, No Terminal Open)

Use **PM2** to keep the bot alive in the background:

```bash
# Install PM2 globally (one-time)
npm install -g pm2

# Start bot in background
npm run start:pm2

# Auto-start on server reboot
pm2 startup
pm2 save

# View live logs
npm run logs:pm2

# Stop the bot
npm run stop:pm2
```

---

## 💬 How to Use in the WhatsApp Group

Any group member sends a message **starting with `#issue`**:

```
#issue Login page throwing 500 error on production server

#issue Payment gateway timeout for UPI transactions — happening since 2pm

#issue Database connection pool exhausted on Server 2
```

The bot instantly appends a new row to `issues_tracker.xlsx`:

| S.No | Date       | Time     | Reported By | Group    | Issue                         | Status | Resolved On | Remarks |
|------|------------|----------|-------------|----------|-------------------------------|--------|-------------|---------|
| 1    | 15/01/2025 | 10:32 AM | Rahul Sharma| Dev Team | #issue Login page 500 error...| Open   |             |         |

---

## 📊 Excel File Details

The bot writes to **two sheets**:

- **Issues Log** — every issue row with date, time, reporter, group, message, status
- **Dashboard** — live counts of Open / In-Progress / Resolved issues (auto-calculated formulas)

### Updating issue status manually
Open `issues_tracker.xlsx`, find the row, and update:
- **Status** column: `Open` / `In Progress` / `Resolved`
- **Resolved On**: date it was fixed
- **Remarks**: any notes

---

## 🔧 Configuration Options (in bot.js)

```js
const CONFIG = {
  TARGET_GROUP_JID: "",         // "" = all groups, or paste group JID
  EXCEL_FILE: "./issues_tracker.xlsx",
  SESSION_DIR: "./auth_session",
  TRIGGER_PREFIX: "#issue",     // change trigger word here
  RECONNECT_DELAY_MS: 5000,     // reconnect wait time in ms
};
```

---

## 🌐 Free Hosting Options (to run 24/7 without your PC)

| Platform          | Free Tier                        | Notes                              |
|-------------------|----------------------------------|------------------------------------|
| **Oracle Cloud**  | 2 AMD VMs always-free            | Best option — no time limit        |
| **Railway**       | $5 free credits/month            | Easy deploys, may sleep            |
| **Render**        | 750 hrs/month free               | Free tier spins down after inactivity |
| **Your own PC/server** | Free if always on           | Simplest if you have a spare machine |

### Deploy on Oracle Cloud (recommended free option):
1. Sign up at cloud.oracle.com (free tier, needs credit card for verification only)
2. Create a free VM (Ubuntu 22.04)
3. SSH into the VM and install Node.js 18
4. Upload your project files via `scp` or clone from GitHub
5. Run `npm install` and `node bot.js` once to scan QR (use SSH session)
6. Use PM2 to keep it alive: `pm2 start bot.js && pm2 startup && pm2 save`

---

## ⚠️ Important Notes

- **Session security**: The `auth_session/` folder contains your WhatsApp login. Keep it private — never commit to git. Add it to `.gitignore`.
- **WhatsApp ToS**: Baileys uses the unofficial WhatsApp Web protocol. Personal bots are very rarely banned, especially low-traffic ones. This bot is read-only (it only listens, not spamming messages).
- **Excel file**: Make sure to close the Excel file before the bot tries to write. If it's open in Excel, the write will fail. Use Google Sheets integration for truly concurrent access (ask for v2 instructions).
- **Phone number**: Your personal number stays connected. The bot acts as a "Linked Device" — like WhatsApp Web on your laptop.

---

## 🆘 Troubleshooting

| Problem | Fix |
|---------|-----|
| QR code expires | Restart `node bot.js` — a new QR is generated |
| "File locked" error on Excel | Close the Excel file, bot will retry |
| Bot disconnected | PM2 auto-restarts it; or restart manually |
| `auth_session` corrupted | Delete the folder and re-scan QR |
| Don't see group in list-groups | Make sure the bot is connected first |

---

## 🔮 Possible Upgrades (v2 Ideas)

- **Auto-reply** to confirm issue was logged (uncomment the section in bot.js)
- **Google Sheets** integration instead of Excel (truly real-time, multi-user)
- **Status update via WhatsApp** — send `#resolve 3` to mark issue #3 as resolved
- **Daily digest** — bot sends a summary of open issues every morning
- **Web dashboard** — simple Express.js page showing live issue table