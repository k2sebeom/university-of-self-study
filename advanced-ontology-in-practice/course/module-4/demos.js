/* Module 4 — interactive demos */
(function () {
  'use strict';
  const { h } = window.Course;
  const R = window.Rdf;
  const T = window.MODULE_DATA.texts;
  const $ = (id) => document.getElementById(id);
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const tstr = (t, P) => `${R.fmt(t.s, P)} ${t.p.v === R.RDF + 'type' ? 'a' : R.fmt(t.p, P)} ${R.fmt(t.o, P)}`;
  const mount = (id, opts) => { const root = $(id); if (!root) return null; const pg = R.InferencePlayground(opts); root.append(pg.el); return pg; };

  // A playground whose last block of Turtle can be swapped by buttons.
  function variants(root, pg, base, list, explain) {
    const row = h('div', { class: 'btn-row' }, h('span', { class: 'small', style: 'align-self:center' }, '연결 방식:'));
    const out = h('div', { class: 'out' });
    let cur = 0;
    const pick = (i) => {
      cur = i;
      row.querySelectorAll('button').forEach((b, k) => b.classList.toggle('on', k === i));
      pg.text = base + list[i].ttl;
      pg.run();
    };
    list.forEach((v, i) => row.append(h('button', { type: 'button', onclick: () => pick(i) }, v.label)));
    root.insertBefore(row, pg.el);
    root.append(out);
    pg.el.addEventListener('inferred', (e) => { out.innerHTML = e.detail && e.detail.graph ? explain(e.detail, list[cur], pg) : '데이터를 해석할 수 없습니다. 위의 오류 메시지를 확인하세요.'; });
    pick(0);
    return { pick };
  }

  /* ================================================================ */
  /* Lesson 1: catalog                                                 */
  /* ================================================================ */
  mount('demo-catalog', {
    text: T.catalog, profile: 'none', profiles: ['none', 'rdfs'],
    pos: T.catalogPos, w: 640, h: 400,
    query: 'SELECT ?item WHERE {\n  ?item a shop:Shirts .\n}',
    examples: [
      { label: '셔츠 찾기', query: 'SELECT ?item WHERE {\n  ?item a shop:Shirts .\n}' },
      { label: '남성복 찾기', query: 'SELECT ?item WHERE {\n  ?item a shop:MensWear .\n}' },
      { label: '추론 없이 질의로 해결', profile: 'none', query: 'SELECT DISTINCT ?item WHERE {\n  ?class rdfs:subClassOf* shop:Shirts .\n  ?item a ?class .\n}' },
    ],
  });

  /* ================================================================ */
  /* Lesson 2: cached vs just-in-time                                  */
  /* ================================================================ */
  (function cache() {
    const root = $('demo-cache'); if (!root) return;
    const all = R.parseWith(T.catalog, {});
    const P = all.prefixes;
    const triples = all.triples.slice();
    const on = triples.map(() => true);
    const SHIRTS = R.IRI(P.shop + 'Shirts');
    let cached = null; // inferred triples stored at the last full computation
    const graphOf = (mask) => { const g = new R.Graph(); triples.forEach((t, i) => { if (mask[i]) g.add(t.s, t.p, t.o); }); g.prefixes = P; return g; };
    const closure = (mask) => R.infer(graphOf(mask), { profile: 'rdfs' });
    const listBox = h('div', { class: 'asserted-list' });
    const left = h('div', { class: 'pane' }), right = h('div', { class: 'pane' });
    const out = h('div', { class: 'out' });
    // does triple i also follow from the others?
    const alsoInferred = triples.map((t, i) => { const m = on.map((_, k) => k !== i); return closure(m).graph.has(t); });
    triples.forEach((t, i) => {
      const cb = h('input', { type: 'checkbox' }); cb.checked = true;
      cb.addEventListener('change', () => { on[i] = cb.checked; render(); });
      listBox.append(h('label', {}, cb, h('span', {}, tstr(t, P) + ' .'), alsoInferred[i] ? h('span', { class: 'tag good', title: '나머지 트리플에서도 추론됩니다' }, '다른 근거로도 나옴') : null));
    });
    const shirtsOf = (g) => [...new Set(g.filter((t) => t.p.v === R.RDF + 'type' && t.o.v === SHIRTS.v).map((t) => R.fmt(t.s, P)))].sort();
    function render() {
      const fresh = closure(on);
      const nowAsserted = triples.filter((_, i) => on[i]);
      const stale = cached.filter((t) => !fresh.graph.has(t));
      left.innerHTML = ''; right.innerHTML = '';
      left.append(h('h5', {}, '캐시된 추론 (저장해 둔 결과)'));
      const lc = h('div', { class: 'triples' });
      cached.forEach((t) => {
        const bad = !fresh.graph.has(t);
        lc.append(h('div', { class: bad ? 'conflict' : 'inferred', title: bad ? '근거가 모두 사라졌는데 캐시에 남은 트리플' : '' }, tstr(t, P) + (bad ? '   ← 근거 사라짐' : '')));
      });
      if (!cached.length) lc.append(h('div', { class: 'muted' }, '(없음)'));
      const cacheStore = nowAsserted.concat(cached);
      left.append(lc, h('div', { class: 'small', style: 'margin-top:6px' }, '셔츠 질의의 답: ', h('b', {}, shirtsOf(cacheStore).join(', ') || '(없음)')));
      right.append(h('h5', {}, '그때그때 추론 (질의할 때 계산)'));
      const rc = h('div', { class: 'triples' });
      fresh.inferred.forEach((t) => rc.append(h('div', { class: 'inferred' }, tstr(t, P))));
      if (!fresh.inferred.length) rc.append(h('div', { class: 'muted' }, '(없음)'));
      const jitStore = nowAsserted.concat(fresh.inferred);
      right.append(rc, h('div', { class: 'small', style: 'margin-top:6px' }, '셔츠 질의의 답: ', h('b', {}, shirtsOf(jitStore).join(', ') || '(없음)')));
      const removed = triples.filter((_, i) => !on[i]);
      const stillHolds = removed.filter((t) => fresh.graph.has(t));
      let msg;
      if (!removed.length) msg = '아직 아무것도 지우지 않았습니다. 두 방식의 결과가 같습니다. 왼쪽에서 트리플 하나의 체크를 해제해 보세요.';
      else if (stale.length) msg = `캐시에 <b>근거가 모두 사라진 트리플 ${stale.length}개</b>가 남아 있어, 캐시된 저장소의 답이 틀렸습니다. 지운 트리플에서 추론했던 결과를 함께 지워야 하는데, 무엇을 지울지 정하려면 각 결과가 <em>다른 근거로도</em> 나오는지 확인해야 합니다. "캐시 다시 계산"을 누르면 전부 버리고 다시 추론합니다.`;
      else msg = '트리플을 지웠지만 캐시에 남은 추론 결과는 모두 <em>다른 근거로</em> 여전히 성립합니다. 이때 "지운 트리플에서 나온 것은 다 지운다"는 단순한 방식을 썼다면 맞는 결론까지 잃었을 것입니다.';
      if (stillHolds.length) msg += `<br>지운 트리플 중 <code>${esc(tstr(stillHolds[0], P))}</code>는 나머지 트리플에서 다시 추론되므로 그때그때 추론에서는 여전히 참입니다(주장에서 추론으로 바뀌었을 뿐).`;
      out.innerHTML = msg;
    }
    const recompute = () => { cached = closure(on).inferred.map((x) => ({ s: x.s, p: x.p, o: x.o })); render(); };
    const reset = () => { on.fill(true); listBox.querySelectorAll('input').forEach((c) => { c.checked = true; }); recompute(); };
    root.append(h('div', { class: 'small', style: 'font-weight:700' }, '주장된 트리플 (체크 해제 = 삭제)'), listBox,
      h('div', { class: 'btn-row' }, h('button', { type: 'button', onclick: recompute }, '캐시 다시 계산'), h('button', { type: 'button', onclick: reset }, '처음으로')),
      h('div', { class: 'grid-2' }, left, right), out);
    recompute();
  })();

  /* ================================================================ */
  /* Lesson 3: employment                                              */
  /* ================================================================ */
  mount('demo-employ', {
    text: T.employ, profile: 'rdfs', profiles: ['none', 'rdfs'], ruleToggles: ['rdfs7', 'rdfs5'], rulesOpen: true,
    pos: T.employPos, w: 640, h: 360,
    query: 'SELECT ?who WHERE {\n  ?who :worksFor :TheFirm .\n}',
    examples: [
      { label: '회사를 위해 일하는 사람', query: 'SELECT ?who WHERE {\n  ?who :worksFor :TheFirm .\n}' },
      { label: '계약자', query: 'SELECT ?who WHERE {\n  ?who :contractsTo :TheFirm .\n}' },
      { label: '속성 계층', query: 'SELECT ?sub ?super WHERE {\n  ?sub rdfs:subPropertyOf ?super .\n}' },
    ],
  });

  /* ================================================================ */
  /* Lesson 4: ships                                                   */
  /* ================================================================ */
  mount('demo-ships', {
    text: T.ships, profile: 'rdfs', profiles: ['none', 'rdfs'], hideLiterals: true,
    pos: T.shipsPos, w: 760, h: 420,
    query: 'SELECT ?v WHERE {\n  ?v a ship:InServiceVessel .\n}',
    examples: [
      { label: '운항 중', query: 'SELECT ?v WHERE {\n  ?v a ship:InServiceVessel .\n}' },
      { label: '운항 안 함', query: 'SELECT ?v WHERE {\n  ?v a ship:OutOfServiceVessel .\n}' },
      { label: '출항 예정 (걸러내기)', query: 'SELECT ?v ?date WHERE {\n  ?v a ship:DepartingVessel ;\n     ship:nextDeparture ?date .\n}' },
      { label: '장교', query: 'SELECT ?who WHERE {\n  ?who a ship:Officer .\n}' },
      { label: '배마다 모든 타입', query: 'SELECT ?v ?type WHERE {\n  ?v ship:maidenVoyage ?d ;\n     a ?type .\n}\nORDER BY ?v ?type' },
    ],
  });

  /* ================================================================ */
  /* Lesson 5: validator vs reasoner                                   */
  /* ================================================================ */
  (function validate() {
    const root = $('demo-validate'); if (!root) return;
    const SCHEMA = T.teachSchema;
    const SCEN = T.teachScenarios;
    const ta = h('textarea', { class: 'cy-code', spellcheck: 'false', 'aria-label': '데이터 (Turtle)' });
    const fit = () => { ta.rows = Math.max(3, ta.value.split('\n').length + 1); };
    const row = h('div', { class: 'btn-row' }, h('span', { class: 'small', style: 'align-self:center' }, '상황:'));
    const left = h('div', { class: 'pane' }), right = h('div', { class: 'pane' });
    const msg = h('div', { class: 'cy-msg' });
    const out = h('div', { class: 'out' });
    let cur = 0;
    SCEN.forEach((s, i) => row.append(h('button', { type: 'button', onclick: () => { cur = i; ta.value = s.ttl; fit(); run(); } }, s.label)));
    function run() {
      row.querySelectorAll('button').forEach((b, k) => b.classList.toggle('on', k === cur));
      left.innerHTML = ''; right.innerHTML = '';
      let g;
      try { g = R.parseWith(SCHEMA + '\n' + ta.value, {}); } catch (err) { msg.className = 'cy-msg bad'; msg.textContent = R.errorText(SCHEMA + '\n' + ta.value, err); out.textContent = ''; return; }
      msg.className = 'cy-msg good'; msg.textContent = `스키마 + 데이터: 트리플 ${g.size}개`;
      const P = g.prefixes;
      // The imagined validator: only DECLARED types (plus their superclasses) count; a property's domain/range must already hold.
      const declared = R.infer(g, { rules: ['rdfs9', 'rdfs11'] }).graph;
      const hasType = (x, c) => declared.has({ s: x, p: R.IRI(R.RDF + 'type'), o: c });
      const errors = [];
      const dom = g.triples.filter((t) => t.p.v === R.RDFS + 'domain'), rng = g.triples.filter((t) => t.p.v === R.RDFS + 'range');
      for (const t of g.triples) {
        for (const d of dom) if (d.s.v === t.p.v && !hasType(t.s, d.o)) errors.push(`${R.fmt(t.s, P)}는 ${R.fmt(d.o, P)}로 선언되지 않았는데 ${R.fmt(t.p, P)}의 주어로 쓰였습니다.`);
        for (const r of rng) if (r.s.v === t.p.v && (t.o.t === 'lit' || !hasType(t.o, r.o))) errors.push(`${R.fmt(t.o, P)}는 ${R.fmt(r.o, P)}로 선언되지 않았는데 ${R.fmt(t.p, P)}의 목적어로 쓰였습니다.`);
      }
      left.append(h('h5', {}, 'domain/range를 제약으로 읽는 검증기 (가상)'));
      if (errors.length) left.append(h('div', { class: 'feedback show bad' }, h('strong', {}, `오류 ${errors.length}건 — 데이터 거부`), ...errors.map((e) => h('div', { class: 'small' }, e))));
      else left.append(h('div', { class: 'feedback show good' }, h('strong', {}, '통과'), h('div', { class: 'small' }, '선언된 타입이 domain/range와 모두 맞습니다.')));
      const res = R.infer(g, { profile: 'rdfs' });
      right.append(h('h5', {}, '실제 RDFS 추론기'));
      right.append(h('div', { class: 'feedback show good' }, h('strong', {}, '오류 0건'), h('div', { class: 'small' }, `RDFS는 데이터를 거부하지 않습니다. 대신 새 트리플 ${res.inferred.length}개를 결론 냈습니다.`)));
      right.append(R.inferredTable(res, P));
      out.innerHTML = SCEN[cur] && ta.value === SCEN[cur].ttl ? SCEN[cur].explain : '직접 고친 데이터입니다. 검증기가 거부하는 트리플마다, 추론기는 그것이 맞도록 만드는 타입을 결론 냅니다.';
    }
    ta.addEventListener('input', () => { fit(); run(); });
    root.append(h('pre', { class: 'small' }, h('code', {}, SCHEMA.replace(/^@prefix[^\n]*\n/gm, '').trim())), row, ta, msg, h('div', { class: 'grid-2' }, left, right), out);
    ta.value = SCEN[0].ttl; fit(); run();
  })();

  /* ================================================================ */
  /* Lesson 5: merging two nextDeparture properties                    */
  /* ================================================================ */
  (function nextdep() {
    const root = $('demo-nextdep'); if (!root) return;
    const pg = R.InferencePlayground({ text: T.nextdepBase, profile: 'rdfs', profiles: ['none', 'rdfs'], hideLiterals: true, pos: T.nextdepPos, w: 680, h: 360,
      query: 'SELECT ?x ?type WHERE {\n  ?x a ?type .\n}\nORDER BY ?x ?type',
      examples: [
        { label: '누가 어떤 타입?', query: 'SELECT ?x ?type WHERE {\n  ?x a ?type .\n}\nORDER BY ?x ?type' },
        { label: '달력: 모든 출발일', query: 'SELECT ?x ?date WHERE {\n  ?x cal:nextDeparture ?date .\n}' },
        { label: 'QEII는 사람인가?', query: 'ASK { ship:QEII a foaf:Person }' },
      ] });
    root.append(pg.el);
    variants(root, pg, T.nextdepBase, T.nextdepVariants, (res, v, p) => {
      const P = p.input.prefixes;
      const person = res.graph.has({ s: R.IRI(P.ship + 'QEII'), p: R.IRI(R.RDF + 'type'), o: R.IRI(P.foaf + 'Person') });
      return v.explain + (person ? ' <b style="color:var(--bad)">지금 QEII는 foaf:Person으로 추론됩니다.</b>' : ' 지금 QEII는 사람으로 추론되지 <b>않습니다</b>.');
    });
  })();

  /* ================================================================ */
  /* Lesson 6: term reconciliation                                     */
  /* ================================================================ */
  (function reconcile() {
    const root = $('demo-reconcile'); if (!root) return;
    const pg = R.InferencePlayground({ text: T.reconcileBase, profile: 'rdfs', profiles: ['none', 'rdfs'], pos: T.reconcilePos, w: 560, h: 300,
      query: 'SELECT ?who ?class WHERE {\n  ?who a ?class .\n}\nORDER BY ?class ?who' });
    root.append(pg.el);
    variants(root, pg, T.reconcileBase, T.reconcileVariants, (res, v) => `${v.explain} 추론된 타입 ${res.inferred.filter((t) => t.p.v === R.RDF + 'type').length}개.`);
  })();

  /* ================================================================ */
  /* Lesson 7: two libraries                                           */
  /* ================================================================ */
  mount('demo-library', {
    text: T.library, profile: 'rdfs', profiles: ['rdfs', 'rdfsplus'], pos: T.libraryPos, w: 680, h: 360,
    query: 'SELECT ?patron ?book WHERE {\n  ?patron :hasPossession ?book .\n}',
    examples: [
      { label: '누가 무엇을 가졌나', query: 'SELECT ?patron ?book WHERE {\n  ?patron :hasPossession ?book .\n}' },
      { label: 'possessedBy (주석을 풀고)', query: 'SELECT ?book ?patron WHERE {\n  ?book :possessedBy ?patron .\n}' },
    ],
  });

  /* ================================================================ */
  /* Lesson 8: recipe dependencies                                     */
  /* ================================================================ */
  (function recipe() {
    const root = $('demo-recipe'); if (!root) return;
    const PROPS = ['dependsOn', 'hasPrerequisite', 'prerequisiteFor', 'neighborStep', 'otherStep', 'inSameRecipe'];
    let sel = 'hasPrerequisite';
    const only = () => (t) => t.p.v.endsWith('#' + sel);
    const pg = R.InferencePlayground({ text: T.recipe, profile: 'rdfsplus', profiles: ['none', 'rdfs', 'rdfsplus'], pos: T.recipePos, w: 880, h: 580,
      graphFilter: only(), filter: only(), tableLimit: 120,
      query: 'SELECT ?step WHERE {\n  :GraduallyMix :hasPrerequisite ?step .\n}',
      examples: [
        { label: '선행 단계', query: 'SELECT ?step WHERE {\n  :GraduallyMix :hasPrerequisite ?step .\n}' },
        { label: '후행 단계', query: 'SELECT ?step WHERE {\n  :GraduallyMix :prerequisiteFor ?step .\n}' },
        { label: 'otherStep', query: 'SELECT ?step WHERE {\n  :GraduallyMix :otherStep ?step .\n}' },
        { label: 'inSameRecipe', query: 'SELECT ?step WHERE {\n  :GraduallyMix :inSameRecipe ?step .\n}' },
        { label: '모퉁이 돌기', query: 'SELECT ?p WHERE {\n  :BeatEggs ?p :HeatCream .\n}' },
      ] });
    const row = h('div', { class: 'btn-row' }, h('span', { class: 'small', style: 'align-self:center' }, '그래프에 보일 추론:'));
    PROPS.forEach((p) => row.append(h('button', { type: 'button', 'data-p': p, onclick: () => { sel = p; sync(); pg.setFilters({ graph: only(), table: only() }); } }, ':' + p)));
    const sync = () => row.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.p === sel));
    root.append(row, pg.el);
    sync();
  })();

  /* ================================================================ */
  /* Lesson 9: Shakespeare and the parish register                     */
  /* ================================================================ */
  mount('demo-shakespeare', {
    text: T.shakespeare, profile: 'rdfsplus', profiles: ['none', 'rdfsplus'], pos: T.shakespearePos, w: 700, h: 380,
    query: 'SELECT ?d WHERE {\n  spr:Hamnet spr:hasFather ?d .\n  ?d lit:wrote lit:Hamlet .\n}',
    examples: [
      { label: '햄닛의 아버지가 〈햄릿〉을?', query: 'SELECT ?d WHERE {\n  spr:Hamnet spr:hasFather ?d .\n  ?d lit:wrote lit:Hamlet .\n}' },
      { label: 'ASK로', query: 'ASK {\n  spr:Hamnet spr:hasFather ?d .\n  ?d lit:wrote lit:Hamlet .\n}' },
      { label: '셰익스피어의 아버지', query: 'SELECT ?f WHERE {\n  lit:Shakespeare spr:hasFather ?f .\n}' },
      { label: '셰익스피어의 다른 이름', query: 'SELECT ?other WHERE {\n  lit:Shakespeare owl:sameAs ?other .\n}' },
    ],
  });

  /* ================================================================ */
  /* Lesson 10: products                                               */
  /* ================================================================ */
  mount('demo-products', {
    text: T.products, profile: 'rdfsplus', profiles: ['none', 'rdfsplus'], hideLiterals: true, pos: T.productsPos, w: 560, h: 520,
    graphFilter: (t) => t.p.v === R.OWL + 'sameAs',
    query: 'SELECT DISTINCT ?location ?facility WHERE {\n  ?prod p:Product_Facility ?facility ;\n        mfg:Product_Manufacture_Location ?location .\n}\nORDER BY ?location ?facility',
    examples: [
      { label: '도시별 필요 시설', query: 'SELECT DISTINCT ?location ?facility WHERE {\n  ?prod p:Product_Facility ?facility ;\n        mfg:Product_Manufacture_Location ?location .\n}\nORDER BY ?location ?facility' },
      { label: '추론된 sameAs', query: 'SELECT ?a ?b WHERE {\n  ?a owl:sameAs ?b .\n  FILTER (STRSTARTS(STR(?a), STR(p:)))\n}\nORDER BY ?a' },
    ],
  });

  /* ================================================================ */
  /* Lesson 11: SKOS                                                   */
  /* ================================================================ */
  mount('demo-skos', {
    text: T.skos, profile: 'rdfsplus', profiles: ['none', 'rdfsplus'], graph: false, tableLimit: 80,
    query: 'SELECT ?label WHERE {\n  agrovoc:c_7030 rdfs:label ?label .\n}',
    examples: [
      { label: '레이블 모두 보기', query: 'SELECT ?label WHERE {\n  agrovoc:c_7030 rdfs:label ?label .\n}' },
      { label: '가축의 모든 하위 개념', query: 'SELECT ?c ?name WHERE {\n  agrovoc:c_4397 skos:narrowerTransitive ?c .\n  ?c skos:prefLabel ?name .\n  FILTER (lang(?name) = "en")\n}' },
      { label: '암양의 상위 개념들', query: 'SELECT ?b WHERE {\n  agrovoc:c_2746 skos:broaderTransitive ?b .\n}' },
      { label: '관련어', query: 'SELECT ?a ?b WHERE {\n  ?a skos:related ?b .\n}' },
      { label: '개념 체계', query: 'SELECT ?c ?scheme WHERE {\n  ?c skos:inScheme ?scheme .\n}\nORDER BY ?scheme' },
      { label: '무결성: prefLabel 중복?', query: 'ASK WHERE {\n  ?c skos:prefLabel ?l1 , ?l2 .\n  FILTER (lang(?l1) = lang(?l2) && ?l1 != ?l2)\n}' },
    ],
  });
})();
