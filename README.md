# Call Sheet

A tiny call sheet for film shoots. Enter the shoot day, add scenes and cast, and get a clean time-ordered sheet anyone can open on a phone.

**Features:** shoot day form, scenes and cast (add, edit, delete), merged timeline sorted by time, "next up" on shoot day, shareable link (the sheet lives in the URL, so no backend or sign-in), print / save as PDF, saved in the browser, sample data, optional passphrase lock, cinematic hero screen and dark glass UI.

**Run:** open `index.html`, or `npx serve .`. **Test:** `node --test` (Node 18+). **Deploy:** import the repo in Vercel or Netlify; no build step.

**Decisions:** plain HTML/CSS/JS, no dependencies. Logic is in `lib.js` (tested), UI in `index.html`. Share links can be locked with a passphrase (PBKDF2 + AES-GCM in the browser); the sheet lives in the URL fragment, which servers never receive. Shared links are sanitised and read-only. Pages are marked noindex and robots.txt blocks crawlers. Everything user-entered is HTML-escaped.

**Cut:** AI scene-list import, accounts, multiple days. **Next:** PDF export, per-person sheets, cloud sync.

**AI use:** Claude (free plan) wrote the app code (HTML, CSS and JavaScript), the unit tests and several design iterations, based on my prompts and reference images. I chose and added the hero photo myself, tested the app on my phone and in the browser, deployed it to Vercel, and fixed one thing by hand: I changed the placeholder text of the Production field in `index.html`. Then I made timing specified with AM & PM.

**Hero photo:** drop a licensed film-set photo named `hero.jpg` (about 1600px wide, under 400 KB) next to `index.html`; the opening screen uses it automatically. Without it, the hero shows the amber and copper lighting only.
