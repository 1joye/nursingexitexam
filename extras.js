/* Contact links and AI assistant. Settings live in config.js */
(function () {
  const C = window.NEH_CONFIG || {};
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---- contact links ---- */
  const slot = document.getElementById('contactMore');
  if (slot && C.linkedin) {
    slot.innerHTML = ' <a class="btn ghost" href="' + esc(C.linkedin) + '" target="_blank" rel="noopener">Connect on LinkedIn</a>';
  }

  if (!C.aiUrl) return;

  /* ---- AI assistant ---- */
  let ctx = null, hist = [], busy = false;
  const fab = document.createElement('button');
  fab.className = 'ai-fab'; fab.type = 'button'; fab.textContent = 'Ask AI';
  const panel = document.createElement('section');
  panel.className = 'ai-panel'; panel.hidden = true; panel.setAttribute('aria-label', 'AI assistant');
  panel.innerHTML =
    '<div class="ai-head"><b>AI nursing tutor</b><button type="button" class="ai-x" aria-label="Close">×</button></div>' +
    '<div class="ai-ctx" id="aiCtx"></div>' +
    '<div class="ai-log" id="aiLog" aria-live="polite"></div>' +
    '<div class="ai-chips" id="aiChips"></div>' +
    '<div class="ai-form"><textarea id="aiIn" rows="1" placeholder="Ask a nursing question..." maxlength="600"></textarea><button type="button" class="btn" id="aiSend">Send</button></div>' +
    '<p class="ai-note">AI can make mistakes. Confirm with the Ethiopian STG and your teachers.</p>';
  document.body.append(fab, panel);
  const $ = (id) => panel.querySelector('#' + id);

  const CHIPS_Q = ['Explain this simply', 'Why are the other options wrong?', 'Give me a memory trick'];
  const CHIPS_G = ['Explain a nursing topic', 'Quiz me on one topic'];

  function fmt(t) {
    return esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').split('\n').map((l) =>
      /^\s*[-•*]\s+/.test(l) ? '<div class="li">• ' + l.replace(/^\s*[-•*]\s+/, '') + '</div>' : l ? '<div>' + l + '</div>' : '<div class="gap"></div>').join('');
  }
  function add(role, text) {
    const d = document.createElement('div');
    d.className = 'ai-msg ' + role; d.innerHTML = role === 'user' ? esc(text) : fmt(text);
    $('aiLog').appendChild(d); $('aiLog').scrollTop = 1e6; return d;
  }
  function chips() {
    $('aiChips').innerHTML = (ctx ? CHIPS_Q : CHIPS_G).map((c) => '<button type="button" class="chip">' + esc(c) + '</button>').join('');
  }
  function open(q) {
    if (q) {
      if (!ctx || ctx.n !== q.n) {
        ctx = { n: q.n, q: q.q, opts: q.opts.map((o) => o[0] + '. ' + o[1]), answer: q.a, explanation: q.e || '' };
        hist = []; $('aiLog').innerHTML = '';
      }
      $('aiCtx').textContent = 'About Q' + q.n;
    } else if (!ctx) { $('aiCtx').textContent = 'General nursing questions'; }
    chips(); panel.hidden = false; fab.hidden = true; $('aiIn').focus();
  }
  function close() { panel.hidden = true; fab.hidden = false; }

  async function send(text) {
    text = (text || '').trim();
    if (!text || busy) return;
    busy = true; $('aiSend').disabled = true; $('aiIn').value = '';
    add('user', text); hist.push({ role: 'user', content: text });
    const wait = add('bot', 'Thinking...');
    try {
      const r = await fetch(C.aiUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: hist.slice(-10), context: ctx }) });
      const j = await r.json();
      if (!r.ok || !j.reply) throw new Error(j.error || 'Request failed');
      wait.innerHTML = fmt(j.reply); hist.push({ role: 'assistant', content: j.reply });
    } catch (e) {
      wait.textContent = 'Sorry, the assistant is not available right now. Please try again later.';
      hist.pop();
    }
    busy = false; $('aiSend').disabled = false; $('aiLog').scrollTop = 1e6;
  }

  fab.onclick = () => open(null);
  panel.querySelector('.ai-x').onclick = close;
  $('aiSend').onclick = () => send($('aiIn').value);
  $('aiIn').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send($('aiIn').value); } });
  $('aiChips').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) send(b.textContent); });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ai]'); if (!b) return;
    const q = QUESTIONS.find((x) => x.n === +b.dataset.ai); if (q) open(q);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) close(); });
})();

/* custom confirm pop-up */
window.ask = function (o, yes) {
  const d = document.createElement('dialog');
  d.className = 'ask' + (o.danger ? ' danger' : '');
  d.setAttribute('aria-labelledby', 'askTitle');
  d.innerHTML = '<div class="ask-ic" aria-hidden="true"></div><h3 id="askTitle"></h3><p></p><div class="ask-row"><button type="button" class="ask-no"></button><button type="button" class="ask-yes"></button></div>';
  const q = x => d.querySelector(x);
  q('.ask-ic').textContent = o.icon; q('h3').textContent = o.title; q('p').textContent = o.text;
  q('.ask-no').textContent = o.cancel; q('.ask-yes').textContent = o.ok;
  const shut = () => { removeEventListener('hashchange', shut); d.close(); d.remove(); };
  q('.ask-no').onclick = shut;
  q('.ask-yes').onclick = () => { shut(); yes(); };
  d.onclick = e => { if (e.target === d) shut(); };
  d.oncancel = e => { e.preventDefault(); shut(); };
  addEventListener('hashchange', shut);
  document.body.appendChild(d); d.showModal(); q('.ask-no').focus();
};
