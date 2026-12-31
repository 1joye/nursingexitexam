(function () {
  const $ = (s) => document.querySelector(s);
  const app = $('#app');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const YEARS = [2015, 2016, 2017, 2018, 2025, 'COC', 'MID', 'SURG', 'ECCN', 'PCHN', 'PSY', 'PEDEX', 'PEDCOC', 'MIDCOC', 'MIDEX'];
  const DEPT = { MID: 'Midwifery EHPLE', SURG: 'Surgical Nursing EHPLE', ECCN: 'Emergency & Critical Care EHPLE', PCHN: 'Pediatrics & Child Health EHPLE', PSY: 'Psychiatric Nursing EHPLE', PEDEX: 'Pediatric Exit Exam', PEDCOC: 'Pediatric COC Exam', MIDCOC: 'Midwifery COC Exam', MIDEX: 'Midwifery Exit Exam' };
  const MIDS = ['MID', 'MIDCOC', 'MIDEX'];
  const PEDS = ['PCHN', 'PEDEX', 'PEDCOC'];
  const lbl = (y) => DEPT[y] || (y === 2025 ? 'EHPLE 2025' : y === 'COC' ? 'COC Licensure' : String(y));
  const yKey = (y) => (DEPT[y] ? 'd' + y : y === 'COC' ? 'coc' : String(y));
  const ACC = { 2015: '#0e6b4d', 2016: '#2f7fb8', 2017: '#8a4fb0', 2018: '#d2691e', 2025: '#12858f', COC: '#b8325a', MID: '#c2417c', SURG: '#1d6fb8', ECCN: '#c5221f', PCHN: '#b45309', PSY: '#6d28d9', PEDEX: '#b45309', PEDCOC: '#a16207', MIDCOC: '#be185d', MIDEX: '#9d174d' };
  const byN = {};
  QUESTIONS.forEach((q) => (byN[q.n] = q));
  const usable = (q) => q.q && q.a && q.opts.length >= 2;
  const total = (y) => QUESTIONS.filter((q) => q.y === y).length;
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

  /* EHPLE topics */
  const TOPICS = [];
  QUESTIONS.forEach((q) => { if (q.y === 2025 && q.s && !TOPICS.includes(q.s)) TOPICS.push(q.s); });
  const ICONS = [
    [/pediatric|child/i, '🧒'], [/newborn resus|immuniz/i, '💉'], [/newborn|neonat|family planning/i, '👶'],
    [/respirat/i, '🫁'], [/gastro/i, '🍽️'], [/skin|burn|wound/i, '🩹'], [/musculo|orthop/i, '🦴'],
    [/infection prevention|operating/i, '🧼'], [/renal/i, '💧'], [/cardio/i, '❤️'], [/hemat|neuro|pain/i, '🩸'],
    [/endocrine/i, '🧬'], [/eye/i, '👁️'], [/infectious|hiv/i, '🦠'], [/obstet/i, '🤰'], [/mental/i, '🧠'],
    [/leader|manage/i, '📋'], [/research|quality/i, '🔬'], [/ethic|profession/i, '⚖️'], [/public health|promotion/i, '🌍']
  ];
  const icon = (t) => { for (const [re, e] of ICONS) if (re.test(t)) return e; return '📘'; };
  const tIdx = (s) => TOPICS.indexOf(s);

  /* COC licensure parts */
  const COC_PARTS = [];
  QUESTIONS.forEach((q) => { if (q.y === 'COC' && q.s && !COC_PARTS.includes(q.s)) COC_PARTS.push(q.s); });
  const cocIcon = (t) => (/pediatric/i.test(t) ? '🧒' : /part 2/i.test(t) ? '📗' : '📘');

  let S = { a: {}, m: [] };
  try { S = Object.assign(S, JSON.parse(localStorage.getItem('nsh1') || '{}')); } catch (e) {}
  const save = () => { try { localStorage.setItem('nsh1', JSON.stringify(S)); } catch (e) {} };
  let G = { used: 0, sub: false, pend: 0, left: false };
  try { G = Object.assign(G, JSON.parse(localStorage.getItem('nsh-gate-2') || '{}')); } catch (e) {}
  const saveG = () => { try { localStorage.setItem('nsh-gate-2', JSON.stringify(G)); } catch (e) {} };
  const left = () => Math.max(0, CFG.free - G.used);
  const locked = () => !G.sub && left() === 0;

  let P = null;      // practice session
  let M = null;      // mock exam session
  let sampleN = null;
  let allTopics = false;

  const ring = (p, s, acc) => `<div class="ring" style="--p:${p};${s ? '--s:' + s + 'px;' : ''}${acc ? '--acc:' + acc : ''}" role="img" aria-label="${p} percent"><span>${p}%</span></div>`;
  const CFG = { handle: '@YohannesAlemayehu-wy4if', name: 'Yohannes Alemayehu', free: 5 };
  const YT_URL = 'https://www.youtube.com/' + CFG.handle;
  const stats = () => { const a = Object.values(S.a), ok = a.filter((x) => x.ok).length; return { n: a.length, ok, p: pct(ok, a.length) }; };

  /* ---------- question card ---------- */
  function badge(q) {
    return '';
    if (!q.k) return '';
    if (/^Reviewed/.test(q.k)) return '<span class="badge rev">Reviewed · key kept</span>';
    if (/^Corrected text/.test(q.k) || (/^Corrected/.test(q.k) && !/booklet key/.test(q.k))) return '<span class="badge fix">Text corrected</span>';
    if (/^Corrected/.test(q.k)) return '<span class="badge fix">Key corrected</span>';
    return '';
  }

  function card(q, o) {
    const picked = o.picked, reveal = o.reveal;
    const opts = q.opts.map(([k, t]) => {
      let c = 'opt';
      if (reveal) { if (k === q.a) c += ' ok'; else if (k === picked) c += ' bad'; }
      else if (k === picked) c += ' sel';
      return `<button class="${c}" data-n="${q.n}" data-k="${k}" ${reveal || o.locked ? 'disabled' : ''}><span class="k">${k}</span><span>${esc(t)}</span></button>`;
    }).join('');
    let extra = '';
    if (reveal) {
      const right = picked && picked === q.a;
      extra += `<div class="ans"><b>${picked ? (right ? '✓ Correct. ' : '✗ Not quite. ') : ''}Answer: ${esc(q.a || '—')}</b>${q.a ? '' : ' (not confirmed)'}${q.c ? `<p>${esc(q.c)}</p>` : ''}${q.e ? `<p style="margin:6px 0 0">${esc(q.e)}</p>` : ''}</div>`;
      if (q.w.length) extra += `<div class="why"><b>Why the other choices are wrong</b><ul>${q.w.map((w) => `<li>${esc(w)}</li>`).join('')}</ul></div>`;
    }
    if (reveal && window.NEH_CONFIG && window.NEH_CONFIG.aiUrl) extra += `<p class="ai-row"><button type="button" class="btn ghost ai-ask" data-ai="${q.n}">Ask AI about this question</button></p>`;
    if (o.locked && !reveal) extra += gate('Your ' + CFG.free + ' free questions are used');
    const lab = `Q${q.no || q.n} · ${lbl(q.y)}${q.s ? ' · ' + q.s : ''}`;
    return `<article class="q" style="--acc:${ACC[q.y]}"><div class="meta">${esc(lab)}${reveal ? badge(q) : ''}</div><div class="stem">${esc(q.q || 'Question text missing')}</div>${opts}${extra}</article>`;
  }

  /* ---------- views ---------- */
  /* ---------- free trial and YouTube gate ---------- */
  function meter() {
    if (G.sub) return '<span class="meter sub">✓ Full access</span>';
    return `<span class="meter ${left() ? '' : 'out'}"><span class="dots">${Array.from({ length: CFG.free }, (_, i) => `<i class="${i < G.used ? 'x' : ''}"></i>`).join('')}</span>${left()} of ${CFG.free} free questions left</span>`;
  }
  function gateButtons() {
    return `<div class="row"><a class="btn yt" data-act="sub" href="${YT_URL}?sub_confirmation=1" target="_blank" rel="noopener">Subscribe on YouTube to unlock</a></div><p class="gmsg" role="status">Subscribe, then come back to this page. It unlocks automatically.</p>`;
  }
  function gate(title) {
    return `<div class="gate"><span class="ytmark" aria-hidden="true">▶</span><h3>${title}</h3><p>Subscribe YouTube channel to continue for free.</p>${gateButtons()}</div>`;
  }
  function unlock() {
    G.sub = true; G.pend = 0; G.left = false;
    let to = location.hash; saveG();
    if (!to || to === '#' || to === '#/' || to === '#/home') to = '#/practice/' + (Object.keys(S.a).length < QUESTIONS.length ? 'new' : 'all');
    P = null;
    const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status');
    t.textContent = 'Thank you for subscribing. Everything is unlocked.'; document.body.appendChild(t); setTimeout(() => t.remove(), 3500);
    if (location.hash === to) { render(); scrollTo(0, 0); } else location.hash = to;
  }
  const gmsg = (t) => document.querySelectorAll('.gmsg').forEach((m) => (m.textContent = t));
  /* Honor-system unlock: the visitor must open the YouTube subscribe page and spend a few seconds there.
     No sign-in, so the subscription itself cannot be verified. */
  const MIN_AWAY = 20000;
  document.addEventListener('click', (e) => {
    if (!e.target.closest('[data-act="sub"]')) return;
    G.pend = Date.now(); G.left = false; saveG();
  });
  function leftPage() { if (G.pend && !G.sub) { G.left = true; saveG(); } }
  function cameBack() {
    if (G.sub || !G.pend || !G.left) return;
    if (Date.now() - G.pend >= MIN_AWAY) return unlock();
    gmsg('That was quick. Tap Subscribe again, finish on YouTube, then come back.');
  }
  document.addEventListener('visibilitychange', () => (document.hidden ? leftPage() : cameBack()));
  addEventListener('blur', leftPage);
  addEventListener('focus', cameBack);

  /* ---------- landing page ---------- */
  function home() {
    const N = QUESTIONS.length, st = stats(), pool = QUESTIONS.filter(usable);
    const cont = st.n && st.n < N ? 'new' : 'all';
    const sq = pool.find((x) => x.y === 2018 && x.opts.length === 4 && x.q.length < 130) || pool[0];
    const shown = allTopics ? TOPICS : TOPICS.slice(0, 8);
    const feats = [
      ['✅', 'Department EHPLE practice tests', 'See why the right answer is right and why each wrong choice is wrong.'],
      ['📝', 'Real exit exam questions', `${N} questions from the 2015 to 2018 exit exams, the EHPLE 2025 practice test and the COC licensure exams.`],
      ['⏱️', 'Timed mock exams', 'Practise under exam conditions with 25, 50 or 100 random questions.'],
      ['📚', 'Study guides', `${MATERIALS.length} PDF guides on cardiovascular, respiratory, GI, mental health and more.`],
      ['📈', 'Progress tracking', 'Scores by exam and by topic show you what to revise next.'],
      ['📱', 'Works offline', 'Install it on your phone and keep studying without data.']
    ];
    app.innerHTML = `
      <section class="lp-hero"><div class="lp-in">
        <div class="lp-copy">
          <h1>Pass your BSc Nursing exit exam with confidence</h1>
          <p class="lede">Practise real exit exam and EHPLE questions, and learn from a full explanation for every option.</p>
          <div class="row"><a class="btn light big" href="#/practice/${cont}">${st.n ? 'Continue practising' : 'Start free practice'}</a><a class="btn ghost-w big" href="#/reading">Browse study guides</a></div>
          <p class="lp-note">${st.n ? `${st.n} of ${N} answered · ${st.p}% correct` : `First ${CFG.free} questions free. No sign-up.`}</p>
        </div>
        <div class="lp-prev" aria-hidden="true"><div class="pv-top">${esc(lbl(sq.y))} · sample question</div><p>${esc(sq.q)}</p>
          ${sq.opts.map(([k, t]) => `<div class="pv-o ${k === sq.a ? 'ok' : ''}"><i>${k}</i>${esc(t.length > 60 ? t.slice(0, 60) + '…' : t)}</div>`).join('')}</div>
      </div></section>
      <section class="lp-stats"><div><b>${N}</b><span>questions</span></div><div><b>${YEARS.length}</b><span>exam sets</span></div><div><b>${TOPICS.length}</b><span>EHPLE topics</span></div><div><b>${MATERIALS.length}</b><span>study guides</span></div></section>
      <section class="lp-sec"><h2>Everything you need to prepare</h2><div class="feats">${feats.map(([i, t, d]) => `<div class="feat"><span class="fi">${i}</span><h3>${t}</h3><p>${d}</p></div>`).join('')}</div></section>
      ${[['Comprehensive Nursing', YEARS.filter((y) => !DEPT[y])], ['Midwifery', MIDS], ['Pediatrics & Child Health', PEDS], ['Other departments', YEARS.filter((y) => DEPT[y] && !PEDS.includes(y) && !MIDS.includes(y))]].map(([h, ys]) => `<section class="lp-sec"><h2>${h}</h2><div class="years">${ys.map((y) => {
        const qs = QUESTIONS.filter((x) => x.y === y), d = qs.filter((x) => S.a[x.n]), c = d.filter((x) => S.a[x.n].ok).length;
        return `<a class="year" href="#/practice/${yKey(y)}" style="--acc:${ACC[y]}">${ring(pct(d.length, qs.length), 52, ACC[y])}<b class="${y === 2025 || y === 'COC' || DEPT[y] ? 'long' : ''}">${lbl(y)}</b><span>${qs.length} questions</span><small>${d.length ? d.length + ' answered · ' + pct(c, d.length) + '% correct' : 'Not started'}</small></a>`;
      }).join('')}</div></section>`).join('')}
      <section class="lp-sec"><h2>EHPLE 2025 by topic</h2><div class="topics">${shown.map((t) => {
        const i = tIdx(t), qs = QUESTIONS.filter((x) => x.y === 2025 && x.s === t), d = qs.filter((x) => S.a[x.n]).length;
        return `<a class="topic" href="#/practice/t${i}"><span class="ti">${icon(t)}</span><span class="tn">${esc(t)}</span><small>${qs.length} questions${d ? ' · ' + d + ' done' : ''}</small><div class="bar"><i style="width:${pct(d, qs.length)}%"></i></div></a>`;
      }).join('')}</div><p style="margin-top:14px"><button class="btn ghost" id="moreTopics">${allTopics ? 'Show fewer topics' : 'Show all ' + TOPICS.length + ' topics'}</button></p></section>
      <section class="lp-sec"><h2>COC licensure exam by part</h2><div class="topics">${COC_PARTS.map((t, i) => {
        const qs = QUESTIONS.filter((x) => x.y === 'COC' && x.s === t), d = qs.filter((x) => S.a[x.n]).length;
        return `<a class="topic" href="#/practice/c${i}"><span class="ti">${cocIcon(t)}</span><span class="tn">${esc(t)}</span><small>${qs.length} questions${d ? ' · ' + d + ' done' : ''}</small><div class="bar"><i style="width:${pct(d, qs.length)}%"></i></div></a>`;
      }).join('')}</div></section>
      <section class="lp-sec"><h2>How access works</h2><ol class="steps">
        <li><b>Try ${CFG.free} questions free</b><span>Answer them with full explanations. No account needed.</span></li>
        <li><b>Subscribe on YouTube</b><span>Subscribe YouTube channel to continue for free.</span></li>
        <li><b>Practise everything</b><span>All ${N} questions, mock exams and your progress unlock.</span></li></ol>
        <div class="lp-cta">${meter()}${G.sub ? '' : gateButtons()}</div></section>`;
    $('#moreTopics').onclick = () => { allTopics = !allTopics; render(); };
  }

  function filterList(f) {
    if (f === 'marked') return QUESTIONS.filter((q) => S.m.includes(q.n));
    if (f === 'missed') return QUESTIONS.filter((q) => S.a[q.n] && !S.a[q.n].ok);
    if (f === 'new') return QUESTIONS.filter((q) => !S.a[q.n]);
    if (/^t\d+$/.test(f)) return QUESTIONS.filter((q) => q.y === 2025 && q.s === TOPICS[+f.slice(1)]);
    if (/^d[A-Z]+$/.test(f)) return QUESTIONS.filter((q) => q.y === f.slice(1));
    if (f === 'coc') return QUESTIONS.filter((q) => q.y === 'COC');
    if (/^c\d+$/.test(f)) return QUESTIONS.filter((q) => q.y === 'COC' && q.s === COC_PARTS[+f.slice(1)]);
    if (/^\d{4}$/.test(f)) return QUESTIONS.filter((q) => q.y === +f);
    return QUESTIONS.slice();
  }

  function practice(f) {
    if (!P || P.f !== f) {
      const list = filterList(f);
      const first = list.findIndex((q) => !S.a[q.n]);
      P = { f, list, i: Math.max(first, 0) };
    }
    const isTopic = /^t\d+$/.test(f);
    const isCocPart = /^c\d+$/.test(f);
    const isCoc = f === 'coc' || isCocPart;
    const isYear = /^\d{4}$/.test(f) || isTopic || isCoc;
    const chips = (isYear ? [['all', 'All exams'], ['2025', 'EHPLE 2025'], ['coc', 'COC Licensure']] : [['all', 'All'], ...YEARS.map((y) => [yKey(y), lbl(y)]), ['new', 'Unanswered'], ['missed', 'Missed'], ['marked', 'Bookmarked']])
      .map(([k, l]) => `<a class="chip ${k === f || (isTopic && k === '2025') || (isCocPart && k === 'coc') || (/^\d{4}$/.test(f) && k === f) ? 'on' : ''}" href="#/practice/${k}">${l}</a>`).join('');
    const topicSel = (f === '2025' || isTopic) ? `<div class="row" style="margin:0 0 12px"><label for="topicSel" style="color:var(--muted)">Topic</label>
      <select id="topicSel"><option value="2025">All EHPLE topics</option>${TOPICS.map((t, i) => `<option value="t${i}" ${f === 't' + i ? 'selected' : ''}>${icon(t)} ${esc(t)}</option>`).join('')}</select></div>` : '';
    const cocSel = isCoc ? `<div class="row" style="margin:0 0 12px"><label for="cocSel" style="color:var(--muted)">Part</label>
      <select id="cocSel"><option value="coc">All COC parts</option>${COC_PARTS.map((t, i) => `<option value="c${i}" ${f === 'c' + i ? 'selected' : ''}>${cocIcon(t)} ${esc(t)}</option>`).join('')}</select></div>` : '';
    if (!P.list.length) {
      app.innerHTML = `<div class="chips">${chips}</div><div class="empty">No questions here yet. ${f === 'missed' ? 'Questions you answer wrongly will appear here.' : f === 'marked' ? 'Tap Bookmark on any question to save it here.' : ''}</div>`;
      return;
    }
    const q = P.list[P.i], r = S.a[q.n];
    const done = P.list.filter((x) => S.a[x.n]).length, okc = P.list.filter((x) => S.a[x.n] && S.a[x.n].ok).length;
    const grid = P.list.map((x, i) => {
      const a = S.a[x.n];
      return `<button data-i="${i}" title="Q${i + 1}${x.s ? ' · ' + esc(x.s) : ' · ' + lbl(x.y)}" class="${i === P.i ? 'cur ' : ''}${a ? (a.ok ? 'ok' : 'bad') : ''}" aria-label="Question ${i + 1}">${i + 1}</button>`;
    }).join('');
    const isSet = isYear || /^d[A-Z]+$/.test(f);
    const endBox = isSet && done === P.list.length ? `<section class="gate"><h3>Exam completed</h3><p>You scored ${okc} of ${done} (${pct(okc, done)}%). Restarting clears your answers for this part only.</p><div class="row" style="justify-content:center"><button type="button" class="btn" id="restart">Restart the exam</button><button type="button" class="btn ghost" id="closeExam">Close</button></div></section>` : '';
    app.innerHTML = `
      <div class="chips" style="margin-top:14px">${chips}</div>${topicSel}${cocSel}
      <p style="margin:0 0 10px">${meter()}</p>
      <div class="prog"><div class="bar"><i style="width:${pct(done, P.list.length)}%"></i></div><small>${done} of ${P.list.length} answered${done ? ' · ' + pct(okc, done) + '% correct' : ''}</small></div>
      <div class="row sp" style="margin:12px 0 10px"><b>Question ${P.i + 1} of ${P.list.length}</b>
        <button class="chip ${S.m.includes(q.n) ? 'on' : ''}" id="mark">${S.m.includes(q.n) ? '★ Bookmarked' : '☆ Bookmark'}</button></div>
      ${card(q, { picked: r && r.p, reveal: !!r, locked: locked() && !r })}
      ${endBox}
      <div class="row sp stick" style="margin-top:14px">
        <button class="btn ghost" id="prev" ${P.i === 0 ? 'disabled' : ''}>Previous</button>
        <button class="btn" id="next" ${P.i === P.list.length - 1 ? 'disabled' : ''}>Next</button></div>
      <div class="nav" id="grid">${grid}</div>`;
    $('#prev').onclick = () => { P.i--; render(); scrollTo(0, 0); };
    $('#next').onclick = () => { P.i++; render(); scrollTo(0, 0); };
    if ($('#restart')) $('#restart').onclick = () => { P.list.forEach((x) => { delete S.a[x.n]; }); save(); P.i = 0; render(); scrollTo(0, 0); };
    if ($('#closeExam')) $('#closeExam').onclick = () => { P = null; location.hash = '#/home'; scrollTo(0, 0); };
    $('#mark').onclick = () => { const k = S.m.indexOf(q.n); k < 0 ? S.m.push(q.n) : S.m.splice(k, 1); save(); render(); };
    $('#grid').onclick = (e) => { const b = e.target.closest('button'); if (b) { P.i = +b.dataset.i; render(); scrollTo(0, 0); } };
    if ($('#cocSel')) $('#cocSel').onchange = (e) => { location.hash = '#/practice/' + e.target.value; };
    if ($('#topicSel')) $('#topicSel').onchange = (e) => { location.hash = '#/practice/' + e.target.value; };
  }

  function fmt(s) { s = Math.max(0, s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }

  function mock() {
    if (!G.sub) { app.innerHTML = `<section class="hero panel"><h1>Timed mock exam</h1><p class="lede">Full-length mock exams are for subscribers.</p></section><div style="margin-top:16px">${gate('Subscribe to unlock mock exams')}</div>`; return; }
    if (!M) {
      app.innerHTML = `<section class="hero panel"><h1>Timed mock exam</h1>
        <p class="lede">Random questions from all exams, the EHPLE 2025 practice test and the COC licensure exams. Answers and explanations stay hidden until you submit. You get 14 seconds per question.</p>
        <div class="row"><label for="cnt">Questions</label><select id="cnt"><option>25</option><option selected>50</option><option>100</option></select>
        <button class="btn light" id="go">Start exam</button></div></section>`;
      $('#go').onclick = () => {
        const n = +$('#cnt').value;
        const pool = QUESTIONS.filter(usable).sort(() => Math.random() - 0.5).slice(0, n);
        M = { list: pool, i: 0, ans: {}, end: Date.now() + n * 14000, done: false };
        M.t = setInterval(tick, 1000);
        render();
      };
      return;
    }
    if (M.done) return results();
    const q = M.list[M.i];
    const grid = M.list.map((x, i) => `<button data-i="${i}" title="Question ${i + 1}" class="${i === M.i ? 'cur ' : ''}${M.ans[x.n] ? 'sel' : ''}">${i + 1}</button>`).join('');
    const ansd = Object.keys(M.ans).length;
    app.innerHTML = `
      <div class="row sp" style="margin:16px 0 8px"><b>Question ${M.i + 1} of ${M.list.length}</b><span class="timer" id="clock">${fmt(Math.round((M.end - Date.now()) / 1000))}</span></div>
      <div class="prog"><div class="bar"><i style="width:${pct(ansd, M.list.length)}%"></i></div><small>${ansd} of ${M.list.length} answered</small></div>
      <div style="margin-top:12px">${card(q, { picked: M.ans[q.n], reveal: false })}</div>
      <div class="row sp stick" style="margin-top:14px">
        <button class="btn ghost" id="prev" ${M.i === 0 ? 'disabled' : ''}>Previous</button>
        ${M.i === M.list.length - 1 ? '<button class="btn" id="fin">Submit exam</button>' : '<button class="btn" id="next">Next</button>'}</div>
      <div class="nav" id="grid">${grid}</div>
      <p style="margin-top:16px"><button class="chip" id="fin2">Submit now</button></p>`;
    $('#prev').onclick = () => { M.i--; render(); };
    if ($('#next')) $('#next').onclick = () => { M.i++; render(); };
    const fin = () => { const left = M.list.length - Object.keys(M.ans).length; if (!left) return finish(); const run = M; ask({ icon: '📝', title: 'Submit your exam?', text: left + ' question(s) unanswered.', ok: 'Submit anyway', cancel: 'Keep working' }, () => { if (M === run && !M.done) finish(); }); };
    if ($('#fin')) $('#fin').onclick = fin;
    $('#fin2').onclick = fin;
    $('#grid').onclick = (e) => { const b = e.target.closest('button'); if (b) { M.i = +b.dataset.i; render(); } };
  }
  function tick() {
    const left = Math.round((M.end - Date.now()) / 1000), c = $('#clock');
    if (left <= 0) return finish();
    if (c) { c.textContent = fmt(left); c.classList.toggle('low', left < 120); }
  }
  function finish() {
    clearInterval(M.t); M.done = true;
    M.list.forEach((q) => { const p = M.ans[q.n]; if (p) S.a[q.n] = { p, ok: p === q.a, t: Date.now() }; });
    save(); render();
  }
  function results() {
    const ok = M.list.filter((q) => M.ans[q.n] === q.a).length, n = M.list.length, p = pct(ok, n);
    const wrong = M.list.filter((q) => M.ans[q.n] !== q.a);
    const msg = p >= 80 ? 'Excellent work.' : p >= 60 ? 'Good progress. Keep going.' : 'Keep practising. Review what you missed below.';
    const g = {};
    M.list.forEach((q) => { const k = q.y === 2025 ? q.s : lbl(q.y); (g[k] = g[k] || { n: 0, ok: 0 }).n++; if (M.ans[q.n] === q.a) g[k].ok++; });
    const rows = Object.entries(g).sort((a, b) => a[1].ok / a[1].n - b[1].ok / b[1].n).map(([k, v]) => {
      const x = pct(v.ok, v.n);
      return `<div class="brk"><span>${esc(k)}</span><b>${v.ok}/${v.n}</b><div class="bar ${x < 50 ? 'low' : ''}"><i style="width:${x}%"></i></div></div>`;
    }).join('');
    app.innerHTML = `<section class="hero panel result">${ring(p, 150)}<div><h1 style="margin:0 0 6px">${ok} of ${n} correct</h1><p class="lede" style="margin:0">${msg}</p>
      <div class="row" style="margin-top:14px"><button class="btn light" id="restart">Restart the exam</button><button class="btn light" id="again">New mock exam</button><button class="btn light" id="closeExam">Close</button><a class="btn ghost-w" href="#/practice/missed">Practise missed</a></div></div></section>
      <section class="sec"><h2>Results by ${Object.keys(g).some((k) => TOPICS.includes(k)) ? 'topic and exam' : 'exam'}</h2><p style="color:var(--muted);margin-top:-4px">Weakest first.</p>${rows}</section>
      ${wrong.length ? '<h2>Review what you missed</h2>' : ''}
      ${wrong.map((q) => `<div style="margin:18px 0">${card(q, { picked: M.ans[q.n], reveal: true })}</div>`).join('')}`;
    $('#again').onclick = () => { M = null; render(); };
    $('#restart').onclick = () => { M = { list: M.list, i: 0, ans: {}, end: Date.now() + M.list.length * 14000, done: false }; M.t = setInterval(tick, 1000); render(); scrollTo(0, 0); };
    $('#closeExam').onclick = () => { M = null; location.hash = '#/home'; scrollTo(0, 0); };
  }

  function progress() {
    const st = stats();
    const rows = YEARS.map((y) => {
      const qs = QUESTIONS.filter((q) => q.y === y), d = qs.filter((q) => S.a[q.n]), c = d.filter((q) => S.a[q.n].ok).length;
      return `<div class="stat" style="--acc:${ACC[y]}"><b>${y === 2025 ? 'EHPLE 2025 practice test' : y === 'COC' ? 'COC licensure exam' : DEPT[y] ? DEPT[y] : y + ' exam'}</b><span>${d.length} / ${qs.length} answered</span>
        <small>${d.length ? pct(c, d.length) + '% correct' : 'Not started'}</small><span></span>
        <div class="bar" style="grid-column:1/-1"><i style="width:${pct(d.length, qs.length)}%"></i></div></div>`;
    }).join('');
    const trows = TOPICS.map((t, i) => {
      const qs = QUESTIONS.filter((q) => q.y === 2025 && q.s === t), d = qs.filter((q) => S.a[q.n]), c = d.filter((q) => S.a[q.n].ok).length;
      return `<a class="brk lnk" href="#/practice/t${i}"><span>${icon(t)} ${esc(t)}</span><b>${d.length ? pct(c, d.length) + '%' : '–'}</b><div class="bar ${d.length && pct(c, d.length) < 50 ? 'low' : ''}"><i style="width:${pct(d.length, qs.length)}%"></i></div></a>`;
    }).join('');
    const crows = COC_PARTS.map((t, i) => {
      const qs = QUESTIONS.filter((q) => q.y === 'COC' && q.s === t), d = qs.filter((q) => S.a[q.n]), c = d.filter((q) => S.a[q.n].ok).length;
      return `<a class="brk lnk" href="#/practice/c${i}"><span>${cocIcon(t)} ${esc(t)}</span><b>${d.length ? pct(c, d.length) + '%' : '–'}</b><div class="bar ${d.length && pct(c, d.length) < 50 ? 'low' : ''}"><i style="width:${pct(d.length, qs.length)}%"></i></div></a>`;
    }).join('');
    app.innerHTML = `<section class="hero panel result">${ring(st.p, 120)}<div><h1 style="margin:0 0 6px">Your progress</h1>
      <p class="lede" style="margin:0">${st.n} answered, ${st.ok} correct. Saved on this device only.</p></div></section>
      <section class="sec">${rows}</section>
      <section class="sec"><h2>EHPLE topics</h2><p style="color:var(--muted);margin-top:-4px">Bar shows how much you have answered. The figure is your score in that topic.</p>${trows}</section>
      <section class="sec"><h2>COC licensure parts</h2><p style="color:var(--muted);margin-top:-4px">Bar shows how much you have answered. The figure is your score in that part.</p>${crows}</section>
      <p><button class="btn ghost" id="reset">Reset progress</button></p>`;
    $('#reset').onclick = () => ask({ icon: '🗑️', title: 'Reset progress?', text: 'Erase all answers and bookmarks on this device? This cannot be undone.', ok: 'Yes, erase', cancel: 'Cancel', danger: true }, () => { S = { a: {}, m: [] }; save(); P = null; render(); });
  }


  /* ---------- reading material ---------- */
  const MATERIALS = [
    { f: 'ehple-nursing-practice-test-2025.pdf', t: 'EHPLE Nursing Practice Test 2025', d: 'All 200 EHPLE questions with answers and every wrong choice explained. Corrected edition.', p: 101, z: '0.4 MB', free: true },
    { f: 'cardiovascular-disorders.pdf', t: 'Cardiovascular Disorders', d: '40 common cardiovascular disorders, NCLEX nursing guide.', p: 201, z: '1.6 MB' },
    { f: 'respiratory-disorders.pdf', t: 'Respiratory Disorders', d: '40 respiratory disorders: assessment and nursing care for clinicals, exit exams and NCLEX-RN.', p: 195, z: '1.6 MB' },
    { f: 'gastrointestinal-guide.pdf', t: 'Gastrointestinal Master Guide', d: '40 common GI disorders with 205 case-based MCQs. Medical-surgical nursing.', p: 150, z: '2.1 MB' },
    { f: 'genitourinary-disorders.pdf', t: 'Genitourinary Tract Disorders', d: 'Comprehensive nursing guide to genitourinary disorders, NCLEX focus.', p: 136, z: '7.7 MB' },
    { f: 'nclex-gold.pdf', t: 'NCLEX Gold Tips', d: 'Comprehensive nursing short and memorizable golden tips, NCLEX focus.', p: 136, z: '1.97 MB' },
    { f: 'mental-health-disorders.pdf', t: 'Mental Health Nursing', d: '40 psychiatric disorders made easy, with NCLEX and DSM-5 focus.', p: 326, z: '0.9 MB' },
    { f: 'fundamentals-of-nursing.pdf', t: 'Fundamentals of Nursing', d: 'Complete unit-by-unit NCLEX-RN guide to the fundamentals.', p: 108, z: '1.2 MB' }
  ];
  function reading() {
    app.innerHTML = `<section class="hero panel"><h1>Reading material</h1>
      <p class="lede">${MATERIALS.length} study guides. Read them online or download a copy for offline study.</p>
      ${G.sub ? '' : `<p class="lede" style="margin-top:10px">1 of ${MATERIALS.length} guides is free. Subscribe YouTube channel to continue for free.</p>`}
      <input class="search" id="rs" type="search" placeholder="Search guides, e.g. heart, mental" aria-label="Search guides"></section>
      ${G.sub ? '' : `<div class="gate" style="margin-top:16px"><span class="ytmark" aria-hidden="true">▶</span><h3>Unlock all ${MATERIALS.length} study guides</h3><p>Subscribe YouTube channel to continue for free.</p>${gateButtons()}</div>`}
      <div class="books" id="books"></div>`;
    const draw = (term) => {
      const list = MATERIALS.filter((m) => (m.t + ' ' + m.d).toLowerCase().includes(term));
      $('#books').innerHTML = list.length ? list.map((m) => `<article class="book ${G.sub || m.free ? '' : 'lock'}"><div class="spine"></div><div class="bk">
        <h3>${esc(m.t)}</h3><p>${esc(m.d)}</p><small>${m.p} pages · PDF · ${m.z}${m.free && !G.sub ? ' · Free' : ''}</small>
        ${G.sub || m.free ? `<div class="row"><a class="btn" href="materials/${m.f}" target="_blank" rel="noopener">Read online</a>
        <a class="btn ghost" href="materials/${m.f}" download>Download</a></div>` : '<div class="row"><button class="btn ghost" disabled>🔒 Locked until you subscribe</button></div>'}</div></article>`).join('') : '<div class="empty">No guide matches your search.</div>';
    };
    draw('');
    $('#rs').oninput = (e) => draw(e.target.value.trim().toLowerCase());
  }

  /* ---------- events ---------- */
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.opt');
    if (!b || b.disabled) return;
    const n = +b.dataset.n, k = b.dataset.k, q = byN[n];
    if (M && !M.done && location.hash.startsWith('#/mock')) M.ans[n] = k;
    else if (!S.a[n]) { if (locked()) return render(); S.a[n] = { p: k, ok: k === q.a, t: Date.now() }; if (!G.sub) { G.used++; saveG(); } save(); }
    render();
  });
  document.addEventListener('keydown', (e) => {
    if (e.target.matches('select,input') || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight' && $('#next') && !$('#next').disabled) $('#next').click();
    if (e.key === 'ArrowLeft' && $('#prev') && !$('#prev').disabled) $('#prev').click();
  });

  function render() {
    const [v, arg] = location.hash.replace(/^#\/?/, '').split('/');
    const name = v || 'home';
    app.className = name === 'home' ? '' : 'narrow';
    const tk = $('#ticker'); if (tk) tk.hidden = name !== 'home';
    document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('on', a.dataset.nav === name));
    if (name === 'practice') practice(arg || 'all');
    else if (name === 'mock') mock();
    else if (name === 'progress') progress();
    else if (name === 'reading') reading();
    else home();
  }
  const menuBtn = $('#menuBtn'), topBar = $('.top');
  const setMenu = (open) => { topBar.classList.toggle('open', open); menuBtn.setAttribute('aria-expanded', open); };
  menuBtn.onclick = () => setMenu(!topBar.classList.contains('open'));
  document.addEventListener('click', (e) => { if (!e.target.closest('.top')) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
  addEventListener('hashchange', () => { setMenu(false); render(); scrollTo(0, 0); });

  /* ---------- light / dark ---------- */
  const root = document.documentElement, themeBtn = $('#themeBtn');
  const curTheme = () => root.dataset.theme || (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light');
  const paintTheme = () => { const d = curTheme() === 'dark'; themeBtn.textContent = d ? '☀' : '☾'; themeBtn.setAttribute('aria-label', d ? 'Switch to light mode' : 'Switch to dark mode'); };
  themeBtn.onclick = () => { const n = curTheme() === 'dark' ? 'light' : 'dark'; root.dataset.theme = n; try { localStorage.setItem('nsh-theme', n); } catch (e) {} paintTheme(); };
  paintTheme();

  const tkEl = $('#ticker');
  if (tkEl) {
    const msgs = [`${CFG.free} free questions to try`, `${QUESTIONS.length} real exit exam and EHPLE questions`, 'Every option explained', 'Timed mock exams', 'Free study guides in PDF', 'Subscribe YouTube channel to continue for free'];
    const one = msgs.map((m) => `<span>${esc(m)}</span>`).join('');
    tkEl.innerHTML = `<div class="tk-track" aria-hidden="true">${one}${one}</div><p class="sr">${esc(msgs.join('. '))}.</p>`;
    render();
  }
  render();
  cameBack(); // phones may reload the page after the YouTube app

  /* ---------- offline support ---------- */
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
})();
