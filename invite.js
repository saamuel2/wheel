// The invitation Sam sends when he adds a friend (settings › account).
// gmail()/mailto() open a plain-text draft (Gmail turns the link into a hyperlink when it sends);
// copy() puts a rich version on the clipboard with the link already a hyperlink, for pasting into any mail app.
(function (root) {
  const SITE = 'https://saamuel2.github.io/wheel/';
  const SUBJECT = 'you’re invited to test my assignments app';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  // Each paragraph is a list of pieces; {link} marks the hyperlink. kind: 'need' is the "what you'll need" list, 'steps' the numbered one.
  function parts(email) {
    const who = email && /@/.test(email) ? email : 'your unity id @ncsu.edu';
    return [
      ['hey!'],
      ['I’ve been building an app that keeps track of everything for my classes: due dates, grades and gpa, on your computer and your phone. I’d love for you to use it this semester and tell me what you think.'],
      { head: 'what you’ll need (about 10 minutes)' },
      { need: [['a computer'], ['your ncsu google account (' + who + ')'], ['your syllabi, as pdfs or photos']] },
      { list: [
        ['on a computer, open ', { link: SITE }, ', choose “sign in”, then “sign in with google” with your ncsu account.'],
        ['the app walks you through the rest. your semester dates are already filled in; then you put all your syllabi in one chatgpt or gemini chat and paste its answer back. every course, how it’s graded and every due date go in at once.'],
        ['a one-minute tour at the end shows you around and puts it on your phone.']
      ] },
      { button: 'open the app', link: SITE },
      ['it’s a test, so some things will be rough. if anything is confusing, broken or missing, open settings › feedback and it comes straight to me.'],
      ['thanks for helping!', { br: 1 }, 'sam']
    ];
  }
  const plainBit = b => typeof b === 'string' ? b : b.link ? b.link : '\n';
  function text(email) {
    const body = parts(email).map(p => p.head ? p.head + ':' : p.need ? p.need.map(li => '• ' + li.join('')).join('\n') : p.button ? '' : p.list ? p.list.map((li, i) => (i + 1) + '. ' + li.map(plainBit).join('')).join('\n') : p.map(plainBit).join(''))
      .filter(x => x !== '').join('\n\n').replace(/:\n\n•/, ':\n•');
    return { subject: SUBJECT, body };
  }
  // the styled version looks like the app (elegant theme): warm paper, a card, serif heading, green button. Inline styles only, for mail apps.
  const C = { bg: '#E5E3DF', card: '#F4F3F0', text: '#183C40', sub: '#536257', tint: '#2F6B4A', sep: 'rgba(24,60,64,.14)' };
  const SANS = '-apple-system,BlinkMacSystemFont,&quot;Segoe UI&quot;,Roboto,Helvetica,Arial,sans-serif', SERIF = 'Newsreader,Georgia,&quot;Times New Roman&quot;,serif';
  const htmlBit = b => typeof b === 'string' ? esc(b) : b.link ? `<a href="${esc(b.link)}" style="color:${C.tint};text-decoration:underline">${esc(b.link.replace(/^https:\/\//, ''))}</a>` : '<br>';
  function html(email) {
    const P = `margin:0 0 14px;font:15px/1.55 ${SANS};color:${C.text}`;
    const body = parts(email).map(p => {
      if (p.head) return `<p style="margin:20px 0 8px;font:600 13px/1.4 ${SANS};color:${C.sub};letter-spacing:.02em">${esc(p.head)}</p>`;
      if (p.need) return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 18px;width:100%;background:${C.bg};border-radius:12px"><tr><td style="padding:10px 16px">${p.need.map((li, i) => `<div style="font:15px/1.5 ${SANS};color:${C.text};padding:6px 0;${i ? `border-top:1px solid ${C.sep}` : ''}">${li.map(htmlBit).join('')}</div>`).join('')}</td></tr></table>`;
      if (p.button) return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:4px 0 22px"><tr><td style="border-radius:22px;background:${C.tint}"><a href="${esc(p.link)}" style="display:inline-block;padding:12px 24px;font:600 15px/1 ${SANS};color:#ffffff;text-decoration:none;border-radius:22px">${esc(p.button)}</a></td></tr></table>`;
      if (p.list) return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 16px">${p.list.map((li, i) => `<tr><td valign="top" style="padding:2px 12px 12px 0"><div style="width:22px;height:22px;border-radius:11px;background:${C.tint};color:#fff;font:700 12px/22px ${SANS};text-align:center">${i + 1}</div></td><td valign="top" style="padding:0 0 12px;font:15px/1.55 ${SANS};color:${C.text}">${li.map(htmlBit).join('')}</td></tr>`).join('')}</table>`;
      return `<p style="${P}">${p.map(htmlBit).join('')}</p>`;
    }).join('');
    return `<div style="background:${C.bg};padding:28px 12px"><table role="presentation" cellpadding="0" cellspacing="0" align="center" style="max-width:560px;width:100%;margin:0 auto;background:${C.card};border-radius:20px"><tr><td style="padding:28px 30px 22px">
      <div style="font:600 14px/1 ${SANS};color:${C.tint};margin:0 0 18px">● assignments</div>
      <h1 style="margin:0 0 18px;font:500 28px/1.15 ${SERIF};color:${C.text}">you’re invited to try it</h1>${body}</td></tr></table></div>`;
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
