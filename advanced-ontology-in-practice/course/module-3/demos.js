/* Module 3 — interactive demos */
(function () {
  'use strict';
  const { h } = window.Course;
  const R = window.Rdf;
  const C = window.Cypher;
  const DS = window.MODULE_DATA.datasets;
  const $ = (id) => document.getElementById(id);
  const autorun = [];
  const mountPg = (id, opts) => { const root = $(id); if (!root) return null; const pg = R.Playground(opts); root.append(pg.el); autorun.push(pg); return pg; };
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ================================================================ */
  /* Lesson 1: distributing a table across servers                     */
  /* ================================================================ */
  (function distribute() {
    const root = $('demo-distribute'); if (!root) return;
    const COLS = ['Title', 'Author', 'Medium', 'Year'];
    const ROWS = [
      ['As You Like It', 'Shakespeare', 'Play', 1599],
      ['Hamlet', 'Shakespeare', 'Play', 1604],
      ['Edward II', 'Christopher Marlowe', 'Play', 1592],
      ['Hero and Leander', 'Christopher Marlowe', 'Poem', 1593],
    ];
    const MODES = {
      row: { label: '행 단위', need: '열(속성)에 대한 전역 합의', why: '서버마다 "두 번째 칸은 Author"라는 약속이 같아야 합니다. 대신 한 대상에 대해 묻는 질문은 그 행을 가진 서버 하나가 답할 수 있습니다.' },
      col: { label: '열 단위', need: '행(대상)에 대한 전역 식별자', why: '"3번 행"이 다른 서버의 "3번 행"과 같은 작품인지 알아야 합니다. 대신 새로운 종류의 정보(예: 쪽수)는 서버를 하나 더 붙여 다른 서버를 건드리지 않고 더할 수 있습니다.' },
      cell: { label: '셀 단위', need: '행과 열 모두에 대한 전역 식별자', why: '어떤 서버든 어떤 대상의 어떤 속성이든 말할 수 있습니다(AAA). 대가로 칸 하나를 (행, 열, 값) 세 값으로 적어야 하는데, 이것이 바로 트리플입니다.' },
    };
    let mode = 'row';
    const btns = h('div', { class: 'btn-row' });
    const servers = h('div', { class: 'grid-2', style: 'grid-template-columns:repeat(3,1fr)' });
    const out = h('div', { class: 'out' });
    const cellText = (r, c) => {
      const v = String(ROWS[r][c]);
      if (mode === 'row') return v;
      if (mode === 'col') return `행${r + 1}: ${v}`;
      return `(행${r + 1}, ${COLS[c]}, ${v})`;
    };
    function assign() {
      // returns 3 lists of [r, c]
      const S = [[], [], []];
      ROWS.forEach((row, r) => row.forEach((_, c) => {
        const k = mode === 'row' ? r % 3 : mode === 'col' ? c % 3 : (r * 4 + c * 3 + 1) % 3;
        S[k].push([r, c]);
      }));
      return S;
    }
    function render() {
      btns.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.m === mode));
      servers.innerHTML = '';
      assign().forEach((list, k) => {
        const pane = h('div', { class: 'pane' }, h('h5', {}, `서버 ${k + 1}`));
        const box = h('div', { class: 'triples' });
        if (mode === 'row') {
          const rows = [...new Set(list.map(([r]) => r))];
          rows.forEach((r) => box.append(h('div', {}, '[' + ROWS[r].join(' | ') + ']')));
        } else if (mode === 'col') {
          const cols = [...new Set(list.map(([, c]) => c))];
          cols.forEach((c) => { box.append(h('div', { style: 'font-weight:700' }, COLS[c])); list.filter((x) => x[1] === c).forEach(([r]) => box.append(h('div', {}, cellText(r, c)))); });
        } else list.forEach(([r, c]) => box.append(h('div', {}, cellText(r, c))));
        pane.append(box);
        servers.append(pane);
      });
      const m = MODES[mode];
      out.innerHTML = `<b>${m.label}</b> — 서버끼리 합의해야 하는 것: <span class="tag warn">${m.need}</span><br>${m.why}`;
    }
    for (const [k, m] of Object.entries(MODES)) btns.append(h('button', { type: 'button', 'data-m': k, onclick: () => { mode = k; render(); } }, m.label));
    btns.append(h('button', { type: 'button', onclick: () => { mode = 'row'; render(); } }, '처음으로'));
    root.append(btns, servers, out);
    render();
  })();

  /* ================================================================ */
  /* Lesson 1: table → triples                                         */
  /* ================================================================ */
  (function table2rdf() {
    const root = $('demo-table2rdf'); if (!root) return;
    const NS = 'http://example.org/mfg#';
    const P = { mfg: NS, rdf: R.RDF };
    const COLS = ['ModelNo', 'Division', 'Available'];
    const ROWS = [
      { id: 1, ModelNo: 'ZX-3', Division: 'Manufacturing support', Available: 23 },
      { id: 2, ModelNo: 'ZX-3P', Division: 'Manufacturing support', Available: 4 },
      { id: 3, ModelNo: 'B-1430', Division: 'Control engineering', Available: 0 },
    ];
    const g = new R.Graph(); g.prefixes = P;
    const done = new Set();
    let sel = null;
    const termOf = (r, c) => (c === 'Available' ? R.LIT(String(r[c]), R.XSD + 'integer') : R.LIT(r[c]));
    const table = h('table', { class: 'cy-table', style: 'cursor:pointer' });
    const info = h('div', { class: 'out' });
    const graphHost = h('div', { class: 'cy-graph' });
    const keep = new Map();
    const addCell = (r, c) => {
      const s = R.IRI(NS + 'Product' + r.id);
      g.add(s, R.IRI(R.RDF + 'type'), R.IRI(NS + 'Product'));
      g.add(s, R.IRI(NS + 'Product_' + c), termOf(r, c));
      done.add(r.id + c);
    };
    function render() {
      table.innerHTML = '';
      table.append(h('tr', {}, h('th', {}, 'ID (기본 키)'), ...COLS.map((c) => h('th', {}, c))));
      for (const r of ROWS) {
        table.append(h('tr', {}, h('td', { class: 'muted' }, String(r.id)), ...COLS.map((c) => {
          const td = h('td', { style: `${done.has(r.id + c) ? 'background:var(--good-soft);' : ''}${sel === r.id + c ? 'outline:2px solid var(--accent);' : ''}`,
            onclick: () => { sel = r.id + c; addCell(r, c); show(r, c); render(); } }, String(r[c]));
          return td;
        })));
      }
      R.renderGraph(graphHost, g, { prefixes: P, keep, w: 640, h: 300 });
    }
    function show(r, c) {
      const s = `mfg:Product${r.id}`, p = `mfg:Product_${c}`, o = R.fmt(termOf(r, c), P);
      info.innerHTML = `<div class="triples"><div><b>주어</b> ${s} <span class="small">← 표 이름 + 기본 키 (행)</span></div>` +
        `<div><b>술어</b> ${p} <span class="small">← 표 이름 + 열 이름 (열)</span></div>` +
        `<div><b>목적어</b> ${esc(o)} <span class="small">← 셀 값 (${c === 'Available' ? '정수 리터럴' : '문자열 리터럴'})</span></div></div>` +
        `<div class="small" style="margin-top:4px">이 행을 처음 변환하면 <code>${s} rdf:type mfg:Product</code>도 함께 생깁니다. 지금까지 트리플 ${g.size}개 (전체를 변환하면 3 × (3 + 1) = 12개).</div>`;
    }
    const allBtn = h('button', { class: 'primary', type: 'button', onclick: () => { ROWS.forEach((r) => COLS.forEach((c) => addCell(r, c))); sel = null; info.innerHTML = `표 전체를 변환했습니다. 트리플 ${g.size}개 = 행 3개 × (열 3개 + 타입 1개). <code>"Manufacturing support"</code>라는 같은 값을 가진 두 셀은 각자의 트리플이지만, 리터럴은 값이 같으면 같은 것이므로 그래프에서는 각 주어에서 나가는 별도의 상자로 그렸습니다.`; render(); } }, '모두 변환');
    const resetBtn = h('button', { type: 'button', onclick: () => { g.triples.length = 0; g.keys.clear(); g.S.clear(); g.P.clear(); g.O.clear(); done.clear(); sel = null; keep.clear(); info.textContent = '칸을 눌러 보세요.'; render(); } }, '처음으로');
    info.textContent = '칸을 눌러 보세요.';
    root.append(h('div', { class: 'cy-table-wrap' }, table), h('div', { class: 'btn-row' }, allBtn, resetBtn), info, graphHost);
    render();
  })();

  /* ================================================================ */
  /* Lesson 2: expanding prefixed names                                */
  /* ================================================================ */
  (function qname() {
    const root = $('demo-qname'); if (!root) return;
    const PRESETS = {
      same: { label: '접두사는 다르고 URI는 같음', a: ['lit', 'http://example.org/lit#', 'Shakespeare'], b: ['s', 'http://example.org/lit#', 'Shakespeare'] },
      diff: { label: '접두사는 같고 URI는 다름', a: ['lit', 'http://example.org/lit#', 'Shakespeare'], b: ['lit', 'http://other.example/lit#', 'Shakespeare'] },
      slash: { label: '# 대신 /', a: ['geo', 'http://example.org/geo#', 'England'], b: ['geo', 'http://example.org/geo/', 'England'] },
      kor: { label: '한글 IRI', a: ['ex', 'http://example.org/사람#', '세종'], b: ['사람', 'http://example.org/사람#', '세종'] },
    };
    const mk = (title) => {
      const pfx = h('input', { type: 'text', size: 6, 'aria-label': '접두사' });
      const ns = h('input', { type: 'text', size: 28, 'aria-label': '네임스페이스 IRI' });
      const local = h('input', { type: 'text', size: 12, 'aria-label': '지역 이름' });
      const exp = h('div', { class: 'small', style: 'font-family:var(--mono);word-break:break-all;margin-top:6px' });
      const pane = h('div', { class: 'pane' }, h('h5', {}, title),
        h('div', { class: 'small', style: 'font-family:var(--mono)' }, '@prefix ', pfx, ': <', ns, '> .'),
        h('div', { class: 'small', style: 'font-family:var(--mono);margin-top:6px' }, '이름: ', h('span', { 'data-q': '' }), ':', local), exp);
      [pfx, ns, local].forEach((x) => { x.style.fontFamily = 'var(--mono)'; x.style.fontSize = '0.95em'; x.addEventListener('input', update); });
      return { pane, pfx, ns, local, exp, set([p, n, l]) { pfx.value = p; ns.value = n; local.value = l; } };
    };
    const A = mk('문서 A'), B = mk('문서 B');
    const out = h('div', { class: 'out' });
    function update() {
      for (const d of [A, B]) { d.pane.querySelector('[data-q]').textContent = d.pfx.value; d.full = d.ns.value + d.local.value; d.exp.textContent = '전체 IRI: ' + d.full; }
      const same = A.full === B.full;
      const samePfx = A.pfx.value === B.pfx.value && A.local.value === B.local.value;
      out.innerHTML = (same ? '<span class="tag good">같은 자원</span> ' : '<span class="tag bad">다른 자원</span> ') +
        `<code>${esc(A.pfx.value)}:${esc(A.local.value)}</code>와 <code>${esc(B.pfx.value)}:${esc(B.local.value)}</code>` +
        (same && !samePfx ? ' — 접두사 글자는 달라도 전체 IRI가 같으므로 병합하면 한 노드입니다.' : '') +
        (!same && samePfx ? ' — 접두사 이름은 글자까지 똑같지만 전체 IRI가 다르므로 병합해도 두 노드입니다. 접두사 이름은 문서 안의 약칭일 뿐입니다.' : '') +
        (same && samePfx ? ' — 전체 IRI가 같습니다.' : '') +
        (!same && !samePfx ? ' — 전체 IRI가 다릅니다. 한 글자라도 다르면 다른 이름입니다.' : '');
    }
    const btns = h('div', { class: 'btn-row' }, ...Object.values(PRESETS).map((p) => h('button', { type: 'button', onclick: () => { A.set(p.a); B.set(p.b); update(); } }, p.label)));
    root.append(btns, h('div', { class: 'grid-2' }, A.pane, B.pane), out);
    A.set(PRESETS.same.a); B.set(PRESETS.same.b); update();
  })();

  /* ================================================================ */
  /* Lesson 3: Turtle parser                                           */
  /* ================================================================ */
  function editorDemo(id, examples, views) {
    const root = $(id); if (!root) return;
    const ed = R.TurtleEditor({ text: examples[0].text, views, w: 600, hgt: 300 });
    const row = h('div', { class: 'btn-row cy-examples' }, h('span', { class: 'small', style: 'align-self:center' }, '예시:'));
    const note = h('div', { class: 'out' });
    examples.forEach((x, i) => row.append(h('button', { type: 'button', onclick: () => { ed.text = x.text; ed.render(); note.innerHTML = x.note; row.querySelectorAll('button').forEach((b, k) => b.classList.toggle('on', k === i)); } }, x.label)));
    root.append(row, ed.el, note);
    note.innerHTML = examples[0].note;
    row.querySelector('button').classList.add('on');
  }
  const LIT_P = '@prefix lit: <http://example.org/lit#> .\n@prefix b:   <http://example.org/bio#> .\n@prefix geo: <http://example.org/geo#> .\n';
  editorDemo('demo-turtle', [
    { label: '한 줄에 하나', text: LIT_P + '\nlit:Shakespeare lit:wrote lit:Hamlet .\nlit:Shakespeare lit:wrote lit:Macbeth .\nlit:Shakespeare b:livedIn geo:Stratford .\n',
      note: '가장 기본 꼴입니다. 주어 술어 목적어 다음 <code>.</code>. 접두사 선언(<code>@prefix</code>) 덕분에 IRI를 짧게 씁니다. "N-Triples" 보기에서 접두사를 푼 원래 모양을 확인해 보세요.' },
    { label: '; 와 ,', text: LIT_P + '\nlit:Shakespeare lit:wrote lit:Hamlet , lit:Macbeth ;\n    b:livedIn geo:Stratford .\n',
      note: '첫 예시와 <strong>같은 트리플 세 개</strong>입니다. <code>,</code>는 주어와 술어를 공유하고, <code>;</code>는 주어를 공유합니다. 트리플 표를 보고 확인해 보세요.' },
    { label: 'a 와 리터럴', text: LIT_P + '@prefix xsd: <http://www.w3.org/2001/XMLSchema#> .\n\nlit:Hamlet a lit:Play ;\n    lit:title "Hamlet"@en , "햄릿"@ko ;\n    lit:firstPrinted "1603"^^xsd:gYear ;\n    lit:acts 5 ;\n    lit:isTragedy true .\n',
      note: '<code>a</code>는 <code>rdf:type</code>입니다. 언어 태그(<code>@ko</code>), 데이터 타입(<code>^^xsd:gYear</code>), 따옴표 없는 정수·불리언을 써 봤습니다. 그래프에서 리터럴은 네모 상자로 그려집니다.' },
    { label: '오류 찾기', text: LIT_P + '\nlit:Shakespeare lit:wrote lit:Hamlet ;\n    lit:Macbeth .\nlit:Hamlet lit:title Hamlet .\n',
      note: '오류 메시지를 읽고 고쳐 보세요. 두 군데가 틀렸습니다. 힌트: <code>;</code> 다음에는 술어와 목적어가 둘 다 와야 하고, 문자열은 따옴표로 감쌉니다.' },
  ], ['graph', 'table', 'nt', 'turtle']);

  /* ================================================================ */
  /* Lesson 4: blank nodes and lists                                   */
  /* ================================================================ */
  editorDemo('demo-bnode', [
    { label: '[ … ] 블랭크 노드', text: LIT_P.replace('b:   <http://example.org/bio#>', 'bio: <http://example.org/bio#>') + '\nlit:Sonnet18 lit:addressedTo [ a bio:Person ;\n                               bio:livedIn geo:England ] .\n',
      note: '그래프에서 점선 테두리 노드가 블랭크 노드입니다. 해석기가 <code>_:b1</code> 같은 임시 레이블을 붙였지만 이 레이블은 이 문서 안에서만 의미가 있습니다.' },
    { label: '_:x 레이블', text: LIT_P.replace('b:   <http://example.org/bio#>', 'bio: <http://example.org/bio#>') + '\n_:youth a bio:Person ; bio:livedIn geo:England .\nlit:Sonnet18 lit:addressedTo _:youth .\nlit:Sonnet20 lit:addressedTo _:youth .\n',
      note: '레이블을 붙이면 같은 블랭크 노드를 여러 번 가리킬 수 있습니다. 두 소네트가 <em>같은</em> 사람을 가리킵니다. <code>_:youth</code>를 <code>[ ]</code> 두 개로 바꾸면 어떻게 달라지는지 그래프로 확인해 보세요.' },
    { label: '( … ) 목록', text: LIT_P + '\nlit:Shakespeare b:hasChild ( b:Susanna b:Judith b:Hamnet ) .\n',
      note: '목록은 블랭크 노드 칸의 사슬이 됩니다. 칸마다 <code>rdf:first</code>(값)와 <code>rdf:rest</code>(다음 칸), 끝은 <code>rdf:nil</code>. 이 한 줄이 트리플 7개입니다. "트리플 표"로 확인해 보세요.' },
  ], ['graph', 'table', 'nt']);

  /* ================================================================ */
  /* Lesson 5: merging four sources                                    */
  /* ================================================================ */
  (function mergeDemo() {
    const root = $('demo-merge'); if (!root) return;
    const PFX = { lit: 'http://example.org/lit#', bio: 'http://example.org/bio#', geo: 'http://example.org/geo#', film: 'http://example.org/film#' };
    const head = Object.entries(PFX).map(([p, n]) => `@prefix ${p}: <${n}> .`).join('\n') + '\n';
    const SRC = [
      { key: 'A', name: '문학 목록', ttl: 'lit:Shakespeare lit:wrote lit:Hamlet , lit:Macbeth , lit:KingLear .\nlit:Macbeth lit:setIn geo:Scotland .' },
      { key: 'B', name: '전기 자료', ttl: 'bio:AnneHathaway bio:married SHAKE .\nSHAKE bio:livedIn geo:Stratford .' },
      { key: 'C', name: '지리 자료', ttl: 'geo:Stratford geo:isIn geo:England .\ngeo:England geo:partOf geo:UK .\ngeo:Scotland geo:partOf geo:UK .' },
      { key: 'D', name: '영화 자료', ttl: 'film:Shakespeare a film:Character ;\n    film:appearsIn film:ShakespeareInLove ;\n    film:playedBy film:JosephFiennes .' },
    ];
    const COLORS = ['var(--series-1)', 'var(--series-2)', 'var(--series-3)', 'var(--series-5)'];
    const on = [true, true, true, false];
    let naive = false, otherUri = false;
    const checks = h('div', { class: 'btn-row' });
    SRC.forEach((s, i) => {
      const cb = h('input', { type: 'checkbox' }); cb.checked = on[i];
      cb.addEventListener('change', () => { on[i] = cb.checked; render(); });
      checks.append(h('label', { class: 'switch', style: `border-left:4px solid ${COLORS[i]};padding-left:6px` }, cb, `출처 ${s.key}: ${s.name}`));
    });
    const sw1 = h('input', { type: 'checkbox' }), sw2 = h('input', { type: 'checkbox' });
    sw1.addEventListener('change', () => { naive = sw1.checked; render(); });
    sw2.addEventListener('change', () => { otherUri = sw2.checked; render(); });
    const switches = h('div', { class: 'btn-row' },
      h('label', { class: 'switch' }, sw1, 'URI 대신 이름 문자열로 식별하기'),
      h('label', { class: 'switch' }, sw2, '출처 B가 셰익스피어를 다른 URI(bio:WilliamShakespeare)로 부르기'));
    const srcView = h('div', { class: 'grid-2' });
    const graphHost = h('div', { class: 'cy-graph' });
    const out = h('div', { class: 'out' });
    const keep = new Map();
    const pos = { 'lit:Shakespeare': [260, 170], 'lit:Hamlet': [80, 60], 'lit:Macbeth': [260, 40], 'lit:KingLear': [80, 200], 'geo:Scotland': [470, 40], 'bio:AnneHathaway': [60, 320],
      'geo:Stratford': [300, 330], 'geo:England': [500, 320], 'geo:UK': [640, 160], 'film:Shakespeare': [420, 200], 'film:ShakespeareInLove': [560, 260], 'film:JosephFiennes': [620, 380], 'bio:WilliamShakespeare': [170, 400] };
    function sources() {
      return SRC.map((s) => {
        const ttl = s.ttl.replace(/SHAKE/g, otherUri ? 'bio:WilliamShakespeare' : 'lit:Shakespeare');
        const g = R.graphFromTurtle(head + ttl).graph;
        if (!naive) return g;
        // naive identity: keep only the local name, so every namespace collapses into one
        const strip = (x) => (x.t === 'iri' && x.v !== R.RDF + 'type' ? R.IRI('http://name/' + x.v.replace(/^.*[#/]/, '')) : x);
        const g2 = new R.Graph(); g.triples.forEach((t) => g2.add(strip(t.s), strip(t.p), strip(t.o)));
        return g2;
      });
    }
    function render() {
      const gs = sources();
      srcView.innerHTML = '';
      SRC.forEach((s, i) => {
        const ttl = s.ttl.replace(/SHAKE/g, otherUri ? 'bio:WilliamShakespeare' : 'lit:Shakespeare');
        srcView.append(h('div', { class: 'pane', style: `border-left:4px solid ${COLORS[i]};opacity:${on[i] ? 1 : 0.45}` }, h('h5', {}, `출처 ${s.key}: ${s.name}`), h('pre', { style: 'margin:0;font-size:0.72em;padding:6px 8px' }, h('code', {}, ttl))));
      });
      const chosen = gs.map((g, i) => (on[i] ? g : null));
      const merged = R.merge(chosen.map((g) => g || new R.Graph()));
      const P = Object.assign({}, R.DEFAULT_PREFIXES, naive ? { '': 'http://name/' } : PFX);
      merged.prefixes = P;
      const srcColors = COLORS;
      R.renderGraph(graphHost, merged, { prefixes: P, fixedQ: naive ? Object.fromEntries(Object.entries(pos).map(([k, v]) => [':' + k.split(':')[1], v])) : pos, keep: null, w: 700, h: 420, srcColors });
      // questions on the merged graph
      const qp = naive ? { lit: 'http://name/', bio: 'http://name/', geo: 'http://name/', film: 'http://name/' } : PFX;
      const sel = R.query(merged, 'SELECT DISTINCT ?country WHERE { ?w lit:wrote lit:Macbeth . ?w bio:livedIn ?town . ?town geo:isIn ?region . ?region geo:partOf ?country }', { prefixes: qp });
      const ask = R.query(merged, 'ASK { ?w lit:wrote lit:Macbeth ; a film:Character }', { prefixes: qp });
      const nodes = new Set(merged.triples.flatMap((t) => [t.s, t.o]).filter((x) => x.t !== 'lit').map(R.tkey));
      const ans = sel.rows.length ? sel.rows.map((r) => R.fmt(r[0], P)).join(', ') : '(답 없음)';
      let msg = `병합 결과: 트리플 ${merged.size}개, 노드 ${nodes.size}개 (켠 출처의 트리플 수 합: ${chosen.filter(Boolean).reduce((a, g) => a + g.size, 0)}).<br>` +
        `<b>질문 1</b> 맥베스를 쓴 사람이 산 곳은 어느 나라에 속하나? → <code>${esc(ans)}</code><br>` +
        `<b>질문 2</b> 맥베스를 쓴 사람은 영화 속 등장인물인가? → <code>${ask.value}</code><br>`;
      if (naive && on[3] && on[0]) msg += '<span class="tag bad">잘못 합쳐짐</span> 이름 문자열 "Shakespeare"만으로 식별하자 역사 속 극작가와 영화 속 등장인물이 한 노드가 되어, "맥베스를 쓴 사람은 등장인물이다"라는 엉뚱한 결론이 나왔습니다.';
      else if (otherUri && on[1]) msg += '<span class="tag warn">합쳐지지 않음</span> 출처 B가 같은 사람을 다른 URI로 불러서, "스트랫퍼드에 살았다"는 사실이 극작가 노드에 이어지지 않았습니다. 질문 1이 실패합니다. 같음을 선언하는 방법은 Module 4에서 배웁니다.';
      else if (on[0] && on[1] && on[2]) msg += '<span class="tag good">올바르게 합쳐짐</span> 세 출처가 <code>lit:Shakespeare</code>, <code>geo:Stratford</code>, <code>geo:England</code> 같은 URI를 공유해서, 어느 출처도 혼자 답하지 못하는 질문 1에 답할 수 있습니다. 출처 D를 켜도 <code>film:Shakespeare</code>는 다른 URI라서 섞이지 않습니다.';
      else msg += '출처 A, B, C를 모두 켜야 질문 1에 답할 수 있습니다. 어느 하나만으로는 사슬이 끊깁니다.';
      out.innerHTML = msg;
    }
    const reset = h('button', { type: 'button', onclick: () => { on.splice(0, 4, true, true, true, false); naive = otherUri = false; sw1.checked = sw2.checked = false; checks.querySelectorAll('input').forEach((c, i) => { c.checked = on[i]; }); render(); } }, '처음으로');
    root.append(checks, switches, h('div', { class: 'btn-row' }, reset), srcView, graphHost, out);
    render();
  })();

  /* ================================================================ */
  /* Lesson 5: SERVICE                                                  */
  /* ================================================================ */
  mountPg('pg-service', {
    dataset: 'movies',
    query: `SELECT ?name ?birthName WHERE {
  ?actor :playedIn :Giant ;
         rdfs:label ?name ;
         skos:exactMatch ?entry .
  SERVICE <http://example.org/encyclopedia/sparql> {
    ?entry enc:birthName ?birthName .
  }
}`,
    examples: [
      { label: 'URI로 잇기 (본명)', query: `SELECT ?name ?birthName WHERE {
  ?actor :playedIn :Giant ;
         rdfs:label ?name ;
         skos:exactMatch ?entry .
  SERVICE <http://example.org/encyclopedia/sparql> {
    ?entry enc:birthName ?birthName .
  }
}` },
      { label: '제목으로 잇기', query: `SELECT ?title ?entry ?kind WHERE {
  ?movie a :Movie ;
         rdfs:label ?title .
  SERVICE <http://example.org/encyclopedia/sparql> {
    ?entry rdfs:label ?title ;
           a ?kind .
  }
}` },
      { label: '없는 엔드포인트', query: `SELECT ?x WHERE {
  SERVICE <http://example.org/nowhere/sparql> { ?x ?p ?o }
}` },
    ],
  });

  /* ================================================================ */
  /* Lesson 6: three representations of a qualified fact               */
  /* ================================================================ */
  (function higher() {
    const root = $('demo-higher'); if (!root) return;
    const HEAD = '@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#> .\n@prefix lit: <http://example.org/lit#> .\n@prefix src: <http://example.org/sources#> .\n@prefix q: <http://example.org/statements#> .\n\n';
    const MODES = {
      lpg: {
        label: 'LPG 관계 속성',
        code: `CREATE (s:Person {name:'Shakespeare'}),
  (h:Play {title:'Hamlet'}),
  (s)-[:WROTE {year:1601, source:'Encyclopedia A'}]->(h)`,
        qs: [
          ['셰익스피어가 햄릿을 썼나?', "MATCH (:Person {name:'Shakespeare'})-[r:WROTE]->(:Play {title:'Hamlet'}) RETURN count(r) AS n"],
          ['그 연도는?', "MATCH (:Person {name:'Shakespeare'})-[r:WROTE]->(:Play {title:'Hamlet'}) RETURN r.year"],
          ['누가 그렇게 말하나?', "MATCH ()-[r:WROTE]->() RETURN r.source"],
        ],
        note: '관계 하나에 연도와 출처가 바로 달려 가장 간결합니다. 사실 자체도 주장됩니다. 다만 출처는 문자열일 뿐이라 "Encyclopedia A"라는 노드(신뢰도, 발행처 …)와 이을 수 없습니다. 이으려면 관계를 노드로 승격해야 합니다.',
      },
      nary: {
        label: 'RDF n-ary',
        ttl: HEAD + `lit:HamletWriting a lit:Writing ;
    lit:author lit:Shakespeare ;
    lit:work   lit:Hamlet ;
    lit:year   1601 ;
    src:reportedBy src:EncyclopediaA .`,
        qs: [
          ['셰익스피어가 햄릿을 썼나?', 'ASK { lit:Shakespeare lit:wrote lit:Hamlet }'],
          ['그 연도는?', 'SELECT ?year WHERE { ?e lit:author lit:Shakespeare ; lit:work lit:Hamlet ; lit:year ?year }'],
          ['누가 그렇게 말하나?', 'SELECT ?src WHERE { ?e lit:author lit:Shakespeare ; lit:work lit:Hamlet ; src:reportedBy ?src }'],
        ],
        note: '집필 사건이 자원(<code>lit:HamletWriting</code>)이 되어 연도도, 출처 자원(<code>src:EncyclopediaA</code>)도 달 수 있습니다. 하지만 첫 질문처럼 <code>lit:wrote</code> 트리플을 직접 묻는 질의는 거짓입니다. 위 스위치로 원래 트리플을 함께 적어 보세요.',
      },
      reif: {
        label: 'RDF reification',
        ttl: HEAD + `q:n1 a rdf:Statement ;
    rdf:subject   lit:Shakespeare ;
    rdf:predicate lit:wrote ;
    rdf:object    lit:Hamlet ;
    lit:year      1601 .
src:EncyclopediaA src:says q:n1 .`,
        qs: [
          ['셰익스피어가 햄릿을 썼나?', 'ASK { lit:Shakespeare lit:wrote lit:Hamlet }'],
          ['그 연도는?', 'SELECT ?year WHERE { ?st rdf:subject lit:Shakespeare ; rdf:predicate lit:wrote ; rdf:object lit:Hamlet ; lit:year ?year }'],
          ['누가 그렇게 말하나?', 'SELECT ?src WHERE { ?src src:says ?st . ?st rdf:subject lit:Shakespeare ; rdf:object lit:Hamlet }'],
        ],
        note: '문장 자체(<code>q:n1</code>)가 자원이 되어 "누가 말했나"를 자연스럽게 답니다. 첫 질문은 거짓입니다. reification은 원래 트리플을 <strong>주장하지 않기</strong> 때문입니다. 이 출처를 믿는 애플리케이션이라면 원래 트리플을 함께 적습니다(위 스위치).',
      },
    };
    let mode = 'lpg', assert = false;
    const tabs = h('div', { class: 'btn-row' });
    const sw = h('input', { type: 'checkbox' });
    sw.addEventListener('change', () => { assert = sw.checked; render(); });
    const swLabel = h('label', { class: 'switch' }, sw, '원래 트리플 lit:Shakespeare lit:wrote lit:Hamlet 도 함께 적기');
    const code = h('pre', { style: 'font-size:0.8em' });
    const stats = h('div', { class: 'small' });
    const graphHost = h('div', { class: 'cy-graph' });
    const results = h('div');
    const out = h('div', { class: 'out' });
    function render() {
      tabs.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.m === mode));
      const m = MODES[mode];
      swLabel.style.display = mode === 'lpg' ? 'none' : '';
      results.innerHTML = '';
      const t = h('table', { class: 'cy-table rdf-wrap' }, h('tr', {}, h('th', {}, '질문'), h('th', {}, '질의'), h('th', {}, '답')));
      if (mode === 'lpg') {
        code.innerHTML = ''; code.append(h('code', {}, m.code));
        const { graph } = C.build({ script: m.code });
        stats.textContent = `노드 2개, 관계 1개 (관계 속성 2개)`;
        const ids = [...graph.nodes.keys()];
        C.renderGraph(graphHost, graph, { pos: C.layout(graph, new Map([[ids[0], { x: 120, y: 80 }], [ids[1], { x: 420, y: 80 }]])), colors: C.labelColors(graph, ['Person', 'Play']) });
        for (const [label, src] of m.qs) {
          const res = C.run(C.build({ script: m.code }).graph, src, {});
          t.append(h('tr', {}, h('td', {}, label), h('td', {}, h('code', {}, src)), h('td', {}, res.rows.map((r) => r.map(C.format).join(', ')).join(' / ') || '(없음)')));
        }
      } else {
        const ttl = m.ttl + (assert ? '\nlit:Shakespeare lit:wrote lit:Hamlet .' : '');
        code.innerHTML = ''; code.append(h('code', {}, ttl.replace(HEAD, '')));
        const { graph } = R.graphFromTurtle(ttl);
        graph.prefixes = Object.assign({}, R.DEFAULT_PREFIXES, graph.prefixes);
        stats.textContent = `트리플 ${graph.size}개`;
        R.renderGraph(graphHost, graph, { prefixes: graph.prefixes, w: 640, h: 300 });
        for (const [label, src] of m.qs) {
          const res = R.query(graph, src);
          const ans = res.kind === 'ask' ? String(res.value) : res.rows.map((r) => r.map((x) => R.fmt(x, res.prefixes)).join(', ')).join(' / ') || '(없음)';
          t.append(h('tr', {}, h('td', {}, label), h('td', {}, h('code', {}, src)), h('td', { style: ans === 'false' ? 'color:var(--bad);font-weight:700' : ans === 'true' ? 'color:var(--good);font-weight:700' : '' }, ans)));
        }
      }
      results.append(h('div', { class: 'cy-table-wrap' }, t));
      out.innerHTML = m.note;
    }
    for (const [k, m] of Object.entries(MODES)) tabs.append(h('button', { type: 'button', 'data-m': k, onclick: () => { mode = k; render(); } }, m.label));
    tabs.append(h('button', { type: 'button', onclick: () => { mode = 'lpg'; assert = false; sw.checked = false; render(); } }, '처음으로'));
    root.append(tabs, h('div', { class: 'grid-2' }, h('div', {}, code, stats), graphHost), swLabel, results, out);
    render();
  })();

  /* ================================================================ */
  /* Lesson 7: SELECT                                                  */
  /* ================================================================ */
  mountPg('pg-movies', {
    dataset: 'movies',
    query: `SELECT ?movie ?director WHERE {
  :JamesDean :playedIn   ?movie .
  ?movie     :directedBy ?director .
}`,
    examples: [
      { label: '감독들', query: `SELECT ?movie ?director WHERE {\n  :JamesDean :playedIn   ?movie .\n  ?movie     :directedBy ?director .\n}` },
      { label: '누가 Giant에?', query: `SELECT ?who WHERE {\n  ?who :playedIn :Giant .\n}` },
      { label: '무슨 관계?', query: `SELECT ?how WHERE {\n  :JamesDean ?how :Giant .\n}` },
      { label: '아는 모든 것', query: `SELECT ?property ?value WHERE {\n  :JamesDean ?property ?value .\n}` },
      { label: 'DISTINCT 속성', query: `SELECT DISTINCT ?property WHERE {\n  ?x a :Actor .\n  ?x ?property ?value .\n}` },
      { label: '쓰인 클래스', query: `SELECT DISTINCT ?class WHERE {\n  ?x a ?class .\n}` },
      { label: ';로 줄여 쓰기', query: `SELECT ?title ?year WHERE {\n  ?m a :Movie ;\n     rdfs:label ?title ;\n     :year ?year .\n}` },
    ],
  });
  mountPg('pg-order', {
    dataset: 'movies', showTrace: true, showGraph: false,
    query: `SELECT ?person WHERE {
  :JamesDean :playedIn ?m1 .
  ?person :playedIn ?m1 .
  ?person :playedIn ?m2 .
  ?m2 :directedBy :JohnFord .
}`,
    examples: [
      { label: '앵커에서 출발', query: `SELECT ?person WHERE {\n  :JamesDean :playedIn ?m1 .\n  ?person :playedIn ?m1 .\n  ?person :playedIn ?m2 .\n  ?m2 :directedBy :JohnFord .\n}` },
      { label: '아무 데서나 출발', query: `SELECT ?person WHERE {\n  ?person :playedIn ?m1 .\n  ?person :playedIn ?m2 .\n  :JamesDean :playedIn ?m1 .\n  ?m2 :directedBy :JohnFord .\n}` },
      { label: '반대쪽 앵커에서', query: `SELECT ?person WHERE {\n  ?m2 :directedBy :JohnFord .\n  ?person :playedIn ?m2 .\n  ?person :playedIn ?m1 .\n  :JamesDean :playedIn ?m1 .\n}` },
    ],
  });

  /* ================================================================ */
  /* Lesson 8: FILTER / OPTIONAL / negation / ordering                 */
  /* ================================================================ */
  mountPg('pg-filter', {
    dataset: 'movies',
    query: `SELECT ?name ?death WHERE {
  ?a :playedIn :Giant ;
     rdfs:label ?name ;
     :diedOn ?death .
  FILTER (?death > "1961-11-24"^^xsd:date)
}`,
    examples: [
      { label: 'FILTER 날짜', query: `SELECT ?name ?death WHERE {\n  ?a :playedIn :Giant ;\n     rdfs:label ?name ;\n     :diedOn ?death .\n  FILTER (?death > "1961-11-24"^^xsd:date)\n}` },
      { label: '함정: 타입 없는 날짜', query: `SELECT ?name WHERE {\n  ?a :playedIn :Giant ;\n     rdfs:label ?name ;\n     :diedOn ?death .\n  FILTER (?death > "1961-11-24")\n}` },
      { label: '함정: 패턴에 없는 변수', query: `SELECT ?a WHERE {\n  ?a :playedIn :EastOfEden .\n  FILTER (?birthday > "1930-01-01"^^xsd:date)\n}` },
      { label: 'OPTIONAL', query: `SELECT ?name ?death WHERE {\n  ?a :playedIn :Giant ;\n     rdfs:label ?name .\n  OPTIONAL { ?a :diedOn ?death . }\n}` },
      { label: 'NOT EXISTS', query: `SELECT ?name WHERE {\n  ?a :playedIn :Giant ;\n     rdfs:label ?name .\n  FILTER NOT EXISTS { ?a :diedOn ?any . }\n}` },
      { label: 'UNION', query: `SELECT DISTINCT ?name WHERE {\n  { ?a :playedIn :Giant . } UNION { ?a :playedIn :RebelWithoutACause . }\n  ?a rdfs:label ?name .\n}` },
      { label: 'ORDER BY + LIMIT', query: `SELECT ?title ?year WHERE {\n  ?m a :Movie ; rdfs:label ?title ; :year ?year .\n}\nORDER BY ?year\nLIMIT 3` },
      { label: 'DESC', query: `SELECT ?name ?death WHERE {\n  ?a :playedIn :RebelWithoutACause ;\n     rdfs:label ?name ;\n     :diedOn ?death .\n}\nORDER BY DESC(?death)` },
      { label: 'COUNT + GROUP BY', query: `SELECT ?title (COUNT(?a) AS ?cast) WHERE {\n  ?a :playedIn ?m .\n  ?m rdfs:label ?title .\n}\nGROUP BY ?title\nORDER BY DESC(?cast)` },
    ],
  });

  /* ================================================================ */
  /* Lesson 9: rule chaining                                           */
  /* ================================================================ */
  (function rules() {
    const root = $('demo-rules'); if (!root) return;
    const RULES = [
      { id: 'sibB', label: '형제 → 형제자매', q: 'CONSTRUCT { ?a :hasSibling ?b } WHERE { ?a :hasBrother ?b }', on: true },
      { id: 'sibS', label: '자매 → 형제자매', q: 'CONSTRUCT { ?a :hasSibling ?b } WHERE { ?a :hasSister ?b }', on: true },
      { id: 'sym', label: '형제자매는 대칭', q: 'CONSTRUCT { ?b :hasSibling ?a } WHERE { ?a :hasSibling ?b }', on: false },
      { id: 'parF', label: '아버지 → 부모', q: 'CONSTRUCT { ?c :hasParent ?p } WHERE { ?c :hasFather ?p }', on: true },
      { id: 'parM', label: '어머니 → 부모', q: 'CONSTRUCT { ?c :hasParent ?p } WHERE { ?c :hasMother ?p }', on: true },
      { id: 'parS', label: '아들(역방향) → 부모', q: 'CONSTRUCT { ?c :hasParent ?p } WHERE { ?p :hasSon ?c }', on: false },
      { id: 'uncle', label: '삼촌 = 부모의 남자 형제자매', q: 'CONSTRUCT { ?c :hasUncle ?u } WHERE { ?u :hasSibling ?p . ?u a :Man . ?c :hasParent ?p }', on: true },
      { id: 'narrow', label: '(좁은 정의) 삼촌 = 어머니의 형제', q: 'CONSTRUCT { ?c :hasUncle ?u } WHERE { ?u :hasSister ?m . ?c :hasMother ?m }', on: false },
    ];
    const state = RULES.map((r) => r.on);
    const list = h('div');
    RULES.forEach((r, i) => {
      const cb = h('input', { type: 'checkbox' }); cb.checked = state[i];
      cb.addEventListener('change', () => { state[i] = cb.checked; });
      list.append(h('div', { style: 'margin:3px 0' }, h('label', { class: 'switch' }, cb, h('span', {}, h('b', {}, r.label), ' ', h('code', { style: 'font-size:0.78em' }, r.q)))));
    });
    const graphHost = h('div', { class: 'cy-graph' });
    const out = h('div', { class: 'out' });
    const tableHost = h('div');
    const base = R.build('family');
    const ds = window.MODULE_DATA.rdf.family;
    const keep = new Map();
    function draw(added) {
      R.renderGraph(graphHost, base.graph, { prefixes: base.prefixes, fixedQ: ds.pos, keep, w: ds.w, h: ds.h, hideTypes: true, typeOrder: ds.typeOrder, added });
    }
    function apply() {
      const g = base.graph.clone();
      const added = [];
      const rounds = [];
      for (let round = 1; round <= 10; round++) {
        let fresh = 0;
        // every rule in a round sees the same snapshot, so chained conclusions appear in later rounds
        const results = RULES.map((r, i) => (state[i] ? R.query(g, r.q).graph.triples.map((t) => ({ t, rule: r.label })) : [])).flat();
        for (const { t, rule } of results) if (g.add(t.s, t.p, t.o) >= 0) { added.push({ ...t, round, rule }); fresh++; }
        rounds.push(fresh);
        if (!fresh) break;
      }
      const uncles = added.filter((t) => t.p.v.endsWith('hasUncle'));
      tableHost.innerHTML = '';
      const t = h('table', { class: 'cy-table' }, h('tr', {}, h('th', {}, '라운드'), h('th', {}, '규칙'), h('th', {}, '새 트리플')));
      for (const x of added) t.append(h('tr', {}, h('td', {}, String(x.round)), h('td', {}, x.rule), h('td', { style: x.p.v.endsWith('hasUncle') ? 'font-weight:700;color:var(--good)' : '' }, `${R.fmt(x.s, base.prefixes)} ${R.fmt(x.p, base.prefixes)} ${R.fmt(x.o, base.prefixes)}`)));
      tableHost.append(h('div', { class: 'cy-table-wrap' }, t));
      draw(added);
      out.innerHTML = `라운드별 새 트리플: ${rounds.join(' → ')} (0이 나오면 멈춤). 새로 만든 트리플 ${added.length}개, 그중 삼촌 관계 <b>${uncles.length}개</b>: ${uncles.map((x) => `<code>${R.fmt(x.s, base.prefixes)} :hasUncle ${R.fmt(x.o, base.prefixes)}</code>`).join(', ') || '없음'}.<br>` +
        '삼촌 규칙은 형제자매·부모 규칙이 만든 트리플을 입력으로 씁니다. 한 규칙의 결과가 다음 규칙의 입력이 되는 연쇄입니다. 좁은 정의만 켜면 아버지 쪽 삼촌을 놓치고, "대칭"과 "아들(역방향)" 규칙을 더하면 존이 패트릭의 삼촌이라는 결론까지 나옵니다.';
    }
    const applyBtn = h('button', { class: 'primary', type: 'button', onclick: apply }, '규칙 적용');
    const resetBtn = h('button', { type: 'button', onclick: () => { RULES.forEach((r, i) => { state[i] = r.on; }); list.querySelectorAll('input').forEach((c, i) => { c.checked = state[i]; }); tableHost.innerHTML = ''; out.textContent = '규칙을 고르고 "규칙 적용"을 눌러 보세요.'; draw(null); } }, '처음으로');
    root.append(list, h('div', { class: 'btn-row' }, applyBtn, resetBtn), graphHost, out, tableHost);
    out.textContent = '규칙을 고르고 "규칙 적용"을 눌러 보세요.';
    draw(null);
  })();

  /* ================================================================ */
  /* Lesson 10: property paths                                         */
  /* ================================================================ */
  mountPg('pg-paths', {
    dataset: 'familyPlaces',
    query: `SELECT ?member WHERE {
  ?member :hasFather* :Joe .
}`,
    examples: [
      { label: ':hasFather*', query: `SELECT ?member WHERE {\n  ?member :hasFather* :Joe .\n}` },
      { label: '+ 와 *', query: `SELECT ?member WHERE {\n  ?member :hasFather+ :Joe .\n}` },
      { label: '손주 (/)', query: `SELECT ?g WHERE {\n  ?g (:hasFather|:hasMother)/(:hasFather|:hasMother) :Joe .\n}` },
      { label: '거꾸로 (^)', query: `SELECT ?child WHERE {\n  :Joe (^:hasFather|:hasSon) ?child .\n}` },
      { label: '모든 조상', query: `SELECT ?ancestor WHERE {\n  :Patrick (:hasFather|:hasMother|^:hasSon)+ ?ancestor .\n}` },
      { label: '지리: 영국 안', query: `SELECT ?place WHERE {\n  ?place (geo:isIn|geo:partOf)+ geo:UK .\n}` },
      { label: 'ASK 경로', query: `ASK {\n  geo:Stratford geo:isIn+/geo:partOf geo:UK .\n}` },
    ],
  });

  /* ================================================================ */
  /* Lesson 11: Cypher and SPARQL side by side                         */
  /* ================================================================ */
  (function compare() {
    const root = $('demo-compare'); if (!root) return;
    const PAIRS = [
      { label: '감독들', cy: "MATCH (:Actor {name:'James Dean'})-[:PLAYED_IN]->(m)-[:DIRECTED_BY]->(d)\nRETURN m.title, d.name",
        sp: 'SELECT ?title ?director WHERE {\n  :JamesDean :playedIn ?m .\n  ?m rdfs:label ?title ;\n     :directedBy ?d .\n  ?d rdfs:label ?director .\n}',
        note: '거의 같은 패턴입니다. Cypher는 노드에서 속성(<code>m.title</code>)을 꺼내고, SPARQL은 이름도 트리플(<code>rdfs:label</code>)로 가져옵니다.' },
      { label: '공동 출연 (함정)', cy: "MATCH (:Actor {name:'James Dean'})-[:PLAYED_IN]->(m)<-[:PLAYED_IN]-(co)\nRETURN co.name, m.title",
        sp: 'SELECT ?name ?title WHERE {\n  :JamesDean :playedIn ?m .\n  ?co :playedIn ?m ;\n      rdfs:label ?name .\n  ?m rdfs:label ?title .\n}',
        note: '행 수를 비교해 보세요. SPARQL 쪽에만 "James Dean"이 영화마다 한 번씩 나옵니다. Cypher는 한 패턴 안에서 같은 관계를 다시 쓰지 않지만, SPARQL은 같은 트리플이 두 패턴에 모두 맞을 수 있습니다. SPARQL에 <code>FILTER (?co != :JamesDean)</code>을 넣어 보세요.' },
      { label: '집계', cy: 'MATCH (m:Movie)-[:DIRECTED_BY]->(d:Director)\nRETURN d.name, count(m) AS n\nORDER BY n DESC',
        sp: 'SELECT ?name (COUNT(?m) AS ?n) WHERE {\n  ?m :directedBy ?d .\n  ?d rdfs:label ?name .\n}\nGROUP BY ?name\nORDER BY DESC(?n)',
        note: 'Cypher는 집계되지 않은 <code>d.name</code>을 자동으로 그룹 기준으로 삼고, SPARQL은 <code>GROUP BY</code>를 명시합니다. SPARQL에서 GROUP BY 줄을 지우고 실행해 보세요.' },
      { label: '선택적 값', cy: "MATCH (a:Actor)-[:PLAYED_IN]->(:Movie {title:'Giant'})\nRETURN a.name, a.died",
        sp: 'SELECT ?name ?died WHERE {\n  ?a :playedIn :Giant ;\n     rdfs:label ?name .\n  OPTIONAL { ?a :diedOn ?died }\n}',
        note: 'LPG에서는 없는 속성을 읽으면 <code>null</code>이라 OPTIONAL이 필요 없습니다. RDF에서는 속성도 트리플이라 "없는 트리플"을 허용하려면 OPTIONAL을 씁니다.' },
      { label: '가변 길이', cy: "MATCH (s:Actor {name:'James Dean'})-[:PLAYED_IN*2]-(x:Actor)\nRETURN DISTINCT x.name",
        sp: 'SELECT DISTINCT ?name WHERE {\n  :JamesDean :playedIn/^:playedIn ?x .\n  ?x rdfs:label ?name .\n}',
        note: '"출연 관계 두 번"을 Cypher는 <code>*2</code>(방향 없음)로, SPARQL은 경로 <code>:playedIn/^:playedIn</code>으로 씁니다. 여기서도 SPARQL에만 제임스 딘 자신이 나옵니다. Cypher는 가변 길이 경로 안에서도 같은 관계를 두 번 지나지 않기 때문입니다.' },
      { label: '스키마 묻기', cy: 'MATCH (n)-[r]->()\nRETURN DISTINCT labels(n), type(r)',
        sp: 'SELECT DISTINCT ?type ?p WHERE {\n  ?n a ?type ;\n     ?p ?o .\n  FILTER (isIRI(?o) && ?p != rdf:type)\n}',
        note: 'Cypher는 함수(<code>labels</code>, <code>type</code>)로 스키마를 꺼내고, SPARQL은 타입과 술어를 패턴의 변수로 묻습니다.' },
    ];
    const cy = C.Playground({ dataset: DS.moviesLPG, query: PAIRS[0].cy, showGraph: false, readOnlyNote: false });
    const sp = R.Playground({ dataset: 'movies', query: PAIRS[0].sp, showGraph: false });
    const note = h('div', { class: 'out' });
    const row = h('div', { class: 'btn-row cy-examples' }, h('span', { class: 'small', style: 'align-self:center' }, '질문:'));
    const pick = (i) => {
      cy.query = PAIRS[i].cy; sp.query = PAIRS[i].sp; cy.run(); sp.run(); note.innerHTML = PAIRS[i].note;
      row.querySelectorAll('button').forEach((b, k) => b.classList.toggle('on', k === i));
    };
    PAIRS.forEach((p, i) => row.append(h('button', { type: 'button', onclick: () => pick(i) }, p.label)));
    root.append(row, h('div', { class: 'side-by-side' },
      h('div', {}, h('div', {}, h('span', { class: 'lang-tag cypher' }, 'Cypher'), h('span', { class: 'small' }, 'LPG 영화 데이터')), cy.el),
      h('div', {}, h('div', {}, h('span', { class: 'lang-tag sparql' }, 'SPARQL'), h('span', { class: 'small' }, 'RDF 영화 데이터')), sp.el)), note);
    requestAnimationFrame(() => pick(0));
  })();

  /* run each playground once so learners see a result immediately */
  requestAnimationFrame(() => autorun.forEach((pg) => pg.run()));
})();
