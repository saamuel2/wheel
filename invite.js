// The invitation Sam sends when he adds a friend (settings › account).
// gmail()/mailto() open a plain-text draft (Gmail turns the link into a hyperlink when it sends);
// copy() puts a rich version on the clipboard with the link already a hyperlink, for pasting into any mail app.
(function (root) {
  const SITE = 'https://saamuel2.github.io/wheel/';
  const SUBJECT = 'you’re invited to test my assignments app';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  // Each paragraph is a list of pieces; {link} marks the hyperlink.
  // school 'unc': the unc version (Claude's draft from Sam's, 12/14; Sam edits): sign in with the gmail they were invited with,
  // canvas through the chrome helper, and a link that tells the app they're at unc (?s=unc)
  function parts(email, name, school) {
    if (school === 'unc') { const g = email && /@/.test(email) ? email : '[their gmail]';
      return [
        [name ? 'hey ' + name + '!' : 'hey!'],
        ['i’ve been building an app that keeps track of everything for my classes: due dates, grades, and gpa, on desktop and mobile. it started at nc state, and i’d love for you to be one of the first at unc to try it this spring and tell me what you think.'],
        ['getting started takes 10 minutes:'],
        { list: [
          ['on a computer, open ', { link: SITE + '?s=unc' }, ', choose “sign in”, then “sign in with google” using your gmail (' + g + '). it has to be that account, since your unc account doesn’t use google.'],
          ['the app walks you through adding a semester, classes, and assignments. with its small chrome add-on it can even bring in your canvas assignments and grades automatically.'],
          ['on your phone, open the same link in safari, sign in with the same gmail, then tap share › add to home screen so it’s an app.']
        ] },
        ['your data stays in your own google drive (a hidden folder only the app can open) and i don’t see it.'],
        ['this is a test, so things will be rough. if something is confusing, broken, or missing, please add a note in settings › feedback.'],
        ['thanks for helping!', { br: 1 }, 'sam']
      ]; }
    const who = email && /@/.test(email) ? email : '[unityid]@ncsu.edu';
    return [
      [name ? 'hey ' + name + '!' : 'hey!'],
      ['i’ve been building an app that keeps track of everything for my classes: due dates, grades, and gpa, on desktop and mobile. i’d love for you to try it this spring and tell me what you think.'],
      ['getting started takes 10 minutes:'],
      { list: [
        ['on a computer, open ', { link: SITE }, ', choose “sign in”, then “sign in with google” using your ncsu account (' + who + ').'],
        ['the app walks you through adding a semester, classes, and assignments. you can even link to moodle to sync grades automatically.'],
        ['on your phone, open the same link in safari, sign in, then tap share › add to home screen so it’s an app.']
      ] },
      ['your data stays in your own google drive (a hidden folder only the app can open) and i don’t see it.'],
      ['this is a test, so things will be rough. if something is confusing, broken, or missing, please add a note in settings › feedback.'],
      ['thanks for helping!', { br: 1 }, 'sam']
    ];
  }
  const plainBit = b => typeof b === 'string' ? b : b.link ? b.link : '\n';
  const htmlBit = b => typeof b === 'string' ? esc(b) : b.link ? `<a href="${esc(b.link)}">${esc(b.link)}</a>` : '<br>';
  function text(email, name, school) {
    const body = parts(email, name, school).map(p => p.list ? p.list.map((li, i) => (i + 1) + '. ' + li.map(plainBit).join('')).join('\n') : p.map(plainBit).join('')).join('\n\n');
    return { subject: SUBJECT, body };
  }
  function html(email, name, school) {
    return parts(email, name, school).map(p => p.list ? '<ol>' + p.list.map(li => '<li>' + li.map(htmlBit).join('') + '</li>').join('') + '</ol>' : '<p>' + p.map(htmlBit).join('') + '</p>').join('');
  }
  const gmail = (email, name, school) => { const t = text(email, name, school); return 'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(email) + '&su=' + encodeURIComponent(t.subject) + '&body=' + encodeURIComponent(t.body); };
  const mailto = (email, name, school) => { const t = text(email, name, school); return 'mailto:' + encodeURIComponent(email) + '?subject=' + encodeURIComponent(t.subject) + '&body=' + encodeURIComponent(t.body); };
  // Rich copy: the link stays a hyperlink when pasted into Gmail, Outlook or Apple Mail.
  async function copy(email, name, school) {
    const t = text(email, name, school), h = html(email, name, school);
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
