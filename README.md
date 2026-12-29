# Happy New Year Babe ❤️

## ⏰ Do this in order (midnight is close!)
1. Run it on your computer (10 min)
2. Add your photos, videos, music and letter
3. Publish it online (20–30 min, plus upload time)
4. Test on an iPhone, then write the NFC card

Try to finish by **30 December** so you have a spare day.

---

## 1. Run it on your computer
1. Install **Node.js (LTS)** from https://nodejs.org and **VS Code** from https://code.visualstudio.com
2. Unzip the project. In VS Code: **File → Open Folder** → choose `happy-new-year-babe`
3. Open the terminal: **Terminal → New Terminal**
4. Type these one at a time:

```
npm install
npm run set-password
npm run preview
```

5. Open http://localhost:3000

`npm run preview` skips the countdown so you can see the whole site (it still asks for the password).
It works only on your own computer. `npm start` shows what she will see.
Stop the server with **Ctrl + C**.

> Windows says "running scripts is disabled"? Click the **˅** next to the terminal's **+** button and choose **Command Prompt**.

## 2. Make it yours

| What | Put it in | Notes |
|---|---|---|
| Photos | `media/photos/` | `.jpg` `.png` `.webp`. **Not** `.HEIC` (export as JPG). About 2000 px wide is plenty. |
| Videos | `media/videos/` | `.mp4` (H.264). iPhone `.mov` files need converting, free with https://handbrake.fr (preset "Fast 1080p30"). |
| Music | `media/music/` | Your `.mp3`, then set `musicFile` in `config.js` to its exact name. |
| Letter, title, order, captions, volume, snow | `config.js` | Everything is explained inside the file. |

- With `photos: []` every photo in the folder is shown, sorted by name. Name them `01.jpg`, `02.jpg`… to choose the order.
- The placeholders disappear from the slideshow and videos as soon as you add your own.
- File names are **case-sensitive** online: `Us.JPG` and `us.jpg` are different.
- Save, then refresh the browser. No restart needed.
- Keep videos short and under 50 MB each so they load quickly on her phone.

**Change the password:** run `npm run set-password` again, restart, and update the two values on your host.

## 3. Publish it online (GitHub + Render)
This needs a server (for the password and the server-side clock), so static hosts like GitHub Pages will not work.

**A. Upload to a PRIVATE repository**
1. Create an account at https://github.com and install **GitHub Desktop** (https://desktop.github.com)
2. GitHub Desktop: **File → Add local repository** → choose the folder → **create a repository**
3. **Publish repository** and keep **"Keep this code private" ticked** ← important: your photos and letter are in it

`.env` (your password data) is deliberately left out of the upload. GitHub rejects files over 100 MB.

**B. Create the website**
1. Sign up at https://render.com with GitHub
2. **New → Web Service** → choose your repository
3. Name: something hard to guess (it becomes the address), e.g. `our-little-paper-4827`
4. Build Command: `npm install` · Start Command: `npm start`
5. Instance type: see the warning below
6. Under **Environment Variables** add:
   - `APP_PASSWORD_HASH` = the value printed by `npm run set-password` (also in your `.env` file)
   - `SESSION_SECRET` = the value printed with it
   - `NODE_ENV` = `production`
7. **Deploy**. Your address looks like `https://our-little-paper-4827.onrender.com` (HTTPS is automatic)

> ⚠️ **The free plan sleeps** after 15 minutes without visitors, and waking takes about a minute, showing Render's own loading screen.
> That would spoil the NFC moment. Pick the cheapest paid instance (about $7/month) and cancel it later.
> If you cancel or delete the service, the website goes offline.

**Updating later:** change files → GitHub Desktop: **Commit**, then **Push** → Render redeploys by itself (wait until it says *Live*).

**Own domain (optional):** buy one, then Render → your service → **Settings → Custom Domains**, and add the DNS record it shows. Do this *before* writing the NFC card.

## 4. Test it (before she sees it)
1. **Countdown:** open your address on your phone. You should see only the countdown.
2. **Midnight:** in `config.js` set `countdownTarget` to a few minutes from now (Cairo time), commit and push.
   Open the site and watch it turn into the password screen by itself.
3. Try a wrong password, then the right one. Check photos, videos, music and letter on a real iPhone.
4. **Put it back to `"2027-01-01T00:00:00"`**, commit, push, and confirm the countdown is showing again.

Automatic checks on your computer: `npm test` (run it with the real 2027 date in `config.js`).

## 5. Write the NFC card
1. Buy an **NTAG213, 215 or 216** tag or card.
2. Install the free **NFC Tools** app.
3. **Write → Add a record → URL** → paste your `https://…` address → **Write**, and hold the card to the top of the phone.
4. Write **only** that one URL record. The card never holds the password.
5. Test: with the screen on, touch the card to the top of an iPhone and tap the notification.
   iPhone XR/XS and newer do this by themselves; iPhone 7, 8 and X need the NFC reader from Control Center.
   On Android, turn NFC on.

Don't "lock" the card until you are completely sure of the address.

## How it is protected
- The countdown uses the **server's** clock in `Africa/Cairo`. Changing the phone's clock does nothing.
- The password is stored only as a salted scrypt hash and checked on the server.
- Photos, videos, music and letter are sent only after midnight **and** the correct password.
- 8 wrong tries locks guessing for 15 minutes (restarting the service clears it). Use a password that is not easy to guess.
- Search engines are told not to index the site, and the address is not listed anywhere.
- "Remember me" is off. Turn on with `allowRememberMe: true`.

## Good to know
- Phones may block music from starting by itself; a **Start our music** button then appears.
- On iPhone the music may play even with the silent switch on (it starts at 10%).
- The Christmas decorations have no end date; they stay.

## Problems?
| Problem | Fix |
|---|---|
| "No password yet" | `npm run set-password` (online: check the Environment Variables) |
| A photo is missing | Check the extension and exact spelling; read the terminal / Render **Logs** |
| My edit did nothing | There may be a typo in `config.js`; the terminal shows it |
| Video is black or silent | Convert it to H.264 MP4 with HandBrake |

## Folders
```
config.js      ← you edit this
media/         ← your photos, videos, music (private)
public/        design: styles, scripts, fonts
views/         the pages
server/        password, countdown, private files
scripts/       set-password
test/          automatic checks
```
