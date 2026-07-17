# Anniversary Website (Next.js)

## 1. Add your photos
Drop your images into `public/photos/` using these exact filenames:

- `story-1.jpg`, `story-2.jpg`, `story-3.jpg`, `story-4.jpg` — for the "Our Story" timeline
- `memory-1.jpg`, `memory-2.jpg`, ... — for the "A Year in Pictures" heart gallery (add entries to the `MEMORIES` array in `app/page.js` to match)

Empty slots just show a soft placeholder — nothing breaks if you don't fill them all in.

## 2. Personalize the text
Open `app/page.js` and search for `EDIT ME` (near the top of the file) to update:

- Your names
- The four "Our Story" timeline entries
- The love letter text
- The "Reasons I Love You" flip cards
- The quiz questions, answer options, and correct answers

## 3. The countdown, year number, and yearly archive
The header ("Happy N Year(s), My Love") and the countdown are fully automatic — you set `START_YEAR` once (the year you started dating) near the top of `app/page.js`, and every year going forward:

- Your anniversary is always **August 1**.
- On Aug 1 itself, the countdown is replaced with a "today's the day!" banner.
- Starting **Aug 2**, the header bumps to the next year number and the countdown resets toward next year's Aug 1 — automatically, no code changes needed.

There's also a small navbar at the top of the page. Once a year wraps, add a short recap to the `ARCHIVE` array in `app/page.js` (there's a commented example showing the format) **before** you overwrite `STORY`, `MEMORIES`, `LETTER_TEXT`, etc. for the new year. A "Year N" button will then appear in the navbar so past years stay visible as memories instead of getting overwritten.

## 4. Run it locally
```bash
npm install
npm run dev
```
Then open http://localhost:3000.

## 5. Deploy to Vercel
Easiest path — no GitHub needed:
```bash
npm install -g vercel
vercel
```
Follow the prompts (log in, confirm the project settings) and it'll give you a live URL. Run `vercel --prod` to publish it to your permanent production URL.

Alternatively: push this folder to a GitHub repo, then go to vercel.com → "Add New Project" → import the repo. Vercel auto-detects Next.js, so you can leave all build settings as default.
