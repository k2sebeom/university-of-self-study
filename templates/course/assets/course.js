/* Course engine (University of Self-Study) — the original lives in templates/course/assets/course.js
 *
 * One file drives both kinds of page:
 *
 *   Hub (course home):   <body data-course="<prefix>" data-page="hub">
 *                        window.COURSE_MODULES = [{ id: 'm1', n: 1, href?, title, desc }]  (inline, before this script)
 *                        <div id="hub-stats"></div> <div id="cards"></div>
 *
 *   Module page:         <body data-course="<prefix>" data-module="m1">   (localStorage keys: <prefix>:m1:…)
 *                        <section class="lesson" id="..." data-title="..."> ... </section>   (one per lesson)
 *                        <div class="check" data-check="id"></div>          (formative check, MODULE_DATA.checks[id])
 *                        <div id="final-quiz"></div>                        (final evaluation, MODULE_DATA.quiz)
 *                        window.MODULE_DATA = { checks: {...}, quiz: {...} } (loaded before this script)
 *
 * Built-in question types (checks and quiz; quiz questions also carry `lo: 'LO1'`):
 *   single  { q, options[], answer: i, fb?[], explain }
 *   multi   { q, options[], answer: [i, j], explain }
 *   match   { q, categories[], items: [{ t, a }], explain }
 *   order   { q, items[] (in the correct order), explain }                    — partial credit: share of items in place
 *   text    { q, answer: string|string[], accept?: [regex], numeric?: { value, tol }, caseSensitive?, fb?: [{ re, msg }], placeholder?, explain }
 *   js      { q, starter, solution, tests: [{ name, expr, expect }], setup?, hint?, explain }   — learner writes JavaScript
 *
 * Extension types: window.COURSE_QUESTION_TYPES[type] = factory, in a script loaded before this file
 *   (factory.taskLabel = 'SQL 과제' sets the check's header). factory(def, { mode, onSolved, id }) →
 *   { el, score(), answered(), lockAndReveal(), solvedRestore() }. Course.codeTask(def, ctx, adapter) builds that
 *   object for "write code, then grade it" tasks, so an engine only supplies an editor and a grader.
 *
 * Declarative content (no JS needed in the module): .tabs > [data-tab], <dfn title="정의"> + <div class="glossary">,
 *   <pre data-lang="…"> (copy button added). Components for demos.js: Course.ui.* (see templates/components.html).
 */
