// the toolbar button: how moodle and canvas stand, and a "check now"
const $ = id => document.getElementById(id);
const when = t => { if (!t) return 'not yet'; const d = new Date(t), m = Math.round((Date.now() - t) / 60e3);
  return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).toLowerCase().replace(' ', ''); };
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function row(name, x, url) {
  let cls = 'ok', line = '', go = '';
  if (x.server) line = 'checked by your sheet every hour';
  else if (x.err === 'signin') { cls = 'need'; line = 'needs you to sign in once'; go = `<a class="go" href="${esc(url)}" target="_blank">sign in</a>`; }
  else if (x.err) { cls = 'need'; line = 'couldn’t check: ' + esc(x.err.slice(0, 60)); }
  else if (x.at) line = (x.n ? x.n + (x.n === 1 ? ' assignment · ' : ' assignments · ') : '') + 'checked ' + when(x.at);
  else { cls = ''; line = 'not checked yet'; }
  return `<div class="row ${cls}"><span class="dot"></span><span class="grow"><b>${name}</b><br><span class="s">${line}</span></span>${go}</div>`;
}
function show(s) {
  if (!s) return;
  $('who').textContent = s.mode === 'sam' ? 'saving to your sheet' : s.mode === 'drive' ? 'saving for ' + s.email : 'open the app once and sign in to connect';
  if (s.savedTo === 'google') $('who').textContent = 'open the app once to finish saving';
  $('list').innerHTML = (s.school === 'unc' ? '' : row('moodle', s.moodle, s.moodleUrl)) + row('canvas', s.canvas, s.canvasUrl);   // unc: canvas only
  $('check').disabled = !!s.busy; $('check').textContent = s.busy ? 'checking…' : 'check now';
  if (s.busy) poll();   // opened mid-check: keep asking until it's done
}
chrome.runtime.sendMessage({ type: 'status' }).then(show);
$('check').onclick = () => chrome.runtime.sendMessage({ type: 'check' }).then(show);
let polling = 0;
function poll() { if (polling) return; polling = setInterval(() => chrome.runtime.sendMessage({ type: 'status' }).then(s => { if (!s || !s.busy) { clearInterval(polling); polling = 0; } show(s); }), 800); }
