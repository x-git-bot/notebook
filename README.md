# Job Insights
Subjects > Topics > Sub topics. Each sub topic is a page of notes + MCQs. Password protected, installable PWA, works offline.
Stack: static files + `/api/notes.js` (Vercel function) + Upstash Redis.

## Add a note (about 3 taps)
1. Home > **Copy AI prompt** (MCQs, Anything…, or Exact copy).
2. In Gemini paste the prompt, attach your photo or PDF, send. Gemini answers with JSON.
3. Copy Gemini's reply, then open **Admin** (top right) > **Add notes**, paste it and press Preview. The app files it under the right Subject > Topic, creating them if needed.

Pages are stored as data and drawn by one shared engine (`js/nd.js`), so design changes update every note. Old HTML pages still work.
Several chapters in one reply (a JSON list) are filed in one go.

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