(function () {
  'use strict';

  const doc = document.documentElement;
  const body = document.body;
  const COURSE = body.dataset.course;
  const MODULE = body.dataset.module;
  const PAGE = body.dataset.page || (MODULE ? 'module' : 'other');
  if (!COURSE) console.error('course.js: <body data-course> is missing; progress keys will collide with other courses');

  /* ------------------------------------------------------------------ */
  /* Small helpers                                                       */
  /* ------------------------------------------------------------------ */
  const KEY = (k) => `${COURSE}:${MODULE}:${k}`;
  const store = {
    get(k, d) { try { const v = localStorage.getItem(KEY(k)); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(KEY(k), JSON.stringify(v)); } catch { /* private mode */ } },
  };
  const readJSON = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };

  function setAttrs(el, attrs, svgMode) {
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') svgMode ? el.setAttribute('class', v) : (el.className = v);
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
  }
  function append(el, kids) {
    for (const kid of kids.flat(Infinity)) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(kid));
  }
  /** h('div', { class, html, onclick, ... }, ...children) → HTMLElement */
  const h = (tag, attrs = {}, ...kids) => { const el = document.createElement(tag); setAttrs(el, attrs, false); append(el, kids); return el; };
  /** svg('circle', { cx, cy, r, style: 'fill:var(--accent)' }) → SVGElement. Colors go in `style` (var() does not work in presentation attributes). */
  const svg = (tag, attrs = {}, ...kids) => { const el = document.createElementNS('http://www.w3.org/2000/svg', tag); setAttrs(el, attrs, true); append(el, kids); return el; };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let uidN = 0;
  /** Document-unique id, for SVG <marker>/<clipPath> etc. */
  const uid = (prefix = 'u') => `${prefix}-${++uidN}-${Math.random().toString(36).slice(2, 6)}`;
  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  // Deterministic shuffle (same order on every visit) that never returns the identity order when n > 1.
  function seededShuffle(n, seedStr) {
    let seed = 0;
    for (const ch of String(seedStr)) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
    const a = [...Array(n).keys()];
    for (let tries = 0; tries < 20; tries++) {
      for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      if (n < 2 || a.some((x, i) => x !== i)) return a;
    }
    return a.reverse();
  }
  const textWidth = (str, px = 13) => [...String(str)].reduce((w, c) => w + (c.charCodeAt(0) > 0x2e80 ? px : c === ' ' ? px * 0.3 : px * 0.58), 0);

  /* ------------------------------------------------------------------ */
  /* Theme (auto / light / dark) — a site-wide preference               */
  /* ------------------------------------------------------------------ */
  const THEME_KEY = 'uss:theme';
  const applyTheme = (t) => { if (t === 'light' || t === 'dark') doc.dataset.theme = t; else delete doc.dataset.theme; };
  try { applyTheme(localStorage.getItem(THEME_KEY)); } catch { /* ignore */ }
  function ThemeSwitch() {
    let cur = (() => { try { return localStorage.getItem(THEME_KEY) || 'auto'; } catch { return 'auto'; } })();
    const el = h('div', { class: 'theme-switch', role: 'group', 'aria-label': '화면 테마' });
    const opts = [['auto', '자동'], ['light', '라이트'], ['dark', '다크']];
    const btns = opts.map(([v, label]) => h('button', { type: 'button', 'aria-pressed': String(v === cur), class: v === cur ? 'on' : '', onclick: () => {
      cur = v;
      try { v === 'auto' ? localStorage.removeItem(THEME_KEY) : localStorage.setItem(THEME_KEY, v); } catch { /* ignore */ }
      applyTheme(v);
      btns.forEach((b, i) => { b.classList.toggle('on', opts[i][0] === v); b.setAttribute('aria-pressed', String(opts[i][0] === v)); });
    } }, label));
    el.append(...btns);
    return el;
  }

  /* ------------------------------------------------------------------ */
  /* UI components (Course.ui) — building blocks for demos and engines  */
  /* ------------------------------------------------------------------ */

  /** Feedback() → el with .set(ok, title, html?) and .clear() */
  function Feedback() {
    const fb = h('div', { class: 'feedback', role: 'status', 'aria-live': 'polite' });
    fb.set = (ok, title, html) => {
      fb.className = 'feedback show ' + (ok ? 'good' : 'bad');
      fb.innerHTML = '';
      fb.append(h('strong', {}, title));
      if (html) fb.append(h('div', { html }));
    };
    fb.clear = () => { fb.className = 'feedback'; fb.innerHTML = ''; };
    return fb;
  }

  /**
   * CodeEditor({ value, lang, label, minRows, onRun, onChange, readOnly, placeholder })
   * → { el, textarea, value, setReadOnly(b), focus(), fit() }. Fires 'edit' on el when the learner types.
   * Tab indents (Esc then Tab leaves the editor); Ctrl/⌘+Enter calls onRun. Height follows the line count
   * (works inside hidden lessons, where scrollHeight is 0).
   */
  function CodeEditor({ value = '', lang = '', label, minRows = 3, onRun, onChange, readOnly = false, placeholder } = {}) {
    const ta = h('textarea', { class: 'code-input', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', 'aria-label': label || (lang ? lang + ' 코드' : '코드'), placeholder });
    ta.value = value;
    const fit = () => { ta.rows = Math.max(minRows, ta.value.split('\n').length + 1); };
    const head = (lang || onRun) ? h('div', { class: 'code-head' }, h('span', { class: 'code-lang' }, lang), onRun ? h('span', {}, 'Ctrl/⌘ + Enter로 실행') : null) : null;
    const el = h('div', { class: 'code-editor' }, head, ta);
    let escaped = false;
    ta.addEventListener('input', () => { fit(); onChange && onChange(ta.value); el.dispatchEvent(new Event('edit')); });
    ta.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); onRun && onRun(ta.value); return; }
      if (e.key === 'Escape') { escaped = true; return; }
      if (e.key === 'Tab' && !escaped && !ta.readOnly) {
        e.preventDefault();
        const s0 = ta.selectionStart, s1 = ta.selectionEnd;
        if (e.shiftKey) {
          const ls = ta.value.lastIndexOf('\n', s0 - 1) + 1;
          if (ta.value.slice(ls, ls + 2) === '  ') { ta.setRangeText('', ls, ls + 2, 'preserve'); ta.setSelectionRange(Math.max(ls, s0 - 2), Math.max(ls, s1 - 2)); }
        } else ta.setRangeText('  ', s0, s1, 'end');
        ta.dispatchEvent(new Event('input'));
      }
      escaped = false;
    });
    const api = {
      el, textarea: ta, fit,
      get value() { return ta.value; },
      set value(v) { ta.value = v; fit(); },
      setReadOnly(v) { ta.readOnly = !!v; el.classList.toggle('readonly', !!v); },
      focus() { ta.focus(); },
    };
    api.setReadOnly(readOnly);
    fit();
    return api;
  }

  /**
   * Segmented({ options: [{ value, label }] | ['a', 'b'], value, onChange(value), label })
   * → { el, value } — a one-of-N toggle group (views, modes, presets).
   */
  function Segmented({ options, value, onChange, label } = {}) {
    const opts = options.map((o) => (typeof o === 'object' ? o : { value: o, label: String(o) }));
    let cur = value ?? opts[0]?.value;
    const group = h('div', { class: 'segmented', role: 'group', 'aria-label': label || null });
    const btns = opts.map((o) => h('button', { type: 'button', html: o.label, title: o.title || null, onclick: () => api.set(o.value, true) }));
    group.append(...btns);
    const el = label ? h('div', { class: 'btn-row' }, h('span', { class: 'control-label' }, label), group) : group;
    const paint = () => btns.forEach((b, i) => { const on = opts[i].value === cur; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    const api = {
      el,
      get value() { return cur; },
      set(v, fire) { cur = v; paint(); if (fire && onChange) onChange(v); },
    };
    paint();
    return api;
  }

  /** Switch({ label, checked, onChange(checked) }) → { el, checked } */
  function Switch({ label, checked = false, onChange } = {}) {
    const input = h('input', { type: 'checkbox' });
    input.checked = checked;
    input.addEventListener('change', () => onChange && onChange(input.checked));
    const el = h('label', { class: 'switch' }, input, h('span', { html: label }));
    return { el, input, get checked() { return input.checked; }, set checked(v) { input.checked = v; } };
  }

  /** Range({ label, min, max, step, value, format(v), onInput(v) }) → { el, value } */
  function Range({ label = '', min = 0, max = 100, step = 1, value = min, format = (v) => v, onInput } = {}) {
    const input = h('input', { type: 'range', min, max, step, 'aria-label': label });
    input.value = value;
    const out = h('output', {}, format(+value));
    input.addEventListener('input', () => { out.textContent = format(+input.value); onInput && onInput(+input.value); });
    const el = h('label', { class: 'range' }, h('span', { class: 'control-label', html: label }), input, out);
    return { el, input, get value() { return +input.value; }, set value(v) { input.value = v; out.textContent = format(+v); } };
  }

  /**
   * Table({ columns, rows, cell(value, r, c) → node|string|{ text|html, class }, max, empty, mono, wrap, caption })
   * → element (scrollable wrapper with a sticky header).
   */
  function Table({ columns = [], rows = [], cell, max = 200, empty = '(결과 없음)', mono = true, wrap = false, caption, className = '' } = {}) {
    const t = h('table', { class: ['data-table', mono ? 'mono' : '', wrap ? 'wrap' : '', className].filter(Boolean).join(' ') });
    if (caption) t.append(h('caption', { class: 'visually-hidden' }, caption));
    if (columns.length) t.append(h('thead', {}, h('tr', {}, ...columns.map((c) => h('th', { html: typeof c === 'string' ? esc(c) : c.html ?? esc(c.label) })))));
    const tb = h('tbody');
    if (!rows.length) tb.append(h('tr', {}, h('td', { colspan: Math.max(columns.length, 1), class: 'empty' }, empty)));
    rows.slice(0, max).forEach((r, ri) => {
      tb.append(h('tr', {}, ...r.map((v, ci) => {
        const x = cell ? cell(v, ri, ci) : v;
        if (x && x.nodeType) return x.tagName === 'TD' ? x : h('td', {}, x);
        if (x && typeof x === 'object') return h('td', { class: x.class, title: x.title, html: x.html ?? esc(x.text) });
        return h('td', {}, x == null ? '' : String(x));
      })));
    });
    t.append(tb);
    const el = h('div', { class: 'table-wrap' }, t);
    const outer = rows.length > max ? h('div', {}, el, h('div', { class: 'small' }, `… 처음 ${max}행만 표시 (전체 ${rows.length}행)`)) : el;
    return outer;
  }

  /**
   * TestList(tests, { describe(test) → node|string, title }) → { el, reset(), show(results) → allPassed }
   * results[i] = { ok, why?, detail?: node|html-string } (same order as tests).
   */
  function TestList(tests, { describe, title = '테스트' } = {}) {
    const el = h('div', { class: 'tests' });
    const bodyOf = (t, r) => {
      const b = h('div', { class: 'small' });
      const d = describe ? describe(t) : null;
      if (d) b.append(d.nodeType ? d : h('div', { html: d }));
      if (r && r.detail) b.append(r.detail.nodeType ? r.detail : h('div', { html: r.detail }));
      if (r && !r.ok && r.why) b.append(h('div', { style: 'color:var(--bad)' }, r.why));
      return b;
    };
    const api = {
      el,
      reset() {
        el.innerHTML = '';
        el.append(h('div', { class: 'tests-head' }, `${title} ${tests.length}개`),
          ...tests.map((t) => h('details', { class: 'test' }, h('summary', {}, t.name), bodyOf(t))));
      },
      show(results) {
        el.innerHTML = '';
        const pass = results.filter((r) => r && r.ok).length;
        el.append(h('div', { class: 'tests-head' }, `${title} ${pass} / ${tests.length} 통과`,
          h('span', { class: 'tag ' + (pass === tests.length ? 'good' : 'bad') }, pass === tests.length ? '모두 통과' : `${tests.length - pass}개 실패`)));
        tests.forEach((t, i) => {
          const r = results[i] || { ok: false, why: '실행되지 않았습니다.' };
          el.append(h('details', { class: 'test ' + (r.ok ? 'pass' : 'fail'), open: !r.ok || null }, h('summary', {}, t.name), bodyOf(t, r)));
        });
        return pass === tests.length;
      },
    };
    api.reset();
    return api;
  }

  /**
   * Stepper({ steps: n | labels[], onStep(i), start, autoplay: ms|false, loop })
   * → { el, index, go(i), next(), prev(), reset(), setSteps(n|labels) }. onStep(i) runs for every change (and once now).
   * States are 0 … n-1; state 0 is usually "before anything happened".
   */
  function Stepper({ steps = 1, onStep, start = 0, autoplay = 900, loop = false } = {}) {
    let labels = Array.isArray(steps) ? steps : null;
    let n = labels ? labels.length : steps;
    let i = start, timer = null;
    const count = h('span', { class: 'step-count', 'aria-live': 'polite' });
    const label = h('span', { class: 'step-label' });
    const dots = h('div', { class: 'step-dots', 'aria-hidden': 'true' });
    const first = h('button', { type: 'button', class: 'small', title: '처음', onclick: () => { stop(); api.go(0); } }, '⏮');
    const prev = h('button', { type: 'button', class: 'small', onclick: () => { stop(); api.prev(); } }, '◀ 이전');
    const next = h('button', { type: 'button', class: 'small primary', onclick: () => { stop(); api.next(); } }, '다음 ▶');
    const play = autoplay ? h('button', { type: 'button', class: 'small', onclick: () => (timer ? stop() : startPlay()) }, '▶ 자동') : null;
    const el = h('div', { class: 'stepper' }, first, prev, next, play, count, dots, label);
    function stop() { if (timer) { clearInterval(timer); timer = null; if (play) play.textContent = '▶ 자동'; } }
    function startPlay() {
      if (i >= n - 1) api.go(0);
      play.textContent = '⏸ 멈춤';
      timer = setInterval(() => { if (i >= n - 1) { if (loop) api.go(0); else stop(); } else api.go(i + 1); }, autoplay);
    }
    function paint() {
      count.textContent = `${i + 1} / ${n}`;
      label.innerHTML = labels ? labels[i] ?? '' : '';
      dots.innerHTML = '';
      if (n <= 24) for (let k = 0; k < n; k++) dots.append(h('i', { class: k <= i ? 'on' : '' }));
      first.disabled = prev.disabled = i <= 0;
      next.disabled = i >= n - 1;
    }
    const api = {
      el,
      get index() { return i; },
      go(k) { i = Math.max(0, Math.min(n - 1, k)); paint(); onStep && onStep(i); },
      next() { api.go(i + 1); },
      prev() { api.go(i - 1); },
      reset() { stop(); api.go(0); },
      stop,
      setSteps(s) { labels = Array.isArray(s) ? s : null; n = labels ? labels.length : s; api.go(Math.min(i, n - 1)); },
    };
    paint();
    if (onStep) onStep(i);
    return api;
  }

  /**
   * BarChart({ title, categories[], series: [{ name, values[], color? }], format(v), max, unit })
   * → { el, update({ categories?, series? }) }. Horizontal bars with direct value labels, a legend for 2+ series,
   * per-bar tooltips and a table view (dataviz rules). Colors default to --series-1… in fixed order.
   */
  function BarChart(opts = {}) {
    const el = h('div', { class: 'viz' });
    let state = { ...opts };
    function render() {
      const { title, categories = [], series = [], format = (v) => v, max, unit = '' } = state;
      el.innerHTML = '';
      if (title) el.append(h('div', { class: 'viz-title' }, title));
      const color = (s, k) => s.color || `var(--series-${k + 1})`;
      if (series.length > 1) el.append(h('div', { class: 'viz-legend' }, ...series.map((s, k) => h('span', { style: `--c:${color(s, k)}` }, s.name))));
      const top = max ?? Math.max(1e-9, ...series.flatMap((s) => s.values.map((v) => Math.abs(+v || 0))));
      for (const [ci, c] of categories.entries()) {
        el.append(h('div', { class: 'viz-row' }, h('div', { class: 'lbl' }, c),
          h('div', { class: 'viz-bars' }, ...series.map((s, k) => {
            const v = s.values[ci];
            const txt = format(v) + unit;
            return h('div', { class: 'viz-bar', style: `--c:${color(s, k)}`, title: `${series.length > 1 ? s.name + ' · ' : ''}${c}: ${txt}` },
              h('i', { style: `width:calc(${Math.max(0, (Math.abs(+v || 0) / top) * 100)}% - 60px)` }), h('span', {}, txt));
          }))));
      }
      el.append(h('details', {}, h('summary', {}, '표로 보기'),
        Table({ columns: ['', ...series.map((s) => s.name)], rows: categories.map((c, ci) => [c, ...series.map((s) => format(s.values[ci]) + unit)]), mono: false })));
    }
    render();
    return { el, update(next) { state = { ...state, ...next }; render(); } };
  }

  /**
   * Graph({ nodes: [{ id, label?, x?, y?, shape: 'rect'|'circle', group?, color?, title?, cls? }],
   *         edges: [{ from, to, label?, directed = true, dashed?, cls? }],
   *         width = 640, height = 360, layout: 'auto'|'force'|'layered'|'circle'|'fixed', direction: 'LR'|'TB',
   *         groupOrder?, legend = true, onNodeClick(id), ariaLabel })
   * → { el, svg, update({ nodes?, edges? }), highlight({ nodes?: ids[], edges?: indices[] } | null), positions }
   * Node-link diagram for graphs, trees, state machines. Nodes keep their position across update() by id.
   * Arrowheads are drawn as polygons (no <marker> ids to collide).
   */
  function Graph(opts = {}) {
    const el = h('div', { class: 'graph-view' });
    let data = { nodes: [], edges: [], ...opts };
    let pos = new Map();
    let hl = null;
    let svgEl = null;
    const W = () => data.width || 640, H = () => data.height || 360;
    const sizeOf = (n) => {
      const label = n.label ?? n.id;
      const tw = textWidth(label, 13);
      if (n.shape === 'circle') { const r = Math.max(18, tw / 2 + 10); return { w: 2 * r, h: 2 * r, r }; }
      return { w: Math.max(40, tw + 24), h: 32 };
    };
    function layout() {
      const nodes = data.nodes, edges = data.edges, w = W(), hgt = H();
      const prev = pos;
      pos = new Map();
      const free = [];
      for (const n of nodes) {
        if (n.x != null && n.y != null) pos.set(n.id, { x: n.x, y: n.y, fixed: true });
        else if (prev.has(n.id)) pos.set(n.id, { ...prev.get(n.id), fixed: true });
        else free.push(n);
      }
      if (!free.length) return;
      const mode = data.layout && data.layout !== 'auto' ? data.layout : (free.length === nodes.length && nodes.length > 1 && isDag(nodes, edges) ? 'layered' : 'force');
      if (mode === 'circle' || mode === 'fixed') {
        free.forEach((n, i) => {
          const a = (2 * Math.PI * i) / free.length - Math.PI / 2;
          pos.set(n.id, { x: w / 2 + (w / 2 - 70) * Math.cos(a), y: hgt / 2 + (hgt / 2 - 40) * Math.sin(a) });
        });
        return;
      }
      if (mode === 'layered') {
        const level = new Map(nodes.map((n) => [n.id, 0]));
        for (let it = 0; it < nodes.length; it++) for (const e of edges) if (e.from !== e.to && level.has(e.from) && level.has(e.to)) level.set(e.to, Math.max(level.get(e.to), level.get(e.from) + 1));
        const layers = [];
        for (const n of free) (layers[level.get(n.id)] ||= []).push(n);
        const L = layers.length, TB = data.direction === 'TB';
        layers.forEach((layer, li) => (layer || []).forEach((n, k) => {
          const a = (li + 0.5) / L, b = (k + 0.5) / layer.length;
          pos.set(n.id, TB ? { x: 40 + b * (w - 80), y: 30 + a * (hgt - 60) } : { x: 50 + a * (w - 100), y: 26 + b * (hgt - 52) });
        }));
        return;
      }
      // force (Fruchterman–Reingold): deterministic start on a circle; fixed nodes do not move.
      const R0 = Math.min(w, hgt) / 3;
      free.forEach((n, i) => {
        const a = (2 * Math.PI * i) / free.length + 0.3;
        pos.set(n.id, { x: w / 2 + R0 * Math.cos(a), y: hgt / 2 + R0 * Math.sin(a) });
      });
      const ids = nodes.map((n) => n.id);
      const k = Math.sqrt((w * hgt) / Math.max(1, nodes.length)) * 0.9;
      const ITER = 300;
      for (let it = 0; it < ITER; it++) {
        const disp = new Map(ids.map((id) => [id, { x: 0, y: 0 }]));
        for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
          const p = pos.get(ids[i]), q = pos.get(ids[j]);
          let dx = p.x - q.x, dy = p.y - q.y; const d = Math.max(1, Math.hypot(dx, dy));
          const f = (k * k) / d; dx /= d; dy /= d;
          disp.get(ids[i]).x += dx * f; disp.get(ids[i]).y += dy * f;
          disp.get(ids[j]).x -= dx * f; disp.get(ids[j]).y -= dy * f;
        }
        for (const e of edges) {
          if (e.from === e.to || !pos.has(e.from) || !pos.has(e.to)) continue;
          const p = pos.get(e.from), q = pos.get(e.to);
          let dx = p.x - q.x, dy = p.y - q.y; const d = Math.max(1, Math.hypot(dx, dy));
          const f = (d * d) / k; dx /= d; dy /= d;
          disp.get(e.from).x -= dx * f; disp.get(e.from).y -= dy * f;
          disp.get(e.to).x += dx * f; disp.get(e.to).y += dy * f;
        }
        const temp = (w / 10) * (1 - it / ITER) + 0.5;
        for (const id of ids) {
          const p = pos.get(id); if (p.fixed) continue;
          const dd = disp.get(id);
          dd.x += (w / 2 - p.x) * 0.02 * k; dd.y += (hgt / 2 - p.y) * 0.02 * k; // gravity keeps components together
          const m = Math.max(1e-9, Math.hypot(dd.x, dd.y));
          p.x += (dd.x / m) * Math.min(m, temp); p.y += (dd.y / m) * Math.min(m, temp);
        }
      }
      // Without fixed nodes, stretch the result to fill the canvas (keeps aspect sane, avoids corner clumps).
      if (free.length === nodes.length) {
        const xs = free.map((n) => pos.get(n.id).x), ys = free.map((n) => pos.get(n.id).y);
        const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
        const mx = 70, my = edges.some((e) => e.from === e.to) ? 62 : 36;
        for (const n of free) {
          const p = pos.get(n.id);
          p.x = x1 > x0 ? mx + ((p.x - x0) / (x1 - x0)) * (w - 2 * mx) : w / 2;
          p.y = y1 > y0 ? my + ((p.y - y0) / (y1 - y0)) * (hgt - 2 * my) : hgt / 2;
        }
      } else for (const n of free) { const p = pos.get(n.id); p.x = Math.max(60, Math.min(w - 60, p.x)); p.y = Math.max(24, Math.min(hgt - 24, p.y)); }
    }
    function isDag(nodes, edges) {
      const out = new Map(nodes.map((n) => [n.id, []]));
      for (const e of edges) { if (e.from === e.to) return false; out.get(e.from)?.push(e.to); }
      const state = new Map();
      const visit = (id) => { if (state.get(id) === 1) return false; if (state.get(id) === 2) return true; state.set(id, 1); for (const t of out.get(id) || []) if (!visit(t)) return false; state.set(id, 2); return true; };
      return nodes.every((n) => visit(n.id)) && edges.length > 0;
    }
    function boundary(n, from, toward) {
      const s = sizeOf(n);
      const dx = toward.x - from.x, dy = toward.y - from.y, d = Math.hypot(dx, dy) || 1;
      if (n.shape === 'circle') return { x: from.x + (dx / d) * s.r, y: from.y + (dy / d) * s.r };
      const t = Math.min(s.w / 2 / Math.abs(dx || 1e-9), s.h / 2 / Math.abs(dy || 1e-9));
      return { x: from.x + dx * t, y: from.y + dy * t };
    }
    function arrow(tip, dirx, diry) {
      const d = Math.hypot(dirx, diry) || 1, ux = dirx / d, uy = diry / d, L = 9, Wd = 4.5;
      const bx = tip.x - ux * L, by = tip.y - uy * L;
      return svg('polygon', { class: 'g-arrow', points: `${tip.x},${tip.y} ${bx - uy * Wd},${by + ux * Wd} ${bx + uy * Wd},${by - ux * Wd}` });
    }
    function edgeLabel(g, x, y, text) {
      const tw = textWidth(text, 11) + 8;
      g.append(svg('rect', { class: 'g-label-bg', x: x - tw / 2, y: y - 8, width: tw, height: 16, rx: 4 }), svg('text', { x, y: y + 4, 'text-anchor': 'middle' }, text));
    }
    function render() {
      layout();
      const w = W(), hgt = H();
      const byId = new Map(data.nodes.map((n) => [n.id, n]));
      const groups = data.groupOrder ? [...data.groupOrder] : [];
      for (const n of data.nodes) if (n.group != null && !groups.includes(n.group)) groups.push(n.group);
      const colorOf = (n) => n.color || (n.group != null ? (groups.indexOf(n.group) < 8 ? `var(--series-${groups.indexOf(n.group) + 1})` : 'var(--text-3)') : null);
      svgEl = svg('svg', { viewBox: `0 0 ${w} ${hgt}`, width: w, role: 'img', 'aria-label': data.ariaLabel || '그래프' });
      const pairCount = new Map(), pairIdx = new Map();
      const pk = (e) => [e.from, e.to].sort().join('\u0000');
      data.edges.forEach((e) => pairCount.set(pk(e), (pairCount.get(pk(e)) || 0) + 1));
      const edgeLayer = svg('g'), nodeLayer = svg('g');
      data.edges.forEach((e, ei) => {
        const a = byId.get(e.from), b = byId.get(e.to);
        if (!a || !b) return;
        const p = pos.get(a.id), q = pos.get(b.id);
        const g = svg('g', { class: ['g-edge', e.dashed ? 'dashed' : '', e.cls || ''].filter(Boolean).join(' '), 'data-edge': ei });
        if (e.title) g.append(svg('title', {}, e.title));
        const directed = e.directed !== false;
        if (a === b) {
          const s = sizeOf(a), top = p.y - s.h / 2;
          const x1 = p.x - 8, x2 = p.x + 8;
          g.append(svg('path', { d: `M ${x1} ${top} C ${x1 - 26} ${top - 44}, ${x2 + 26} ${top - 44}, ${x2} ${top}` }));
          if (directed) g.append(arrow({ x: x2, y: top }, -6, 14));
          if (e.label) edgeLabel(g, p.x, top - 36, e.label);
        } else {
          const n = pairCount.get(pk(e)), k = pairIdx.get(pk(e)) || 0;
          pairIdx.set(pk(e), k + 1);
          // Edges of one node pair (either direction) fan out along the normal of the pair's canonical direction.
          const off = n > 1 ? (k - (n - 1) / 2) * 34 : 0;
          const dx = q.x - p.x, dy = q.y - p.y;
          const [A, B] = String(e.from) < String(e.to) ? [p, q] : [q, p];
          const cd = Math.hypot(B.x - A.x, B.y - A.y) || 1;
          const nx = -(B.y - A.y) / cd, ny = (B.x - A.x) / cd;
          const c = { x: (p.x + q.x) / 2 + nx * off * 2, y: (p.y + q.y) / 2 + ny * off * 2 };
          const s0 = boundary(a, p, off ? c : q), s1 = boundary(b, q, off ? c : p);
          if (off) {
            g.append(svg('path', { d: `M ${s0.x} ${s0.y} Q ${c.x} ${c.y} ${s1.x} ${s1.y}` }));
            if (directed) g.append(arrow(s1, s1.x - c.x, s1.y - c.y));
            if (e.label) edgeLabel(g, (s0.x + 2 * c.x + s1.x) / 4, (s0.y + 2 * c.y + s1.y) / 4, e.label);
          } else {
            g.append(svg('line', { x1: s0.x, y1: s0.y, x2: s1.x, y2: s1.y }));
            if (directed) g.append(arrow(s1, dx, dy));
            if (e.label) edgeLabel(g, (s0.x + s1.x) / 2, (s0.y + s1.y) / 2, e.label);
          }
        }
        edgeLayer.append(g);
      });
      for (const n of data.nodes) {
        const p = pos.get(n.id), s = sizeOf(n), c = colorOf(n);
        const g = svg('g', { class: ['g-node', data.onNodeClick ? 'clickable' : '', n.cls || ''].filter(Boolean).join(' '), 'data-node': n.id, style: c ? `--c:${c}` : null });
        if (data.onNodeClick) {
          g.setAttribute('tabindex', '0'); g.setAttribute('role', 'button');
          g.addEventListener('click', () => data.onNodeClick(n.id));
          g.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); data.onNodeClick(n.id); } });
        }
        g.append(svg('title', {}, n.title || (n.label ?? n.id)));
        if (n.shape === 'circle') g.append(svg('circle', { class: 'g-fill', cx: p.x, cy: p.y, r: s.r }));
        else g.append(svg('rect', { class: 'g-fill', x: p.x - s.w / 2, y: p.y - s.h / 2, width: s.w, height: s.h, rx: 9 }));
        g.append(svg('text', { x: p.x, y: p.y + 4.5, 'text-anchor': 'middle' }, n.label ?? n.id));
        nodeLayer.append(g);
      }
      svgEl.append(edgeLayer, nodeLayer);
      el.innerHTML = '';
      if (data.legend !== false && groups.length > 1) el.append(h('div', { class: 'viz-legend' }, ...groups.map((gname, i) => h('span', { style: `--c:${i < 8 ? `var(--series-${i + 1})` : 'var(--text-3)'}` }, gname))));
      el.append(svgEl);
      paintHl();
    }
    function paintHl() {
      if (!svgEl) return;
      const ns = new Set(hl?.nodes || []), es = new Set(hl?.edges || []);
      el.classList.toggle('has-hl', !!hl && (ns.size > 0 || es.size > 0));
      svgEl.querySelectorAll('.g-node').forEach((g) => g.classList.toggle('hl', ns.has(g.dataset.node)));
      svgEl.querySelectorAll('.g-edge').forEach((g) => g.classList.toggle('hl', es.has(+g.dataset.edge)));
    }
    render();
    return {
      el,
      get svg() { return svgEl; },
      get positions() { return pos; },
      update(next) { data = { ...data, ...next }; render(); },
      highlight(x) { hl = x; paintHl(); },
    };
  }

  /** Console() → { el, log(...values), error(msg), clear(), get text } — output pane for code runners. */
  function Console() {
    const el = h('div', { class: 'console', 'aria-live': 'polite' });
    return {
      el,
      log(...vals) { el.append(h('div', {}, vals.map((v) => (typeof v === 'string' ? v : show(v))).join(' '))); },
      error(msg) { el.append(h('div', { class: 'err' }, String(msg))); },
      clear() { el.innerHTML = ''; },
      get text() { return el.textContent; },
    };
  }

  /* ------------------------------------------------------------------ */
  /* Built-in question widget                                            */
  /* ------------------------------------------------------------------ */
  const EXT = () => window.COURSE_QUESTION_TYPES || (window.COURSE_QUESTION_TYPES = {});
  const TYPE_LABELS = {};
  /** Course.registerType('sql', factory, { label: 'SQL 과제' }) — same as COURSE_QUESTION_TYPES[type] = factory; only
   *  affects checks mounted afterwards (checks mount while this file loads, so engines normally use COURSE_QUESTION_TYPES). */
  function registerType(type, factory, { label } = {}) { EXT()[type] = factory; if (label) TYPE_LABELS[type] = label; }

  // mode: 'check' → immediate feedback, retry until correct.
  // mode: 'quiz'  → collects a response; lockAndReveal() is called by the quiz.
  function Question(def, { mode = 'check', shuffleOptions = false, onSolved, id } = {}) {
    const ext = EXT()[def.type];
    if (ext) return ext(def, { mode, onSolved, id });
    if (def.type === 'order') return OrderQuestion(def, { mode, shuffleOptions, onSolved, id });
    if (def.type === 'text') return TextQuestion(def, { mode, onSolved });
    if (def.type === 'js') return JsQuestion(def, { mode, onSolved, id });
    const root = h('div');
    root.append(h('div', { class: 'q-text', html: def.q }));
    const feedback = Feedback();
    let state; // single: index|null, multi: Set, match: array
    let locked = false;
    const actions = h('div', { class: 'q-actions' });

    if (def.type === 'single' || def.type === 'multi') {
      const order = shuffleOptions ? shuffle(def.options.map((_, i) => i)) : def.options.map((_, i) => i);
      state = def.type === 'single' ? null : new Set();
      const list = h('div', { class: 'opts', role: def.type === 'single' ? 'radiogroup' : 'group' });
      const btns = {};
      order.forEach((i, pos) => {
        const b = h('button', { class: 'opt' + (def.type === 'multi' ? ' multi' : ''), type: 'button', 'aria-pressed': 'false' },
          h('span', { class: 'mark' }, def.type === 'multi' ? '' : String.fromCharCode(65 + pos)),
          h('span', { html: def.options[i] }));
        b.addEventListener('click', () => {
          if (locked) return;
          if (def.type === 'single') {
            state = i;
            Object.values(btns).forEach((x) => { x.classList.remove('selected', 'wrong'); x.setAttribute('aria-pressed', 'false'); });
            b.classList.add('selected'); b.setAttribute('aria-pressed', 'true');
            if (mode === 'check') gradeCheck();
          } else {
            state.has(i) ? state.delete(i) : state.add(i);
            b.classList.toggle('selected'); b.setAttribute('aria-pressed', String(state.has(i)));
            b.querySelector('.mark').textContent = state.has(i) ? '✓' : '';
            feedback.clear();
            list.querySelectorAll('.opt').forEach((x) => x.classList.remove('wrong', 'missed', 'correct'));
          }
          root.dispatchEvent(new Event('answer'));
        });
        btns[i] = b;
        list.append(b);
      });
      root.append(list);
      root._btns = btns;
      if (def.type === 'multi' && mode === 'check') actions.append(h('button', { class: 'primary', type: 'button', onclick: gradeCheck }, '확인'));
    } else if (def.type === 'match') {
      state = def.items.map(() => null);
      const order = shuffleOptions ? shuffle(def.items.map((_, i) => i)) : def.items.map((_, i) => i);
      const rows = h('div');
      root._rows = {};
      order.forEach((i) => {
        const seg = h('div', { class: 'seg', role: 'group' });
        const row = h('div', { class: 'match-row' }, h('div', { class: 'item', html: def.items[i].t }), seg);
        def.categories.forEach((c, ci) => {
          const b = h('button', { type: 'button', html: c });
          b.addEventListener('click', () => {
            if (locked) return;
            state[i] = ci;
            seg.querySelectorAll('button').forEach((x) => x.classList.remove('on'));
            b.classList.add('on');
            row.classList.remove('correct', 'wrong');
            row.querySelector('.fix')?.remove();
            feedback.clear();
            root.dispatchEvent(new Event('answer'));
          });
          seg.append(b);
        });
        root._rows[i] = row;
        rows.append(row);
      });
      root.append(rows);
      if (mode === 'check') actions.append(h('button', { class: 'primary', type: 'button', onclick: gradeCheck }, '확인'));
    } else {
      root.append(h('div', { class: 'feedback show bad' }, `알 수 없는 문항 타입: ${def.type}`));
    }

    if (actions.childNodes.length) root.append(actions);
    root.append(feedback);

    function score() {
      if (def.type === 'single') return state === def.answer ? 1 : 0;
      if (def.type === 'multi') {
        const ans = new Set(def.answer);
        return ans.size === state.size && [...ans].every((x) => state.has(x)) ? 1 : 0;
      }
      if (def.type === 'match') return def.items.filter((it, i) => state[i] === it.a).length / def.items.length;
      return 0;
    }
    function answered() {
      if (def.type === 'single') return state != null;
      if (def.type === 'multi') return state.size > 0;
      if (def.type === 'match') return state.every((x) => x != null);
      return false;
    }
    function showMarks(reveal) {
      if (def.type === 'single') {
        const b = root._btns[state];
        if (b) b.classList.add(state === def.answer ? 'correct' : 'wrong');
        if (reveal) root._btns[def.answer].classList.add('correct');
      } else if (def.type === 'multi') {
        const ans = new Set(def.answer);
        for (const [i, b] of Object.entries(root._btns)) {
          const k = +i;
          if (state.has(k)) b.classList.add(ans.has(k) ? 'correct' : 'wrong');
          else if (ans.has(k) && reveal) b.classList.add('missed');
        }
      } else if (def.type === 'match') {
        def.items.forEach((it, i) => {
          const row = root._rows[i];
          const ok = state[i] === it.a;
          row.classList.add(ok ? 'correct' : 'wrong');
          if (!ok && reveal) row.querySelector('.item').append(h('span', { class: 'fix', html: '정답: ' + def.categories[it.a] }));
        });
      }
    }
    function gradeCheck() {
      if (!answered()) { feedback.set(false, '아직 다 고르지 않았습니다.'); return; }
      const s = score();
      showMarks(false);
      if (s === 1) {
        locked = true;
        feedback.set(true, '정답입니다.', def.explain);
        onSolved && onSolved();
      } else {
        let html = '';
        if (def.type === 'single' && def.fb && def.fb[state]) html = def.fb[state];
        else if (def.type === 'match') html = `${def.items.length}개 중 ${Math.round(s * def.items.length)}개가 맞았습니다. 빨간 항목을 다시 골라 보세요.`;
        else if (def.type === 'multi') html = '빨간 선택지는 틀렸고, 빠진 정답이 있을 수도 있습니다. 선택을 바꾼 뒤 다시 확인하세요.';
        feedback.set(false, '다시 생각해 보세요.', html);
      }
    }
    function lockAndReveal() {
      locked = true;
      showMarks(true);
      const s = score();
      feedback.set(s === 1, s === 1 ? '정답' : s === 0 ? '오답' : '부분 정답', def.explain);
      return s;
    }
    return { el: root, score, answered, lockAndReveal, solvedRestore: () => { locked = true; solvedRestore(root, actions, feedback, def); } };
  }

  // Show a solved check as solved without re-answering.
  function solvedRestore(root, actions, feedback, def, extraHtml = '') {
    feedback.set(true, '이미 해결한 문제입니다.', (def.explain || '') + extraHtml);
    actions.innerHTML = '';
    actions.append(h('button', { type: 'button', onclick: () => root.dispatchEvent(new Event('reset')) }, '다시 풀기'));
    if (!actions.parentNode) root.insertBefore(actions, feedback);
  }

  // { type:'order', q, items: [... in the correct order], explain }
  function OrderQuestion(def, { mode, shuffleOptions, onSolved, id }) {
    const root = h('div');
    root.append(h('div', { class: 'q-text', html: def.q }));
    const n = def.items.length;
    let order = shuffleOptions ? (() => { let o; do { o = shuffle([...Array(n).keys()]); } while (n > 1 && o.every((x, i) => x === i)); return o; })() : seededShuffle(n, id || def.q);
    let locked = false, touched = false;
    const list = h('ol', { class: 'order-list' });
    const feedback = Feedback();
    const actions = h('div', { class: 'q-actions' });
    function move(from, to, focusDir) {
      if (locked || to < 0 || to >= n) return;
      [order[from], order[to]] = [order[to], order[from]];
      touched = true;
      feedback.clear();
      paint(to, focusDir);
      root.dispatchEvent(new Event('answer'));
    }
    function paint(movedTo, focusDir) {
      list.innerHTML = '';
      order.forEach((item, pos) => {
        const up = h('button', { type: 'button', title: '위로', 'aria-label': '위로', disabled: pos === 0 || locked || null, onclick: () => move(pos, pos - 1, 'up') }, '↑');
        const down = h('button', { type: 'button', title: '아래로', 'aria-label': '아래로', disabled: pos === n - 1 || locked || null, onclick: () => move(pos, pos + 1, 'down') }, '↓');
        const li = h('li', { class: 'order-item' + (pos === movedTo ? ' moved' : '') }, h('span', { html: def.items[item] }), h('span', { class: 'moves' }, up, down));
        li._marks = () => li.classList.add(item === pos ? 'correct' : 'wrong');
        list.append(li);
        if (pos === movedTo) requestAnimationFrame(() => { const b = focusDir === 'up' ? up : down; (b.disabled ? (focusDir === 'up' ? down : up) : b).focus(); });
      });
    }
    paint();
    root.append(list);
    const score = () => order.filter((x, i) => x === i).length / n;
    const marks = () => [...list.children].forEach((li) => li._marks());
    if (mode === 'check') actions.append(h('button', { class: 'primary', type: 'button', onclick: () => {
      marks();
      if (score() === 1) { locked = true; paint(); marks(); feedback.set(true, '정답입니다.', def.explain); onSolved && onSolved(); }
      else feedback.set(false, '다시 생각해 보세요.', `${n}개 중 ${Math.round(score() * n)}개가 제자리에 있습니다. 빨간 항목의 위치를 바꿔 보세요.`);
    } }, '확인'));
    root.append(actions, feedback);
    return {
      el: root, score, answered: () => touched,
      lockAndReveal() {
        locked = true; paint(); marks();
        const s = score();
        feedback.set(s === 1, s === 1 ? '정답' : s === 0 ? '오답' : '부분 정답', '올바른 순서: ' + def.items.map((x, i) => `${i + 1}. ${x}`).join(' → ') + (def.explain ? '<br>' + def.explain : ''));
        return s;
      },
      solvedRestore() { order = [...Array(n).keys()]; locked = true; paint(); marks(); solvedRestore(root, actions, feedback, def); },
    };
  }

  // { type:'text', q, answer: '…' | ['…'], accept?: ['regex'], numeric?: { value, tol }, caseSensitive?, fb?: [{ re, msg }], placeholder?, explain }
  function TextQuestion(def, { mode, onSolved }) {
    const root = h('div');
    root.append(h('div', { class: 'q-text', html: def.q }));
    const input = h('input', { type: 'text', placeholder: def.placeholder || '답을 입력하세요', 'aria-label': '답', autocomplete: 'off', spellcheck: 'false' });
    const feedback = Feedback();
    const actions = h('div', { class: 'q-actions' });
    const norm = (s) => { let x = String(s).trim().replace(/\s+/g, ' '); if (!def.caseSensitive) x = x.toLowerCase(); return x; };
    const answers = [].concat(def.answer ?? []);
    function correct(v) {
      if (def.numeric) {
        const num = parseFloat(String(v).replace(/,/g, ''));
        return Number.isFinite(num) && Math.abs(num - def.numeric.value) <= (def.numeric.tol ?? 0);
      }
      if (answers.some((a) => norm(a) === norm(v))) return true;
      return (def.accept || []).some((re) => new RegExp(re, def.caseSensitive ? '' : 'i').test(String(v).trim()));
    }
    const score = () => (input.value.trim() && correct(input.value) ? 1 : 0);
    function grade() {
      if (!input.value.trim()) { feedback.set(false, '답을 입력하세요.'); return; }
      const ok = score() === 1;
      input.classList.toggle('correct', ok); input.classList.toggle('wrong', !ok);
      if (ok) { input.readOnly = true; feedback.set(true, '정답입니다.', def.explain); onSolved && onSolved(); }
      else {
        const hit = (def.fb || []).find((f) => new RegExp(f.re, 'i').test(input.value.trim()));
        feedback.set(false, '다시 생각해 보세요.', hit ? hit.msg : '');
      }
    }
    input.addEventListener('input', () => { input.classList.remove('correct', 'wrong'); feedback.clear(); root.dispatchEvent(new Event('answer')); });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && mode === 'check') { e.preventDefault(); grade(); } });
    const row = h('div', { class: 'text-answer' }, input);
    if (mode === 'check') row.append(h('button', { class: 'primary', type: 'button', onclick: grade }, '확인'));
    root.append(row, actions, feedback);
    const model = def.numeric ? String(def.numeric.value) : answers[0] ?? '';
    return {
      el: root, score, answered: () => !!input.value.trim(),
      lockAndReveal() {
        input.readOnly = true;
        const s = score();
        input.classList.add(s ? 'correct' : 'wrong');
        feedback.set(!!s, s ? '정답' : '오답', (s ? '' : `정답 예: <code>${esc(model)}</code><br>`) + (def.explain || ''));
        return s;
      },
      solvedRestore() { input.value = model; input.readOnly = true; input.classList.add('correct'); row.querySelector('button')?.remove(); solvedRestore(root, actions, feedback, def); },
    };
  }

  /* ------------------------------------------------------------------ */
  /* Code tasks: write code → grade. Shared by every "practical" type.   */
  /* ------------------------------------------------------------------ */
  const codeKey = (id) => id && `${COURSE}:${MODULE}:code:${id}`;
  const saveCode = (id, v) => { try { if (id) localStorage.setItem(codeKey(id), v); } catch { /* ignore */ } };
  const loadCode = (id) => { try { return id ? localStorage.getItem(codeKey(id)) : null; } catch { return null; } };

  /**
   * Course.codeTask(def, { mode, onSolved, id }, adapter) → question object for an extension type.
   * def: { q, starter, solution, hint?, explain, tests? }
   * adapter: {
   *   lang?           label for the default editor
   *   editor?(initialCode) → { el, value, setReadOnly(b) }   custom editor/playground; must fire 'edit' on el
   *   grade(code) → { ok, why?, html?, results? }            results[i] = { ok, why?, detail? } per test
   *   tests?, describe?(test)                                 test list (defaults to def.tests)
   *   beforeGrade?(editor)                                    e.g. run the playground so the learner sees output
   * }
   * Behaviour (same for every course): code is saved per check; the hint appears after the first failure and
   * "모범 답안 보기" after the second; the quiz locks the editor and reveals the solution.
   */
  function codeTask(def, { mode = 'check', onSolved, id } = {}, adapter = {}) {
    const root = h('div', { class: 'code-task' });
    root.append(h('div', { class: 'q-text', html: def.q }));
    const initial = (mode === 'check' ? loadCode(id) : null) ?? def.starter ?? '';
    const ed = adapter.editor ? adapter.editor(initial) : CodeEditor({ value: initial, lang: adapter.lang, onRun: () => gradeBtn?.click() });
    root.append(ed.el);
    ed.el.addEventListener('edit', () => { if (mode === 'check') saveCode(id, ed.value); root.dispatchEvent(new Event('answer')); });
    const tests = adapter.tests || def.tests;
    const list = tests && tests.length ? TestList(tests, { describe: adapter.describe }) : null;
    if (list) root.append(list.el);
    const fb = Feedback();
    const actions = h('div', { class: 'q-actions' });
    const solutionHtml = def.solution ? `<div class="small" style="margin-top:8px">모범 답안${list ? ' 예시' : ''}:</div><pre><code>${esc(def.solution)}</code></pre>` : '';
    const hintHtml = def.hint ? `<div style="margin-top:6px"><b>힌트</b> ${def.hint}</div>` : '';
    const whyHtml = (g) => g.html || (g.why ? esc(g.why) : '');
    function grade() {
      let g;
      try { g = adapter.grade(ed.value) || { ok: false }; } catch (err) { g = { ok: false, why: err && err.message ? err.message : String(err) }; }
      if (list) list.show(g.results || []);
      return g;
    }
    let fails = 0, gradeBtn = null;
    if (mode === 'check') {
      gradeBtn = h('button', { class: 'primary', type: 'button' }, list ? '테스트 실행' : '채점하기');
      const showBtn = h('button', { type: 'button', style: 'display:none', onclick: () => fb.set(false, '모범 답안', solutionHtml + '<div class="small">답안을 직접 입력해 실행해 보고, 자신의 코드와 무엇이 다른지 비교한 뒤 다시 채점하세요.</div>') }, '모범 답안 보기');
      gradeBtn.addEventListener('click', () => {
        adapter.beforeGrade && adapter.beforeGrade(ed);
        const g = grade();
        if (g.ok) { fb.set(true, list ? '모든 테스트를 통과했습니다.' : '정답입니다.', (def.explain || '') + solutionHtml); showBtn.style.display = 'none'; onSolved && onSolved(); }
        else {
          fails++;
          fb.set(false, list ? '실패한 테스트가 있습니다.' : '아직 기대한 결과와 다릅니다.', (whyHtml(g) || (list ? '빨간 테스트를 펼쳐 기대 결과와 실제 결과를 비교하세요.' : '')) + hintHtml);
          if (fails >= 2 && def.solution) showBtn.style.display = '';
        }
      });
      actions.append(gradeBtn, showBtn);
    }
    root.append(actions, fb);
    return {
      el: root,
      editor: ed,
      answered: () => !!ed.value.trim() && ed.value.trim() !== (def.starter || '').trim(),
      score: () => (grade().ok ? 1 : 0),
      lockAndReveal() {
        ed.setReadOnly(true);
        adapter.beforeGrade && adapter.beforeGrade(ed);
        const g = grade();
        fb.set(g.ok, g.ok ? '정답' : '오답', (g.ok ? '' : whyHtml(g) + '<br>') + (def.explain || '') + solutionHtml);
        return g.ok ? 1 : 0;
      },
      solvedRestore() {
        fb.set(true, '이미 해결한 과제입니다.', (def.explain || '') + solutionHtml);
        actions.innerHTML = '';
        actions.append(h('button', { type: 'button', onclick: () => root.dispatchEvent(new Event('reset')) }, '다시 풀기'));
      },
    };
  }

  /* ------------------------------------------------------------------ */
  /* JavaScript runner + 'js' question type                              */
  /* ------------------------------------------------------------------ */
  function show(v) {
    if (typeof v === 'string') return JSON.stringify(v);
    if (v === undefined) return 'undefined';
    if (typeof v === 'number' && !Number.isFinite(v)) return String(v);
    if (typeof v === 'function') return `[Function ${v.name || 'anonymous'}]`;
    if (v instanceof Map) return `Map(${show([...v])})`;
    if (v instanceof Set) return `Set(${show([...v])})`;
    try { return JSON.stringify(v); } catch { return String(v); }
  }
  const same = (a, b) => (Number.isNaN(a) && Number.isNaN(b)) || show(a) === show(b);
  /** Course.runJs(code, { expr?, setup?, console? }) → { value, logs[], error? }. Runs in strict mode with a captured console. */
  function runJs(code, { expr, setup = '', console: con } = {}) {
    const logs = [];
    const fake = {
      log: (...a) => { logs.push(a.map((x) => (typeof x === 'string' ? x : show(x))).join(' ')); con && con.log(...a); },
      error: (...a) => { logs.push(a.join(' ')); con && con.error(a.join(' ')); },
    };
    fake.info = fake.warn = fake.log;
    try {
      const fn = new Function('console', `"use strict";\n${setup}\n${code}\n;return ${expr ? `(${expr})` : 'undefined'};`);
      return { value: fn(fake), logs };
    } catch (err) {
      con && con.error(`${err.name}: ${err.message}`);
      return { error: err, logs };
    }
  }
  /**
   * JsRunner({ code, lang = 'JavaScript', setup, readOnly }) → { el, editor, value, run(), setReadOnly(b) }
   * Editor + ▶ 실행 + console output — a JavaScript playground for demos.
   */
  function JsRunner({ code = '', setup = '', readOnly = false, label } = {}) {
    const con = Console();
    const editor = CodeEditor({ value: code, lang: 'JavaScript', label, readOnly, onRun: () => api.run() });
    const runBtn = h('button', { type: 'button', class: 'primary', onclick: () => api.run() }, '▶ 실행');
    const reset = h('button', { type: 'button', onclick: () => { editor.value = code; editor.el.dispatchEvent(new Event('edit')); con.clear(); } }, '처음 코드로');
    const el = h('div', { class: 'js-runner' }, editor.el, h('div', { class: 'btn-row' }, runBtn, reset), con.el);
    const api = {
      el, editor, console: con,
      get value() { return editor.value; },
      set value(v) { editor.value = v; },
      setReadOnly: (v) => editor.setReadOnly(v),
      run() { con.clear(); const r = runJs(editor.value, { setup, console: con }); if (!r.error && !r.logs.length) con.log('(출력 없음 — console.log로 값을 출력해 보세요)'); return r; },
    };
    // codeTask expects 'edit' on el
    editor.el.addEventListener('edit', () => el.dispatchEvent(new Event('edit')));
    return api;
  }
  // { type:'js', q, starter, solution, setup?, tests: [{ name, expr, expect }], hint?, explain }
  function JsQuestion(def, ctx) {
    return codeTask(def, ctx, {
      editor: (initial) => JsRunner({ code: initial, setup: def.setup || '' }),
      describe: (t) => h('div', {}, h('code', {}, t.expr), ' → 기대: ', h('code', {}, show(t.expect))),
      grade(code) {
        const results = def.tests.map((t) => {
          const r = runJs(code, { expr: t.expr, setup: def.setup || '' });
          if (r.error) return { ok: false, why: `${r.error.name}: ${r.error.message}` };
          const ok = same(r.value, t.expect);
          return { ok, detail: ok ? null : h('div', {}, '실제: ', h('code', {}, show(r.value))) };
        });
        return { ok: results.every((r) => r.ok), results };
      },
    });
  }
  TYPE_LABELS.js = 'JavaScript 과제';

  const ui = { Feedback, CodeEditor, Segmented, Switch, Range, Table, TestList, Stepper, BarChart, Graph, Console, JsRunner, ThemeSwitch };

  /* ------------------------------------------------------------------ */
  /* Declarative content enhancements (both page kinds)                  */
  /* ------------------------------------------------------------------ */
  function enhanceContent(scope = document) {
    // tabs
    scope.querySelectorAll('.tabs:not([data-ready])').forEach((box) => {
      box.dataset.ready = '1';
      const panes = [...box.children].filter((x) => x.dataset.tab != null);
      const bar = h('div', { class: 'tab-bar', role: 'tablist' });
      const pick = (k) => panes.forEach((p, i) => { p.hidden = i !== k; bar.children[i].classList.toggle('on', i === k); bar.children[i].setAttribute('aria-selected', String(i === k)); });
      panes.forEach((p, i) => bar.append(h('button', { type: 'button', role: 'tab', html: p.dataset.tab, onclick: () => pick(i) })));
      box.prepend(bar);
      pick(Math.max(0, panes.findIndex((p) => p.hasAttribute('data-default'))));
    });
    // copy buttons on authored code blocks
    scope.querySelectorAll('main pre:not([data-ready]), .hub pre:not([data-ready])').forEach((pre) => {
      if (pre.closest('.demo, .check, #final-quiz')) return;
      pre.dataset.ready = '1';
      const btn = h('button', { type: 'button', class: 'copy-btn small' }, '복사');
      btn.addEventListener('click', () => {
        const code = pre.querySelector('code');
        const text = code ? code.innerText : [...pre.childNodes].filter((x) => x !== btn).map((x) => x.textContent).join('');
        (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => { btn.textContent = '복사됨'; setTimeout(() => (btn.textContent = '복사'), 1200); }, () => {});
      });
      pre.append(btn);
    });
    // glossary from <dfn title="…">
    scope.querySelectorAll('.glossary:not([data-ready])').forEach((g) => {
      g.dataset.ready = '1';
      const seen = new Map();
      document.querySelectorAll('dfn[title]').forEach((d) => {
        const term = d.dataset.term || d.textContent.trim();
        if (!seen.has(term)) seen.set(term, { def: d.title, lesson: d.closest('section.lesson') });
      });
      const rows = [...seen].map(([term, x]) => [term, x.def, x.lesson]);
      g.append(Table({
        columns: ['용어', '한 줄 정의', '레슨'], rows, mono: false, wrap: true, max: 500, empty: '정의된 용어가 없습니다.',
        cell: (v, r, c) => (c === 2 ? (v ? h('a', { href: '#' + v.id }, v.dataset.title) : '') : v),
      }));
    });
  }

  /* ------------------------------------------------------------------ */
  /* Hub page                                                            */
  /* ------------------------------------------------------------------ */
  function renderHub() {
    const mods = window.COURSE_MODULES || [];
    const cards = document.getElementById('cards');
    const top = document.querySelector('.hub-top');
    if (top) top.append(ThemeSwitch());
    const info = mods.map((m) => {
      const get = (k) => readJSON(`${COURSE}:${m.id}:${k}`);
      return { m, prog: get('progress'), best: get('quizBest') };
    });
    if (cards) {
      cards.innerHTML = '';
      for (const { m, prog, best } of info) {
        const passed = !!best?.passed;
        const el = h(m.href ? 'a' : 'div', { class: 'card' + (m.href ? '' : ' locked') + (passed ? ' passed' : ''), href: m.href || null });
        const meta = h('div', { class: 'meta' });
        if (!m.href) meta.append(h('span', { class: 'tag' }, '준비 중'));
        else {
          if (prog) meta.append(h('div', { class: 'card-progress', title: `${prog.done} / ${prog.total} 레슨 완료` }, h('i', { style: `width:${(100 * prog.done) / Math.max(1, prog.total)}%` })),
            h('span', { class: 'tag accent' }, `${prog.done} / ${prog.total} 레슨`));
          else meta.append(h('span', { class: 'tag' }, '시작 전'));
          if (best) meta.append(h('span', { class: 'tag ' + (passed ? 'good' : 'warn') }, `최종 평가 ${Math.round(best.pct * 100)}% · ${passed ? '통과' : '미통과'}`));
        }
        el.append(h('div', { class: 'num' }, passed ? '✓' : String(m.n)),
          h('div', { class: 'card-body' }, h('div', { class: 'card-kicker' }, `MODULE ${m.n}`), h('h2', { html: m.title }), h('p', { html: m.desc }), meta));
        cards.append(el);
      }
    }
    const stats = document.getElementById('hub-stats');
    if (stats) {
      const ready = info.filter((x) => x.m.href);
      const passed = info.filter((x) => x.best?.passed).length;
      const next = ready.find((x) => !x.best?.passed);
      const started = info.some((x) => x.prog);
      stats.append(
        h('div', { class: 'hub-stat' }, h('b', {}, String(mods.length)), h('span', {}, '모듈')),
        h('div', { class: 'hub-stat' }, h('b', {}, `${passed} / ${mods.length}`), h('span', {}, '통과한 모듈')),
        next ? h('a', { class: 'btn primary', href: next.m.href }, started ? `이어서: Module ${next.m.n} →` : '첫 모듈 시작하기 →') : null);
    }
    enhanceContent();
  }

  /* ------------------------------------------------------------------ */
  /* Module page: lessons, navigation, progress, checks, quiz            */
  /* ------------------------------------------------------------------ */
  const showHooks = {};
  function initModule() {
    const DATA = window.MODULE_DATA || { checks: {}, quiz: null };
    DATA.checks = DATA.checks || {};
    const lessons = [...document.querySelectorAll('section.lesson')];
    const visited = new Set(store.get('visited', []));
    const solved = new Set(store.get('solved', []));

    function lessonComplete(sec) {
      if (sec.id === 'quiz') return !!store.get('quizBest', null)?.passed;
      if (!visited.has(sec.id)) return false;
      return [...sec.querySelectorAll('.check[data-check]')].every((c) => solved.has(c.dataset.check));
    }

    const toc = document.getElementById('toc');
    const progressBar = document.getElementById('progress-bar');
    const progressLabel = document.getElementById('progress-label');
    const activeId = () => document.querySelector('section.lesson.active')?.id;

    function renderToc(active) {
      if (toc) {
        toc.innerHTML = '';
        lessons.forEach((sec, i) => {
          const done = lessonComplete(sec);
          const a = h('a', { href: '#' + sec.id, class: sec.id === active ? 'active' : '', 'aria-current': sec.id === active ? 'page' : null },
            h('span', { class: 'dot' }, done ? '✓' : String(i)),
            h('span', {}, sec.dataset.title));
          toc.append(h('li', { class: done ? 'done' : '' }, a));
        });
      }
      const n = lessons.filter(lessonComplete).length;
      if (progressBar) progressBar.style.width = (100 * n / Math.max(1, lessons.length)) + '%';
      if (progressLabel) progressLabel.textContent = `${n} / ${lessons.length} 완료`;
      store.set('progress', { done: n, total: lessons.length });
    }

    function show(id) {
      const sec = lessons.find((s) => s.id === id) || lessons[0];
      if (!sec) return;
      lessons.forEach((s) => s.classList.toggle('active', s === sec));
      visited.add(sec.id);
      store.set('visited', [...visited]);
      store.set('last', sec.id);
      renderToc(sec.id);
      window.scrollTo({ top: 0 });
      document.querySelector('.sidebar')?.classList.remove('open');
      (showHooks[sec.id] || []).forEach((fn) => fn(sec));
    }

    // sidebar footer: theme switch
    const sidebar = document.querySelector('.sidebar');
    if (sidebar && !sidebar.querySelector('.theme-switch')) sidebar.append(h('div', { class: 'sidebar-foot' }, ThemeSwitch()));

    // pagers
    lessons.forEach((sec, i) => {
      const pager = h('nav', { class: 'pager', 'aria-label': '레슨 이동' });
      const prev = lessons[i - 1], next = lessons[i + 1];
      if (prev) pager.append(h('button', { type: 'button', onclick: () => (location.hash = prev.id) }, h('small', {}, '← 이전'), h('span', {}, prev.dataset.title)));
      if (next) pager.append(h('button', { class: 'primary', type: 'button', onclick: () => (location.hash = next.id) }, h('small', {}, '다음 →'), h('span', {}, next.dataset.title)));
      sec.append(pager);
      if (next) {
        const hint = h('div', { class: 'pager-hint' });
        const update = () => {
          const left = [...sec.querySelectorAll('.check[data-check]')].filter((c) => !solved.has(c.dataset.check)).length;
          hint.textContent = left ? `이 레슨의 확인 문제 ${left}개가 남았습니다. 풀고 넘어가는 것을 권합니다.` : '';
        };
        sec.addEventListener('progress', update);
        update();
        sec.append(hint);
      }
    });

    // formative checks
    document.querySelectorAll('.check[data-check]').forEach((box) => {
      const id = box.dataset.check;
      const def = DATA.checks[id];
      if (!def) { box.textContent = `[missing check: ${id}]`; return; }
      const mount = () => {
        box.innerHTML = '';
        box.dataset.type = def.type;
        const label = TYPE_LABELS[def.type] || EXT()[def.type]?.taskLabel;
        if (label) box.dataset.task = label;
        box.classList.toggle('solved', solved.has(id));
        const q = Question(def, {
          mode: 'check', id,
          onSolved: () => {
            solved.add(id);
            store.set('solved', [...solved]);
            box.classList.add('solved');
            box.closest('section.lesson')?.dispatchEvent(new Event('progress'));
            renderToc(activeId());
          },
        });
        q.el.addEventListener('reset', () => { solved.delete(id); store.set('solved', [...solved]); try { localStorage.removeItem(codeKey(id)); } catch { /* ignore */ } mount(); renderToc(activeId()); box.closest('section.lesson')?.dispatchEvent(new Event('progress')); });
        box.append(q.el);
        if (solved.has(id)) q.solvedRestore();
      };
      mount();
    });

    // final quiz
    function renderQuiz(mountEl, quiz) {
      mountEl.innerHTML = '';
      const best = store.get('quizBest', null);
      mountEl.append(h('div', { class: 'quiz-head' },
        h('div', { html: quiz.intro }),
        best ? h('p', { class: 'small' }, '지금까지 최고 점수: ', h('span', { class: 'tag ' + (best.passed ? 'good' : 'warn') }, `${Math.round(best.pct * 100)}% · ${best.passed ? '통과' : '미통과'}`)) : null));

      const qs = quiz.questions.map((def, i) => {
        const q = Question(def, { mode: 'quiz', shuffleOptions: true, id: `quiz-${i}` });
        const card = h('div', { class: 'q-card' },
          h('div', { class: 'q-num' }, h('span', {}, `문항 ${i + 1} / ${quiz.questions.length}`), h('span', {}, quiz.objectives[def.lo]?.short || def.lo)),
          q.el);
        mountEl.append(card);
        return { def, q, card };
      });

      const status = h('span', { class: 'small' });
      const bar = h('div', { class: 'qs-bar' }, h('i'));
      const submit = h('button', { class: 'primary', type: 'button' }, '제출하고 채점하기');
      const updateStatus = () => {
        const n = qs.filter((x) => x.q.answered()).length;
        status.textContent = `${n} / ${qs.length} 문항 응답`;
        bar.firstChild.style.width = (100 * n / Math.max(1, qs.length)) + '%';
      };
      qs.forEach((x) => x.q.el.addEventListener('answer', updateStatus));
      updateStatus();
      const resultBox = h('div');
      const submitRow = h('div', { class: 'q-actions quiz-submit' }, submit, status, bar);
      mountEl.append(submitRow, resultBox);

      submit.addEventListener('click', () => {
        const missing = qs.filter((x) => !x.q.answered()).length;
        if (missing && !confirm(`${missing}개 문항에 답하지 않았습니다. 그래도 제출할까요?`)) return;
        submit.disabled = true;
        submitRow.classList.remove('quiz-submit');
        const byLo = {};
        let total = 0;
        qs.forEach(({ def, q, card }) => {
          const s = q.lockAndReveal();
          card.classList.add(s === 1 ? 'graded-good' : s === 0 ? 'graded-bad' : 'graded-part');
          total += s;
          (byLo[def.lo] ||= { got: 0, n: 0 });
          byLo[def.lo].got += s;
          byLo[def.lo].n += 1;
        });
        const pct = total / qs.length;
        const loPct = Object.fromEntries(Object.entries(byLo).map(([k, v]) => [k, v.got / v.n]));
        const passed = pct >= quiz.passScore && Object.values(loPct).every((p) => p >= quiz.loPassScore);
        const prev = store.get('quizBest', null);
        if (!prev || pct > prev.pct || (passed && !prev.passed)) store.set('quizBest', { pct, passed, loPct, at: Date.now() });

        const bars = h('div', { class: 'lo-bars' });
        Object.entries(quiz.objectives).forEach(([lo, o]) => {
          const p = loPct[lo] ?? 0;
          const ok = p >= quiz.loPassScore;
          bars.append(h('div', { class: 'lo-bar' },
            h('div', {}, h('strong', {}, lo + ' '), o.text, ' ', h('span', { class: 'tag ' + (ok ? 'good' : 'warn') }, ok ? '✓ 달성' : '! 보강 필요'),
              !ok && o.review ? h('div', { class: 'small' }, '복습: ', h('a', { href: '#' + o.review }, document.getElementById(o.review)?.dataset.title || o.review)) : null),
            h('div', { class: 'pct' }, Math.round(p * 100) + '%'),
            h('div', { class: 'track', title: `${lo}: ${Math.round(p * 100)}%` }, h('div', { style: `width:${p * 100}%;background:var(${ok ? '--good' : '--warn'})` }))));
        });

        resultBox.innerHTML = '';
        resultBox.append(h('div', { class: 'result ' + (passed ? 'pass' : 'fail') },
          h('div', { class: 'small', style: 'font-weight:700' }, passed ? '통과' : '미통과'),
          h('div', { class: 'score' }, Math.round(pct * 100) + '%'),
          h('p', { html: passed ? quiz.passMessage : quiz.failMessage }),
          h('p', { class: 'small' }, `통과 기준: 전체 ${Math.round(quiz.passScore * 100)}% 이상, 그리고 모든 학습 목표에서 ${Math.round(quiz.loPassScore * 100)}% 이상. 문항별 해설은 위 각 문항 아래에 있습니다.`),
          bars,
          h('div', { class: 'q-actions' }, h('button', { type: 'button', onclick: () => { renderQuiz(mountEl, quiz); window.scrollTo({ top: mountEl.offsetTop - 20 }); } }, '다시 응시하기 (선택지 순서가 섞입니다)'))));
        resultBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
        renderToc('quiz');
      });
    }

    const quizMount = document.getElementById('final-quiz');
    if (quizMount && DATA.quiz) renderQuiz(quizMount, DATA.quiz);

    document.querySelector('.menu-btn')?.addEventListener('click', () => sidebar?.classList.toggle('open'));
    enhanceContent();

    window.addEventListener('hashchange', () => show(location.hash.slice(1)));
    // Defer first show so demo scripts loaded after this file can register onShow hooks.
    window.addEventListener('DOMContentLoaded', () => show(location.hash.slice(1) || store.get('last', lessons[0]?.id)));
  }

  /* ------------------------------------------------------------------ */
  /* Public API — engines may use it lazily (inside functions that run   */
  /* after this file has loaded); demos.js loads after this file.        */
  /* ------------------------------------------------------------------ */
  window.Course = {
    h, svg, esc, uid, shuffle, store, ui, codeTask, registerType, runJs, show, same, Question, enhanceContent,
    onShow(id, fn) { (showHooks[id] ||= []).push(fn); },
  };

  if (PAGE === 'hub') renderHub();
  else if (PAGE === 'module') initModule();
  else enhanceContent();
})();
