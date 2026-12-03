/* Module 5 — interactive demos */
(function () {
  'use strict';
  const { h } = window.Course;
  const R = window.Rdf;
  const S = window.Shacl;
  const $ = (id) => document.getElementById(id);
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const code = (t) => `<code>${esc(t)}</code>`;

  /* ---------------- helpers ---------------- */
  const Q = '@prefix q: <http://example.org/questionnaire#> .\n@prefix d: <http://example.org/data#> .\n';
  const M = '@prefix : <http://example.org/movies#> .\n';
  const BB = '@prefix : <http://example.org/baseball#> .\n';

  // Run a query against the current closure of a playground.
  function ask(pg, body) {
    const r = pg.result; if (!r) return null;
    try { return R.query(r.graph, 'ASK { ' + body + ' }', { prefixes: pg.input.prefixes }).value; } catch { return null; }
  }
  function sel(pg, q) {
    const r = pg.result; if (!r) return [];
    try { const res = R.query(r.graph, q, { prefixes: pg.input.prefixes }); return res.rows.map((row) => row.map((x) => R.fmt(x, pg.input.prefixes))); } catch { return []; }
  }
  const list = (xs) => (xs.length ? xs.map(code).join(', ') : '없음');
  // Also run fn when the playground's own reset button is pressed.
  function onReset(pgEl, fn) {
    for (const b of pgEl.querySelectorAll('button')) if (b.textContent === '처음 상태로') b.addEventListener('click', fn);
  }
  function owlPg(opts) {
    return R.InferencePlayground(Object.assign({ profile: 'owl', profiles: ['none', 'rdfsplus', 'owl'], extra: R.classReport, graph: false }, opts));
  }
  // A playground whose text is chosen by a row of buttons.
  function variants(root, label, items, opts, explain) {
    const row = h('div', { class: 'btn-row' }, h('span', { class: 'small', style: 'align-self:center' }, label));
    const pg = owlPg(Object.assign({ text: items[0].ttl }, opts));
    const out = h('div', { class: 'out' });
    let cur = 0;
    const mark = () => row.querySelectorAll('button').forEach((b, k) => b.classList.toggle('on', k === cur));
    const pick = (i) => { cur = i; mark(); pg.text = items[i].ttl; pg.run(); };
    items.forEach((v, i) => row.append(h('button', { type: 'button', onclick: () => pick(i) }, v.label)));
    root.append(row, pg.el, out);
    const update = () => { out.innerHTML = pg.result ? explain(pg, items[cur], cur) : '데이터를 해석할 수 없습니다. 위의 오류 메시지를 확인하세요.'; };
    pg.el.addEventListener('inferred', update);
    onReset(pg.el, () => { cur = 0; mark(); update(); });
    mark(); update();
    return { pg, pick };
  }
  const profName = (pg) => R.PROFILE_LABEL[pg.profile];

  /* ================================================================ */
  /* Lesson 1: answered questions                                      */
  /* ================================================================ */
  (function () {
    const root = $('demo-answered'); if (!root) return;
    const text = Q + `
q:hasSelectedOption rdfs:subPropertyOf q:hasOption .
q:AnsweredQuestion owl:equivalentClass
    [ a owl:Restriction ;
      owl:onProperty     q:hasSelectedOption ;
      owl:someValuesFrom q:Answer ] .

d:WhatProblem a q:Question ;
    q:hasOption d:STV , d:SBB , d:SPhone ;
    q:hasSelectedOption d:STV .
d:TVsymptom a q:Question ;
    q:hasOption d:TVSnosound , d:TVSnopicture .
d:STV a q:Answer .  d:SBB a q:Answer .  d:SPhone a q:Answer .
d:TVSnosound a q:Answer .  d:TVSnopicture a q:Answer .
`;
    const pg = owlPg({ text, query: 'SELECT ?question WHERE {\n  ?question a q:AnsweredQuestion .\n}' });
    const out = h('div', { class: 'out' });
    root.append(pg.el, out);
    const update = () => {
      if (!pg.result) { out.innerHTML = '데이터를 해석할 수 없습니다.'; return; }
      const found = sel(pg, 'SELECT ?q WHERE { ?q a q:AnsweredQuestion }').map((r) => r[0]);
      const eqv = /q:AnsweredQuestion\s+owl:equivalentClass/.test(pg.text);
      let msg = `<b>${profName(pg)}</b>: 답한 질문 = ${list(found)}. `;
      if (pg.profile !== 'owl') msg += 'RDFS-Plus에는 <code>owl:Restriction</code>을 해석하는 규칙이 없어서, 아무도 <code>rdf:type q:AnsweredQuestion</code>을 적어 주지 않으면 답한 질문을 찾을 수 없습니다. <b>OWL</b>을 눌러 보세요.';
      else if (!eqv) msg += '이제 정의가 <code>rdfs:subClassOf</code>라서 "답한 질문 → 선택지가 있다" 방향만 남았습니다. 선택지를 골랐다는 데이터로는 답한 질문임을 결론 낼 수 없습니다. 데이터로 분류하려면 제한이 하위 쪽에 있어야 합니다.';
      else if (found.length) msg += '선택된 선택지가 <code>q:Answer</code>이므로 someValuesFrom 규칙이 질문을 제한 클래스로, <code>equivalentClass</code>가 다시 <code>q:AnsweredQuestion</code>으로 분류했습니다. 응용은 트리플 하나만 더했고, 분류는 모델이 맡았습니다.';
      else msg += '아직 선택된 선택지가 없습니다.';
      out.innerHTML = msg;
    };
    pg.el.addEventListener('inferred', update); update();
  })();

  /* ================================================================ */
  /* Lesson 2: vegetarian                                              */
  /* ================================================================ */
  (function () {
    const root = $('demo-vegetarian'); if (!root) return;
    const base = `@prefix : <http://example.org/food#> .

:VegetarianFood rdfs:subClassOf :Food .
:Maverick :eats :Steak .
:Jen a :Vegetarian ; :eats :Marzipan .
`;
    variants(root, '방식:', [
      { label: '지역: allValuesFrom 제한', ttl: base + `
:eats rdfs:domain :Person ; rdfs:range :Food .
:Vegetarian rdfs:subClassOf :Person ,
    [ a owl:Restriction ; owl:onProperty :eats ; owl:allValuesFrom :VegetarianFood ] .
` },
      { label: '전역: domain/range를 바꾸기', ttl: base + `
:eats rdfs:domain :Vegetarian ; rdfs:range :VegetarianFood .
:Vegetarian rdfs:subClassOf :Person .
` },
    ], {}, (pg, v, i) => {
      const mav = sel(pg, 'SELECT ?c WHERE { :Maverick a ?c FILTER(isIRI(?c)) }').map((r) => r[0]);
      const steak = sel(pg, 'SELECT ?c WHERE { :Steak a ?c FILTER(isIRI(?c)) }').map((r) => r[0]);
      const marz = sel(pg, 'SELECT ?c WHERE { :Marzipan a ?c FILTER(isIRI(?c)) }').map((r) => r[0]);
      let s = `<b>${profName(pg)}</b> — 매버릭: ${list(mav)} · 스테이크: ${list(steak)} · 마지팬: ${list(marz)}.<br>`;
      if (pg.profile === 'none') return s + '주장된 트리플만 보고 있습니다. 추론 단계를 골라 보세요.';
      if (i === 1) s += '전역 domain/range는 <code>:eats</code>를 쓰는 <em>모든</em> 트리플에 적용됩니다. 그래서 스테이크를 먹는 매버릭이 채식주의자가 되고 스테이크가 채식 음식이 되었습니다. 모순도 경고도 없습니다.';
      else if (pg.profile !== 'owl') s += 'RDFS-Plus는 제한을 해석하지 못해 마지팬이 채식 음식이라는 결론이 없습니다. <b>OWL</b>을 눌러 보세요.';
      else s += '제한은 <code>:Vegetarian</code>의 원소에게만 적용되므로 젠이 먹는 마지팬만 채식 음식이 됩니다. 매버릭과 스테이크는 전역 range로 사람과 음식이 될 뿐입니다. 이것이 <b>지역 range</b>입니다.';
      return s;
    });
  })();

  /* ================================================================ */
  /* Lesson 3: candidate questions                                     */
  /* ================================================================ */
  (function () {
    const root = $('demo-sets'); if (!root) return;
    const base = Q + `
q:HighPriorityItem owl:equivalentClass
    [ a owl:Restriction ; owl:onProperty q:hasPriority ; owl:hasValue q:High ] .
q:MediumPriorityItem owl:equivalentClass
    [ a owl:Restriction ; owl:onProperty q:hasPriority ; owl:hasValue q:Medium ] .

d:WhatProblem  a q:EnabledQuestion ; q:hasPriority q:High .
d:TVsymptom    a q:EnabledQuestion ; q:hasPriority q:Medium .
d:Satisfaction a q:Question ;        q:hasPriority q:High .     # 아직 열리지 않음
`;
    const v = variants(root, '정의:', [
      { label: '교집합: 열림 그리고 높음', ttl: base + `
q:CandidateQuestion owl:equivalentClass
    [ owl:intersectionOf ( q:EnabledQuestion q:HighPriorityItem ) ] .
` },
      { label: '합집합으로 바꾸면', ttl: base + `
q:CandidateQuestion owl:equivalentClass
    [ owl:unionOf ( q:EnabledQuestion q:HighPriorityItem ) ] .
` },
      { label: '우선순위 높음 또는 중간', ttl: base + `
q:CandidateQuestion owl:equivalentClass
    [ owl:intersectionOf ( q:EnabledQuestion
        [ owl:unionOf ( q:HighPriorityItem q:MediumPriorityItem ) ] ) ] .
` },
    ], { query: 'SELECT ?question WHERE {\n  ?question a q:CandidateQuestion .\n}' }, (pg, it, i) => {
      const c = sel(pg, 'SELECT ?q WHERE { ?q a q:CandidateQuestion }').map((r) => r[0]);
      let s = `<b>${profName(pg)}</b>: 후보 질문 = ${list(c)}.<br>`;
      if (pg.profile !== 'owl') return s + '집합 연산은 OWL 단계에서 해석됩니다.';
      if (i === 0) s += '두 조건이 모두 알려진 <code>d:WhatProblem</code>만 후보입니다. 요약 상자에서 <code>q:CandidateQuestion ⊑ q:EnabledQuestion</code>처럼 정의에서 나온 클래스 관계도 확인하세요.';
      else if (i === 1) s += '합집합은 "둘 중 하나라도"라서 아직 열리지 않은 <code>d:Satisfaction</code>까지 후보가 되었습니다. 이번에는 거꾸로 <code>q:EnabledQuestion ⊑ q:CandidateQuestion</code>이 추론됩니다.';
      else s += '합집합을 교집합 안에 넣어 "열렸고, 우선순위가 높거나 중간"을 표현했습니다. 구성 요소가 이름 없는 클래스여도 똑같이 조합됩니다.';
      return s;
    });
    void v;
  })();

  /* ================================================================ */
  /* Lesson 4: James Dean                                              */
  /* ================================================================ */
  (function () {
    const root = $('demo-jamesdean'); if (!root) return;
    const list3 = M + `
:JamesDeanMovie owl:oneOf ( :Giant :EastOfEden :Rebel ) .
`;
    const alldiff = `[] a owl:AllDifferent ; owl:distinctMembers ( :Giant :EastOfEden :Rebel ) .
`;
    const rimbaud = `
:RimbaudsMovie a :JamesDeanMovie .
`;
    const diff = `:RimbaudsMovie owl:differentFrom :Giant , :EastOfEden .
`;
    const rocky = `
# 로키는 제임스 딘 영화만, 정확히 세 편 갖고 있다
:JamesDeanExclusive owl:equivalentClass
    [ a owl:Restriction ; owl:onProperty :ownsMovie ; owl:allValuesFrom :JamesDeanMovie ] .
:ThreeMovieOwner owl:equivalentClass
    [ a owl:Restriction ; owl:onProperty :ownsMovie ; owl:cardinality 3 ] .
:Rocky a :JamesDeanExclusive , :ThreeMovieOwner .
`;
    const paul = `
# 폴은 제임스 딘 영화를 모두 갖고 있고, 다른 배우의 영화도 한 편씩 갖고 있다
:ownedBy owl:inverseOf :ownsMovie .
:PaulsMovie owl:intersectionOf ( [ a owl:Restriction ; owl:onProperty :ownedBy ; owl:hasValue :Paul ] :Movie ) .
:JamesDeanMovie rdfs:subClassOf :PaulsMovie .
:Paul a [ a owl:Restriction ; owl:onProperty :ownsMovie ; owl:someValuesFrom :JudyGarlandMovie ] ,
        [ a owl:Restriction ; owl:onProperty :ownsMovie ; owl:someValuesFrom :JudiDenchMovie ] ,
        [ a owl:Restriction ; owl:onProperty :ownsMovie ; owl:someValuesFrom :TomCruiseMovie ] ,
        [ a owl:Restriction ; owl:onProperty :ownsMovie ; owl:someValuesFrom :AntonioBanderasMovie ] .
[] a owl:AllDisjointClasses ;
   owl:members ( :JamesDeanMovie :JudyGarlandMovie :TomCruiseMovie :JudiDenchMovie :AntonioBanderasMovie ) .
:ManyMovieOwner  owl:equivalentClass [ a owl:Restriction ; owl:onProperty :ownsMovie ; owl:minCardinality 5 ] .
:SevenMovieOwner owl:equivalentClass [ a owl:Restriction ; owl:onProperty :ownsMovie ; owl:minCardinality 7 ] .
`;
    variants(root, '단계:', [
      { label: '① 목록만', ttl: list3 + alldiff + rimbaud },
      { label: '② 다르다고 말하기', ttl: list3 + alldiff + rimbaud + diff },
      { label: '③ 로키의 영화', ttl: list3 + alldiff + rimbaud + diff + rocky },
      { label: '④ 폴의 영화', ttl: list3 + alldiff + rimbaud + diff + rocky + paul },
      { label: '⑤ AllDifferent 지우기', ttl: list3 + rimbaud + diff + rocky + paul },
    ], {}, (pg, it, i) => {
      if (pg.profile !== 'owl') return `<b>${profName(pg)}</b>에는 <code>oneOf</code>와 카디널리티를 해석하는 규칙이 없습니다. <b>OWL</b>을 눌러 보세요.`;
      const same = sel(pg, 'SELECT ?x WHERE { :RimbaudsMovie owl:sameAs ?x FILTER(?x != :RimbaudsMovie) }').map((r) => r[0]);
      const rk = sel(pg, 'SELECT ?m WHERE { :Rocky :ownsMovie ?m FILTER(?m != :RimbaudsMovie) }').map((r) => r[0]);
      const many = ask(pg, ':Paul a :ManyMovieOwner'), seven = ask(pg, ':Paul a :SevenMovieOwner');
      const lines = [`림보의 영화 <code>owl:sameAs</code>: ${list(same)}`];
      if (i >= 2) lines.push(`로키가 가진 영화: ${list(rk)}`);
      if (i >= 3) lines.push(`폴: 다섯 편 이상 ${many ? '<span class="tag good">예</span>' : '<span class="tag">모름</span>'} · 일곱 편 이상 ${seven ? '<span class="tag good">예</span>' : '<span class="tag">모름</span>'}`);
      const why = [
        '목록은 원소를 닫았지만, 림보의 영화는 셋 중 <em>어느 것</em>과 같은지 모르므로 새 트리플이 없습니다.',
        '둘을 지우자 남은 후보가 하나뿐이라 <code>sameAs :Rebel</code>이 나왔습니다.',
        '로키는 제임스 딘 영화만, 서로 다른 세 편을 가졌습니다. 제임스 딘 영화는 서로 다른 세 편뿐이므로 그 셋이 정해집니다(빈칸 채우기).',
        '폴은 제임스 딘 영화 세 편(서로 다름)과, 서로소인 네 클래스의 영화를 한 편씩 가졌습니다. 서로소 클래스의 원소끼리는 서로 다르므로 3 + 4 = 7편입니다. 이름 없는 영화도 "반드시 있는 값"으로 셉니다.',
        '서로 다르다는 사실이 사라지자 세 영화가 같은 영화일 수 있게 되었습니다. 로키의 세 편을 정할 수 없고, 폴의 제임스 딘 영화는 한 편으로만 셀 수 있어 1 + 4 = 5편까지만 확실합니다. 림보의 영화는 그대로인데, 후보 지우기에는 목록 원소끼리 다르다는 사실이 필요 없기 때문입니다.',
      ][i];
      return lines.join('<br>') + '<br>' + why;
    });
  })();

  /* ================================================================ */
  /* Lesson 5: baseball classification                                 */
  /* ================================================================ */
  (function () {
    const root = $('demo-baseball'); if (!root) return;
    const text = BB + `
:AllStarBaseballPlayer owl:equivalentClass [ a owl:Restriction ; owl:onProperty :playsFor ; owl:someValuesFrom :AllStarBaseballTeam ] .
:AllStarBaseballTeam owl:equivalentClass [ owl:intersectionOf ( :BaseballTeam :AllStarTeam ) ] .
:AllStarPlayer owl:equivalentClass [ a owl:Restriction ; owl:onProperty :playsFor ; owl:someValuesFrom :AllStarTeam ] .
:AllStarTeam rdfs:subClassOf [ a owl:Restriction ; owl:onProperty :employs ; owl:someValuesFrom :AllStarPlayer ] .
:BaseballPlayer owl:equivalentClass [ a owl:Restriction ; owl:onProperty :playsFor ; owl:someValuesFrom :BaseballTeam ] .
:BaseballTeam rdfs:subClassOf [ a owl:Restriction ; owl:onProperty :employs ; owl:someValuesFrom :BaseballPlayer ] .
:JBallTeam owl:equivalentClass [ owl:unionOf ( :PacificLeagueTeam :CentralLeagueTeam ) ] .
:JBallTeam rdfs:subClassOf :BaseballTeam .
:CarpPlayer owl:equivalentClass [ a owl:Restriction ; owl:onProperty :playsFor ; owl:hasValue :Carp ] .
:CentralLeagueTeam owl:equivalentClass [ owl:oneOf ( :Carp :Giants :BayStars :Tigers :Dragons :Swallows ) ] .
:PacificLeagueTeam owl:equivalentClass [ owl:oneOf ( :Lions :Hawks :Fighters :BlueWave :Buffaloes :Marines ) ] .
:playsFor rdfs:domain :Player ; rdfs:range :Team ; owl:inverseOf :employs .
`;
    const SC = R.RDFS + 'subClassOf', OWL = 'http://www.w3.org/2002/07/owl#';
    const pg = owlPg({ text, tableLimit: 40 });
    const trees = h('div', { class: 'grid-2' });
    const out = h('div', { class: 'out' });
    root.append(pg.el, trees, out);
    function classesOf(g) {
      const set = new Map();
      const add = (x) => { if (x && x.t === 'iri' && !x.v.startsWith(OWL) && !x.v.startsWith(R.RDFS) && !x.v.startsWith(R.RDF)) set.set(x.v, x); };
      for (const t of g.triples) {
        const p = t.p.v;
        if (p === SC) { add(t.s); add(t.o); }
        if (p === R.RDFS + 'domain' || p === R.RDFS + 'range') add(t.o);
        if (p === OWL + 'equivalentClass' || p === OWL + 'intersectionOf' || p === OWL + 'unionOf') add(t.s);
      }
      return set;
    }
    function tree(g, classes, P) {
      const sup = new Map();
      for (const [v] of classes) sup.set(v, new Set());
      for (const t of g.triples) if (t.p.v === SC && classes.has(t.s.v) && classes.has(t.o.v) && t.s.v !== t.o.v) sup.get(t.s.v).add(t.o.v);
      // transitive closure (asserted graph may not be closed)
      let changed = true;
      while (changed) { changed = false; for (const [a, s] of sup) for (const b of [...s]) for (const c of sup.get(b) || []) if (c !== a && !s.has(c)) { s.add(c); changed = true; } }
      const equiv = (a, b) => sup.get(a).has(b) && sup.get(b).has(a);
      const parents = new Map();
      for (const [a, s] of sup) {
        const strict = [...s].filter((b) => !equiv(a, b));
        parents.set(a, strict.filter((b) => !strict.some((c) => c !== b && sup.get(c).has(b) && !equiv(c, b))));
      }
      const kids = new Map([...classes.keys()].map((v) => [v, []]));
      for (const [a, ps] of parents) for (const p of ps) kids.get(p).push(a);
      const name = (v) => R.fmt(classes.get(v), P);
      const node = (v, depth) => {
        const li = h('li', {}, h('code', {}, name(v)), parents.get(v).length > 1 ? h('span', { class: 'small muted' }, ` (상위 ${parents.get(v).length}개)`) : null);
        const ks = kids.get(v).sort();
        if (ks.length && depth < 8) li.append(h('ul', {}, ...ks.map((k) => node(k, depth + 1))));
        return li;
      };
      const roots = [...classes.keys()].filter((v) => !parents.get(v).length).sort();
      return h('ul', { class: 'owl-tree' }, ...roots.map((r) => node(r, 0)));
    }
    const update = () => {
      trees.innerHTML = ''; out.innerHTML = '';
      const r = pg.result; if (!r) { out.textContent = '데이터를 해석할 수 없습니다.'; return; }
      const P = pg.input.prefixes, classes = classesOf(pg.input);
      trees.append(h('div', { class: 'pane' }, h('div', { class: 'small', style: 'font-weight:700' }, '주장된 계층 (직접 쓴 subClassOf)'), tree(pg.input, classes, P)),
        h('div', { class: 'pane' }, h('div', { class: 'small', style: 'font-weight:700' }, `추론된 계층 (${profName(pg)})`), tree(r.graph, classes, P)));
      const n = R.owlSummary(r).sub.length;
      out.innerHTML = pg.profile === 'owl'
        ? `추론기가 이름 있는 클래스 사이의 관계 ${n}개를 새로 찾았습니다. 왼쪽은 거의 평평하지만 오른쪽은 깊습니다. 예를 들어 <code>:CarpPlayer</code>는 카프가 센트럴리그 팀(<code>oneOf</code>), 따라서 일본 야구팀, 야구팀이므로 야구 선수의 하위 클래스가 됩니다. 정의 하나를 지우고(예: <code>:CentralLeagueTeam</code> 줄) 무엇이 무너지는지 보세요.`
        : `${profName(pg)}에서는 제한과 집합 연산을 해석하지 않으므로 직접 쓴 subClassOf의 결과뿐입니다. <b>OWL</b>을 눌러 보세요.`;
    };
    pg.el.addEventListener('inferred', update); update();
  })();

  /* ================================================================ */
  /* Lesson 6: Rocky and unsatisfiable classes                         */
  /* ================================================================ */
  (function () {
    const root = $('demo-rocky'); if (!root) return;
    const base = M + `
:JamesDeanExclusive owl:equivalentClass
    [ a owl:Restriction ; owl:onProperty :ownsMovie ; owl:allValuesFrom :JamesDeanMovie ] .
:JudyGarlandMovie owl:disjointWith :JamesDeanMovie .
`;
    const parts = [
      { id: 'r1', label: '로키: 제임스 딘 영화만 가졌다', on: true, ttl: ':Rocky a :JamesDeanExclusive .\n' },
      { id: 'r2', label: '로키: 주디 갈런드 영화가 있다', on: false, ttl: ':Rocky a [ a owl:Restriction ; owl:onProperty :ownsMovie ; owl:someValuesFrom :JudyGarlandMovie ] .\n' },
      { id: 'jdjg', label: 'JDJG 정의', on: false, ttl: `:JudyGarlandMovieOwner owl:equivalentClass
    [ a owl:Restriction ; owl:onProperty :ownsMovie ; owl:someValuesFrom :JudyGarlandMovie ] .
:JDJG owl:intersectionOf ( :JudyGarlandMovieOwner :JamesDeanExclusive ) .
` },
      { id: 'spread', label: '번지는 클래스들', on: false, ttl: `:CollectorOfJDJG rdfs:subClassOf :JDJG .
:FanClubOfJDJG owl:equivalentClass [ a owl:Restriction ; owl:onProperty :hasMember ; owl:someValuesFrom :JDJG ] .
:JDJGorCritic owl:unionOf ( :JDJG :Critic ) .
:OnlyJDJGClub owl:equivalentClass [ a owl:Restriction ; owl:onProperty :hasMember ; owl:allValuesFrom :JDJG ] .
` },
    ];
    const boxes = parts.map((p) => { const cb = h('input', { type: 'checkbox' }); cb.checked = p.on; return cb; });
    const compose = () => base + '\n' + parts.filter((p, i) => boxes[i].checked).map((p) => p.ttl).join('');
    const pg = owlPg({ text: compose(), profiles: ['rdfsplus', 'owl'] });
    const row = h('div', { class: 'btn-row' }, ...parts.map((p, i) => h('label', { class: 'switch' }, boxes[i], h('span', {}, p.label))));
    const out = h('div', { class: 'out' });
    boxes.forEach((b) => b.addEventListener('change', () => { pg.text = compose(); pg.run(); }));
    onReset(pg.el, () => { parts.forEach((p, i) => { boxes[i].checked = p.on; }); pg.text = compose(); pg.run(); });
    root.append(row, pg.el, out);
    const update = () => {
      const r = pg.result; if (!r) { out.textContent = '데이터를 해석할 수 없습니다.'; return; }
      if (pg.profile !== 'owl') { out.innerHTML = 'RDFS-Plus에는 "아니다"를 말하는 수단이 없어서 모순도, 만족 불가능한 클래스도 없습니다. <b>OWL</b>을 눌러 보세요.'; return; }
      const P = pg.input.prefixes;
      const unsat = R.owlSummary(r).unsat.map((t) => R.fmt(t.s, P)).filter((x) => !x.startsWith('('));
      const lines = [`모순 ${r.conflicts.length}건 · 만족 불가능한 클래스: ${list(unsat)}`];
      if (boxes[0].checked && boxes[1].checked) lines.push('로키의 두 주장이 함께 참일 수 없습니다. someValuesFrom이 보장한 주디 갈런드 영화가 allValuesFrom 때문에 제임스 딘 영화여야 하는데, 두 클래스는 서로소입니다. "근거"를 펼쳐 보세요. 추론기는 어느 주장이 틀렸는지는 말하지 않습니다.');
      else if (boxes[1].checked || boxes[0].checked) lines.push('주장 하나만으로는 모순이 아닙니다.');
      if (boxes[2].checked) lines.push('<code>:JDJG</code>는 아무도 원소라고 주장하지 않았으므로 모순은 아니지만, 원소를 가질 수 없는 클래스입니다.');
      if (boxes[3].checked && boxes[2].checked) lines.push('하위 클래스(<code>:CollectorOfJDJG</code>)와 someValuesFrom(<code>:FanClubOfJDJG</code>)으로는 번지고, 합집합(<code>:JDJGorCritic</code>은 비평가로 채울 수 있음)과 allValuesFrom(<code>:OnlyJDJGClub</code>은 회원이 없는 클럽으로 채울 수 있음)으로는 번지지 않았습니다.');
      if (boxes[3].checked && !boxes[2].checked) lines.push('<code>:JDJG</code>가 정의되지 않았으므로 번질 원인이 없습니다. "JDJG 정의"도 켜 보세요.');
      out.innerHTML = lines.join('<br>');
    };
    pg.el.addEventListener('inferred', update); update();
  })();

  /* ================================================================ */
  /* Lesson 7: OWA vs CWA                                              */
  /* ================================================================ */
  (function () {
    const root = $('demo-owa'); if (!root) return;
    const P0 = '@prefix : <http://example.org/royal#> .\n';
    const schema = P0 + `
:hasParent rdfs:domain :Person ; rdfs:range :Person .
:Person rdfs:subClassOf [ a owl:Restriction ; owl:onProperty :hasParent ; owl:cardinality 2 ] .
`;
    const shapes = P0 + `
:PersonShape a sh:NodeShape ;
  sh:targetClass :Person ;
  sh:property [ sh:path :hasParent ; sh:minCount 2 ; sh:maxCount 2 ] .
:ParentUserShape a sh:NodeShape ;
  sh:targetSubjectsOf :hasParent ;
  sh:class :Person .
`;
    const cases = [
      { label: '부모 둘', data: ':Willem a :Person ; :hasParent :Beatrix , :Claus .\n',
        note: '두 도구 모두 문제를 보지 않습니다. OWL은 <code>:Beatrix</code>와 <code>:Claus</code>가 서로 다른지조차 모르지만 모순은 없고, range로 둘을 사람이라고 <em>추론</em>합니다. SHACL은 둘의 타입이 데이터에 없으므로 둘을 검사하지 않습니다. 타입이 적혀 있었다면 "부모의 부모가 없다"는 위반까지 났을 것입니다. 닫힌 세계는 이렇게 엄격합니다.' },
      { label: '부모 한 명', data: ':Willem a :Person ; :hasParent :Beatrix .\n',
        note: 'OWL은 침묵합니다. 둘째 부모는 "아직 모를 뿐"입니다(열린 세계). SHACL은 데이터 그래프에 값이 하나뿐이므로 <code>sh:minCount</code> 위반을 보고합니다(닫힌 세계).' },
      { label: '이름이 다른 부모 셋', data: ':Willem a :Person ; :hasParent :Beatrix , :Claus , :TheQueen .\n',
        note: 'OWL은 셋 중 둘이 같은 사람일 수 있다고 봅니다(비고유 이름). 실제로 <code>:TheQueen</code>은 베아트릭스입니다. SHACL은 서로 다른 RDF 항 셋을 세어 <code>sh:maxCount</code> 위반을 보고합니다.' },
      { label: '서로 다르다고 밝힌 부모 셋', data: ':Willem a :Person ; :hasParent :Beatrix , :Claus , :Juliana .\n[] a owl:AllDifferent ; owl:distinctMembers ( :Beatrix :Claus :Juliana ) .\n',
        note: '이제야 OWL도 모순을 봅니다. 부모는 둘이어야 하는데, <em>서로 다르다고 알려진</em> 부모가 셋입니다. OWL이 오류를 내는 길은 이렇게 "있는 사실끼리의 충돌"뿐입니다.' },
      { label: '사람이 아닌 것에 hasParent', data: ':Rover a :Dog ; :hasParent :Max , :Bella .\n',
        note: 'OWL은 domain으로 <code>:Rover a :Person</code>을 <strong>추론</strong>합니다(AAA). 모델러가 기대한 오류는 나오지 않습니다. SHACL은 <code>:Rover</code>가 사람이라는 타입이 데이터에 없으므로 <code>sh:class</code> 위반을 보고합니다.' },
    ];
    const row = h('div', { class: 'btn-row' }, h('span', { class: 'small', style: 'align-self:center' }, '데이터:'));
    const left = h('div', { class: 'pane' }), right = h('div', { class: 'pane' });
    const dataBox = h('pre', { class: 'rdf-nt' });
    const out = h('div', { class: 'out' });
    const pick = (i) => {
      row.querySelectorAll('button').forEach((b, k) => b.classList.toggle('on', k === i));
      const c = cases[i];
      dataBox.innerHTML = ''; dataBox.append(h('code', {}, c.data.trim()));
      // OWL side
      left.innerHTML = '';
      left.append(h('div', { class: 'small', style: 'font-weight:700' }, 'OWL: "부모는 정확히 둘" (카디널리티 + domain/range)'));
      const g = R.parseWith(schema + c.data, {});
      const res = R.infer(g, { profile: 'owl' });
      const P = g.prefixes;
      const cv = R.conflictView(res, P);
      if (cv) left.append(cv);
      else left.append(h('div', {}, h('span', { class: 'tag good' }, '모순 없음')));
      const news = res.inferred.filter((t) => t.s.t === 'iri' && t.o.t === 'iri' && !R.isTemp(t.o) && t.p.v === R.RDF + 'type');
      left.append(h('div', { class: 'small' }, '새로 추론된 타입: ', news.length ? news.map((t) => R.tstr(t, P)).join(', ') : '없음'));
      // SHACL side
      right.innerHTML = '';
      right.append(h('div', { class: 'small', style: 'font-weight:700' }, 'SHACL: 같은 요구 사항을 모양으로'));
      const rep = S.validate(S.parse(P0 + c.data), S.parse(shapes));
      right.append(S.reportView(rep, { showFocus: false }));
      out.innerHTML = c.note;
    };
    cases.forEach((c, i) => row.append(h('button', { type: 'button', onclick: () => pick(i) }, c.label)));
    row.append(h('button', { type: 'button', onclick: () => pick(0) }, '처음 상태로'));
    root.append(row,
      h('details', { class: 'small rdf-prefixes' }, h('summary', {}, 'OWL 스키마와 SHACL 모양 보기'), h('div', { class: 'grid-2' }, h('pre', {}, h('code', {}, schema.trim())), h('pre', {}, h('code', {}, shapes.trim())))),
      h('div', { class: 'small', style: 'font-weight:700' }, '데이터'), dataBox, h('div', { class: 'grid-2' }, left, right), out);
    pick(0);
  })();

  /* ================================================================ */
  /* Lesson 8: user shape                                              */
  /* ================================================================ */
  const SP = '@prefix : <http://example.org/users#> .\n@prefix schema: <http://schema.org/> .\n@prefix foaf: <http://xmlns.com/foaf/0.1/> .\n';
  const COMPONENT_NOTE = {
    MinCount: '값이 모자람 (빠진 값). 특정 값이 없으므로 <code>sh:value</code>가 없습니다',
    MaxCount: '서로 다른 값이 너무 많음',
    Datatype: '리터럴의 데이터 타입(또는 형식)이 다름',
    NodeKind: 'IRI/블랭크 노드/리터럴 종류가 다름',
    Class: '값이 그 클래스의 SHACL 인스턴스가 아님 (타입 없음 포함)',
    Or: '<code>sh:or</code>의 어느 모양도 만족하지 않음',
    Xone: '<code>sh:xone</code>에서 만족한 모양이 정확히 하나가 아님',
    In: '허용 목록에 없는 값',
    Closed: '닫힌 모양에 없는 속성',
    MinInclusive: '최솟값보다 작음', MaxInclusive: '최댓값보다 큼',
    Pattern: '정규식과 맞지 않음', UniqueLang: '같은 언어의 값이 둘 이상', LanguageIn: '허용되지 않은 언어',
    QualifiedMinCount: '조건을 만족하는 값이 모자람', QualifiedMaxCount: '조건을 만족하는 값이 너무 많음',
  };
  function shaclOut(pg, out, note) {
    pg.el.addEventListener('validated', (e) => {
      const rep = e.detail;
      const focus = new Set(rep.focus.map((f) => R.fmt(f.node, rep.prefixes))).size;
      const comps = [...new Set(rep.results.map((r) => r.component))];
      let s = `초점 노드 ${focus}개를 검사해 결과 ${rep.results.length}건, <code>sh:conforms ${rep.conforms}</code>.`;
      if (comps.length) s += '<ul>' + comps.map((c) => `<li><code>sh:${c[0].toLowerCase() + c.slice(1)}</code>: ${COMPONENT_NOTE[c] || ''}</li>`).join('') + '</ul>';
      out.innerHTML = s + (note ? note(rep) : '');
    });
    pg.run();
  }
  (function () {
    const root = $('demo-user'); if (!root) return;
    const shapes = SP + `
:UserShape a sh:NodeShape ;
  sh:targetClass :User ;
  sh:property [ sh:path schema:name ;
    sh:minCount 1 ; sh:maxCount 1 ; sh:datatype xsd:string ] ;
  sh:property [ sh:path schema:gender ;
    sh:minCount 1 ; sh:maxCount 1 ;
    sh:or ( [ sh:in ( schema:Male schema:Female ) ] [ sh:datatype xsd:string ] ) ] ;
  sh:property [ sh:path schema:birthDate ;
    sh:maxCount 1 ; sh:datatype xsd:date ] ;
  sh:property [ sh:path schema:knows ;
    sh:nodeKind sh:IRI ; sh:class :User ] .
`;
    const good = SP + `
:alice a :User ;
  schema:name "Alice" ; schema:gender schema:Female ; schema:knows :bob .
:bob a :User ;
  schema:gender schema:Male ; schema:name "Robert" ;
  schema:birthDate "1980-03-10"^^xsd:date .
:carol a :User ;
  schema:name "Carol" ; schema:gender schema:Female ;
  foaf:name "Carol" .
`;
    const bad = SP + `
:dave a :User ;
  schema:name "Dave" ; schema:gender :Unknown ;
  schema:birthDate 1980 ; schema:knows :grace .
:emily a :User ;
  schema:name "Emily" , "Emilee" ; schema:gender schema:Female .
:frank a :User ;
  foaf:name "Frank" ; schema:gender schema:Male .
:grace schema:name "Grace" ; schema:gender schema:Female .
`;
    const pg = S.Playground({ data: good, shapes, examples: [
      { label: '통과하는 사용자들', data: good },
      { label: '통과하지 않는 사용자들', data: bad },
      { label: ':grace에 a :User 더하기', data: bad.replace(':grace schema:name', ':grace a :User ; schema:name') },
      { label: '학생 하위 클래스', data: good + '\n:Student rdfs:subClassOf :User .\n:hana a :Student ; schema:name 42 ; schema:gender schema:Female .\n' },
    ] });
    const out = h('div', { class: 'out' });
    root.append(pg.el, out);
    shaclOut(pg, out, (rep) => {
      const d = pg.data;
      if (/:hana/.test(d)) return '학생 <code>:hana</code>도 검사되었습니다. <code>sh:targetClass</code>는 데이터 그래프의 <code>rdfs:subClassOf</code>를 따라갑니다. 이름이 숫자라서 위반입니다.';
      if (/:grace a :User/.test(d)) return '<code>:grace</code>가 사용자가 되자 <code>:dave</code>의 <code>schema:knows :grace</code> 위반이 사라지고, <code>:grace</code> 자신도 초점 노드가 되었습니다.';
      if (/:frank/.test(d)) return '<code>:frank</code>는 <code>foaf:name</code>만 있어 <code>schema:name</code>의 개수 위반입니다. <code>:carol</code>의 <code>foaf:name</code>처럼 모양에 없는 속성은 (닫힌 모양이 아니면) 문제가 아닙니다. <code>:grace</code>는 타입이 없어 검사조차 되지 않았지만, <code>:dave</code>의 값으로서는 <code>sh:class</code>를 어깁니다.';
      return '<code>:carol</code>의 <code>foaf:name</code>은 모양에 없는 속성이지만, 닫힌 모양이 아니므로 허용됩니다.';
    });
  })();

  /* ================================================================ */
  /* Lesson 9: more constraints                                        */
  /* ================================================================ */
  (function () {
    const root = $('demo-shacl-more'); if (!root) return;
    const valShapes = SP + `
:ProductShape a sh:NodeShape ;
  sh:targetClass :Product ;
  sh:property [ sh:path :rating ; sh:datatype xsd:integer ;
                sh:minInclusive 1 ; sh:maxInclusive 5 ] ;
  sh:property [ sh:path :sku ; sh:minCount 1 ; sh:pattern "^[A-Z]{2}-[0-9]{3}$" ] ;
  sh:property [ sh:path :status ; sh:in ( :Active :Retired ) ] .
`;
    const valData = SP + `
:p1 a :Product ; :rating 4 ; :sku "AB-123" ; :status :Active .
:p2 a :Product ; :rating 7 ; :sku "ab-123" ; :status :active .
:p3 a :Product ; :rating 3 ; :sku "XAB-1234" .
`;
    const nameData = SP + `
:alice a :User ; schema:name "Alice" .
:bob   a :User ; schema:givenName "Bob" ; schema:familyName "Smith" .
:carol a :User ; schema:name "Carol" ; schema:givenName "Carol" ; schema:familyName "King" .
:dave  a :User ; schema:name "Dave" ; schema:familyName "King" .
`;
    const xone = SP + `
:UserShape a sh:NodeShape ;
  sh:targetClass :User ;
  sh:xone (
    [ sh:property [ sh:path schema:name ; sh:minCount 1 ; sh:maxCount 1 ] ]
    [ sh:property [ sh:path schema:givenName ; sh:minCount 1 ] ;
      sh:property [ sh:path schema:familyName ; sh:minCount 1 ; sh:maxCount 1 ] ]
  ) .
`;
    const fixed = SP + `
:UserShape a sh:NodeShape ;
  sh:targetClass :User ;
  sh:or (
    [ sh:property [ sh:path schema:name ; sh:minCount 1 ; sh:maxCount 1 ] ;
      sh:property [ sh:path schema:givenName ; sh:maxCount 0 ] ;
      sh:property [ sh:path schema:familyName ; sh:maxCount 0 ] ]
    [ sh:property [ sh:path schema:name ; sh:maxCount 0 ] ;
      sh:property [ sh:path schema:givenName ; sh:minCount 1 ] ;
      sh:property [ sh:path schema:familyName ; sh:minCount 1 ; sh:maxCount 1 ] ]
  ) .
`;
    const closed = SP + `
:UserShape a sh:NodeShape ;
  sh:targetClass :User ;
  sh:closed true ;
  sh:ignoredProperties ( rdf:type ) ;
  sh:property [ sh:path schema:name ; sh:datatype xsd:string ] ;
  sh:property [ sh:path schema:knows ; sh:nodeKind sh:IRI ] .
`;
    const closedData = SP + `
:alice a :User ; schema:name "Alice" ; schema:knows :bob .
:bob   a :User ; schema:name "Bob" ; rdf:label "Bob" .     # rdfs:label 오타
`;
    const qShapes = SP + `
:ChildShape a sh:NodeShape ;
  sh:targetClass :Child ;
  sh:property [ sh:path schema:parent ;
    sh:qualifiedValueShape [ sh:path :isMale ; sh:hasValue true ] ;
    sh:qualifiedMinCount 1 ; sh:qualifiedMaxCount 1 ] ;
  sh:property [ sh:path schema:parent ;
    sh:qualifiedValueShape [ sh:path :isFemale ; sh:hasValue true ] ;
    sh:qualifiedMinCount 1 ; sh:qualifiedMaxCount 1 ] .
`;
    const qData = SP + `
:ann a :Child ; schema:parent :bob , :carol .
:bob :isMale true .  :carol :isFemale true .
:dan a :Child ; schema:parent :eve , :fay .
:eve :isFemale true .  :fay :isFemale true .
`;
    const ex = [
      { label: '값 제약', data: valData, shapes: valShapes, note: '<code>:p2</code>는 평점 범위, 대소문자가 다른 SKU, 허용 목록에 없는 <code>:active</code>(대소문자가 다른 다른 IRI)로 위반입니다. <code>:p3</code>의 SKU는 <code>^</code>·<code>$</code> 덕분에 걸립니다. 지워 보면 부분 일치로 통과합니다.' },
      { label: 'xone의 함정', data: nameData, shapes: xone, note: '<code>:dave</code>는 이름 하나와 성만 있습니다. 둘째 모양은 given name이 없어 만족하지 않으므로, 만족한 모양은 정확히 하나, 곧 <strong>통과</strong>입니다. 섞어 쓴 데이터를 막지 못했습니다. <code>:carol</code>은 둘 다 만족해서 위반입니다.' },
      { label: '고친 버전', data: nameData, shapes: fixed, note: '각 선택지가 다른 선택지의 속성을 <code>sh:maxCount 0</code>으로 금지하므로 <code>:dave</code>와 <code>:carol</code>이 모두 위반이 됩니다. 선택지가 서로 배타적이 되었으므로 <code>sh:or</code>로 충분합니다.' },
      { label: '닫힌 모양', data: closedData, shapes: closed, note: '<code>rdf:label</code>(오타)은 모양에 없는 속성이라 위반입니다. 모양에서 <code>sh:ignoredProperties ( rdf:type )</code>를 지워 보세요. <code>a :User</code>조차 위반이 됩니다.' },
      { label: '조건부 개수 (아버지 하나, 어머니 하나)', data: qData, shapes: qShapes, note: '같은 속성 <code>schema:parent</code>가 두 목적으로 쓰였습니다. <code>:dan</code>은 어머니 조건을 만족하는 부모가 둘, 아버지 조건을 만족하는 부모가 없어 두 제약을 모두 어깁니다.' },
    ];
    const pg = S.Playground({ data: ex[0].data, shapes: ex[0].shapes, examples: ex.map((x) => ({ label: x.label, data: x.data, shapes: x.shapes })) });
    const out = h('div', { class: 'out' });
    root.append(pg.el, out);
    shaclOut(pg, out, () => { const x = ex.find((e) => e.shapes.trim() === pg.shapes.trim() && e.data.trim() === pg.data.trim()); return x ? '<br>' + x.note : '<br>직접 고친 내용을 검증했습니다. 예시 단추로 원래 상태로 돌아갈 수 있습니다.'; });
  })();

  (function () {
    const root = $('demo-shacl-inf'); if (!root) return;
    const shapes = SP + `
:UserShape a sh:NodeShape ;
  sh:targetClass :User ;
  sh:property [ sh:path schema:name ; sh:minCount 1 ; sh:datatype xsd:string ] .
`;
    const data = SP + `
:Teacher rdfs:subClassOf :User .
:teaches rdfs:domain :Teacher .

:frank :teaches :Algebra ; schema:name "Frank" .
:grace :teaches :Logic ;   schema:name 34 .
:oscar a :Teacher ;        schema:name 45 .
`;
    const pg = S.Playground({ data, shapes, inferenceToggle: true });
    const out = h('div', { class: 'out' });
    root.append(pg.el, out);
    shaclOut(pg, out, (rep) => {
      const inf = pg.el.querySelector('.switch input').checked;
      return inf
        ? 'RDFS 추론을 먼저 돌리자 domain으로 <code>:frank</code>와 <code>:grace</code>가 교사, 다시 사용자가 되어 검사 대상이 되었습니다. <code>:grace</code>의 이름 34가 위반으로 잡힙니다.'
        : '추론 없이는 타입이 있는 <code>:oscar</code>만 검사됩니다(<code>rdfs:subClassOf</code>는 SHACL이 직접 따라갑니다). <code>:frank</code>와 <code>:grace</code>는 타입이 없어 대상이 아니므로, <code>:grace</code>의 잘못된 이름은 보고되지 않습니다. SHACL은 <code>rdfs:domain</code>을 해석하지 않습니다.';
    });
  })();

  /* ================================================================ */
  /* Lesson 10: antipatterns                                           */
  /* ================================================================ */
  (function () {
    const root = $('demo-poet'); if (!root) return;
    const L = '@prefix : <http://example.org/lit#> .\n';
    const facts = `
:Homer       :wrote :Iliad .                  :Iliad a :Poem .
:Shakespeare :wrote :TheTempest , :Sonnet18 .  :TheTempest a :Play .  :Sonnet18 a :Poem .
`;
    const R1 = (k) => `[ a owl:Restriction ; owl:onProperty :wrote ; owl:${k} :Poem ]`;
    variants(root, '해석:', [
      { label: '클래스주의 모델', ttl: L + '\n:Poets :wrote :Poems .\n:Playwrights :wrote :Plays .\n' + facts },
      { label: '시인이 쓴 것은 모두 시', ttl: L + `\n:Poet rdfs:subClassOf ${R1('allValuesFrom')} .\n:Homer a :Poet .  :Shakespeare a :Poet .\n` + facts },
      { label: '시인은 시를 적어도 하나 썼다', ttl: L + `\n:Poet rdfs:subClassOf ${R1('someValuesFrom')} .\n:Homer a :Poet .  :Shakespeare a :Poet .\n` + facts },
      { label: '시를 썼으면 시인', ttl: L + `\n:Poet owl:equivalentClass ${R1('someValuesFrom')} .\n` + facts },
    ], {}, (pg, it, i) => {
      if (pg.profile !== 'owl') return '제한은 <b>OWL</b> 단계에서 해석됩니다.';
      const poets = sel(pg, 'SELECT ?x WHERE { ?x a :Poet }').map((r) => r[0]);
      const tempest = ask(pg, ':TheTempest a :Poem');
      const s = `시인: ${list(poets)} · 〈템페스트〉가 시? ${tempest ? '<span class="tag bad">예</span>' : '<span class="tag">아니오</span>'}<br>`;
      return s + [
        '클래스끼리 이은 <code>:Poets :wrote :Poems</code>에서는 아무것도 추론되지 않습니다. 호메로스가 시인인지도, 시인이 무엇을 썼는지도 알 수 없습니다.',
        '셰익스피어가 시인이므로, 그가 쓴 〈템페스트〉까지 시가 되었습니다. "누구도 시인이면서 극작가일 수 없다"는 숨은 가정이 경계 테스트로 드러났습니다.',
        '시인이라고 주장된 사람에 대해 "무언가 시를 썼다"는 것만 압니다. 그것이 무엇인지는 모르고, 새 트리플도 거의 없습니다. 이 해석이 맞다면 질의가 아니라 일관성을 위한 정의입니다.',
        '시를 쓴 호메로스와 셰익스피어가 시인으로 분류되고, 〈템페스트〉는 희곡 그대로입니다. 역량 질문 "시인은 누구인가?"에 답하는 해석입니다.',
      ][i];
    });
  })();

  (function () {
    const root = $('demo-oceanport'); if (!root) return;
    const G = '@prefix : <http://example.org/geo#> .\n';
    const facts = `
:SanDiego a :City ; :connectsTo :Pacific .
:Boston   a :City .
:France   a :Country ; :connectsTo :Atlantic .
:Pacific  a :Ocean .  :Atlantic a :Ocean .
`;
    const some = '[ a owl:Restriction ; owl:onProperty :connectsTo ; owl:someValuesFrom :Ocean ]';
    variants(root, '모델:', [
      { label: '배타성 모델', ttl: G + `\n:OceanPort rdfs:subClassOf :City ;\n    owl:equivalentClass ${some} .\n` + facts },
      { label: '교집합 모델', ttl: G + `\n:OceanPort owl:equivalentClass\n    [ owl:intersectionOf ( :City ${some} ) ] .\n` + facts },
    ], {}, (pg, it, i) => {
      if (pg.profile !== 'owl') return '제한은 <b>OWL</b> 단계에서 해석됩니다.';
      const fr = sel(pg, 'SELECT ?c WHERE { :France a ?c FILTER(isIRI(?c)) }').map((r) => r[0]);
      const sd = sel(pg, 'SELECT ?c WHERE { :SanDiego a ?c FILTER(isIRI(?c)) }').map((r) => r[0]);
      return `프랑스: ${list(fr)} · 샌디에이고: ${list(sd)}<br>` + (i === 0
        ? '바다에 닿는 것은 무엇이든 항구 도시, 따라서 도시가 됩니다. 프랑스가 도시가 되었습니다. 하위 클래스의 후보가 상위 클래스의 원소로 제한된다는 믿음이 exclusivity입니다.'
        : '교집합은 도시로 알려진 것만 후보로 삼습니다. 프랑스는 그대로 나라이고, 요약 상자에는 직접 쓰지 않은 <code>:OceanPort ⊑ :City</code>가 추론되어 있습니다.');
    });
  })();

  /* ================================================================ */
  /* Lesson 11: profiles                                               */
  /* ================================================================ */
  (function () {
    const root = $('demo-profiles'); if (!root) return;
    // y = 허용, c = 조건부(단순화), n = 불가. W3C OWL 2 Profiles 권고를 단순화한 표.
    const C = [
      { k: 'sub', t: '이름 있는 클래스 사이의 subClassOf / equivalentClass', el: 'y', ql: 'y', rl: 'y' },
      { k: 'dr', t: 'rdfs:domain / rdfs:range', el: 'y', ql: 'y', rl: 'y' },
      { k: 'svfL', t: 'someValuesFrom — 하위 클래스 쪽 (값으로 주인 분류)', el: 'y', ql: ['c', '<code>some owl:Thing</code>만'], rl: 'y' },
      { k: 'svfR', t: 'someValuesFrom — 상위 클래스 쪽 ("어떤 값이 있다")', el: 'y', ql: 'y', rl: ['n', '규칙은 새 개체를 만들 수 없음'] },
      { k: 'avf', t: 'allValuesFrom (지역 range)', el: ['n', ''], ql: 'n', rl: ['y', '상위 클래스 쪽'] },
      { k: 'hv', t: 'hasValue', el: 'y', ql: 'n', rl: 'y' },
      { k: 'int', t: 'intersectionOf', el: 'y', ql: ['c', '상위 클래스 쪽'], rl: 'y' },
      { k: 'uni', t: 'unionOf', el: 'n', ql: 'n', rl: ['c', '하위 클래스 쪽만'] },
      { k: 'com', t: 'complementOf', el: 'n', ql: ['c', '상위 클래스 쪽'], rl: ['c', '상위 클래스 쪽'] },
      { k: 'oo', t: 'oneOf', el: ['c', '원소 하나만'], ql: 'n', rl: ['c', '하위 클래스 쪽'] },
      { k: 'card', t: '카디널리티 (min / max / exactly)', el: 'n', ql: 'n', rl: ['c', 'max 0 / max 1, 상위 클래스 쪽'] },
      { k: 'inv', t: 'inverseOf', el: 'n', ql: 'y', rl: 'y' },
      { k: 'tr', t: 'TransitiveProperty', el: 'y', ql: 'n', rl: 'y' },
      { k: 'fp', t: 'FunctionalProperty (객체 속성)', el: 'n', ql: 'n', rl: 'y' },
      { k: 'chain', t: 'propertyChainAxiom', el: 'y', ql: 'n', rl: 'y' },
      { k: 'key', t: 'hasKey', el: 'y', ql: 'n', rl: 'y' },
      { k: 'same', t: 'sameAs / differentFrom 같은 개체 사이의 같음', el: ['c', 'sameAs만'], ql: ['c', 'differentFrom만'], rl: 'y' },
      { k: 'dw', t: 'disjointWith', el: 'y', ql: 'y', rl: 'y' },
    ];
    const PR = [{ k: 'el', n: 'EL' }, { k: 'ql', n: 'QL' }, { k: 'rl', n: 'RL' }];
    const presets = [
      { label: '생명과학 온톨로지', on: ['sub', 'dr', 'svfL', 'svfR', 'int', 'tr', 'chain'] },
      { label: 'DB 위의 응용', on: ['sub', 'dr', 'svfR', 'inv', 'dw'] },
      { label: '규칙 엔진', on: ['sub', 'dr', 'svfL', 'avf', 'hv', 'uni', 'inv', 'tr', 'fp', 'same'] },
    ];
    const boxes = new Map(C.map((c) => { const cb = h('input', { type: 'checkbox' }); return [c.k, cb]; }));
    const val = (v) => (Array.isArray(v) ? v : [v, '']);
    const SYM = { y: ['good', '✓ 허용'], c: ['warn', '△ 조건부'], n: ['bad', '✗ 불가'] };
    const table = h('table', { class: 'cy-table' });
    table.append(h('tr', {}, h('th', {}, '쓰는 구문'), ...PR.map((p) => h('th', {}, 'OWL 2 ' + p.n)), h('th', {}, 'OWL 2 DL')));
    for (const c of C) {
      table.append(h('tr', {}, h('td', {}, h('label', { class: 'switch' }, boxes.get(c.k), h('span', { html: c.t }))),
        ...PR.map((p) => { const [s, note] = val(c[p.k]); return h('td', {}, h('span', { class: 'tag ' + SYM[s][0] }, SYM[s][1]), note ? h('div', { class: 'small', html: note }) : null); }),
        h('td', {}, h('span', { class: 'tag good' }, '✓ 허용'))));
    }
    const out = h('div', { class: 'out' });
    const update = () => {
      const on = C.filter((c) => boxes.get(c.k).checked);
      for (const tr of table.querySelectorAll('tr')) { const cb = tr.querySelector('input'); if (cb) tr.style.opacity = cb.checked ? '1' : '0.55'; }
      if (!on.length) { out.innerHTML = '모델에 쓰는 구문을 골라 보세요.'; return; }
      const lines = PR.map((p) => {
        const bad = on.filter((c) => val(c[p.k])[0] === 'n'), cond = on.filter((c) => val(c[p.k])[0] === 'c');
        const tag = bad.length ? '<span class="tag bad">들어가지 않음</span>' : cond.length ? '<span class="tag warn">조건부</span>' : '<span class="tag good">들어감</span>';
        const why = bad.length ? ' — 걸리는 구문: ' + bad.map((c) => c.t.replace(/<[^>]+>/g, '').split(' (')[0].split(' —')[0]).join(', ')
          : cond.length ? ' — 쓰는 위치를 확인: ' + cond.map((c) => c.t.replace(/<[^>]+>/g, '').split(' (')[0].split(' —')[0]).join(', ') : '';
        return `<b>OWL 2 ${p.n}</b> ${tag}${esc(why)}`;
      });
      out.innerHTML = lines.join('<br>') + '<br><b>OWL 2 DL</b> <span class="tag good">들어감</span> — 세 프로파일은 모두 DL의 부분 집합입니다. 어느 프로파일이든 어휘는 같고, 차이는 구문을 어디에 어떻게 쓰느냐입니다.';
    };
    boxes.forEach((cb) => cb.addEventListener('change', update));
    const row = h('div', { class: 'btn-row' }, h('span', { class: 'small', style: 'align-self:center' }, '예시:'),
      ...presets.map((p) => h('button', { type: 'button', onclick: () => { boxes.forEach((cb, k) => { cb.checked = p.on.includes(k); }); update(); } }, p.label)),
      h('button', { type: 'button', onclick: () => { boxes.forEach((cb) => { cb.checked = false; }); update(); } }, '모두 해제'));
    root.append(row, h('div', { class: 'cy-table-wrap' }, table), out);
    update();
  })();

  (function () {
    const root = $('demo-chain'); if (!root) return;
    const F = '@prefix : <http://example.org/farm#> .\n';
    const chain = F + `
:hasSpecies owl:propertyChainAxiom ( :hasParent :hasSpecies ) .

:Lulu  :hasSpecies :Cow .
:Elsie :hasParent  :Lulu .
:Daisy :hasParent  :Elsie .
`;
    const key = '@prefix : <http://example.org/people#> .\n' + `
:Person owl:hasKey ( :firstName :lastName :address ) .

:rec1 a :Person ; :firstName "Ann" ; :lastName "Lee" ; :address :Main12 .
:rec2 a :Person ; :firstName "Ann" ; :lastName "Lee" ; :address :Main12 .
:rec3 a :Person ; :firstName "Ann" ; :lastName "Lee" ; :address :Oak7 .
`;
    variants(root, '보기:', [
      { label: '속성 연쇄', ttl: chain },
      { label: '복합 키', ttl: key },
    ], {}, (pg, it, i) => {
      if (pg.profile !== 'owl') return '속성 연쇄와 키는 <b>OWL</b> 단계에서 해석됩니다.';
      if (i === 0 || /propertyChainAxiom|hasSpecies|Elsie/.test(pg.text) && !/hasKey/.test(pg.text)) {
        const sp = sel(pg, 'SELECT ?x ?s WHERE { ?x :hasSpecies ?s } ORDER BY ?x').map((r) => `${r[0]} → ${r[1]}`);
        return `종: ${list(sp)}<br>` + (/propertyChainAxiom/.test(pg.text)
          ? '엘시는 부모 룰루의 종을 물려받고, 그 결론이 다시 연쇄의 재료가 되어 데이지까지 소가 되었습니다.'
          : '연쇄 선언이 없으면 룰루만 소입니다. 개체마다 종을 적어야 합니다.');
      }
      const same = sel(pg, 'SELECT ?a ?b WHERE { ?a owl:sameAs ?b FILTER(STR(?a) < STR(?b)) }').map((r) => `${r[0]} = ${r[1]}`);
      return `같은 사람: ${list(same)}<br>이름·성·주소가 모두 같은 두 기록이 같은 개체로 묶였고, 주소가 다른 <code>:rec3</code>은 묶이지 않았습니다. 다만 같은 집에 같은 이름의 부모와 자녀가 살 수도 있습니다. OWL에는 "아마 같다"를 표현할 수단이 없습니다.`;
    });
  })();
})();
