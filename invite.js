// The invitation Sam sends when he adds a friend (settings › account).
// gmail()/mailto() open a plain-text draft (Gmail turns the link into a hyperlink when it sends);
// copy() puts a rich version on the clipboard with the link already a hyperlink, for pasting into any mail app.
(function (root) {
  const SITE = 'https://saamuel2.github.io/wheel/';
  const SUBJECT = 'you’re invited to test my assignments app';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  // Each paragraph is a list of pieces; {link} marks the hyperlink.
  function parts(email) {
    const who = email && /@/.test(email) ? email : '[unityid]@ncsu.edu';
    return [
      ['hey!'],
      ['I’ve been building an app that keeps track of everything for my classes: due dates, grades, and gpa, on your computer and your phone. I’d love for you to try it this spring and tell me what you think.'],
      ['getting started takes about 10 minutes:'],
      { list: [
        ['on a computer, open ', { link: SITE }, ' and choose “sign in”, then “sign in with google” using your ncsu account (' + who + ').'],
        ['the app walks you through the rest: your semester dates, then your courses. for each course you open gemini or chatgpt with one click, attach the syllabus, and paste the answer back. it fills in how the class is graded and every due date.'],
        ['on your phone, open the same link, sign in, then tap share › add to home screen so it opens like an app.']
      ] },
      ['your data stays in your own google drive (a hidden folder only the app can open). I don’t see it.'],
      ['it’s a test, so some things will be rough. if anything is confusing, broken, or missing, please add a note in settings › feedback.'],
      ['thanks for helping!', { br: 1 }, 'sam']
    ];
  }
  const plainBit = b => typeof b === 'string' ? b : b.link ? b.link : '\n';
  const htmlBit = b => typeof b === 'string' ? esc(b) : b.link ? `<a href="${esc(b.link)}">${esc(b.link)}</a>` : '<br>';
  function text(email) {
    const body = parts(email).map(p => p.list ? p.list.map((li, i) => (i + 1) + '. ' + li.map(plainBit).join('')).join('\n') : p.map(plainBit).join('')).join('\n\n');
    return { subject: SUBJECT, body };
  }
  function html(email) {
    return parts(email).map(p => p.list ? '<ol>' + p.list.map(li => '<li>' + li.map(htmlBit).join('') + '</li>').join('') + '</ol>' : '<p>' + p.map(htmlBit).join('') + '</p>').join('');
  }
  const gmail = email => { const t = text(email); return 'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(email) + '&su=' + encodeURIComponent(t.subject) + '&body=' + encodeURIComponent(t.body); };
  const mailto = email => { const t = text(email); return 'mailto:' + encodeURIComponent(email) + '?subject=' + encodeURIComponent(t.subject) + '&body=' + encodeURIComponent(t.body); };
  // Rich copy: the link stays a hyperlink when pasted into Gmail, Outlook or Apple Mail.
  async function copy(email) {
    const t = text(email), h = html(email);
    try {
      if (root.ClipboardItem && navigator.clipboard && navigator.clipboard.write) {
        await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([h], { type: 'text/html' }), 'text/plain': new Blob([t.body], { type: 'text/plain' }) })]);
        return true;
      }
    } catch (e) {}
    try { await navigator.clipboard.writeText(t.body); return true; } catch (e) {}
    try {   // last resort: select a hidden rich copy
      const d = document.createElement('div'); d.contentEditable = 'true'; d.innerHTML = h; d.style.cssText = 'position:fixed;left:-9999px;top:0';
      document.body.appendChild(d); const r = document.createRange(); r.selectNodeContents(d); const s = getSelection(); s.removeAllRanges(); s.addRange(r);
      const ok = document.execCommand('copy'); s.removeAllRanges(); d.remove(); return ok;
    } catch (e) { return false; }
  }
  root.Invite = { SITE, text, html, gmail, mailto, copy };
})(typeof window !== 'undefined' ? window : globalThis);
