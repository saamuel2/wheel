# FILEMAP

Where things are. Read this first, then grep; read only line ranges.

## Pages
- desktop.html: desktop markup; loads tokens.css, desktop.css, the shared scripts, an inline `const BUILD`, then desktop/*.js in order
- app.html: phone markup; loads tokens.css, app.css, the shared scripts, an inline `const BUILD`, then app/*.js in order
- index.html, privacy.html, auth.html (google sign-in return), combo.html (old prototype), duty/index.html (RA duty app)
- BUILD lives in the html on purpose: the update check reads it from the page. Bump it there for every release.

## Styles
- tokens.css: shared scale for both apps Text sizes: data-ts 1 normal, 2 large, 3 larger, 4 small, 5 smallest (4/5 leave widgets alone).
- desktop.css: all desktop styles
- app.css: all phone styles

## Desktop scripts (desktop/, loaded in this order, each starts with 'use strict')
- desktop/core.js: start of the desktop script: icons, store, KEY/DEMO, connection, helpers, data load, semesters, new-build reload. Functions: calList, shownEv, colorFor, applyMotion, motionRows, cnt, fmtN, countUp, confetti, weekAllDone, setOv, applyOv
- desktop/actions.js: courses + live grades, actions (save, done, delete, toasts), renderAll and the main render. Functions: courseList, revive, engineItems, absences, live, liveBase, toast, openToastGrade, closeToast, saveToastGrade, changed, ask
- desktop/accounts.js: friends' google sign-in, account and invite settings, photo sync, export, connect screen. Functions: signinHtml, photoSync, checkInvite, cloudStatus, tourOpts, friendFbHtml, accountHtml, invSend, exportAll, connectHtml, greet, chipHtml
- desktop/dashboard.js: dashboard page and the sidebar wheel. Functions: safe, renderDash, wheelCourses, wheelSvg
- desktop/moodle.js: moodle: snapshot, linking items to tracker rows, next-up slot, announcement drawer, the browser pull. Functions: loadMoodle, mdSync, mdStale, mdRefresh, mdReadOld, mdData, mdSet, mdGuess, mdPoints, mdSame, upSlotHtml, annList
- desktop/grid.js: dashboard widget grid (8 x 2 cells): layout, fitting, free cells. Functions: gridDefault, gFits, gFree, gFindW, gRotate, gridHtml
- desktop/social.js: friends, weekly race, letters, campus news (+ in-app article drawer), budgets (dollars or swipes, weekly pace, − / +; stored as `trackers`). Functions: raceRows, raceHtml, padHtml, lettersList, lettersHtml, newsHtml2, newsDrawer, newsSettings, friendsHtml, letterBody, socialAct, socialTick, budPace, budgetW, budQBody, budStep, budSettings, trackersSettings
- desktop/widgets.js: each widget at each size, widget settings, edit-mode popups (stack list → tap a row for that widget's own popup; GWI/gW in grid.js), stack reorder drag, hold to arrange. Functions: wHtml, wThumb, weditBody, seditBody, wheelCard, nextSmallHtml, nextDayHtml, mdBigHtml, mdMedHtml, completionMed, budgetSmall, weatherSized, cdRows, mdForumRows, mdArchRows
- desktop/drag.js: dragging tiles in edit mode, plus widget bodies (next up, upcoming, calendar, weather, budget, countdown). Functions: nextUpHtml, upcomingBody, openUpcoming, toggleCal, slotHtml, completionHtml, fitWx, loadWx, weatherHtml, budgetHtml, cdForm, countdownHtml
- desktop/sheet.js: sheet page (the tracker table), google sheet embed, row menu. Functions: classOptions, dateCell, parseDateText, sheetMoreBody, gsHost, fitGs, mdUrlOf, rowUrl, ctxClose, sheetClip, renderSheet
- desktop/grades.js: grades page, donuts, gpa, grade inspector + what-if, course settings and grading rules, attendance. Functions: tipArc, donutSvg, drawDonuts, gpaCard, overallGpa, renderGrades, openCourse, whatIf, closeDrawer, cutParse, reState, reFrom
- desktop/settings.js: settings page: accent, search, panes, accessibility, background, motion, sidebar. Functions: applyAccent, chartCols, settingsIndex, setSearchHtml, setPaneHtml, a11yHtml, bgHtml, motionHtml, setSideHtml
- desktop/semesters.js: looking back (past terms, gpa chart), earlier semesters from a transcript, finish semester. Functions: isPastTerm, loadReport, liveFor, sheetReportHtml, reportFromL, gpaSeries, gpaWidget, reportWidget, semCards, pastPrev, pastBody, pastGo
- desktop/newcourse.js: new course walkthrough, settings crumbs/notes, ask claude, paste a schedule. Functions: coursePhoto, coursePic, nextColor, ncValid, newCourseHtml, ncRefresh, addCourse, crumb, setCrumbs, renderSettings, notesList, addNote
- desktop/events.js: the click/input/change handlers for the whole page (one big switch on data-act), moodle add/approve, chrome helper. Functions: mdAdd, mdApprove, helperHello, lmsRun, startAdd
- desktop/landing.js: front page words editor with live preview, absences, todos. Functions: lpEditor, lpHook, absPost, checkOff, addTodo
- desktop/sheetgrid.js: keyboard/selection behaviour of the sheet grid (moves like google sheets). Functions: gridCells, gridRows, gridMove, gridFocus, selRect, paintSel, clearSel, cellText, cellField, writeCell
- desktop/start.js: demo data hook and startup: load(), keydown, sheet warm-up. Functions: demoData, placePill

## Phone scripts (app/, loaded in this order)
- app/wheel.js: tab switching, the week wheel, fetchData, events, theme, update check/smoothReload. Functions: each, colorFor, applyTheme, applyPAcc, pChartCols, applyPMotion, getWeekRange, updateWeekLabel, drawWheel, apiSend, fetchData, loadEvents
- app/core.js: icons, DEMO, terms/semesters, afterGrant, synced, assignment rows and lists, undo. Functions: demoData, termsOf, termNow, termCur, termPill, switchTerm, isPastTerm, loadRep, termReport, afterGrant, synced, miniRowHtml
- app/dashboard.js: dashboard side tiles (weather, next event), upcoming, completion, widget popups, course settings. Functions: withLoc, fitWx, loadWx, loadWx2, calList, shownEv, upcomingHtml, openUpcoming, toggleCal, completionRows, openCompletion, renderSide
- app/grid.js: phone widget grid (4 x 3) helpers. Functions: pgFits, pgFree, pgFindW
- app/moodle.js: moodle on the phone (same snapshot and choices as the desktop). Functions: loadMoodle, mdSync, mdStale, mdRefresh, mdData, mdSet, mdGuess, mdPoints, mdSame, cleanHtml, mdUrlOf, mdApprove
- app/widgets.js: each widget at each size. Functions: cdInfo, pwHtml
- app/social.js: friends, race, letters, news, budgets (one per widget, pace, − / + sheet), the grid render (corner resize, long-press edit) and bottom sheets (widget settings pWset, stack list with drag reorder, full-screen letters, news reader, settings › widgets rows). Functions: pSocialW, pSocialSheet, friendsPage, pSocialTick, pTrkW, pTrkAdd, pTrkSave, pTrkPage, renderPG, pgEdit, pgPut, pgTap
- app/settings.js: settings pages (ios-style), semesters, gpa chart, grading rules sheet. Functions: pageAnim, pushPage, popPage, gpaSeries, gpaChart, semPage, mdPage, setPage, cutParse, reState, openRules, closeRules
- app/grades.js: grades tab + class overview, feedback issues, greeting, edit/add/grade sheet. Functions: fixGv, gpaHow, localGrades, renderGrades, chev, donut, openClass, closeClass, dragDismiss, syncIss, mergeIss, askRow
- app/attendance-accounts.js: attendance tab, accounts (google sign-in, invites, setup), export, startup (fetchData at the end). Functions: renderAtt, openAtt, postAbs, failAbs, addAbs, removeAbs, updAdate, aOk, openAbs, closeAbs, quickAbs, gate

## Shared scripts (both apps, loaded before the page scripts)
- engine.js: grading engine (built from engine/, see engine/README.md); sheetrules.js: grades-tab blocks to engine rules
- shared.js: code both apps share word for word (weather drawings, countdown, holidays, course codes, Social, Pad: the letters pad with pen, eraser, text, pictures, emoji stamps, drawn stickers STICK, move/resize)
- cloud.js: friends' accounts in their own google drive; invite.js: invitation email; setup.js: welcome walkthrough; tour.js: guided tour
- lms.js: reads moodle/canvas (helper/lms.js must be an exact copy; run helper/build.sh); import.js: pasted schedules
- demo.js: demo semester; changelog.js: what's new; lamp.js, nature.js: sidebar scenes; qr.js: qr codes
- sw.js: offline cache. Add new files to SHELL and bump CACHE on every release

## Other
- backend/*.gs: apps script backend (Code, Grades, Moodle, Accounts, Social), deployed by .github/workflows/apps-script.yml
- helper/: chrome helper extension (helper.zip is built by helper/build.sh)
- engine/: grading engine source and tests
- tools/release.py: every release: sets BUILD, bumps sw CACHE, stamps script/css tags with ?v=<build>
- tools/build.sh: builds _site/ (what Pages serves): minified js/css, no backend/tests/tools/engine/helper source/notes. .github/workflows/pages.yml runs it and deploys on every push to main (Pages source = GitHub Actions)
- tests/static.sh: parse checks, helper copy check, sw cache bump check; tests/smoke.js: both apps in demo mode, every page, errors + a11y
