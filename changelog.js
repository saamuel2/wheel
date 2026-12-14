// what's new: newest first, one short line each (shown in settings on the phone and desktop)
window.CHANGES = [
  // from 12/13 each line says who it's for and where it came from:
  //   for: 'all' (everyone sees it) or 'sam' (only sam sees it)    from: 'sam' (sam asked), 'friends' (friends' feedback) or 'audit'
  // plain-string lines (older) count as { for: 'sam', from: 'sam' }: friends weren't using the app yet.
  ['12/14', [
    { t: 'moodle and canvas widget: full titles that wrap, the row it would link to (with its date), and no moodle/canvas label; the link pop-up says what you’re linking', for: 'all', from: 'sam' },
    { t: 'every course gets its own photo, matched to its subject', for: 'all', from: 'sam' },
    { t: 'attendance: “graded” instead of “counts toward grade”; the tour’s moodle and canvas stop reworded', for: 'all', from: 'sam' },
    { t: 'setup shows adding the chrome helper as a short animation, under the four steps', for: 'all', from: 'sam' },
    { t: 'canvas quizzes graded in class count as turned in', for: 'all', from: 'audit' },
    { t: 'the chrome helper: brings in moodle and canvas with the sign-ins already in chrome (no keys to paste), every hour while chrome is open. it replaces the moodle step in setup; pasting a moodle key still works without chrome', for: 'all', from: 'sam' },
    { t: 'moodle and canvas now apply themselves: a posted score fills an empty grade, a changed due date moves the row, clear matches link, and assignments posted later are added', for: 'all', from: 'sam' },
    { t: 'canvas items show in the moodle and announcements widgets, marked canvas, on the computer and the phone', for: 'all', from: 'sam' },
    { t: 'settings › appearance › accessibility: text size, higher contrast, focus rings and underlines, and patterns on the completion bars and gpa chart. each is separate and starts from your device’s settings', for: 'all', from: 'sam' },
    { t: 'new front page: tick the sample assignments and both screens fill, plus why the app exists', for: 'all', from: 'sam' },
    { t: 'people can ask for an invite from the front page; requests show in settings › account to invite or dismiss', for: 'sam', from: 'sam' },
    { t: 'syllabus import: repeating assignments with one name get numbered, and two categories sharing a code get their own (tested with chatgpt and gemini on five syllabi)', for: 'all', from: 'sam' },
    { t: 'setup: “add your courses”; a fresh start uses the plain wheel', for: 'all', from: 'sam' },
    { t: 'tour: stops for the moodle and announcements widgets; grades points at its tab', for: 'all', from: 'sam' },
    { t: 'help bubbles explain each animation in settings › appearance', for: 'all', from: 'sam' },
    { t: 'setup: you type your own name, “edit” for the semester dates, and the last exam day marked with an asterisk', for: 'all', from: 'sam' },
    { t: 'setup: edit a course you’ve already added (name, credit hours, weights) right in step 2', for: 'all', from: 'sam' },
    { t: 'setup: moodle in four short steps; finish goes straight to the tour on the dashboard', for: 'all', from: 'sam' },
    { t: 'the ai reads attendance rules more carefully (like 3 free absences, then 20% off each)', for: 'all', from: 'sam' },
    { t: 'start over now clears absolutely everything, on this device too', for: 'all', from: 'sam' },
    { t: 'phone: announcements open on the first tap; a stack shows its count (up to 9+) whichever widget is on top', for: 'all', from: 'sam' },
    { t: 'phone: lighter, faster glass and motion; no gpa working on the grades tab', for: 'all', from: 'sam' },
    { t: 'the logo is now the app icon and favicon; the home page moves as you scroll', for: 'all', from: 'sam' },
    { t: 'demo shows what friends get: no google tasks, notes or hourly moodle checks', for: 'sam', from: 'sam' },
    { t: 'invite email: your new wording, with an optional first name', for: 'sam', from: 'sam' },
    { t: 'setup: your name and semester on one screen, nc state’s dates already in', for: 'all', from: 'sam' },
    { t: 'setup: a small picture of the ai step, shorter steps, and course cards you can fix right there', for: 'all', from: 'sam' },
    { t: 'setup: moodle is the only extra; google calendar and earlier semesters live in settings', for: 'all', from: 'sam' },
    { t: 'one button style everywhere, sign in first on the home page, and a note about what google asks', for: 'all', from: 'sam' },
    { t: 'computer settings in the same order and groups as the phone', for: 'all', from: 'audit' },
    { t: 'phone: swipe from the left edge to go back in settings, pull any sheet down to close it, springier motion and taps you can feel', for: 'all', from: 'sam' },
    { t: 'friends’ what’s new starts at launch', for: 'sam', from: 'sam' },
  ]],
  ['12/13', [
    { t: 'invite email back to your original plain-text wording', for: 'sam', from: 'sam' },
    { t: 'sheet: the course chips are as tall as the sort switch beside them', for: 'all', from: 'sam' },
    { t: 'phone demo: the sheet and attendance buttons no longer sit under the demo bar', for: 'all', from: 'audit' },
    { t: 'phone sheet: the upcoming / to grade / all switch lines up under its highlight', for: 'all', from: 'sam' },
    { t: 'setup: nc state’s spring dates are filled in for you', for: 'all', from: 'sam' },
    { t: 'setup: put all your syllabi in one ai chat and add every course at once, each as a card you can untick', for: 'all', from: 'sam' },
    { t: 'setup: connect moodle, google calendar and earlier semesters right from the extras step', for: 'all', from: 'sam' },
    { t: 'a one-minute tour after setup, ending with a code to open the app on your phone (settings › about to see it again)', for: 'all', from: 'sam' },
    { t: 'the moodle widget offers to connect moodle until it’s connected', for: 'all', from: 'sam' },
    { t: 'turned something in on moodle? the moodle widget asks once if you want it marked done', for: 'all', from: 'sam' },
    { t: 'connect google calendar in settings › widgets to see your events in next up', for: 'all', from: 'sam' },
    { t: 'add earlier semesters (paste your mypack transcript or just the totals) so overall gpa counts them', for: 'all', from: 'sam' },
    { t: 'your data: make a google sheets copy, or download .xlsx or .csv', for: 'all', from: 'sam' },
    { t: 'gpa cards now come after your courses on the grades tab', for: 'all', from: 'sam' },
    { t: 'cleaner eye icons, dashboard buttons, settings icons and demo label; one scroll bar in what’s new', for: 'all', from: 'sam' },
    { t: 'a course has no grade until something is graded (attendance alone used to show 100 a+)', for: 'all', from: 'sam' },
    { t: 'next up shows what’s due when no calendar is connected', for: 'all', from: 'sam' },
    { t: 'grades show from the start; hide them with the eye', for: 'all', from: 'sam' },
    { t: 'the dashboard shows what’s coming up when nothing is left this week', for: 'all', from: 'sam' },
    { t: 'clearer empty states: moodle before you connect, feedback before you’ve sent any, letter cutoffs show the usual scale', for: 'all', from: 'sam' },
    { t: 'the sign-in page is just the sign-in card; profile photos that won’t load show your initial', for: 'all', from: 'sam' },
    { t: 'moodle: “get my key from moodle” now opens a page with the link to copy; nc state’s moodle address is filled in', for: 'all', from: 'sam' },
    { t: 'attendance cards say each course’s rule: how many absences are free and what each extra one costs', for: 'all', from: 'sam' },
    { t: 'sheet: six courses fit on one line; search sits beside import; “done” is part of “all”', for: 'all', from: 'sam' },
    { t: 'grades: the gpa cards are the size of a course card', for: 'all', from: 'sam' },
    { t: 'completion bars: every label in the same style again', for: 'all', from: 'sam' },
    { t: 'front page: the phone looks like an iphone 16 pro', for: 'sam', from: 'sam' },
    { t: 'little ? buttons explain things all over the app; turn them off in settings › appearance', for: 'all', from: 'sam' },
    { t: 'each course’s grading page starts with how it’s graded, in plain words', for: 'all', from: 'sam' },
    { t: 'what’s new shows friends only what changed for them; you see everything, tagged with who it’s for and where it came from', for: 'sam', from: 'sam' },
    { t: 'friends’ feedback has a status (new, planned, fixed) and the build it was fixed in', for: 'sam', from: 'sam' },
    { t: 'settings › moodle walks you through getting your key: one button opens moodle, then paste the link it gives you', for: 'all', from: 'sam' },
    { t: 'settings › feedback says what it’s for: anything about the app', for: 'all', from: 'sam' },
    { t: 'friends’ “seen” shows the time too, and stays current', for: 'sam', from: 'sam' },
    { t: 'adding a course: the steps read 1, 2, 3; a missing code says so; course codes like “PHI 325-001” or “phi/rel 325” work', for: 'all', from: 'sam' },
    { t: 'chatgpt opens with the instructions typed in; gemini’s button copies them for you to paste', for: 'all', from: 'sam' },
    { t: 'from a syllabus: assignments without a date land on the last day of the semester, attendance links to the attendance tab, and each course gets its official name plus a short nickname', for: 'all', from: 'sam' },
    { t: 'date fields show “sun 12/20” and open the calendar; no more mm/dd/yyyy', for: 'all', from: 'audit' },
    { t: 'computer: + and arrange buttons on the dashboard (or press e), sheet extras under •••, grades page with both gpas on top', for: 'all', from: 'audit' },
    { t: 'computer: under 1200 wide the sidebar folds to icons', for: 'all', from: 'audit' },
    { t: 'phone: accent colour and an animations switch in appearance; pinch to zoom works', for: 'all', from: 'audit' },
    { t: 'the countdown rolls on after classes end: exams, then next semester', for: 'all', from: 'audit' },
    { t: 'easier to read: darker greys, clearer reds, labels for screen readers', for: 'all', from: 'audit' },
    { t: 'a check runs on every release and stops one that breaks a page', for: 'sam', from: 'audit' },
    { t: 'the invite email is your own wording, and “copy the email” keeps the link clickable when pasted', for: 'sam', from: 'sam' },
    { t: 'duplicates are caught: the same assignment or course can’t be added twice', for: 'all', from: 'sam' },
    { t: 'settings › account › start over, and an “exit demo” button in the demo', for: 'all', from: 'sam' },
    { t: 'phone: overdue assignments show first; moodle and announcements match the computer', for: 'all', from: 'audit' },
    { t: 'add a course from its syllabus, on the computer or the phone', for: 'all', from: 'audit' },
    { t: 'a step-by-step welcome for new accounts: semester dates, then each course straight from its syllabus with an ai', for: 'all', from: 'sam' },
    { t: 'elegant is the default theme; your google photo is your profile picture', for: 'all', from: 'sam' },
    { t: 'friends’ feedback goes to its own tab and the morning digest, never into your notes', for: 'sam', from: 'sam' },
    { t: 'friends sign in with google; everything they keep lives in their own google drive', for: 'sam', from: 'sam' },
    { t: 'your connection key no longer appears in web addresses; a front page, a privacy page and link previews', for: 'sam', from: 'audit' }
  ]],
  ['12/11', ['gpa math shows grade points to three places, so an a+ for 3 credits is 12.999']],
  ['12/9', ['moodle widget: one line per item, pencil and check on the right; right-click or ctrl+click opens it in moodle', 'phone: two-line announcements, moodle grades on the right, count badges over the corner', 'hold a widget to arrange; right-click a day to add an assignment; red badge counts what’s waiting; full marks only on ungraded rows', 'phone: 5 announcements, tap one to read it; course codes on the completion bars when they fit', 'moodle and announcements show when they last synced; the clock checks moodle right now; opening the app checks if it’s been a while', 'phone: widgets without titles, Ⓜ on linked assignments, spaces back between times and calendars']],
  ['12/7', ['countdown shows the days as dots; food budget: a pile of coins (medium) or a water line (small); completion numbers run up the bars', 'weather: a soft scene of the sky fades in on the right, bigger temperature', 'weather icon fills the right side of the widget; phone: announcements show 6 with class colors, settings laid out like ios with a semesters page and gpa graph', 'phone: widget grid (hold to arrange, swipe stacks, tap to open), announcements and moodle on the phone, moodle link in the assignment popup, matching grades and exam rows', 'sheet: Ⓜ marks rows linked to moodle; ctrl+click or right-click › open link opens them', 'weather moves and matches your theme; moodle checks itself hourly; stacks flip to new moodle stuff; dot on stacks with unread', 'next up big lists day by day; widget titles all match; a widget can’t resize its neighbours', 'widget grid: pencil to arrange, drag to move, corners to resize, drop on another to stack, + to add; moodle links editable in settings', 'announcements open big on tap; no scrollbars in the moodle widgets; better moodle matching for numbered sections', 'announcements: tap a card to read it in place; envelope marks read or unread; unread on top', 'desktop: announcements and moodle widgets, chosen with the pencil on next up', 'settings → moodle: pull, forums to show, archived items']],
  ['12/2', ['phone sheet: filter by course from the button beside +', 'pond: more fish', 'fireflies, tree and lamp use each course’s own colour, like the pond']],
  ['12/1', ['pond flowers use each course’s own colour']],
  ['11/30', ['desktop sheet: hover a row for a full-marks check in the grade box', 'desktop: pressing enter on the feedback page no longer squishes the page', 'sidebar: the top corners step back and forward a week', 'sidebar: click the lamp to poke the wax; drag or click the wheel to spin it', 'sidebar: three new choices, fireflies, pond and tree, picked from little pictures in settings → appearance']],
  ['11/29', ['desktop: double-click sheet to jump to to grade']],
  ['11/25', ['desktop: a lamp for the sidebar, in settings → appearance → sidebar', 'the lamp sits in a window into the sidebar', 'desktop: hover an assignment to split it into check off and edit', 'ipad and phone: tap the circle to check off, hold to edit; delete is in the phone editor', 'grades widget lines up like the report card', 'finals (FI) stand out in bold italic like exams and projects']],
  ['11/24', ['attendance-based grades say where they come from: 3 absences, 3 free', 'same words everywhere: course, credit hours, no hint text', 'delete asks in the app instead of a browser pop-up', 'your main calendar shows as personal', 'both apps share one set of sizes, corners, spacing and motion', 'phone dates read sun 11/22 like desktop; its second tab is called sheet']],
  ['11/23', ['ipad portrait layout, long names stay tidy, course colors readable in every theme', 'clearer loading, offline and empty screens; failed saves offer try again', 'opens offline, photos and fonts load from the app itself', 'a new course with nothing graded yet no longer breaks the page', 'cleaner text: no more dots between details, no colored edges on assignments', 'finish semester: confirm official letters and they go to your gpa record', 'desktop 2.0 and phone 3.0: every semester, not just this one', 'course cards with a photo for each class', 'settings rows line up evenly', 'gpa card shows overall, unweighted, hours and this term', 'each course gets its own picture', 'motion lives in appearance, shortcuts in about, what’s new in feedback', 'courses can keep a full name for the gpa record', 'settings pages fill the screen with groups side by side', 'semesters: gpa + report card side by side, semester cards, every course in one table', 'unweighted gpa line', 'your google photo and name in settings', 'gpa trend chart in settings → semesters', 'past semesters open as a report card first', 'sheet buttons: out of, paste, google sheet']],
  ['11/22', ['desktop: add a course in four steps from settings → courses', 'desktop: paste a schedule on the sheet page', 'feedback notes shared across semesters', 'desktop: start a new semester from settings → semesters', 'semesters: switch terms and open past report cards in settings', 'apps refresh on their own when you open them', 'dashboard: click an assignment to edit, drag it to move days', 'desktop settings redesigned, with search and shortcuts', 'pick any accent color', 'course codes look the same everywhere', 'keyboard shortcuts everywhere on desktop', 'motion effects, switchable in settings', 'class grades preview as you type on the sheet']],
  ['11/20', ['phone: log an absence in one tap']],
  ['11/18', ['grades take formulas', 'editing a grade shows every decimal']],
  ['11/16', ['desktop sheet moves like google sheets', 'undo, redo, copy and paste on the sheet', 'grade right from the check-off popup', 'connection key lives in settings']]
];

// what's new for one viewer: friends see only lines meant for everyone; sam sees everything, tagged
// friends' list starts at launch: only blocks above a ['launch', []] marker (put it at the top the day invites go out).
// with no marker yet, friends see nothing, so their what's new isn't full of pre-launch fixes. the marker itself never shows.
window.newsFor = function (owner) {
  const all = window.CHANGES || [], at = all.findIndex(([d]) => d === 'launch');
  const list = owner ? all.filter(([d]) => d !== 'launch') : at < 0 ? [] : all.slice(0, at);
  return list.map(([d, xs]) => [d, xs.map(x => typeof x === 'string' ? { t: x, for: 'sam', from: 'sam' } : Object.assign({ for: 'all', from: 'sam' }, x)).filter(x => owner || x.for === 'all')]).filter(([, xs]) => xs.length);
};
window.newsTag = function (x, owner) {
  if (owner) return [x.for === 'sam' ? 'just you' : 'everyone', x.from === 'friends' ? 'from friends' : x.from === 'audit' ? 'from the audit' : 'you asked'];
  return x.from === 'friends' ? ['from feedback'] : [];
};

