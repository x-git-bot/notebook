# Job Insights
Subjects > Topics > Sub topics. Each sub topic is a page of notes + MCQs. Password protected, installable PWA, works offline.
Stack: static files + `/api/notes.js` (Vercel function) + Upstash Redis.

## Add MCQs (about 3 taps)
1. Open **Admin** (top right) > **Add MCQs** and choose Subject > Topic > Sub topic (or make new ones).
2. Copy the **MCQs from PDF** prompt, paste it in Gemini with your PDF, send. Gemini answers with JSON (it never picks the subject or topic).
3. Paste Gemini's reply, press Preview, then **Add**.

Notes are not generated any more (use your PDF). In MCQ text: `**bold**`, `<i>italic</i>`, `<u>underline</u>`, `` `inline code` `` and fenced JavaScript blocks (```js ... ```) are drawn with a code viewer (syntax colours + Copy). Old pages that still have notes keep working.

## Environment variables (Vercel)
- `APP_PASSWORD` (required), `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` (required)
- `SESSION_SECRET` (optional, extra secret mixed into login tokens)

## Files
- `index.html` shell, `styles.css`, `js/*.js` app code in load order: merge, core (login, sync), nd (AI notes), tools, strategy, actions, study, planner, files
- `sw.js` offline cache. **Change the version number at the top when you deploy new files.**
- `api/notes.js` the only server code
- `template.html` old manual HTML template (only needed for old-style pages)

## Security notes
- The password is sent once to log in; the device keeps a 60-day token and a salted hash (for offline unlock), never the password.
- 8 wrong passwords from one address locks it for 15 minutes.
- Saving from two devices is merged automatically instead of one overwriting the other.
