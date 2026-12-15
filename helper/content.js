// assignments helper, on the app's own pages only: tells the app the helper is here, passes along who's signed in
// (so the helper can save for them when the app is closed), and carries messages between the app and the helper.
(function () {
  if (window.__wheelHelper) return; window.__wheelHelper = 1;   // injected at install and again by chrome on the next load: once is enough
  document.documentElement.setAttribute('data-helper', chrome.runtime.getManifest().version);
  const ls = k => { try { const v = localStorage.getItem(k); if (v == null) return null; try { return JSON.parse(v); } catch (e) { return v; } } catch (e) { return null; } };
  function creds() {
    const samKey = ls('wheel-token') || ls('wheel-key') || '', u = ls('wheel-guser'), meta = ls('wheel-local-meta') || {};
    if (samKey) return { mode: 'sam', samKey: String(samKey), msite: ls('wheel-md-site') || '' };
    if (u && u.email) return { mode: 'drive', school: ls('wheel-school') || 'ncsu', email: u.email, gtoken: ls('wheel-gtoken'), fileId: meta.id || '', msite: '' };
    return { mode: '' };
  }
  const toPage = m => window.postMessage(Object.assign({ from: 'wheel-helper' }, m), location.origin);
  const send = (type, extra) => chrome.runtime.sendMessage(Object.assign({ type, creds: creds() }, extra || {})).then(s => { if (s) toPage({ type: 'status', status: s }); }).catch(() => {});
  const wait = {}; let n = 0;
  window.addEventListener('message', e => {
    if (e.source !== window || e.origin !== location.origin || !e.data || e.data.to !== 'wheel-helper') return;
    const m = e.data;
    if (m.type === 'hello' || m.type === 'sync') send(m.type, { codes: m.codes });
    else if (m.type === 'lms-ack' && wait[m.id]) { wait[m.id](m); delete wait[m.id]; }
  });
  chrome.runtime.onMessage.addListener((msg, sender, reply) => {
    if (msg.type === 'status') { toPage({ type: 'status', status: msg.status }); return; }
    if (msg.type === 'lms') {   // new data: the app saves it, then says so
      const id = 'x' + (++n) + Date.now(); let done = false;
      const fin = r => { if (done) return; done = true; reply({ ok: !!(r && r.ok) }); };
      wait[id] = fin; toPage({ type: 'lms', id, payload: msg.payload }); setTimeout(() => { delete wait[id]; fin(null); }, 15000);
      return true;
    }
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => send('hello')); else send('hello');
})();
