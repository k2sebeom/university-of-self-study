/* Module 2 — interactive demos (playgrounds and pattern visualiser) */
(function () {
  'use strict';
  const { h } = window.Course;
  const C = window.Cypher;
  const DS = window.MODULE_DATA.datasets;
  const $ = (id) => document.getElementById(id);
  const SVGNS = 'http://www.w3.org/2000/svg';
  const s = (tag, attrs = {}, ...kids) => {
    const el = document.createElementNS(SVGNS, tag);
    for (const [k, v] of Object.entries(attrs)) if (v != null) el.setAttribute(k, v);
    for (const kid of kids) if (kid != null) el.append(kid.nodeType ? kid : document.createTextNode(kid));
    return el;
  };
  const mount = (id, opts) => { const root = $(id); if (!root) return null; const pg = C.Playground(opts); root.append(pg.el); return pg; };

  /* ================================================================ */
  /* Lesson 1: anatomy explorer                                        */
  /* ================================================================ */
  (function anatomy() {
    const root = $('demo-anatomy'); if (!root) return;
    const ds = {
      script: `CREATE (alice:Reader {name:'Alice', joined:2019}),
  (bob:Reader:Critic {name:'Bob', joined:2015}),
  (dune:Book {title:'Dune', year:1965}),
  (herbert:Author {name:'Frank Herbert'}),
  (review:Review {rating:5, text:'다시 읽어도 좋다'}),
  (alice)-[:LIKES {since:2019}]->(dune),
  (bob)-[:LIKES {since:2016}]->(dune),
  (bob)-[:FOLLOWS]->(alice),
  (herbert)-[:WROTE {year:1965}]->(dune),
  (bob)-[:WROTE]->(review),
  (review)-[:OF]->(dune)`,
      pos: { alice: [80, 70], bob: [80, 250], dune: [330, 160], herbert: [560, 160], review: [330, 300] },
    };
    const { graph, idents } = C.build(ds);
    const fixed = new Map(Object.entries(ds.pos).map(([k, [x, y]]) => [idents[k], { x, y }]));
    const pos = C.layout(graph, fixed);
    const colors = C.labelColors(graph, ['Reader', 'Book', 'Author', 'Review']);
    const host = h('div', { class: 'cy-graph' });
    const info = h('div', { class: 'out' });
    let sel = idents.bob;
    function render() {
      C.renderGraph(host, graph, { pos, colors, selected: sel, onClick: (n) => { sel = n.id; render(); } });
      const n = graph.nodes.get(sel);
      const rels = [...graph.out.get(sel), ...graph.in.get(sel)].map((rid) => graph.rels.get(rid));
      const name = (id) => C.caption(graph.nodes.get(id));
      info.innerHTML =
        `<b>노드</b> <code>${C.format(n)}</code><br>` +
        `<b>레이블</b> ${n.labels.map((l) => `<span class="tag accent">:${l}</span>`).join(' ')}` +
        (n.labels.length > 1 ? ' <span class="small">← 한 노드가 두 역할(독자이자 비평가)을 맡습니다</span>' : '') + '<br>' +
        `<b>속성</b> ${Object.entries(n.props).map(([k, v]) => `<code>${k}: ${C.format(v)}</code>`).join(' ')}<br>` +
        `<b>연결된 관계</b><div class="triples" style="margin-top:4px">` +
        rels.map((r) => `<div>(${name(r.start)})-[:${r.type}${Object.keys(r.props).length ? ' ' + C.format(r.props) : ''}]-&gt;(${name(r.end)})</div>`).join('') + '</div>' +
        (n.labels.includes('Review') ? '<div class="small">리뷰는 작성자, 책과 연결된 독립된 노드입니다. 나중에 "어느 잡지에 실렸나"도 연결할 수 있습니다 (레슨 7의 "사실을 노드로").</div>' : '') +
        (n.labels.includes('Book') ? '<div class="small"><code>LIKES</code> 관계의 <code>since</code>는 "좋아하게 된 해"라는, 연결 자체에 대한 정보라서 관계 속성입니다.</div>' : '');
    }
    root.append(host, info);
    render();
  })();

  /* ================================================================ */
  /* Lesson 2: ASCII art <-> diagram                                   */
  /* ================================================================ */
  (function ascii() {
    const root = $('demo-ascii'); if (!root) return;
    const ta = h('textarea', { class: 'cy-code', spellcheck: 'false', rows: 2, 'aria-label': 'Cypher 패턴' });
    ta.value = "(emil)<-[:KNOWS]-(jim)-[:KNOWS]->(ian)-[:KNOWS]->(emil)";
    const presets = [
      ['삼각형', "(emil)<-[:KNOWS]-(jim)-[:KNOWS]->(ian)-[:KNOWS]->(emil)"],
      ['앵커 지정', "(jim:Person {name:'Jim'})-[:KNOWS]->(ian:Person)"],
      ['익명 노드', "(theater:Venue)<-[:VENUE]-()-[:PERFORMANCE_OF]->()-[:PRODUCTION_OF]->(play)"],
      ['가변 길이', "(user:User)-[*1..5]-(asset:Asset)"],
      ['관계 식별자', "(bard:Author)-[w:WROTE_PLAY {year:1599}]->(play:Play)"],
    ];
    const out = h('div', { class: 'cy-graph' });
    const note = h('div', { class: 'out' });
    const lit = (x) => (x.k === 'lit' ? C.format(x.v) : x.k === 'param' ? '$' + x.name : '…');
    function draw() {
      out.innerHTML = '';
      let pats;
      try { pats = C.parse('MATCH ' + ta.value + ' RETURN 1')[0][0].patterns; }
      catch (err) { note.innerHTML = `<span style="color:var(--bad)">${C.errorText('MATCH ' + ta.value, err).replace(/^1행 (\d+)열/, (m, c) => `${Math.max(1, c - 6)}번째 글자`)}</span>`; return; }
      const nodes = new Map(); const edges = []; let anon = 0;
      const nodeKey = (np) => {
        const k = np.v || `_anon${anon++}`;
        if (!nodes.has(k)) nodes.set(k, { v: np.v, labels: [], props: [] });
        const n = nodes.get(k);
        np.labels.forEach((l) => !n.labels.includes(l) && n.labels.push(l));
        (np.props || []).forEach(([pk, x]) => n.props.push(`${pk}: ${lit(x)}`));
        return k;
      };
      for (const p of pats) {
        let prev = nodeKey(p.nodes[0]);
        p.rels.forEach((r, i) => {
          const nxt = nodeKey(p.nodes[i + 1]);
          const len = r.varlen ? `*${r.min === r.max ? r.min : `${r.min}..${r.max === Infinity ? '' : r.max}`}` : '';
          edges.push({ a: prev, b: nxt, dir: r.dir, label: `${r.v ? r.v : ''}${r.types.length ? ':' + r.types.join('|') : ''}${len}${r.props ? ' {…}' : ''}` });
          prev = nxt;
        });
      }
      const keys = [...nodes.keys()];
      const repeated = pats.length > 1 || keys.length < pats.reduce((a, p) => a + p.nodes.length, 0);
      const pos = new Map();
      if (!repeated) keys.forEach((k, i) => pos.set(k, { x: 70 + i * 150, y: 70 }));
      else keys.forEach((k, i) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / keys.length; pos.set(k, { x: 220 + 150 * Math.cos(a), y: 140 + 100 * Math.sin(a) }); });
      const xs = [...pos.values()].map((p) => p.x), ys = [...pos.values()].map((p) => p.y);
      const minX = Math.min(...xs) - 70, maxX = Math.max(...xs) + 70, minY = Math.min(...ys) - 50, maxY = Math.max(...ys) + 60;
      const svg = s('svg', { viewBox: `${minX} ${minY} ${maxX - minX} ${maxY - minY}`, width: maxX - minX, height: maxY - minY, role: 'img', 'aria-label': '패턴 그림' });
      const defs = s('defs'); const m = s('marker', { id: 'asc-ar', viewBox: '0 0 10 10', refX: '9', refY: '5', markerWidth: '7', markerHeight: '7', orient: 'auto-start-reverse' });
      m.append(s('path', { d: 'M0,0 L10,5 L0,10 z', style: 'fill:var(--accent)' })); defs.append(m); svg.append(defs);
      const R = 30;
      for (const e of edges) {
        const A = pos.get(e.a), B = pos.get(e.b);
        if (e.a === e.b) continue;
        const dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
        const x1 = A.x + ux * R, y1 = A.y + uy * R, x2 = B.x - ux * (R + 2), y2 = B.y - uy * (R + 2);
        svg.append(s('line', { x1, y1, x2, y2, style: 'stroke:var(--accent);stroke-width:2',
          'marker-end': e.dir === 'out' ? 'url(#asc-ar)' : null, 'marker-start': e.dir === 'in' ? 'url(#asc-ar)' : null }));
        svg.append(s('text', { x: (x1 + x2) / 2, y: (y1 + y2) / 2 - 7, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 600,
          style: 'fill:var(--accent);font-family:var(--mono);paint-order:stroke;stroke:var(--surface);stroke-width:4px' }, e.label || '(아무 관계)'));
      }
      for (const [k, n] of nodes) {
        const p = pos.get(k);
        svg.append(s('circle', { cx: p.x, cy: p.y, r: R, style: `fill:var(--surface);stroke:${n.v ? 'var(--text)' : 'var(--text-2)'};stroke-width:2;${n.v ? '' : 'stroke-dasharray:4 3'}` }));
        svg.append(s('text', { x: p.x, y: p.y + 1, 'text-anchor': 'middle', 'dominant-baseline': 'middle', 'font-size': 12, 'font-weight': 700, style: 'fill:var(--text);font-family:var(--mono)' }, n.v || '( )'));
        if (n.labels.length) svg.append(s('text', { x: p.x, y: p.y + R + 13, 'text-anchor': 'middle', 'font-size': 10.5, style: 'fill:var(--series-1);font-family:var(--mono);font-weight:600' }, n.labels.map((l) => ':' + l).join('')));
        if (n.props.length) svg.append(s('text', { x: p.x, y: p.y + R + 26, 'text-anchor': 'middle', 'font-size': 9.5, style: 'fill:var(--text-2);font-family:var(--mono)' }, '{' + n.props.join(', ') + '}'));
      }
      out.append(h('div', { class: 'cy-svg' }, svg));
      const named = keys.filter((k) => nodes.get(k).v).length;
      const msgs = [`노드 ${nodes.size}개 (이름 있는 노드 ${named}개, 익명 ${nodes.size - named}개), 관계 ${edges.length}개`];
      if (repeated) msgs.push('같은 식별자가 여러 번 나와서 하나의 노드로 합쳐졌습니다. 1차원 글자로 2차원 그림을 그리는 방법입니다.');
      if (edges.some((e) => e.dir === 'both')) msgs.push('화살표가 없는 관계는 어느 방향이든 매칭됩니다.');
      if (nodes.size - named) msgs.push('점선 원은 익명 노드 <code>()</code>입니다. 경로에는 필요하지만 결과에 쓰지 않을 노드에 씁니다.');
      note.innerHTML = msgs.join('<br>');
    }
    ta.addEventListener('input', draw);
    root.append(ta, h('div', { class: 'btn-row cy-examples' }, ...presets.map(([l, p]) => h('button', { type: 'button', onclick: () => { ta.value = p; draw(); } }, l))), out, note);
    draw();
  })();

  /* ================================================================ */
  /* Playgrounds                                                       */
  /* ================================================================ */
  mount('pg-triangle', {
    dataset: DS.triangle,
    query: "MATCH (a:Person {name:'Jim'})-[:KNOWS]->(b)-[:KNOWS]->(c),\n      (a)-[:KNOWS]->(c)\nRETURN b.name, c.name",
    examples: [
      { label: '모든 KNOWS', query: 'MATCH (a:Person)-[:KNOWS]->(b:Person)\nRETURN a.name, b.name' },
      { label: 'WHERE로 앵커', query: "MATCH (a:Person)-[:KNOWS]->(b)-[:KNOWS]->(c), (a)-[:KNOWS]->(c)\nWHERE a.name = 'Jim'\nRETURN b.name, c.name" },
      { label: '방향 무시', query: "MATCH (:Person {name:'Emil'})-[:KNOWS]-(x)\nRETURN x.name" },
      { label: 'Emil을 아는 사람', query: "MATCH (x)-[:KNOWS]->(:Person {name:'Emil'})\nRETURN x.name" },
    ],
  });

  mount('pg-shakespeare', {
    dataset: DS.shakespeare,
    query: "MATCH (theater:Venue {name:'Theatre Royal'}),\n      (newcastle:City {name:'Newcastle'}),\n      (bard:Author {lastname:'Shakespeare'}),\n      (newcastle)<-[:STREET|CITY*1..2]-(theater)\n        <-[:VENUE]-()-[:PERFORMANCE_OF]->()\n        -[:PRODUCTION_OF]->(play)<-[:WROTE_PLAY]-(bard)\nRETURN DISTINCT play.title AS play",
    examples: [
      { label: 'DISTINCT 빼기', query: "MATCH (theater:Venue {name:'Theatre Royal'})<-[:VENUE]-()-[:PERFORMANCE_OF]->()-[:PRODUCTION_OF]->(play)\nRETURN play.title AS play" },
      { label: '1608년 이후', query: "MATCH (bard:Author {lastname:'Shakespeare'})-[w:WROTE_PLAY]->(play)\nWHERE w.year > 1608\nRETURN play.title, w.year" },
      { label: '공연 횟수 순위', query: "MATCH (theater:Venue {name:'Theatre Royal'})<-[:VENUE]-()-[p:PERFORMANCE_OF]->()-[:PRODUCTION_OF]->(play)\nRETURN play.title AS play, count(p) AS performance_count\nORDER BY performance_count DESC" },
      { label: 'WITH + collect', query: "MATCH (bard:Author {lastname:'Shakespeare'})-[w:WROTE_PLAY]->(play)\nWITH play\nORDER BY w.year DESC\nRETURN collect(play.title) AS plays" },
      { label: '경로와 길이', query: "MATCH p = (:User {name:'Billy'})-[*]->(:Country)\nRETURN length(p) AS hops, p" },
      { label: '레이블 조건', query: 'MATCH (n)\nWHERE n:City OR n:County OR n:Country\nRETURN labels(n), n.name' },
    ],
  });

  mount('pg-create', {
    dataset: null,
    query: "CREATE (shakespeare:Author {lastname:'Shakespeare'}),\n       (hamlet:Play {title:'Hamlet'}),\n       (shakespeare)-[:WROTE_PLAY {year:1601}]->(hamlet);\n\nMATCH (a:Author)-[w:WROTE_PLAY]->(p:Play)\nRETURN a.lastname, p.title, w.year",
    examples: [
      { label: '중복 노드 실수', query: "CREATE (a:Author {lastname:'Shakespeare'});\nCREATE (a:Author {lastname:'Shakespeare'})-[:WROTE_PLAY]->(:Play {title:'Macbeth'});\n\nMATCH (a:Author) RETURN count(a) AS authors" },
      { label: 'MATCH 후 연결', query: "CREATE (a:Author {lastname:'Shakespeare'});\nMATCH (a:Author {lastname:'Shakespeare'})\nCREATE (a)-[:WROTE_PLAY]->(:Play {title:'Macbeth'});\n\nMATCH (a:Author) RETURN count(a) AS authors" },
      { label: '다중 레이블', query: "CREATE (e:Email:Reply {id:'7'});\nMATCH (n:Email) RETURN labels(n), n.id" },
    ],
  });

  mount('pg-datacenter', {
    dataset: DS.datacenter,
    query: "MATCH (app:App {name:'App 3'})-[r]->(x)\nRETURN app.name, type(r), x.name",
    examples: [
      { label: '문장처럼 읽기', query: "MATCH (u:User)-[r1]->(app)-[r2]->(x)-[r3]->(y)\nRETURN u.name, type(r1), app.name, type(r2), x.name, type(r3), y.name" },
      { label: '모든 자산과 상태', query: 'MATCH (a:Asset)\nRETURN labels(a), a.name, a.status' },
      { label: '서버만', query: 'MATCH (s:Server) RETURN s.name' },
      { label: 'Rack 1에 있는 것', query: "MATCH (x)-[:IN]->(:Rack {name:'Rack 1'})\nRETURN labels(x), x.name" },
    ],
  });

  mount('pg-addresses', {
    dataset: DS.addresses,
    query: "MATCH (:User {name:'Kim'})-[:DELIVERY_ADDRESS]->(a:Address)\nRETURN a.first_line, a.zipcode",
    examples: [
      { label: '일반 관계 + 속성', query: "MATCH (:User {name:'Kim'})-[r:ADDRESS]->(a:Address)\nWHERE r.type = 'delivery'\nRETURN a.first_line" },
      { label: '모든 주소 (세분화)', query: "MATCH (:User {name:'Kim'})-[r:HOME_ADDRESS|WORK_ADDRESS|DELIVERY_ADDRESS]->(a)\nRETURN type(r), a.first_line" },
      { label: '모든 주소 (일반)', query: "MATCH (:User {name:'Kim'})-[r:ADDRESS]->(a)\nRETURN r.type, a.first_line" },
    ],
  });

  /* ================================================================ */
  /* Lesson 5: relational tables                                       */
  /* ================================================================ */
  (function tables() {
    const root = $('demo-tables'); if (!root) return;
    const tbl = (name, cols, rows, note) => h('div', { class: 'pane' },
      h('h5', {}, name, note ? h('span', { class: 'tag warn', style: 'margin-left:6px' }, note) : null),
      h('table', { html: '<tr>' + cols.map((c) => `<th>${c}</th>`).join('') + '</tr>' + rows.map((r) => '<tr>' + r.map((v) => `<td>${v}</td>`).join('') + '</tr>').join('') }));
    const fk = (t) => `${t} <span class="tag warn">FK</span>`;
    root.append(h('div', { class: 'grid-2' },
      tbl('Customer', ['id', 'name'], [[1, 'Kim'], [2, 'Lee']]),
      tbl('Product', ['sku', 'name', 'price'], [['P1', 'Keyboard', 50], ['P2', 'Mouse', 20], ['P3', 'Monitor', 200]]),
      tbl('Orders', ['id', fk('customer_id'), 'date'], [[1001, 1, '2024-03-01'], [1002, 1, '2024-03-09'], [1003, 2, '2024-03-10']]),
      tbl('OrderLine', [fk('order_id'), fk('sku'), 'quantity'], [[1001, 'P1', 1], [1001, 'P2', 2], [1002, 'P3', 1], [1003, 'P2', 1]], '조인 테이블')),
      h('div', { class: 'out', html: '관계형에서는 "누가 무엇을 샀나"를 알려면 Customer ⋈ Orders ⋈ OrderLine ⋈ Product 조인 세 번이 필요하고, 역방향("이 상품을 누가 샀나")은 더 비쌉니다. FK 열과 OrderLine 테이블은 <em>데이터베이스를 위한</em> 구조입니다. 그래프에서는 무엇이 될까요?' }));
  })();

  /* ================================================================ */
  /* Lesson 7: lossy vs fact model                                     */
  /* ================================================================ */
  (function email() {
    const root = $('demo-email'); if (!root) return;
    const lossy = C.Playground({
      dataset: DS.emailLossy,
      query: "MATCH (bob:User {username:'Bob'})-[:CC]->(alias)-[:ALIAS_OF]->(bob)\nRETURN alias.username",
      examples: [
        { label: 'Bob이 CC한 사람', query: "MATCH (:User {username:'Bob'})-[:CC]->(u)\nRETURN u.username" },
        { label: 'Edward를 BCC한 횟수', query: "MATCH (:User {username:'Bob'})-[r:BCC]->(:User {username:'Edward'})\nRETURN count(r)" },
        { label: 'Davina가 받은 메일의 BCC?', query: "MATCH (:User {username:'Bob'})-[:EMAILED]->(:User {username:'Davina'})\nRETURN 'BCC가 누구였는지 연결할 방법이 없음' AS answer" },
      ],
    });
    const fact = C.Playground({
      dataset: DS.emailFact,
      query: "MATCH (bob:User {username:'Bob'})-[:SENT]->(email:Email)-[:CC]->(alias),\n      (alias)-[:ALIAS_OF]->(bob)\nRETURN email.id",
      examples: [
        { label: '이메일 1의 수신자 전체', query: "MATCH (e:Email {id:'1'})-[r]->(u:User)\nRETURN type(r), u.username" },
        { label: 'Edward가 숨은 참조된 이메일', query: "MATCH (s:User)-[:SENT]->(e:Email)-[:BCC]->(:User {username:'Edward'})\nRETURN e.id, s.username" },
        { label: '사용자별 보낸 이메일 수', query: 'MATCH (u:User)-[:SENT]->(e:Email)\nRETURN u.username, count(e) AS sent\nORDER BY sent DESC' },
      ],
    });
    const note = h('div', { class: 'out' });
    const wrapL = h('div', {}, lossy.el), wrapF = h('div', { style: 'display:none' }, fact.el);
    const notes = [
      '<b>손실 모델</b>: Bob이 Alice(자기 별칭)를 CC한 적이 있다는 것은 알지만, <em>어느 이메일</em>에서였는지는 알 수 없습니다. "Edward를 BCC한 횟수"는 2인데 그게 어떤 이메일 두 통인지, 각각의 수신자가 누구였는지 연결할 수 없습니다. 이메일 자체가 그래프에 없기 때문입니다.',
      '<b>사실 노드 모델</b>: 이메일이 노드이므로 이메일 하나를 중심으로 보낸 사람·TO·CC·BCC가 별 모양으로 모입니다. "어느 이메일에서 별칭을 CC했나"에 이메일 id로 답할 수 있습니다.',
    ];
    const btns = ['손실 모델 (EMAILED 관계)', '사실 노드 모델 (Email 노드)'].map((l, i) => h('button', { type: 'button', class: i === 0 ? 'on' : '', onclick: () => {
      btns.forEach((b, j) => b.classList.toggle('on', i === j));
      wrapL.style.display = i === 0 ? '' : 'none'; wrapF.style.display = i === 1 ? '' : 'none';
      note.innerHTML = notes[i]; (i === 0 ? lossy : fact).run();
    } }, l));
    root.append(h('div', { class: 'btn-row' }, ...btns), note, wrapL, wrapF);
    note.innerHTML = notes[0];
  })();

  /* run every playground once on first view so results are visible */
  for (const id of ['pg-triangle', 'pg-shakespeare', 'pg-create', 'pg-datacenter', 'pg-addresses']) {
    const root = $(id); if (!root) continue;
    root.querySelector('.cy-pg .primary')?.click();
  }
  $('demo-email')?.querySelector('.cy-pg .primary')?.click();
})();
