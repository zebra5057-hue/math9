'use strict';
/* תצוגת מורה לדפי הנושאים: נפתחת רק בכתובת שמסתיימת ב-#teacher, ואין אליה קישור בדפי התלמידים.
   כל דף נושא מגדיר window.TEACHER = {title, make, M}:
   make() מחזירה את כל שאלות התרגול, ו-M מציגה את הביטויים המתמטיים של הדף. */
(() => {
  const on = location.hash === '#teacher';
  addEventListener('hashchange', () => { if (on || location.hash === '#teacher') location.reload(); });
  const T = window.TEACHER;
  if (!on || !T) return;
  const M = s => T.M('' + s);

  document.head.insertAdjacentHTML('beforeend', `<style>
  .tv{max-width:760px;margin:0 auto;display:grid;gap:16px}
  .tv .tools{display:flex;flex-wrap:wrap;gap:8px}
  .tv .tools button{flex:0 1 auto;padding:4px 16px}
  .tv .q{break-inside:avoid}
  .tv ol.o{list-style:none;margin:6px 0 0;padding:0;display:grid;gap:6px}
  .tv ol.o.pics{grid-template-columns:1fr 1fr}
  .tv ol.o li{border:2px solid var(--line);border-radius:10px;padding:5px 12px}
  .tv ol.o li.r{border-color:var(--ok);background:var(--okbg);font-weight:700}
  .tv .a{color:var(--ok);font-weight:700}
  .tv td .a{font-size:1.1em}
  .tv .blank{display:inline-block;width:5em;border-bottom:2px solid var(--soft)}
  @media print{.tv .tools,.home,.tv .tnote{display:none!important}body{background:#fff;font-size:15px}}
  </style>`);

  let show = true, qs = T.make();
  const val = (a, u = '') => {
    if (!show) return `<span class="blank"></span> ${u}`;
    const tight = u === '%' || u === '°';
    const v = a === 'x' ? M('{x}') : `<bdi dir="ltr">${a}${tight ? u : ''}</bdi>`;
    return `<span class="a">${v}${tight ? '' : ' ' + u}</span>`;
  };
  const parts = ps => ps.map((p, i) => {
    if (p.cell) return i ? '' : `<table><tr><td></td><th>אחוזים</th><th>${p.cell.u}</th></tr>
      <tr><th>${p.cell.la}</th><td>${val(ps[0].a)}</td><td>${val(ps[1].a)}</td></tr>
      <tr><th>${p.cell.lb}</th><td>${val(ps[2].a)}</td><td>${val(ps[3].a)}</td></tr></table>`;
    if (p.o) return `<div><b>${M(p.l)}</b><ol class="o${p.pics ? ' pics' : ''}">${p.o.map((o, j) =>
      `<li class="${show && j === p.a ? 'r' : ''}">${show && j === p.a ? '✓ ' : ''}${M(o)}</li>`).join('')}</ol></div>`;
    return `<p>${M(p.l)}${/[:?]$/.test(p.l) ? '' : ':'} ${val(p.a, p.u)}</p>`;
  }).join('');
  const fig = f => !f ? '' : typeof f === 'string' ? f : f.svg('סרטוט לשאלה', 340);
  const sol = s => [].concat(s).map(x => /^<(table|div|p)/.test(x) ? M(x) : `<p>${M(x)}</p>`).join('');

  const main = document.querySelector('main');
  main.innerHTML = `<div class="tv"><div class="tools" style="justify-content:space-between"><a class="home" href="../teacher.html">לעמוד המורה</a></div>
    <h1>${T.title}: תצוגת מורה</h1>
    <p class="tnote">כל ${qs.length} שאלות התרגול עם התשובות. המספרים משתנים בכל כניסה, ולכן כל תלמיד מקבל מספרים אחרים באותם סוגי שאלות.</p>
    <div class="tools"><button type="button" class="main" id="tv-new">מספרים אחרים</button><button type="button" id="tv-ans"></button><button type="button" id="tv-print">הדפסה</button><button type="button" id="tv-exit">תצוגת תלמיד</button></div>
    <div id="tv-list" class="stack"></div></div>`;
  const $ = s => main.querySelector(s);
  // הסרטוט משלים את עצמו פעם אחת בלבד, ולכן שומרים אותו כטקסט
  let figs = qs.map(q => fig(q.f));
  function draw() {
    $('#tv-ans').textContent = show ? 'הסתרת התשובות' : 'הצגת התשובות';
    $('#tv-list').innerHTML = qs.map((q, i) => `<div class="card stack q"><h2>שאלה ${i + 1}${q.t ? ': ' + q.t : ''}</h2><p>${M(q.q)}</p>${figs[i]}${parts(q.p)}${show ? `<div class="msg"><b>פתרון</b>${sol(q.s)}</div>` : ''}</div>`).join('');
  }
  $('#tv-new').onclick = () => { qs = T.make(); figs = qs.map(q => fig(q.f)); draw(); };
  $('#tv-ans').onclick = () => { show = !show; draw(); };
  $('#tv-print').onclick = () => print();
  $('#tv-exit').onclick = () => { location.hash = ''; };
  draw();
})();
