/* מצב הערות (מקש N), כמו במצגות של גיא. נטען בכל דפי האתר.
   N פותח וסוגר. במצב הערות לחיצה על מקום בדף פותחת שם הערה, ולא מפעילה שום דבר בדף עצמו.
   כל הערה זוכרת את הדף, את השלב (לשונית או שאלה), את האלמנט שמתחת ללחיצה ואת ערכי הפקדים.
   ההערות של כל הדפים נשמרות יחד ב-localStorage של הדפדפן.
   לקריאה מהקונסולה: Notes.all() מחזיר את ההערות, Notes.clear() מוחק את כולן. */
(function () {
  if (window.Notes) return;
  const KEY = 'math9Notes';
  const ROOT = new URL('.', document.currentScript.src).pathname;         // the site's root folder
  const file = decodeURIComponent(location.pathname.startsWith(ROOT) ? location.pathname.slice(ROOT.length) : location.pathname) || 'index.html';
  const pageNow = () => file + (/^#\/./.test(location.hash) ? location.hash : '');   // the home page's screens are #/... addresses
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } };
  const store = list => localStorage.setItem(KEY, JSON.stringify(list));
  const mine = () => load().filter(n => n.page === pageNow());
  let mode = false, lastStep = '', lastPage = '';

  const css = document.createElement('style');
  css.textContent = `
    #notesLayer { position: fixed; inset: 0; z-index: 9000; display: none; cursor: crosshair; outline: 4px solid rgba(230,140,0,.55); outline-offset: -4px; direction: ltr; overflow: hidden; }
    #notesBar { position: fixed; top: 0; left: 0; right: 0; z-index: 9100; display: none; flex-wrap: wrap; gap: 6px 14px; align-items: center;
      direction: rtl; padding: 8px 16px; background: #fff4dc; border-bottom: 2px solid #e68c00; font: 15px/1.5 "Segoe UI",Arial,sans-serif; color: #333; }
    #notesBar button, .noteEd button { white-space: nowrap; font: 14px/1.5 "Segoe UI",Arial,sans-serif; padding: 4px 12px; border: 1px solid #c77a00; background: #fff; color: #333; border-radius: 6px; cursor: pointer; }
    #notesBar button:hover, .noteEd button:hover { background: #ffe7b3; }
    #notesBar button, .noteEd button { width: auto; min-height: 0; margin: 0; font-weight: 400; }
    .notePin.other { opacity: .45; }
    .notePin { position: absolute; width: 28px; height: 28px; margin: -14px 0 0 -14px; border-radius: 50% 50% 50% 0; background: #e68c00; color: #fff;
      font: bold 15px/1 "Segoe UI",Arial,sans-serif; display: flex; align-items: center; justify-content: center; cursor: pointer; box-shadow: 0 2px 6px rgba(0,0,0,.35); }
    .noteGen { position: absolute; left: 20px; max-width: min(480px, calc(100vw - 40px)); direction: rtl; background: #fff4dc; color: #333; border: 2px solid #e68c00;
      border-radius: 10px; padding: 8px 14px; font: 15px/1.5 "Segoe UI",Arial,sans-serif; cursor: default; }
    .noteItem { cursor: pointer; margin-top: 4px; }
    .noteItem:hover { text-decoration: underline; }
    .noteEd { box-sizing: border-box; position: absolute; width: min(400px, calc(100vw - 24px)); direction: rtl; background: #fff; color: #333; border: 2px solid #e68c00; border-radius: 10px; padding: 12px;
      box-shadow: 0 6px 20px rgba(0,0,0,.3); cursor: default; z-index: 2; }
    .noteHead { font: 13px/1.4 "Segoe UI",Arial,sans-serif; color: #8a5300; margin-bottom: 8px; overflow-wrap: anywhere; }
    .noteEd textarea { display: block; box-sizing: border-box; margin: 0; width: 100%; height: 110px; font: 16px/1.5 "Segoe UI",Arial,sans-serif; padding: 8px; background: #fff; color: #222; border: 1px solid #c9a46a; border-radius: 4px; }
    .noteBtns { display: flex; gap: 8px; margin-top: 8px; }
    body.noting header.bar { top: var(--notesbar) !important; }`;
  document.head.append(css);

  const layer = document.createElement('div'); layer.id = 'notesLayer';
  const bar = document.createElement('div'); bar.id = 'notesBar';
  bar.innerHTML = '<b>מצב הערות</b><span>לחצו על מקום בדף כדי להשאיר שם הערה</span>' +
    '<button type="button" data-a="gen">הערה כללית לדף</button><button type="button" data-a="save">שמור הערות לקובץ</button>' +
    '<span data-count></span><button type="button" data-a="close">סגור (N)</button>';
  document.body.append(layer, bar);

  /* ---------- what is under the click ---------- */
  function text(e) {                       // formulas as their TeX source, not KaTeX's doubled text
    if (!e.querySelector('.katex')) return (e.innerText || e.textContent).replace(/\s+/g, ' ').trim().slice(0, 80);
    const c = e.cloneNode(true);
    c.querySelectorAll('.katex-html .msupsub').forEach(p => p.prepend('^'));   // this site renders KaTeX without the TeX source
    c.querySelectorAll('.katex').forEach(k => { const a = k.querySelector('annotation'); k.replaceWith('$' + (a ? a.textContent : k.textContent) + '$'); });
    return c.textContent.replace(/\s+/g, ' ').trim().slice(0, 80);
  }
  function describe(t) {
    if (!t || !t.closest) return '';
    if (t.closest('svg') && !t.closest('button, a')) return 'איור';
    const near = t.closest('button, a, label, .ctl, .f, .chip, .msg, tr, li, p, h1, h2, h3, .qtext, .qfx, .qq, .qf, .card, .inset');
    return near ? text(near) : '';
  }
  function selector(e) {                   // a path to the element, from the nearest id down
    const parts = [];
    for (; e && e !== document.body && e !== document.documentElement; e = e.parentElement) {
      if (e.id) { parts.unshift('#' + CSS.escape(e.id)); return parts.join(' > '); }
      const same = [...e.parentElement.children].filter(x => x.tagName === e.tagName);
      parts.unshift(e.tagName.toLowerCase() + ':nth-of-type(' + (same.indexOf(e) + 1) + ')');
    }
    return ['body', ...parts].join(' > ');
  }
  const seen = e => e && e.getClientRects().length > 0;
  function title() { const h = document.querySelector('h1'); return file === 'index.html' && h ? text(h) : document.title; }
  function step() {                        // what a step is in a deck: the open tab, the question on the screen
    const out = [], add = e => { if (seen(e) && text(e)) out.push(text(e)); };
    document.querySelectorAll('[role="tab"][aria-selected="true"]').forEach(add);
    add(document.querySelector('#q-num'));
    add(document.querySelector('#prac h2'));
    const run = document.querySelector('#run');                              // the quiz: before the start and after the end
    if (run && !seen(run)) out.push(seen(document.querySelector('#done')) ? 'מסך התוצאות' : 'מסך הפתיחה');
    const proof = document.querySelector('#psteps');
    if (seen(proof)) out.push('שלב ' + proof.children.length);
    return out.join(', ');
  }
  function state() {                       // the controls' values when the note was written
    const out = [];
    ['#q-text', '#q-fx', '#prac form > p'].forEach(s => { const e = document.querySelector(s); if (seen(e) && text(e)) out.push(text(e)); });   // the questions are random
    document.querySelectorAll('input, select').forEach(e => {
      if (!seen(e)) return;
      if ((e.type === 'radio' && !e.checked)) return;
      out.push((e.type === 'radio' ? e.name : e.id || e.name) + '=' + (e.type === 'checkbox' ? e.checked : e.value));
    });
    document.querySelectorAll('button[aria-pressed="true"]').forEach(b => seen(b) && out.push((b.id || text(b)) + '=on'));
    return out.join(', ');
  }
  function place(n) {                      // the pin's place in the window now
    let e = null;
    try { e = document.querySelector(n.sel); } catch (err) { /* an old path */ }
    const r = e && e.getBoundingClientRect();
    if (r && r.width && r.height) return [r.left + n.fx * r.width, r.top + n.fy * r.height];
    return [n.x - scrollX, n.y - scrollY]; // the element is gone: the place on the page
  }

  /* ---------- drawing ---------- */
  function movePins() {
    if (!mode) return;
    const list = mine();
    layer.querySelectorAll('.notePin').forEach(p => {
      const n = list.find(m => m.id === p.dataset.id);
      if (n) { const [x, y] = place(n); p.style.left = x + 'px'; p.style.top = y + 'px'; }
    });
  }
  function render() {
    const open = layer.querySelector('.noteEd');
    layer.textContent = '';
    bar.style.display = mode ? 'flex' : 'none';
    layer.style.display = mode ? 'block' : 'none';
    document.body.style.paddingTop = mode ? bar.offsetHeight + 'px' : '';
    document.body.classList.toggle('noting', mode);
    document.body.style.setProperty('--notesbar', bar.offsetHeight + 'px');   // the bar pushes the page down, so the header can get notes too
    if (!mode) return;
    lastStep = step(); lastPage = pageNow();
    const all = load(), list = all.filter(n => n.page === pageNow());
    bar.querySelector('[data-count]').textContent = all.length ? `(${list.length} הערות בדף, ${all.length} בכל האתר)` : '';
    const gen = list.filter(n => !n.sel);
    if (gen.length) {
      const box = document.createElement('div'); box.className = 'noteGen'; box.style.top = bar.offsetHeight + 12 + 'px';
      box.innerHTML = '<b>הערות כלליות לדף:</b>';
      gen.forEach(n => { const d = document.createElement('div'); d.className = 'noteItem'; d.dir = 'auto'; d.textContent = (n.step ? '(' + n.step + ') ' : '') + n.text; d.onclick = () => edit(n); box.append(d); });
      layer.append(box);
    }
    list.filter(n => n.sel).forEach((n, i) => {
      const p = document.createElement('div'); p.className = 'notePin' + (n.step == null || n.step === lastStep ? '' : ' other'); p.dataset.id = n.id;
      p.textContent = i + 1; p.title = (n.step ? n.step + ': ' : '') + n.text; p.onclick = () => edit(n);
      layer.append(p);
    });
    movePins();
    if (open) layer.append(open);
  }

  function edit(n, fresh) {
    if (layer.querySelector('.noteEd')) return;                             // one at a time, so no text is lost
    const ed = document.createElement('div'); ed.className = 'noteEd';
    ed.innerHTML = '<div class="noteHead"></div><textarea dir="auto"></textarea><div class="noteBtns"><button type="button" data-a="ok">שמור (Ctrl+Enter)</button>' +
      (fresh ? '' : '<button type="button" data-a="del">מחק</button>') + '<button type="button" data-a="cancel">ביטול (Esc)</button></div>';
    ed.querySelector('.noteHead').textContent = [n.title, n.step, n.at].filter(Boolean).join(' · ');
    const ta = ed.querySelector('textarea'); ta.value = n.text || '';
    const close = () => { ed.remove(); render(); };
    const remove = () => { store(load().filter(m => m.id !== n.id)); close(); };
    const ok = () => {
      const t = ta.value.trim();
      if (!t) { if (fresh) close(); else remove(); return; }
      const list = load(), old = list.find(m => m.id === n.id);             // read again: another tab may have added notes
      if (old) old.text = t; else list.push(Object.assign(n, { text: t, time: new Date().toISOString() }));
      store(list); close();
    };
    ed.addEventListener('click', ev => {
      const a = ev.target.dataset.a;
      if (a === 'ok') ok(); else if (a === 'cancel') close(); else if (a === 'del') remove();
    });
    ta.addEventListener('keydown', ev => {
      ev.stopPropagation();
      if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) ok(); else if (ev.key === 'Escape') close();
    });
    layer.append(ed);
    const [x, y] = n.sel ? place(n) : [innerWidth / 2, innerHeight / 4];
    ed.style.left = Math.max(12, Math.min(x - ed.offsetWidth / 2, document.documentElement.clientWidth - ed.offsetWidth - 12)) + 'px';
    ed.style.top = Math.max(bar.offsetHeight + 8, Math.min(y + 20, innerHeight - ed.offsetHeight - 12)) + 'px';
    ta.focus();
  }
  const blank = () => ({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), page: pageNow(), title: title(), step: step(), state: state(), at: '' });

  layer.addEventListener('click', e => {                                    // the layer covers the page, so nothing under it reacts
    if (e.target !== layer || layer.querySelector('.noteEd')) return;
    const under = document.elementsFromPoint(e.clientX, e.clientY).find(t => !t.closest('#notesLayer, #notesBar')) || document.body;
    const r = under.getBoundingClientRect();
    edit(Object.assign(blank(), { at: describe(under), sel: selector(under), fx: (e.clientX - r.left) / (r.width || 1), fy: (e.clientY - r.top) / (r.height || 1),
      x: e.clientX + scrollX, y: e.clientY + scrollY, win: innerWidth + 'x' + innerHeight }), true);
  });

  function exportNotes() {
    const all = load(), lines = ['הערות לאתר המתמטיקה', 'נשמר: ' + new Date().toLocaleString('he-IL')];
    [...new Set(all.map(n => n.page))].sort().forEach(p => {
      const list = all.filter(n => n.page === p);
      lines.push('', `=== ${list[0].title} (${p}) ===`);
      list.forEach((n, i) => {
        const where = n.sel ? `ליד: ${n.at || n.sel} (${Math.round(n.fx * 100)}%, ${Math.round(n.fy * 100)}%)` : 'כללי';
        lines.push(`${i + 1}. ${n.step ? n.step + ', ' : ''}${where}: ${n.text}` + (n.state ? `\r\n   [מצב הדף: ${n.state}]` : ''));
      });
    });
    const name = 'הערות - אתר המתמטיקה.txt';
    const blob = new Blob(['﻿' + lines.join('\r\n')], { type: 'text/plain;charset=utf-8' });
    if (window.showSaveFilePicker) {
      showSaveFilePicker({ suggestedName: name, types: [{ description: 'טקסט', accept: { 'text/plain': ['.txt'] } }] })
        .then(h => h.createWritable()).then(w => w.write(blob).then(() => w.close())).catch(() => {});
    } else {
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
    }
  }
  function toggle() {
    if (mode && layer.querySelector('.noteEd')) return;                     // save or cancel the open note first
    mode = !mode;
    if (mode && document.activeElement) document.activeElement.blur();      // arrow keys no longer move a slider
    render();
  }
  bar.addEventListener('click', e => {
    const a = e.target.dataset.a;
    if (a === 'close') toggle(); else if (a === 'save') exportNotes(); else if (a === 'gen') edit(blank(), true);
  });
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (e.target.closest && e.target.closest('textarea, input[type="text"], input[type="number"], input[type="search"], input:not([type])')) return;
    if (e.code === 'KeyN' || ['n', 'N', 'מ'].includes(e.key)) { e.preventDefault(); toggle(); }   // also right after dragging a slider
  });
  // another question, tab or screen: show its notes (the layer itself sits outside <main>, so drawing does not retrigger this)
  let due = 0;
  const changed = () => { if (mode && !due) due = setTimeout(() => { due = 0; if (!mode) return; if (step() !== lastStep || pageNow() !== lastPage) render(); else movePins(); }, 0); };
  const main = document.querySelector('main');
  if (main) new MutationObserver(changed).observe(main, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'class', 'aria-selected'] });
  addEventListener('hashchange', changed);
  addEventListener('scroll', movePins, true);
  addEventListener('resize', () => { if (mode) render(); });
  addEventListener('storage', e => { if (mode && e.key === KEY) render(); });

  /* notes written with the site's previous note mode: bring them in once (the original list is kept under another name) */
  try {
    const OLD = 'makbilit-notes', raw = localStorage.getItem(OLD), old = JSON.parse(raw || '[]');
    if (old.length) {
      const PAGES = { home: 'index.html', 'parabola/learn': 'parabola/index.html', 'parabola/practice': 'parabola/practice.html', 'parabola/quiz': 'parabola/quiz.html' };
      store(load().concat(old.map((o, i) => ({ id: 'old' + i + Date.now().toString(36), page: PAGES[o.page] || 'index.html#/' + o.page, title: 'הערה קודמת', state: '', at: o.about || '',
        sel: ['main', ...(o.el ? o.el.split('.').map(k => ':nth-child(' + k + ')') : [])].join(' > '), fx: o.x, fy: o.y, x: 40, y: 120, text: o.text }))));
      localStorage.setItem(OLD + '-backup', raw);
      localStorage.removeItem(OLD);
    }
  } catch (e) { /* no storage, or a broken old list: leave it */ }

  window.Notes = { all: load, clear: () => { localStorage.removeItem(KEY); render(); } };
})();
