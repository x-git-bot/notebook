# Handoff (updated 22 Dec 2026, after session 3)

## For the next assistant (user: "Read HANDOFF.md")
- notebook-full.zip is the whole project with ALL work from sessions 1-3. Always start from the newest one.
- Do the user's new items, then ADD every file you change to "Files to upload" below (never remove entries;
  the user has not uploaded to GitHub yet and will upload once, at the end).
- Before tokens run out, give: (1) notebook-full.zip (whole project + this file updated),
  (2) upload-only.zip (every file in the list below, same paths), and repeat the list in the reply.
- Bump CACHE in sw.js when app files change (now v47). Keep token use low.
- If there are no new items and the user says the work is finished: give the final upload-only.zip,
  the file list and the "By hand" steps.

## Session 1
1. Edit and Admin ask for the admin password (unlock lasts 10 minutes).
2. Multiple users: Vercel env USERS="name:pass,name2:pass2" (+ old USER_PASSWORD), separate progress/points.
3. Edit / sync / theme / Admin buttons only on the front page.
4. Removed "Offline ready" and "Admin panel" text.
5. Home transition animation and haptics.
6. Fixed: after Lock, reload signed in again; rb.css missing from APK copy list.

## Session 2 (streak page + league, from 2 notebook photos and a video)
- Streak counts TASKS per day, not hours. User taps "Task done" / "Undo"; Edit on the heatmap changes past days.
- Minimum tasks per day (default 3), editable; past days keep their old minimum.
- Pause mode (paused days don't break the streak or lower consistency).
- Weekly and monthly consistency %. GitHub-style heatmap. Study graph and study timer removed from streak page.
- League: swipe carousel with growing centre badge, colour change and coloured titles. Points tab unchanged.
- Data: studyLog.tasks, .taskHist, .pauses (old hour data is kept but no longer used). No server change.

## Session 3 (subject page + PDF, from 2 notebook photos)
- Removed the "Backup subject" button (full backup in Admin is unchanged).
- Topics are cards in 2 columns (1 column while editing on a phone). Sub topics have a round green/red
  complete button. Progress bar per topic. All complete = flaming topic name.
- Edit, grip and add buttons show only in Edit mode.
- + Add PDF: "Upload from phone" or "Google Drive link" (opens in Drive, nothing downloaded or stored).
- APK only: an uploaded PDF is saved once in Documents/Job Insights and opened in the phone's PDF viewer;
  if the saved copy exists it is not downloaded again (needs @capacitor-community/file-opener 6.0.1).
  Website/PWA keeps the in-app viewer for uploaded PDFs.
- Tested: page in a browser with a fake database. NOT tested: APK build, opening PDF/Drive on a real phone.
- Not done: automatic upload into the user's Google Drive (needs a Google OAuth client ID).

## Session 4 (3 notebook photos)
- Weekly tab removed; "Spaced rep" tab added in Progress (graph, cycles, topics). Old weekly topic data kept, not shown.
- Deadlines rows show paid/pending, application deadline, exam date (new field). Mark pending only in Edit.
- Shelf: category cards with changeable picture; items have picture, status pill (tap to cycle), date, collapsible note.
- Picture prompt (shelf AND subjects) now asks for no text in the image.
- Routine editor: "Copy AI prompt" (HTML/CSS/JS).
- Only syntax checked (node --check). NOT run in a browser or phone. Shelf pictures are not in the Admin backup.

## Session 5 (final)
- New Habits tab (js/habits.js): yes/no, quantity, time, other; daily/weekdays/X a week/every N days; floor and target; streak, 30-day graph.
- Learners (USERS) now get Routine, Deadlines, Shelf, Habits with their own data; admin's routine, deadlines and shelf are shown to them (server: getShared).
- Not shared: files attached to admin deadlines, admin habits. APK already runs without a browser app.
- Not tested on real server or phone.

## Assumptions to confirm with the user
- A "task" is counted by hand (not taken automatically from Weekly/Routine/Deadlines).
- "Color in each title" read as each league name in its own colour.

## Tested
Session 2: browser test with a fake database: add tasks, edit a past day, pause/resume, league screen.
NOT tested: real Vercel/Upstash, real phone (swipe, vibration), APK build, offline unlock.

## Possible next items (not requested)
- Weekly table Edit and Deadlines add are not password protected.

## Files to upload to GitHub (same paths)
android-app/apk.yml.txt
android-app/package.json
HANDOFF.md
api/notes.js
index.html
js/actions.js
js/core.js
js/extras.js
js/files.js
js/habits.js
js/admin.js
js/planner.js
js/progress.js
js/strategy.js
js/study.js
js/tools.js
rb.css
sw.js

## By hand (once, at the end)
- Vercel > Settings > Environment Variables: add USERS, then Redeploy.
- .github/workflows/apk.yml: make the changes shown in android-app/apk.yml.txt
  (add ../rb.css to the cp line, and add the "Allow vibration" step before the icon step).

## Session 6 (30 Dec 2026)
- Removed Routine, Habits, Shelf tabs (saved server data untouched). Added Exam tab (js/exam.js): timed exam, negative marking, weekly mix, wrong bank 1/3/7/21, result tags/report, question check. CACHE v48.

## Session 4 (30 Dec)
DONE (not tested in browser/APK): no edit/admin password; no haptics; home: streak/points hidden, subject cards = name + bar; icon Edit/Admin; topic "Take exam" scrolls into view; subject PDF = Drive link only; deadlines: after apply date, exam countdown in red. sw v48.
Also done (session 4b): exam tab redesign with pickers and wrong bank, KaTeX in exam, study mistakes in wrong bank, MCQ shuffle and title, Drive-only deadline PDFs, spaced/streak/league screens closed. sw v49.
Open: dead streak/league code not deleted; "tick button for slides" needs the user to say which screen; nothing tested on a phone.
## Files to upload (add to earlier list)
js/exam.js js/planner.js rb.css

## Session 4c: faster (exam loads in parallel from saved copy, offline prefetch max every 10 min, non-blocking fonts, short animations), points writes stopped. sw v50. Changed also: index.html.

## Session 4d: green/red tick on PDF rows under a topic (f.done). sw v51. All requested items done.

## Session 6: redesign from "Job Insights redesign.pdf" (30 Dec 2026). Cache now v52.
Done: empty tick for unfinished sub topics; "Continue" card on Home; original Pata icon (old Pikachu removed); reduced motion.
Changed: js/core.js, rb.css, duo.css, sw.js, icons/*, android-app/assets/logo.png. Only syntax checked.
Remaining, in this order (PDF page):
1. DONE (cache v53): Practise button, Check, feedback sheet, lesson complete (js/nd.js ndPractice). Notes saved as old HTML do not get it.
2. DONE (cache v54): exam steppers + presets, one question per screen, flags, question map, history bars. Not done: score ring on result, topic picker restyle.
3. DONE (cache v55): deadline countdown badges, three payment buttons.
4. DONE (cache v56): skeleton loading, mascot empty state, "Keep it" on delete, offline chip, desktop next-deadline card. Dark mode new screens not visually checked. No wrong-bank card in desktop panel.
5. DONE (cache v57): bottom sheets on phones, topic card progress/gold. Admin already had numbered steps; editor unchanged. Next: fix what the user finds after deploying.
Parked ideas (p23-24): only if the user asks.
