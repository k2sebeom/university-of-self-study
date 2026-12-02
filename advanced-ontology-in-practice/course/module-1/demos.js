/* Module 1 — interactive demos */
(function () {
  'use strict';
  const { h } = window.Course;
  const $ = (id) => document.getElementById(id);
  const SVGNS = 'http://www.w3.org/2000/svg';
  const s = (tag, attrs = {}, ...kids) => {
    const el = document.createElementNS(SVGNS, tag);
    for (const [k, v] of Object.entries(attrs)) if (v != null) el.setAttribute(k, v);
    for (const kid of kids) if (kid != null) el.append(kid.nodeType ? kid : document.createTextNode(kid));
    return el;
  };
  const flash = (el) => { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); };
  const seg = (labels, initial, onChange) => {
    const row = h('div', { class: 'btn-row' });
    const btns = labels.map((l, i) => h('button', { type: 'button', class: i === initial ? 'on' : '', onclick: () => {
      btns.forEach((b) => b.classList.remove('on')); btns[i].classList.add('on'); onChange(i);
    } }, l));
    row.append(...btns);
    return row;
  };
  const toggle = (label, onChange) => {
    const input = h('input', { type: 'checkbox' });
    input.addEventListener('change', () => onChange(input.checked));
    return h('label', { class: 'switch' }, input, h('span', { html: label }));
  };
  const arrowDefs = (svg, id, color) => {
    const defs = s('defs');
    const m = s('marker', { id, viewBox: '0 0 10 10', refX: '9', refY: '5', markerWidth: '7', markerHeight: '7', orient: 'auto-start-reverse' });
    m.append(s('path', { d: 'M0,0 L10,5 L0,10 z', style: `fill:${color}` }));
    defs.append(m);
    svg.append(defs);
  };

  /* ================================================================ */
  /* Lesson 1: page-centric vs data-centric                            */
  /* ================================================================ */
  (function dumbWeb() {
    const root = $('demo-dumbweb'); if (!root) return;
    const BODIES = ['수성', '금성', '지구', '화성', '목성', '토성', '천왕성', '해왕성', '명왕성'];
    let mode = 0; // 0 page, 1 data
    let state;
    const reset = () => {
      state = {
        data: Object.fromEntries(BODIES.map((b) => [b, '행성'])),
        plutoPageText: '행성',              // page-centric: separate hand-written documents
        listPageItems: BODIES.slice(),
      };
    };
    reset();

    const plutoBody = h('div', { class: 'body' });
    const listBody = h('div', { class: 'body' });
    const storePane = h('div', { class: 'pane', style: 'margin-top:12px' });
    const out = h('div', { class: 'out' });

    function render() {
      const plutoCat = mode === 0 ? state.plutoPageText : state.data['명왕성'];
      const planets = mode === 0 ? state.listPageItems : BODIES.filter((b) => state.data[b] === '행성');
      plutoBody.innerHTML = `<strong>명왕성 (Pluto)</strong><br>분류: <span class="tag ${plutoCat === '행성' ? '' : 'accent'}">${plutoCat}</span><br><span class="small">태양으로부터 평균 약 59억 km</span>`;
      listBody.innerHTML = `<strong>태양계의 행성 (${planets.length}개)</strong><br>${planets.map((p) => `<span class="tag">${p}</span>`).join('')}`;
      if (mode === 1) {
        storePane.style.display = '';
        storePane.innerHTML = '<h5>데이터 저장소 (두 페이지 모두 여기서 생성)</h5><div class="triples">' +
          BODIES.map((b) => `<div>${b} — 분류 → <b>${state.data[b]}</b></div>`).join('') + '</div>';
      } else storePane.style.display = 'none';
    }

    const modeRow = seg(['페이지 중심 (문서를 각각 편집)', '데이터 중심 (데이터에서 페이지 생성)'], 0, (i) => {
      mode = i; reset(); render();
      out.innerHTML = i === 0 ? '페이지 중심 모드: 각 페이지는 따로 작성된 문서입니다.' : '데이터 중심 모드: 페이지는 아래 데이터 저장소에 대한 질의 결과입니다. "명왕성 페이지 = 명왕성의 분류를 보여라", "목록 페이지 = 분류가 행성인 것을 모두 보여라".';
    });
    const apply = h('button', { class: 'primary', type: 'button', onclick: () => {
      if (mode === 0) {
        state.plutoPageText = '왜소행성';
        render(); flash(plutoBody);
        out.innerHTML = '편집자가 <b>명왕성 페이지</b>를 고쳤습니다. 하지만 <b>목록 페이지</b>는 별개의 문서라 여전히 9개입니다. 누군가 기억하고 고치기 전까지 사이트는 스스로 모순됩니다. <span class="tag bad">불일치</span>';
      } else {
        state.data['명왕성'] = '왜소행성';
        render(); flash(plutoBody); flash(listBody); flash(storePane);
        out.innerHTML = '사실 하나(<code>명왕성 — 분류 → 왜소행성</code>)를 고쳤을 뿐인데 두 페이지가 모두 바뀌었습니다. 페이지는 데이터의 <em>보기(view)</em>일 뿐입니다. <span class="tag good">일관성</span><br><span class="small">단, 이건 두 페이지가 같은 저장소를 쓸 때만 됩니다. 국립공원관리청과 호텔 체인처럼 조직이 다르면? → 데이터 자체가 웹 위에서 연결되어야 합니다.</span>';
      }
    } }, 'IAU 2006 결정 반영: 명왕성을 왜소행성으로');
    const resetBtn = h('button', { type: 'button', onclick: () => { reset(); render(); out.textContent = '초기화했습니다.'; } }, '초기화');

    root.append(modeRow,
      h('div', { class: 'grid-2' },
        h('div', { class: 'browser' }, h('div', { class: 'bar' }, 'astro.example/pluto'), plutoBody),
        h('div', { class: 'browser' }, h('div', { class: 'bar' }, 'astro.example/planets'), listBody)),
      storePane,
      h('div', { class: 'btn-row' }, apply, resetBtn), out);
    render();
    out.textContent = '페이지 중심 모드: 각 페이지는 따로 작성된 문서입니다.';
  })();

  /* ================================================================ */
  /* Lesson 2: SQL join depth                                          */
  /* ================================================================ */
  (function sqlDepth() {
    const root = $('demo-sql'); if (!root) return;
    // Experiment: 1,000,000 people, ~50 friends each, max depth 5.
    const EXP = {
      2: { rdb: 0.016, graph: 0.01, rec: '~2,500' },
      3: { rdb: 30.267, graph: 0.168, rec: '~110,000' },
      4: { rdb: 1543.505, graph: 1.359, rec: '~600,000' },
      5: { rdb: null, graph: 2.132, rec: '~800,000' },
    };
    const slider = h('input', { type: 'range', min: 1, max: 5, value: 2, step: 1 });
    const label = h('div', { style: 'font-weight:700' });
    const sqlPre = h('pre', {}, h('code'));
    const cyPre = h('pre', {}, h('code'));
    const stats = h('div', { class: 'out' });
    const chart = h('div');

    function sql(d) {
      const lines = [`SELECT DISTINCT p${d}.Person`, 'FROM Person p0'];
      for (let i = 1; i <= d; i++) {
        lines.push(i === 1
          ? `JOIN PersonFriend f1 ON f1.PersonID = p0.ID`
          : `JOIN PersonFriend f${i} ON f${i}.PersonID = f${i - 1}.FriendID`);
      }
      lines.push(`JOIN Person p${d} ON p${d}.ID = f${d}.FriendID`);
      lines.push(`WHERE p0.Person = 'Alice'${d > 1 ? ` AND p${d}.ID <> p0.ID` : ''};`);
      return lines.join('\n');
    }
    const fmtS = (v) => v == null ? '끝나지 않음' : v < 1 ? `${(v * 1000).toFixed(0)} ms` : v < 60 ? `${v.toFixed(1)} 초` : `${v.toFixed(0)} 초 (≈${(v / 60).toFixed(0)}분)`;
    const W = (v) => { // log scale 0.005s .. 3000s
      const lo = Math.log10(0.005), hi = Math.log10(3000);
      return Math.max(1.5, (Math.log10(v) - lo) / (hi - lo) * 80); // leave room for the value label
    };

    function renderChart(d) {
      chart.innerHTML = '';
      chart.append(h('div', { class: 'small', style: 'margin-top:14px;font-weight:600;color:var(--text)' }, '친구 탐색 실행 시간 (사용자 100만 명, 평균 친구 50명) · 로그 눈금'),
        h('div', { class: 'viz-legend' }, h('span', { style: '--c:var(--series-1)' }, '관계형 DB'), h('span', { style: '--c:var(--series-2)' }, '그래프 DB')));
      for (const k of [2, 3, 4, 5]) {
        const e = EXP[k];
        const dim = k !== d ? ' dim' : '';
        // "Unfinished" run: dashed outline to the edge of the scale instead of a filled bar.
        const rdbWrap = e.rdb == null
          ? h('div', { class: 'viz-bar' + dim, title: `깊이 ${k} · 관계형 DB: 끝나지 않음` },
              h('i', { style: 'width:82%;background:transparent;border:2px dashed var(--series-1);border-left:0;box-sizing:border-box' }), '끝나지 않음')
          : h('div', { class: 'viz-bar' + dim, title: `깊이 ${k} · 관계형 DB: ${fmtS(e.rdb)}` }, h('i', { style: `width:${W(e.rdb)}%;--c:var(--series-1)` }), fmtS(e.rdb));
        chart.append(h('div', { class: 'viz-row' },
          h('div', { class: 'lbl' }, `깊이 ${k}`),
          h('div', { class: 'viz-bars' }, rdbWrap,
            h('div', { class: 'viz-bar' + dim, title: `깊이 ${k} · 그래프 DB: ${fmtS(e.graph)}` }, h('i', { style: `width:${W(e.graph)}%;--c:var(--series-2)` }), fmtS(e.graph)))));
      }
      chart.append(h('details', { class: 'small', style: 'margin-top:8px' }, h('summary', {}, '표로 보기'),
        h('table', { html: '<tr><th>깊이</th><th>관계형 DB</th><th>그래프 DB</th><th>반환 레코드</th></tr>' +
          [2, 3, 4, 5].map((k) => `<tr><td>${k}</td><td>${EXP[k].rdb == null ? '끝나지 않음' : EXP[k].rdb + ' 초'}</td><td>${EXP[k].graph} 초</td><td>${EXP[k].rec}</td></tr>`).join('') })));
    }

    function render() {
      const d = +slider.value;
      const names = ['친구', '친구의 친구', '친구의 친구의 친구', '4단계 친구', '5단계 친구'];
      label.textContent = `깊이 ${d}: Alice의 ${names[d - 1]}`;
      sqlPre.firstChild.textContent = sql(d);
      cyPre.firstChild.textContent = `MATCH (:Person {name: 'Alice'})-[:FRIEND*${d}]->(f)\nRETURN DISTINCT f.name`;
      const combos = Math.pow(50, d);
      stats.innerHTML = `SQL의 PersonFriend 조인: <span class="counter">${d}개</span> · 중간 조합 상한 ≈ 50<sup>${d}</sup> = <span class="counter">${combos.toLocaleString()}</span>` +
        (combos > 1e6 ? ' <span class="tag warn">사용자 수(100만)보다 많음 — 같은 사람을 여러 경로로 반복해서 만남</span>' : '') +
        `<br>그래프 질의: 패턴의 <code>*${d}</code>만 바뀝니다. 각 단계에서 현재 노드의 이웃만 따라갑니다.` +
        (d === 1 ? '<br><span class="small">실험 데이터는 깊이 2부터 있습니다.</span>' : '');
      renderChart(d);
    }
    slider.addEventListener('input', render);
    root.append(label, slider,
      h('div', { class: 'grid-2', style: 'margin-top:10px' },
        h('div', {}, h('div', { class: 'small' }, 'SQL (관계형 DB)'), sqlPre),
        h('div', {}, h('div', { class: 'small' }, 'Cypher (그래프 DB) — Module 2 미리 보기'), cyPre)),
      stats, chart);
    render();
  })();

  /* ================================================================ */
  /* Lesson 3: document store                                          */
  /* ================================================================ */
  (function docStore() {
    const root = $('demo-docstore'); if (!root) return;
    const INIT = { alice: ['bob'], bob: ['alice', 'zach'], zach: [], dana: ['bob', 'erin'], erin: ['alice'], finn: ['bob'] };
    let db, deleted, backlinks, busy = false;
    const docsEl = h('div', { class: 'docs' });
    const out = h('div', { class: 'out' });
    const docEls = {};

    function reset() {
      db = JSON.parse(JSON.stringify(INIT));
      deleted = new Set();
      render();
    }
    function friendedBy(id) { return Object.keys(db).filter((k) => !deleted.has(k) && db[k].includes(id)); }
    function render() {
      docsEl.innerHTML = '';
      for (const id of Object.keys(db)) {
        const ref = (x) => deleted.has(x) ? `<span class="dangling" title="삭제된 문서를 가리킴">"${x}"⚠</span>` : `"${x}"`;
        let html = `{ _id: "${id}",<br>&nbsp;&nbsp;friends: [${db[id].map(ref).join(', ')}]`;
        if (backlinks) html += `,<br>&nbsp;&nbsp;friended_by: [${friendedBy(id).map(ref).join(', ')}]`;
        html += ' }';
        const el = h('div', { class: 'doc' + (deleted.has(id) ? ' gone' : ''), html });
        docEls[id] = el;
        docsEl.append(el);
      }
    }
    const clear = () => Object.values(docEls).forEach((e) => e.classList.remove('scan', 'hit'));
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const run = async (fn) => { if (busy) return; busy = true; btns.forEach((b) => (b.disabled = true)); clear(); await fn(); busy = false; btns.forEach((b) => (b.disabled = false)); };

    const qForward = () => run(async () => {
      let ops = 0; const found = [], dangling = [];
      docEls.bob.classList.add('hit'); ops++; out.innerHTML = 'Bob 문서를 ID로 조회…'; await sleep(450);
      for (const f of db.bob) {
        ops++;
        if (deleted.has(f)) { dangling.push(f); continue; }
        docEls[f].classList.add('hit'); found.push(f); await sleep(350);
      }
      out.innerHTML = `답: <b>${found.join(', ') || '없음'}</b>. 조회한 문서 <span class="counter">${ops}개</span> (Bob + 친구 수). 사용자가 100만 명이어도 ${ops}번입니다.` +
        (dangling.length ? `<br><span class="tag bad">댕글링 참조</span> "${dangling.join(', ')}"를 찾았지만 문서가 없습니다. 저장소는 이 ID가 지워진 사용자를 가리킨다는 것을 몰랐습니다.` : '');
    });
    const qReverse = () => run(async () => {
      const live = Object.keys(db).filter((k) => !deleted.has(k));
      if (backlinks) {
        docEls.bob.classList.add('hit'); await sleep(450);
        const fb = friendedBy('bob');
        for (const f of fb) { docEls[f].classList.add('hit'); await sleep(300); }
        out.innerHTML = `역링크 덕분에 Bob 문서의 <code>friended_by</code>만 읽으면 됩니다. 답: <b>${fb.join(', ')}</b>. 조회 <span class="counter">${1 + fb.length}개</span>. 대신 쓰기 비용을 치르고 있습니다. 아래 "새 친구 관계 추가"로 확인해 보세요.`;
        return;
      }
      let ops = 0; const found = [];
      for (const id of live) {
        ops++; docEls[id].classList.add('scan');
        out.innerHTML = `전수 검사 중… <span class="counter">${ops} / ${live.length}</span> 문서`;
        await sleep(380);
        if (db[id].includes('bob')) { docEls[id].classList.remove('scan'); docEls[id].classList.add('hit'); found.push(id); }
      }
      out.innerHTML = `답: <b>${found.join(', ')}</b>. 검사한 문서 <span class="counter">${ops}개 = 전체</span>. 저장소에는 "누가 Bob을 가리키나"라는 정보가 없으므로 모든 문서의 friends 배열을 열어 봐야 합니다. 사용자가 100만 명이면 <span class="counter">1,000,000번</span>, O(n)입니다.`;
    });
    const del = () => run(async () => {
      if (deleted.has('zach')) { out.textContent = 'Zach는 이미 삭제되었습니다.'; return; }
      deleted.add('zach'); render();
      out.innerHTML = 'Zach 문서를 삭제했습니다. Bob의 friends 배열에는 <span class="tag bad">"zach"⚠</span>가 남아 있습니다. 저장소는 이 문자열이 다른 문서를 가리키는 참조라는 것을 모르므로 아무것도 해 주지 않습니다. 정리는 애플리케이션 책임입니다. 이제 "Bob의 친구는?"을 다시 실행해 보세요.';
    });
    const addRel = () => run(async () => {
      if (db.erin.includes('finn')) { out.textContent = '이미 추가했습니다. 초기화 후 다시 해 보세요.'; return; }
      db.erin.push('finn'); render();
      docEls.erin.classList.add('hit');
      if (backlinks) {
        docEls.finn.classList.add('hit');
        out.innerHTML = '관계 하나(Erin → Finn)를 추가하는 데 <span class="counter">문서 2개</span>를 써야 했습니다: Erin의 friends, Finn의 friended_by. 둘 중 하나만 성공하면 데이터가 어긋납니다. 일관성은 애플리케이션이 지켜야 합니다.';
      } else {
        out.innerHTML = '관계 하나(Erin → Finn)를 추가하는 데 문서 <span class="counter">1개</span>를 썼습니다. 쓰기는 싸지만 역방향 질의는 전수 검사입니다.';
      }
    });
    const blToggle = toggle('<code>friended_by</code> 역링크 유지 (비정규화)', (v) => { backlinks = v; render(); clear(); out.innerHTML = v ? '모든 문서에 역방향 배열을 추가했습니다. 이제 역방향 질의를 다시 실행해 보세요.' : '역링크를 제거했습니다.'; });
    const btns = [
      h('button', { class: 'primary', type: 'button', onclick: qForward }, 'Bob의 친구는?'),
      h('button', { class: 'primary', type: 'button', onclick: qReverse }, '누가 Bob을 친구로 두었나?'),
      h('button', { type: 'button', onclick: del }, 'Zach 계정 삭제'),
      h('button', { type: 'button', onclick: addRel }, '새 친구 관계 추가: Erin → Finn'),
      h('button', { type: 'button', onclick: () => { if (!busy) { reset(); out.textContent = '초기화했습니다.'; } } }, '초기화'),
    ];
    root.append(docsEl, h('div', { class: 'btn-row' }, ...btns.slice(0, 2)), h('div', { class: 'btn-row' }, ...btns.slice(2)), blToggle, out);
    reset();
    out.textContent = '질의를 실행해 보세요.';
  })();

  /* ================================================================ */
  /* Lesson 4: property graph                                          */
  /* ================================================================ */
  (function graph() {
    const root = $('demo-graph'); if (!root) return;
    const NODES = {
      alice: { x: 140, y: 70, labels: ['Person'], props: { name: 'Alice', joined: 2019 } },
      erin: { x: 50, y: 195, labels: ['Person'], props: { name: 'Erin', joined: 2021 } },
      dana: { x: 160, y: 305, labels: ['Person', 'Manager'], props: { name: 'Dana', joined: 2017 } },
      bob: { x: 330, y: 185, labels: ['Person'], props: { name: 'Bob', joined: 2016 } },
      zach: { x: 520, y: 70, labels: ['Person'], props: { name: 'Zach', joined: 2020 } },
      finn: { x: 520, y: 305, labels: ['Person'], props: { name: 'Finn', joined: 2022 } },
    };
    const EDGES = [
      { a: 'alice', b: 'bob', t: 'FRIEND', p: { since: 2016 } },
      { a: 'bob', b: 'alice', t: 'FRIEND', p: { since: 2016 } },
      { a: 'bob', b: 'zach', t: 'FRIEND', p: { since: 2020 } },
      { a: 'dana', b: 'bob', t: 'FRIEND', p: { since: 2018 } },
      { a: 'dana', b: 'erin', t: 'FRIEND', p: { since: 2021 } },
      { a: 'erin', b: 'alice', t: 'FRIEND', p: { since: 2021 } },
      { a: 'finn', b: 'bob', t: 'FRIEND', p: { since: 2022 } },
    ];
    const EXTRA_NODES = { acme: { x: 345, y: 320, labels: ['Company'], props: { name: 'ACME' } } };
    const EXTRA_EDGES = [
      { a: 'alice', b: 'zach', t: 'COLLEAGUE_OF', p: {} },
      { a: 'zach', b: 'finn', t: 'BOSS_OF', p: {} },
      { a: 'dana', b: 'acme', t: 'WORKS_FOR', p: { role: 'CTO' } },
      { a: 'finn', b: 'acme', t: 'WORKS_FOR', p: { role: 'Engineer' } },
    ];
    let nodes = { ...NODES }, edges = EDGES.slice(), extended = false;
    let sel = 'bob', dir = 'in';
    const svg = s('svg', { viewBox: '0 0 600 360', width: 600, height: 360, role: 'img', 'aria-label': '친구 관계 속성 그래프' });
    const info = h('div', { class: 'out' });
    const R = 25;

    const props = (p) => Object.keys(p).length ? ' {' + Object.entries(p).map(([k, v]) => `${k}: ${typeof v === 'string' ? `'${v}'` : v}`).join(', ') + '}' : '';

    function geometry(e) {
      const A = nodes[e.a], B = nodes[e.b];
      const dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy);
      const ux = dx / L, uy = dy / L, px = -uy, py = ux, off = 20;
      const sx = A.x + ux * R + px * 6, sy = A.y + uy * R + py * 6;
      const ex = B.x - ux * (R + 3) + px * 6, ey = B.y - uy * (R + 3) + py * 6;
      const cx = (A.x + B.x) / 2 + px * off, cy = (A.y + B.y) / 2 + py * off;
      return { d: `M${sx},${sy} Q${cx},${cy} ${ex},${ey}`, lx: 0.25 * sx + 0.5 * cx + 0.25 * ex, ly: 0.25 * sy + 0.5 * cy + 0.25 * ey };
    }

    function draw() {
      svg.innerHTML = '';
      arrowDefs(svg, 'ar-n', 'var(--text-2)');
      arrowDefs(svg, 'ar-h', 'var(--accent)');
      const active = edges.filter((e) => e.t === 'FRIEND' && (dir === 'out' ? e.a === sel : e.b === sel));
      const neighbors = new Set(active.map((e) => (dir === 'out' ? e.b : e.a)));
      for (const e of edges) {
        const g = geometry(e);
        const on = active.includes(e);
        const isNew = EXTRA_EDGES.includes(e);
        svg.append(s('path', { d: g.d, fill: 'none', 'marker-end': `url(#${on ? 'ar-h' : 'ar-n'})`,
          style: `stroke:${on ? 'var(--accent)' : isNew ? 'var(--series-2)' : 'var(--text-2)'};stroke-width:${on ? 2.5 : 1.5};opacity:${on || isNew ? 1 : 0.55}` }));
        if (on || e.t !== 'FRIEND') {
          svg.append(s('text', { x: g.lx, y: g.ly, 'text-anchor': 'middle', 'dominant-baseline': 'middle', 'font-size': 10.5, 'font-weight': 600,
            style: `fill:${on ? 'var(--accent)' : 'var(--series-2)'};paint-order:stroke;stroke:var(--surface);stroke-width:4px` }, e.t + (on && e.p.since ? ` {since:${e.p.since}}` : '')));
        }
      }
      for (const [id, n] of Object.entries(nodes)) {
        const isSel = id === sel, isNb = neighbors.has(id);
        const g = s('g', { style: 'cursor:pointer', tabindex: 0, role: 'button', 'aria-label': n.props.name });
        g.append(s('circle', { cx: n.x, cy: n.y, r: R,
          style: `fill:${isSel ? 'var(--accent)' : isNb ? 'var(--accent-soft)' : 'var(--surface)'};stroke:${isSel || isNb ? 'var(--accent)' : n.labels.includes('Company') ? 'var(--series-2)' : 'var(--text-2)'};stroke-width:2` }));
        g.append(s('text', { x: n.x, y: n.y + 1, 'text-anchor': 'middle', 'dominant-baseline': 'middle', 'font-size': 12, 'font-weight': 700,
          style: `fill:${isSel ? '#fff' : 'var(--text)'}` }, n.props.name));
        g.append(s('text', { x: n.x, y: n.y + R + 12, 'text-anchor': 'middle', 'font-size': 9.5, style: 'fill:var(--text-2)' }, ':' + n.labels.join(':')));
        const pick = () => { sel = id; draw(); };
        g.addEventListener('click', pick);
        g.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); pick(); } });
        svg.append(g);
      }
      const n = nodes[sel];
      const rels = edges.filter((e) => e.a === sel || e.b === sel)
        .map((e) => `(${e.a})-[:${e.t}${props(e.p)}]->(${e.b})`);
      const nb = [...neighbors].map((x) => nodes[x].props.name);
      info.innerHTML =
        `<b>(${sel}:${n.labels.join(':')}${props(n.props)})</b><br>` +
        `<span class="small">레이블 ${n.labels.length}개 · 속성 ${Object.keys(n.props).length}개 · 연결된 관계 ${rels.length}개</span>` +
        `<div class="triples" style="margin:6px 0">${rels.map((r) => `<div>${r}</div>`).join('')}</div>` +
        (n.labels.includes('Company') ? '' :
          `${dir === 'out' ? `${n.props.name}의 친구 (나가는 FRIEND)` : `${n.props.name}을(를) 친구로 둔 사람 (들어오는 FRIEND)`}: <b>${nb.join(', ') || '없음'}</b> — ` +
          `따라간 관계 <span class="counter">${active.length}개</span>. 노드가 직접 자기 관계를 들고 있으므로 전체 노드 수(${Object.keys(nodes).length}개든 100만 개든)와 무관합니다.`);
    }

    const dirRow = seg(['들어오는 FRIEND 따라가기 (누가 나를 친구로?)', '나가는 FRIEND 따라가기 (내 친구는?)'], 0, (i) => { dir = i === 0 ? 'in' : 'out'; draw(); });
    const extBtn = h('button', { type: 'button' }, '새로운 종류의 관계와 노드 추가');
    const extOut = h('div', { class: 'small' });
    extBtn.addEventListener('click', () => {
      extended = !extended;
      if (extended) {
        nodes = { ...NODES, ...EXTRA_NODES }; edges = EDGES.concat(EXTRA_EDGES);
        extBtn.textContent = '추가한 것 되돌리기';
        extOut.innerHTML = '<code>COLLEAGUE_OF</code>, <code>BOSS_OF</code>, <code>WORKS_FOR</code> 관계와 <code>:Company</code> 노드를 추가했습니다. 스키마 마이그레이션도, 기존 데이터 수정도 없었고, 친구 질의는 그대로 동작합니다. 그래프는 덧붙이기(additive)에 강합니다.';
      } else {
        nodes = { ...NODES }; edges = EDGES.slice(); if (!nodes[sel]) sel = 'bob';
        extBtn.textContent = '새로운 종류의 관계와 노드 추가';
        extOut.textContent = '';
      }
      draw();
    });
    root.append(dirRow, h('div', { class: 'svg-wrap' }, svg), info, h('div', { class: 'btn-row' }, extBtn), extOut);
    draw();
  })();

  /* ================================================================ */
  /* Lesson 5a: classes for planet notions                             */
  /* ================================================================ */
  (function planets() {
    const root = $('demo-planets'); if (!root) return;
    const CLS = {
      SSB: { x: 280, y: 32, sup: [] },
      'astro:Planet': { x: 85, y: 125, sup: ['SSB'] },
      'horo:Planet': { x: 225, y: 125, sup: ['SSB'] },
      'IAU:DwarfPlanet': { x: 375, y: 125, sup: ['SSB'] },
      'IAU:SSSB': { x: 500, y: 125, sup: ['SSB'] },
      'IAU:Planet': { x: 155, y: 222, sup: ['astro:Planet', 'horo:Planet'] },
    };
    const BODIES = {
      '지구': { c: [1, 1, 1], extra: [] },
      '목성': { c: [1, 1, 1], extra: [] },
      '명왕성': { c: [1, 1, 0], extra: ['astro:Planet', 'horo:Planet'], note: '20세기 천문학자와 점성술사는 명왕성을 행성이라고 <em>명시적으로</em> 말해 왔습니다.' },
      '세레스': { c: [1, 1, 0], extra: [], note: '20세기 천문학에서 세레스는 소행성이었습니다.' },
      '에리스 (UB313)': { c: [1, 1, 0], extra: [] },
      '핼리 혜성': { c: [1, 0, 0], extra: [] },
    };
    const CRIT = ['① 태양 주위를 공전한다', '② 질량이 충분해 거의 둥글다', '③ 궤도 주변을 청소했다'];
    let body = '명왕성', crit = BODIES['명왕성'].c.slice();
    const svg = s('svg', { viewBox: '0 0 560 260', width: 560, height: 260, role: 'img', 'aria-label': '행성 개념의 클래스 계층' });
    const out = h('div', { class: 'out' });
    const bodyRow = h('div', { class: 'btn-row' });
    const critBoxes = CRIT.map((label, i) => {
      const input = h('input', { type: 'checkbox' });
      input.addEventListener('change', () => { crit[i] = input.checked ? 1 : 0; body = '가상의 천체'; render(); });
      return { input, el: h('label', { class: 'switch', style: 'margin-right:14px' }, input, h('span', {}, label)) };
    });

    const iauClass = (c) => !c[0] ? null : c[1] && c[2] ? 'IAU:Planet' : c[1] ? 'IAU:DwarfPlanet' : 'IAU:SSSB';
    const supers = (cls, acc = new Set()) => { for (const p of CLS[cls].sup) { acc.add(p); supers(p, acc); } return acc; };

    function render() {
      bodyRow.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.textContent === body));
      critBoxes.forEach((cb, i) => (cb.input.checked = !!crit[i]));
      const asserted = new Set();
      const ic = iauClass(crit); if (ic) asserted.add(ic);
      (BODIES[body]?.extra || []).forEach((x) => asserted.add(x));
      const inferred = new Set();
      asserted.forEach((a) => supers(a).forEach((x) => !asserted.has(x) && inferred.add(x)));

      svg.innerHTML = '';
      arrowDefs(svg, 'ar-c', 'var(--text-2)');
      for (const [name, c] of Object.entries(CLS)) for (const p of c.sup) {
        const P = CLS[p];
        svg.append(s('line', { x1: c.x, y1: c.y - 16, x2: P.x, y2: P.y + 18, 'marker-end': 'url(#ar-c)', style: 'stroke:var(--text-2);stroke-width:1.4;opacity:.7' }));
      }
      for (const [name, c] of Object.entries(CLS)) {
        const a = asserted.has(name), inf = inferred.has(name);
        const w = name.length * 7.4 + 22;
        svg.append(s('rect', { x: c.x - w / 2, y: c.y - 16, width: w, height: 32, rx: 8,
          style: `fill:${a ? 'var(--accent)' : inf ? 'var(--good-soft)' : 'var(--surface)'};stroke:${a ? 'var(--accent)' : inf ? 'var(--good)' : 'var(--border)'};stroke-width:2;${inf ? 'stroke-dasharray:5 3' : ''}` }));
        svg.append(s('text', { x: c.x, y: c.y + 1, 'text-anchor': 'middle', 'dominant-baseline': 'middle', 'font-size': 12.5, 'font-weight': 700,
          style: `fill:${a ? '#fff' : inf ? 'var(--good)' : 'var(--text)'};font-family:var(--mono)` }, name));
      }
      svg.append(s('text', { x: 556, y: 252, 'text-anchor': 'end', 'font-size': 10, style: 'fill:var(--text-2)' }, '화살표: 하위 클래스 → 상위 클래스 (subClassOf)'));

      const lst = (set) => [...set].map((x) => `<code>${x}</code>`).join(', ') || '없음';
      let msg = `<b>${body}</b> · IAU 분류: ${ic ? `<code>${ic}</code>` : '해당 없음 (태양을 돌지 않음 → 이 모델의 어떤 클래스에도 속하지 않음)'}<br>` +
        `명시된 소속: ${lst(asserted)}<br>따라 나온 소속: ${lst(inferred)}`;
      if (BODIES[body]?.note) msg += `<br><span class="small">${BODIES[body].note}</span>`;
      if (ic === 'IAU:Planet') msg += '<br><span class="small">IAU:Planet이라고만 말했는데 astro:Planet, horo:Planet, SSB 소속이 함께 따라 나왔습니다. 클래스 계층이 공통점을 표현한 덕분입니다. 이것이 Module 4에서 배울 <b>추론</b>의 맛보기입니다.</span>';
      if (body === '명왕성') msg += '<br><span class="small">명왕성은 세 공동체의 서로 다른 견해(행성 / 행성 / 왜소행성)를 모두 담고 있지만, 공통점인 SSB에서는 모두가 일치합니다. 공통점은 위에서, 차이는 아래에서.</span>';
      out.innerHTML = msg;
    }
    for (const b of Object.keys(BODIES)) bodyRow.append(h('button', { type: 'button', onclick: () => { body = b; crit = BODIES[b].c.slice(); render(); } }, b));
    root.append(bodyRow, h('div', { style: 'margin:4px 0 8px' }, h('span', { class: 'small', style: 'margin-right:10px' }, 'IAU 기준:'), ...critBoxes.map((c) => c.el)),
      h('div', { class: 'svg-wrap' }, svg), out);
    render();
  })();

  /* ================================================================ */
  /* Lesson 5b: merging layers                                         */
  /* ================================================================ */
  (function merge() {
    const root = $('demo-merge'); if (!root) return;
    const A = [['명왕성', 'signifies', '재생(Rebirth)'], ['명왕성', 'signifies', '부활(Regeneration)'], ['명왕성', 'prefSymbol', '"점성술 glyph"']];
    const B = [['명왕성', 'madeOf', '메탄'], ['명왕성', 'madeOf', '질소'], ['명왕성', 'prefSymbol', '"♇"']];
    let merged = false, rule = false;
    const fmt = (t) => `${t[0]} <b>${t[1]}</b> ${t[2]}`;
    const paneA = h('div', { class: 'pane' }, h('h5', {}, '레이어 A — 점성술 커뮤니티'), h('div', { class: 'triples', html: A.map((t) => `<div class="from-a">${fmt(t)}</div>`).join('') }));
    const paneB = h('div', { class: 'pane' }, h('h5', {}, '레이어 B — 천문학 커뮤니티'), h('div', { class: 'triples', html: B.map((t) => `<div class="from-b">${fmt(t)}</div>`).join('') }));
    const mergedPane = h('div', { class: 'pane', style: 'margin-top:12px;display:none' });
    const out = h('div', { class: 'out' });
    const ruleToggle = toggle('규칙 추가: <code>prefSymbol</code>은 대상마다 값이 <b>하나뿐</b>이다', (v) => { rule = v; render(); });
    ruleToggle.style.display = 'none';

    function render() {
      if (!merged) return;
      mergedPane.style.display = '';
      ruleToggle.style.display = '';
      const rows = A.map((t) => ['a', t]).concat(B.map((t) => ['b', t]));
      mergedPane.innerHTML = '<h5>병합된 모델 (A ∪ B)</h5><div class="triples">' +
        rows.map(([src, t]) => `<div class="from-${src}${rule && t[1] === 'prefSymbol' ? ' conflict' : ''}">${fmt(t)}</div>`).join('') + '</div>';
      out.innerHTML = rule
        ? '<span class="tag bad">불일치 감지</span> 규칙에 따르면 명왕성의 <code>prefSymbol</code>은 하나여야 하는데 서로 다른 값이 둘입니다. <code>madeOf</code>나 <code>signifies</code>에는 이런 규칙이 없으므로 값이 여러 개여도 문제가 아닙니다.<br><span class="small">이제 공동체는 "어느 쪽 기호를 쓸까"를 논의할 수 있습니다. 기호에는 합의하지 못했지만 "기호는 하나"라는 데는 합의했기 때문입니다. (Module 4에서 보겠지만, 규칙의 종류에 따라 추론기는 불일치를 알리기도 하고 "두 값은 같은 것"이라고 결론 내려 해결하기도 합니다.)</span>'
        : '<span class="tag good">기계의 판단: 문제 없음</span> 진술 6개가 합쳐졌습니다. 사람 눈에는 "선호 기호가 둘?"이 이상하지만, 기계에게 <code>prefSymbol</code>은 <code>madeOf</code>와 다를 바 없는 이름표입니다. 명왕성이 메탄과 질소로 이루어진 것이 모순이 아니듯, 기호가 둘인 것도 모순이 아닙니다. 이제 규칙을 추가해 보세요.';
    }
    const mergeBtn = h('button', { class: 'primary', type: 'button', onclick: () => { merged = true; mergeBtn.disabled = true; render(); flash(mergedPane); } }, '두 레이어 병합');
    root.append(h('div', { class: 'grid-2' }, paneA, paneB), h('div', { class: 'btn-row' }, mergeBtn), mergedPane, h('div', { style: 'margin-top:10px' }, ruleToggle), out);
    out.textContent = '두 커뮤니티가 각자 명왕성에 대해 말했습니다. 둘을 병합해 보세요.';
  })();

  /* ================================================================ */
  /* Lesson 6: water molecule expressivity                             */
  /* ================================================================ */
  (function water() {
    const root = $('demo-water'); if (!root) return;
    const mk = (title, sub, draw) => {
      const svg = s('svg', { viewBox: '0 0 200 130', width: 200, height: 130, role: 'img', 'aria-label': title });
      draw(svg);
      const card = h('div', { class: 'pane', style: 'text-align:center;transition:opacity .2s,border-color .2s' },
        h('h5', {}, title), h('div', { class: 'svg-wrap' }, svg), h('div', { class: 'small' }, sub));
      return card;
    };
    const atom = (svg, x, y, r, t, fill) => {
      svg.append(s('circle', { cx: x, cy: y, r, style: `fill:${fill};stroke:var(--text-2);stroke-width:1.5` }));
      svg.append(s('text', { x, y: y + 1, 'text-anchor': 'middle', 'dominant-baseline': 'middle', 'font-size': r > 20 ? 18 : 13, 'font-weight': 700, style: 'fill:var(--text)' }, t));
    };
    const a = mk('(a) 화학식', '원소와 개수', (svg) => svg.append(s('text', { x: 100, y: 72, 'text-anchor': 'middle', 'font-size': 40, 'font-weight': 700, style: 'fill:var(--text)' }, 'H₂O')));
    const b = mk('(b) 구조식', '원자 사이의 결합', (svg) => {
      svg.append(s('line', { x1: 40, y1: 65, x2: 160, y2: 65, style: 'stroke:var(--text-2);stroke-width:3' }));
      atom(svg, 40, 65, 15, 'H', 'var(--surface)'); atom(svg, 100, 65, 15, 'O', 'var(--surface)'); atom(svg, 160, 65, 15, 'H', 'var(--surface)');
    });
    const c = mk('(c) 기하 구조', '크기와 결합 각도', (svg) => {
      const O = [100, 50], H1 = [55, 98], H2 = [145, 98];
      svg.append(s('line', { x1: O[0], y1: O[1], x2: H1[0], y2: H1[1], style: 'stroke:var(--text-2);stroke-width:3' }));
      svg.append(s('line', { x1: O[0], y1: O[1], x2: H2[0], y2: H2[1], style: 'stroke:var(--text-2);stroke-width:3' }));
      svg.append(s('path', { d: 'M78,74 Q100,92 122,74', fill: 'none', style: 'stroke:var(--accent);stroke-width:1.5' }));
      svg.append(s('text', { x: 100, y: 100, 'text-anchor': 'middle', 'font-size': 11, style: 'fill:var(--accent)' }, '104.5°'));
      atom(svg, ...H1, 13, 'H', 'var(--surface)'); atom(svg, ...H2, 13, 'H', 'var(--surface)'); atom(svg, ...O, 24, 'O', 'var(--accent-soft)');
    });
    const Q = [
      { q: '물 분자 하나의 질량은? (원자량이 주어졌을 때)', ok: [a, b, c], why: '원소의 종류와 개수만 알면 됩니다. 가장 단순한 화학식으로 충분합니다.' },
      { q: '물을 만들려면 어떤 원소가 몇 개 필요한가?', ok: [a, b, c], why: '역시 화학식으로 충분합니다.' },
      { q: '물 분자가 쪼개질 때 H₂ 분자가 곧바로 나올 수 있나?', ok: [b, c], why: '산소가 두 수소에 각각 결합하고 수소끼리는 직접 연결되지 않았다는 <em>구조</em>가 필요합니다. H 또는 OH로는 쪼개지지만, H₂는 재결합 없이는 나오지 않습니다. 화학식만으로는 알 수 없습니다.' },
      { q: '얼음 결정에서 물 분자들은 어떤 모양으로 쌓이나?', ok: [c], why: '원자 크기와 결합 각도 같은 <em>기하</em> 정보가 필요합니다. 가장 표현력 높은 모델만 답할 수 있습니다.' },
    ];
    const out = h('div', { class: 'out' });
    const cards = [a, b, c];
    const qRow = h('div', { class: 'opts', style: 'margin-bottom:12px' });
    Q.forEach((item) => {
      const btn = h('button', { class: 'opt', type: 'button' }, h('span', { class: 'mark' }, '?'), h('span', {}, item.q));
      btn.addEventListener('click', () => {
        qRow.querySelectorAll('.opt').forEach((x) => x.classList.remove('selected'));
        btn.classList.add('selected');
        cards.forEach((cd) => { const ok = item.ok.includes(cd); cd.style.opacity = ok ? 1 : 0.35; cd.style.borderColor = ok ? 'var(--good)' : 'var(--border)'; });
        out.innerHTML = `답할 수 있는 모델: <b>${item.ok.map((x) => x.querySelector('h5').textContent).join(', ')}</b><br>${item.why}`;
      });
      qRow.append(btn);
    });
    root.append(qRow, h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px' }, a, b, c), out);
    out.textContent = '질문을 고르세요.';
  })();

  /* ================================================================ */
  /* Lesson 7a: nonunique naming                                       */
  /* ================================================================ */
  (function nuna() {
    const root = $('demo-nuna'); if (!root) return;
    let same = false, diff = false;
    const out = h('div');
    const extra = h('div', { class: 'triples' });
    function render() {
      extra.innerHTML = (same ? '<div class="inferred">UB313 <b>같은 대상</b> Xena</div>' : '') +
        (diff ? '<div class="inferred">명왕성, 세레스, UB313은 <b>서로 다른 대상</b></div>' : '');
      let una = '<span class="counter">4개</span> — 이름이 4개이니 4개.';
      if (same) una += '<br><span class="tag bad">모순</span> "UB313 = Xena"는 "이름이 다르면 다른 대상"이라는 가정과 충돌합니다.';
      else una += '<br><span class="tag bad">틀림</span> 실제로 UB313과 Xena는 같은 천체입니다.';
      let nu;
      if (same && diff) nu = '<span class="counter">정확히 3개</span>. 같음과 다름을 모두 알게 되었습니다.';
      else if (same) nu = '<span class="counter">1~3개</span>. UB313과 Xena가 같으니 최대 3개. 하지만 나머지가 서로 다른지는 모릅니다.';
      else if (diff) nu = '<span class="counter">3~4개</span>. 셋은 서로 다르니 적어도 3개. 하지만 Xena가 그중 하나인지 모릅니다.';
      else nu = '<span class="counter">1~4개</span> — 확정 불가. 이름은 4개지만, 같다/다르다는 진술이 없으면 실체의 수를 알 수 없습니다.';
      out.innerHTML = `<div class="grid-2" style="margin-top:10px">
        <div class="pane"><h5>고유 이름 가정 (UNA, 전형적인 RDB)</h5>${una}</div>
        <div class="pane"><h5>비고유 이름 가정 (NUNA, 시맨틱 웹)</h5>${nu}</div></div>`;
    }
    root.append(
      h('div', { class: 'grid-2' },
        h('div', { class: 'pane' }, h('h5', {}, '출처 A — IAU 목록'), h('div', { class: 'triples', html: '<div class="from-a">명왕성 <b>분류</b> 왜소행성</div><div class="from-a">세레스 <b>분류</b> 왜소행성</div><div class="from-a">UB313 <b>분류</b> 왜소행성</div>' })),
        h('div', { class: 'pane' }, h('h5', {}, '출처 B — 발견자 마이클 브라운의 블로그'), h('div', { class: 'triples', html: '<div class="from-b">Xena <b>분류</b> 왜소행성</div><div class="from-b">Xena <b>발견자</b> 마이클 브라운</div>' }))),
      h('div', { style: 'margin-top:10px;display:flex;flex-direction:column;gap:6px' },
        toggle('진술 추가: "UB313과 Xena는 같은 대상이다"', (v) => { same = v; render(); }),
        toggle('진술 추가: "명왕성, 세레스, UB313은 서로 다른 대상이다"', (v) => { diff = v; render(); })),
      extra,
      h('div', { class: 'small', style: 'margin-top:8px;font-weight:600;color:var(--text)' }, '질문: 왜소행성은 몇 개인가?'), out);
    render();
  })();

  /* ================================================================ */
  /* Lesson 7b: open world                                             */
  /* ================================================================ */
  (function owa() {
    const root = $('demo-owa'); if (!root) return;
    let cwa = true, down = false, closed = false, news = false;
    const srcEl = h('div', { class: 'triples' });
    const table = h('table');
    const note = h('div', { class: 'out' });
    function known() {
      const k = new Set(['Seattle', 'Denver']);
      if (!down) k.add('Chicago');
      if (closed) ['Seattle', 'Denver', 'Chicago'].forEach((x) => k.add(x));
      if (news) k.add('Boston');
      return k;
    }
    function render() {
      srcEl.innerHTML =
        '<div class="from-a">[공식 사이트 p.1] Mongotel 지점: Seattle</div><div class="from-a">[공식 사이트 p.1] Mongotel 지점: Denver</div>' +
        (down ? '<div class="conflict">[공식 사이트 p.2] — 서버 응답 없음 (Chicago 정보가 여기 있었음)</div>' : '<div class="from-a">[공식 사이트 p.2] Mongotel 지점: Chicago</div>') +
        (closed ? '<div class="inferred">[Mongotel 발행] 지점 전체 목록 = {Seattle, Denver, Chicago} — 이것이 전부</div>' : '') +
        (news ? '<div class="from-b">[지역 뉴스] Mongotel, Boston에 새 지점 개점</div>' : '');
      const k = known();
      const conflict = closed && news;
      const ask = (city) => {
        if (k.has(city)) {
          if (city === 'Boston' && conflict) return '<span class="tag warn">있다?</span> 뉴스는 있다고 하지만 "전체 목록" 선언과 <b>모순</b>. 어느 출처를 믿을지(목록이 오래됐을 수도)의 문제가 됩니다.';
          return '<span class="tag good">있다</span>';
        }
        if (cwa) return '<span class="tag bad">없다</span>' + (closed ? '' : ' <span class="small">← 근거 없는 단정</span>');
        return closed ? '<span class="tag good">없다</span> <span class="small">(목록이 닫혀 있음)</span>' : '<span class="tag">알 수 없음</span>';
      };
      let count;
      if (conflict) count = '<span class="tag warn">모순</span> 전체 목록은 3곳인데 4번째 지점 소식이 있음';
      else if (cwa || closed) count = `<span class="counter">${k.size}개</span>` + (cwa && !closed ? ' <span class="small">← 근거 없는 단정</span>' : '');
      else count = `<span class="counter">적어도 ${k.size}개</span>`;
      table.innerHTML = `<tr><th>질문</th><th>${cwa ? '닫힌 세계 (CWA)' : '열린 세계 (OWA)'}의 답</th></tr>` +
        `<tr><td>Seattle에 지점이 있나?</td><td>${ask('Seattle')}</td></tr>` +
        `<tr><td>Chicago에 지점이 있나?</td><td>${ask('Chicago')}</td></tr>` +
        `<tr><td>Boston에 지점이 있나?</td><td>${ask('Boston')}</td></tr>` +
        `<tr><td>지점은 몇 개인가?</td><td>${count}</td></tr>`;
      const tips = [];
      if (cwa && down && !closed) tips.push('서버 하나가 다운되자 CWA는 "Chicago에 없다"고 <b>틀린</b> 결론을 냈습니다. 웹에서는 정보가 없는 것과 정보에 지금 닿지 못하는 것을 구별할 수 없습니다.');
      if (cwa && !closed && !news) tips.push('CWA는 "Boston에 없다"고 단정합니다. 시장 조사 보고서에 이렇게 쓰면, 아직 발견하지 못한 출처가 있을 때 틀립니다. "새 출처 발견"을 켜 보세요.');
      if (cwa && news && !closed) tips.push('새 출처 하나가 이전의 CWA 결론("Boston에 없다", "3개")을 뒤집었습니다. OWA 결론("알 수 없음", "적어도 3개")은 새 정보가 와도 틀려지지 않습니다.');
      if (!cwa && !closed) tips.push('OWA에서 "있다"와 "적어도 N개"는 안전하지만, 없음으로부터는 결론을 내지 않습니다. 결론이 필요하면 누군가 목록이 완전하다고 선언해야 합니다.');
      if (!cwa && closed && !news) tips.push('완전성 선언으로 세계를 닫자 OWA에서도 "Boston에 없다", "정확히 3개"라고 말할 수 있게 되었습니다. 서버가 다운되어도 선언된 목록 덕분에 Chicago를 압니다.');
      if (conflict) tips.push('AAA의 현실: 서로 다른 출처가 충돌합니다. 인프라는 이것이 오래된 목록인지, 잘못된 기사인지 구별하지 못합니다. 출처와 신뢰를 다루는 것은 모델과 애플리케이션의 몫입니다.');
      note.innerHTML = tips.join('<br><br>') || '스위치를 바꿔 보세요.';
    }
    root.append(
      seg(['닫힌 세계 (CWA)로 추론', '열린 세계 (OWA)로 추론'], 0, (i) => { cwa = i === 0; render(); }),
      h('div', { style: 'display:flex;flex-direction:column;gap:6px;margin:6px 0 10px' },
        toggle('공식 사이트 p.2 서버 다운', (v) => { down = v; render(); }),
        toggle('Mongotel이 "이것이 지점 전체 목록"이라고 발행 (세계 닫기)', (v) => { closed = v; render(); }),
        toggle('새 출처 발견: Boston 지점 개점 뉴스', (v) => { news = v; render(); })),
      h('div', { class: 'pane' }, h('h5', {}, '수집된 데이터'), srcEl), table, note);
    render();
  })();

  /* ================================================================ */
  /* Lesson 8: same facts, two models                                  */
  /* ================================================================ */
  (function twoWays() {
    const root = $('demo-twoways'); if (!root) return;
    let model = 0, merged = false;
    const body = h('div');
    const code = (title, txt) => h('div', {}, h('div', { class: 'small' }, title), h('pre', {}, h('code', {}, txt)));
    function render() {
      body.innerHTML = '';
      if (model === 0) {
        body.append(h('div', { class: 'grid-2' },
          code('A 서비스의 그래프 DB', "(n1:Person {name: 'Alice'})\n  -[:FRIEND {since: 2015}]->\n(n2:Person {name: 'Bob'})"),
          code('B 회사의 그래프 DB', "(n7:Employee {fullName: 'Bob Kim'})\n  -[:WORKS_FOR]->\n(n8:Company {name: 'ACME'})")));
        if (merged) body.append(h('div', { class: 'out', html:
          '<span class="tag warn">매핑 작업 필요</span> <code>n2</code>와 <code>n7</code>은 각 DB의 <b>내부 ID</b>라 DB 밖에서는 의미가 없습니다. 둘이 같은 Bob인지 알려면 이름(<code>name</code> vs <code>fullName</code>, "Bob" vs "Bob Kim")을 맞춰 보는 규칙을 짜고, 데이터를 내보내고 들여오는 ETL을 만들어야 합니다. 레이블(<code>Person</code> vs <code>Employee</code>)이 같은 뜻인지도 사람이 정해야 합니다.<br><span class="small">대신 관계 자체에 <code>since: 2015</code>를 바로 붙일 수 있다는 것은 LPG의 강점입니다.</span>' }));
      } else {
        body.append(h('div', { class: 'grid-2' },
          code('A 서비스가 발행한 RDF', '<https://a.example/alice>\n    <http://xmlns.com/foaf/0.1/knows>\n    <https://id.example/bob> .'),
          code('B 회사가 발행한 RDF', '<https://id.example/bob>\n    <https://b.example/worksFor>\n    <https://b.example/acme> .')));
        if (merged) body.append(
          code('병합 결과 = 두 진술의 합집합', '<https://a.example/alice> <http://xmlns.com/foaf/0.1/knows> <https://id.example/bob> .\n<https://id.example/bob> <https://b.example/worksFor> <https://b.example/acme> .'),
          h('div', { class: 'out', html:
            '<span class="tag good">그냥 합쳐짐</span> 두 조직이 서로 조율한 적이 없어도, 둘 다 Bob을 <b>같은 URI</b>로 가리켰기 때문에 합집합을 만드는 것만으로 Alice → Bob → ACME가 연결됩니다. 누구든 같은 URI에 대해 말을 보탤 수 있습니다(AAA).<br><span class="small">주의 1: 두 조직이 Bob에게 서로 <em>다른</em> URI를 붙였다면? Nonunique Naming — 같다는 진술이 필요합니다(Module 4).<br>주의 2: "2015년부터"라는 정보는 어디에? RDF에서 진술에 대한 진술은 추가 구조가 필요합니다(Module 3).</span>' }));
      }
    }
    const mergeBtn = h('button', { class: 'primary', type: 'button', onclick: () => { merged = true; render(); } }, '두 조직의 데이터 합치기');
    root.append(seg(['그래프 DB (LPG)', '시맨틱 웹 (RDF)'], 0, (i) => { model = i; merged = false; render(); }), body, h('div', { class: 'btn-row' }, mergeBtn));
    render();
  })();
})();
