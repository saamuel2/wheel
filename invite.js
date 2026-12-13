// The invitation Sam sends when he adds a friend (settings › account): opens a ready-to-send Gmail draft.
(function (root) {
  const site = () => location.origin + location.pathname.replace(/[^/]*$/, '');
  function text(email) {
    return {
      subject: 'you’re invited to test my assignments app',
      body: [
        'hey!',
        '',
        'I’ve been building an app that keeps track of everything for my classes: due dates, grades, and gpa, on your computer and your phone. I’d love for you to try it this spring and tell me what you think.',
        '',
        'getting started takes about 10 minutes:',
        '',
        '1. on a computer, open ' + site() + ' and choose “sign in”, then “sign in with google” using your ncsu account (' + email + ').',
        '2. the app walks you through the rest: your semester dates, then your courses. for each course you open gemini or chatgpt with one click, attach the syllabus, and paste the answer back. it fills in how the class is graded and every due date.',
        '3. on your phone, open the same link, sign in, then tap share › add to home screen so it opens like an app.',
        '',
        'your data stays in your own google drive (a hidden folder only the app can open). I can’t see it.',
        '',
        'it’s a test, so some things will be rough. if anything is confusing, broken, or missing, add a note in settings › feedback. it comes straight to me.',
        '',
        'thanks for helping!',
        'sam'
      ].join('\n')
    };
  }
  const gmail = email => { const t = text(email); return 'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(email) + '&su=' + encodeURIComponent(t.subject) + '&body=' + encodeURIComponent(t.body); };
  const mailto = email => { const t = text(email); return 'mailto:' + encodeURIComponent(email) + '?subject=' + encodeURIComponent(t.subject) + '&body=' + encodeURIComponent(t.body); };
  root.Invite = { text, gmail, mailto };
})(typeof window !== 'undefined' ? window : globalThis);
