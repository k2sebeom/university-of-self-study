/* Mini reasoner — forward-chaining RDFS / RDFS-Plus inference for learning. Requires assets/sparql.js (window.Rdf).
 *
 * Rules (each is the book-style "IF these triples THEN this triple", also shown as a SPARQL CONSTRUCT):
 *   RDFS:       rdfs9 (subClassOf type propagation), rdfs11 (subClassOf chain), rdfs7 (subPropertyOf), rdfs5 (subPropertyOf chain),
 *               rdfs2 (domain), rdfs3 (range)
 *   RDFS-Plus:  inv (owl:inverseOf, both directions), sym (owl:SymmetricProperty), trans (owl:TransitiveProperty),
 *               eqc (owl:equivalentClass → two subClassOf), eqp (owl:equivalentProperty → two subPropertyOf),
 *               eq-sym / eq-trans / eq-rep (owl:sameAs), fp (owl:FunctionalProperty), ifp (owl:InverseFunctionalProperty)
 * Simplifications (stated in the course text): no axiomatic triples (x a rdfs:Resource, p a rdf:Property …), no reflexive
 * subClassOf/subPropertyOf/sameAs, no literal subjects (range on a literal value is skipped and counted),
 * a functional property with two different literal values is reported as a conflict instead of a sameAs.
 *
 * Public API (added to window.Rdf):
 *   Rdf.infer(graph, { profile: 'none'|'rdfs'|'rdfsplus', rules: [ids], max }) →
 *     { graph (closure), inferred: [{s,p,o,key,rule,round}], why: Map(key → {rule, premises:[keys], round}),
 *       asserted: Set(keys), rounds: [n…], conflicts: [...], literalRange: n, truncated }
 *   Rdf.RULES, Rdf.PROFILES, Rdf.InferencePlayground(opts), Rdf.whyTree(result, key, prefixes)
 * Also registers question types 'infer-tests' and 'infer-predict' in window.COURSE_QUESTION_TYPES.
 */
(function () {
  'use strict';
  const R = window.Rdf;
  if (!R) throw new Error('infer.js needs sparql.js to be loaded first');
  const { RDF, RDFS, OWL, IRI, tkey, tripleKey, fmt } = R;

  const TYPE = IRI(RDF + 'type'), SC = IRI(RDFS + 'subClassOf'), SP = IRI(RDFS + 'subPropertyOf');
  const DOM = IRI(RDFS + 'domain'), RNG = IRI(RDFS + 'range');
  const INV = IRI(OWL + 'inverseOf'), SYM = IRI(OWL + 'SymmetricProperty'), TRANS = IRI(OWL + 'TransitiveProperty');
  const EQC = IRI(OWL + 'equivalentClass'), EQP = IRI(OWL + 'equivalentProperty'), SAME = IRI(OWL + 'sameAs');
  const FP = IRI(OWL + 'FunctionalProperty'), IFP = IRI(OWL + 'InverseFunctionalProperty');
  const eq = (a, b) => tkey(a) === tkey(b);

  /* ================================================================ */
  /* Rules                                                             */
  /* ================================================================ */
  // fire(m, emit): m(s, p, o) → matching triples (null = any); emit(s, p, o, premises)
  const RULES = [
    { id: 'rdfs9', profile: 'rdfs', label: 'subClassOf: 타입 전파',
      text: 'IF ?A rdfs:subClassOf ?B . ?x a ?A\nTHEN ?x a ?B',
      fire(m, emit) { for (const a of m(null, SC, null)) for (const b of m(null, TYPE, a.s)) emit(b.s, TYPE, a.o, [a, b]); } },
    { id: 'rdfs11', profile: 'rdfs', label: 'subClassOf 연쇄',
      text: 'IF ?A rdfs:subClassOf ?B . ?B rdfs:subClassOf ?C\nTHEN ?A rdfs:subClassOf ?C',
      fire(m, emit) { for (const a of m(null, SC, null)) for (const b of m(a.o, SC, null)) if (!eq(a.s, b.o)) emit(a.s, SC, b.o, [a, b]); } },
    { id: 'rdfs7', profile: 'rdfs', label: 'subPropertyOf: 관계 전파',
      text: 'IF ?q rdfs:subPropertyOf ?r . ?x ?q ?y\nTHEN ?x ?r ?y',
      fire(m, emit) { for (const a of m(null, SP, null)) if (a.s.t === 'iri') for (const b of m(null, a.s, null)) emit(b.s, a.o, b.o, [a, b]); } },
    { id: 'rdfs5', profile: 'rdfs', label: 'subPropertyOf 연쇄',
      text: 'IF ?p rdfs:subPropertyOf ?q . ?q rdfs:subPropertyOf ?r\nTHEN ?p rdfs:subPropertyOf ?r',
      fire(m, emit) { for (const a of m(null, SP, null)) for (const b of m(a.o, SP, null)) if (!eq(a.s, b.o)) emit(a.s, SP, b.o, [a, b]); } },
    { id: 'rdfs2', profile: 'rdfs', label: 'domain: 주어의 타입',
      text: 'IF ?P rdfs:domain ?D . ?x ?P ?y\nTHEN ?x a ?D',
      fire(m, emit) { for (const a of m(null, DOM, null)) if (a.s.t === 'iri') for (const b of m(null, a.s, null)) emit(b.s, TYPE, a.o, [a, b]); } },
    { id: 'rdfs3', profile: 'rdfs', label: 'range: 목적어의 타입',
      text: 'IF ?P rdfs:range ?R . ?x ?P ?y\nTHEN ?y a ?R',
      fire(m, emit) { for (const a of m(null, RNG, null)) if (a.s.t === 'iri') for (const b of m(null, a.s, null)) emit(b.o, TYPE, a.o, [a, b], 'range'); } },
    { id: 'inv', profile: 'rdfsplus', label: 'inverseOf: 방향 뒤집기',
      text: 'IF ?p owl:inverseOf ?q . ?x ?p ?y\nTHEN ?y ?q ?x   (반대 방향도 마찬가지)',
      fire(m, emit) {
        for (const a of m(null, INV, null)) {
          if (a.s.t === 'iri' && a.o.t === 'iri') {
            for (const b of m(null, a.s, null)) emit(b.o, a.o, b.s, [a, b]);
            for (const b of m(null, a.o, null)) emit(b.o, a.s, b.s, [a, b]);
          }
        }
      } },
    { id: 'sym', profile: 'rdfsplus', label: 'SymmetricProperty: 대칭',
      text: 'IF ?p a owl:SymmetricProperty . ?x ?p ?y\nTHEN ?y ?p ?x',
      fire(m, emit) { for (const a of m(null, TYPE, SYM)) if (a.s.t === 'iri') for (const b of m(null, a.s, null)) emit(b.o, a.s, b.s, [a, b]); } },
    { id: 'trans', profile: 'rdfsplus', label: 'TransitiveProperty: 전이',
      text: 'IF ?p a owl:TransitiveProperty . ?x ?p ?y . ?y ?p ?z\nTHEN ?x ?p ?z',
      fire(m, emit) { for (const a of m(null, TYPE, TRANS)) if (a.s.t === 'iri') for (const b of m(null, a.s, null)) for (const c of m(b.o, a.s, null)) emit(b.s, a.s, c.o, [a, b, c]); } },
    { id: 'eqc', profile: 'rdfsplus', label: 'equivalentClass: 양방향 subClassOf',
      text: 'IF ?A owl:equivalentClass ?B\nTHEN ?A rdfs:subClassOf ?B . ?B rdfs:subClassOf ?A',
      fire(m, emit) { for (const a of m(null, EQC, null)) if (!eq(a.s, a.o)) { emit(a.s, SC, a.o, [a]); emit(a.o, SC, a.s, [a]); } } },
    { id: 'eqp', profile: 'rdfsplus', label: 'equivalentProperty: 양방향 subPropertyOf',
      text: 'IF ?p owl:equivalentProperty ?q\nTHEN ?p rdfs:subPropertyOf ?q . ?q rdfs:subPropertyOf ?p',
      fire(m, emit) { for (const a of m(null, EQP, null)) if (!eq(a.s, a.o)) { emit(a.s, SP, a.o, [a]); emit(a.o, SP, a.s, [a]); } } },
    { id: 'eq-sym', profile: 'rdfsplus', label: 'sameAs: 대칭',
      text: 'IF ?x owl:sameAs ?y\nTHEN ?y owl:sameAs ?x',
      fire(m, emit) { for (const a of m(null, SAME, null)) emit(a.o, SAME, a.s, [a]); } },
    { id: 'eq-trans', profile: 'rdfsplus', label: 'sameAs: 연쇄',
      text: 'IF ?x owl:sameAs ?y . ?y owl:sameAs ?z\nTHEN ?x owl:sameAs ?z',
      fire(m, emit) { for (const a of m(null, SAME, null)) for (const b of m(a.o, SAME, null)) emit(a.s, SAME, b.o, [a, b]); } },
    { id: 'eq-rep', profile: 'rdfsplus', label: 'sameAs: 바꿔 쓰기',
      text: 'IF ?x owl:sameAs ?y . (?x가 들어간 트리플)\nTHEN (?x를 ?y로 바꾼 트리플)',
      fire(m, emit) {
        for (const a of m(null, SAME, null)) {
          if (a.s.t === 'lit' || a.o.t === 'lit') continue;
          const x = a.s, y = a.o;
          for (const t of m(x, null, null)) if (t !== a) emit(y, t.p, t.o, [a, t]);
          if (x.t === 'iri' && y.t === 'iri') for (const t of m(null, x, null)) emit(t.s, y, t.o, [a, t]);
          for (const t of m(null, null, x)) if (t !== a) emit(t.s, t.p, y, [a, t]);
        }
      } },
    { id: 'fp', profile: 'rdfsplus', label: 'FunctionalProperty: 값이 하나뿐',
      text: 'IF ?p a owl:FunctionalProperty . ?x ?p ?a . ?x ?p ?b\nTHEN ?a owl:sameAs ?b',
      fire(m, emit, conflict) {
        for (const a of m(null, TYPE, FP)) {
          if (a.s.t !== 'iri') continue;
          const by = new Map();
          for (const t of m(null, a.s, null)) { const k = tkey(t.s); if (!by.has(k)) by.set(k, []); by.get(k).push(t); }
          for (const list of by.values()) for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
            const u = list[i], v = list[j];
            if (u.o.t === 'lit' || v.o.t === 'lit') conflict({ kind: 'fp', prop: a.s, node: u.s, values: [u.o, v.o] });
            else emit(u.o, SAME, v.o, [a, u, v]);
          }
        }
      } },
    { id: 'ifp', profile: 'rdfsplus', label: 'InverseFunctionalProperty: 값이 주인을 정한다',
      text: 'IF ?p a owl:InverseFunctionalProperty . ?a ?p ?x . ?b ?p ?x\nTHEN ?a owl:sameAs ?b',
      fire(m, emit) {
        for (const a of m(null, TYPE, IFP)) {
          if (a.s.t !== 'iri') continue;
          const by = new Map();
          for (const t of m(null, a.s, null)) { const k = tkey(t.o); if (!by.has(k)) by.set(k, []); by.get(k).push(t); }
          for (const list of by.values()) for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) emit(list[i].s, SAME, list[j].s, [a, list[i], list[j]]);
        }
      } },
  ];
  const RULE = Object.fromEntries(RULES.map((r) => [r.id, r]));
  const PROFILES = {
    none: [],
    rdfs: RULES.filter((r) => r.profile === 'rdfs').map((r) => r.id),
    rdfsplus: RULES.map((r) => r.id),
  };
  const PROFILE_LABEL = { none: '추론 끄기', rdfs: 'RDFS', rdfsplus: 'RDFS-Plus' };

  /* ================================================================ */
  /* Forward chaining to a fixpoint                                    */
  /* ================================================================ */
  function infer(input, opts = {}) {
    const ids = opts.rules || PROFILES[opts.profile || 'rdfs'] || [];
    const rules = RULES.filter((r) => ids.includes(r.id));
    const fireRules = rules.filter((r) => r.fire), postRules = rules.filter((r) => r.post);
    const g = new R.Graph();
    for (const t of input.triples) g.add(t.s, t.p, t.o);
    g.prefixes = { ...(input.prefixes || {}) };
    const asserted = new Set(g.triples.map(tripleKey));
    const why = new Map(), inferred = [], rounds = [], conflicts = [], seenConflict = new Set();
    const max = opts.max || 4000;
    const litRange = new Set();
    let truncated = false, round = 0;
    const m = (s, p, o) => g.find(s, p, o).map((i) => g.triples[i]);
    const addInferred = (t, k, rule, prem) => {
      if (g.add(t.s, t.p, t.o) < 0) return false;
      why.set(k, { rule, premises: prem, round });
      inferred.push({ ...t, key: k, rule, round });
      return true;
    };
    // c: { kind, key?, premises?: [triples], text?(fmt) } — fp conflicts keep their old shape { prop, node, values }.
    const conflictFor = (rule) => (c) => {
      const k = c.key || (c.kind + tkey(c.prop) + tkey(c.node) + c.values.map(tkey).sort().join());
      if (seenConflict.has(k)) return;
      seenConflict.add(k);
      conflicts.push(Object.assign({ rule, premiseKeys: (c.premises || []).map(tripleKey) }, c, { key: k }));
    };
    for (let pass = 0; pass < 4; pass++) {
      for (let r0 = 0; r0 < 80; r0++) {
        round++;
        const pending = new Map();
        for (const r of fireRules) {
          const emit = (s, p, o, prem, tag) => {
            if (s.t === 'lit') { if (tag === 'range') litRange.add(tkey(s) + ' ' + tkey(o)); return; }
            if (p.t !== 'iri') return;
            if (eq(p, SAME) && eq(s, o)) return;
            const t = { s, p, o };
            const k = tripleKey(t);
            if (g.keys.has(k) || pending.has(k)) return;
            pending.set(k, { t, k, rule: r.id, prem: prem.map(tripleKey) });
          };
          r.fire(m, emit, conflictFor(r.id), opts);
        }
        let fresh = 0;
        for (const x of pending.values()) if (addInferred(x.t, x.k, x.rule, x.prem)) fresh++;
        rounds.push(fresh);
        if (!fresh) break;
        if (g.size > max) { truncated = true; break; }
      }
      if (!postRules.length || truncated) break;
      // Post rules (e.g. OWL class probes) look at the whole closure and may add triples; then the rules run again.
      round++;
      let added = 0;
      for (const r of postRules) {
        r.post({ graph: g, m, conflicts, opts, ids, infer,
          add: (s, p, o, prem) => { const t = { s, p, o }; const k = tripleKey(t); if (g.keys.has(k)) return false; const ok = addInferred(t, k, r.id, prem); if (ok) added++; return ok; },
          conflict: conflictFor(r.id) });
      }
      rounds.push(added);
      if (!added) break;
    }
    while (rounds.length > 1 && rounds[rounds.length - 1] === 0 && rounds[rounds.length - 2] === 0) rounds.pop();
    return { graph: g, inferred, why, asserted, rounds, conflicts, literalRange: litRange.size, truncated, rules: ids };
  }

  // Nested explanation of a triple: [{ key, triple, asserted, rule, premises: [...] }]
  function whyTree(res, key, depth = 0, seen = new Set()) {
    const t = res.graph.triples[res.graph.keys.get(key)];
    const node = { key, t, asserted: res.asserted.has(key) };
    const w = res.why.get(key);
    if (!w || depth > 12 || seen.has(key)) return node;
    seen = new Set(seen).add(key);
    node.rule = w.rule;
    node.round = w.round;
    node.premises = w.premises.map((k) => whyTree(res, k, depth + 1, seen));
    return node;
  }

  /* ================================================================ */
  /* UI helpers                                                        */
  /* ================================================================ */
  const h = (tag, attrs = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat()) if (kid != null) el.append(kid.nodeType ? kid : document.createTextNode(kid));
    return el;
  };
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // A blank node that is an OWL class expression is shown in Manchester-style shorthand when owl.js is loaded.
  const fx = (x, P, G) => (x && G && R.classExpr && (x.t === 'bnode' || (R.isTemp && R.isTemp(x))) ? R.classExpr(G, x, P) || fmt(x, P) : fmt(x, P));
  const tstr = (t, P, G) => `${fx(t.s, P, G)} ${t.p.v === RDF + 'type' ? 'a' : fmt(t.p, P)} ${fx(t.o, P, G)}`;
  // Triples that only spell out a class expression (_:r owl:onProperty :p …) are folded into its label.
  const structural = (t, G) => !!(G && R.isStructural && R.isStructural(G, t));

  function codeArea(value, label, readOnly) {
    const ta = h('textarea', { class: 'cy-code', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', 'aria-label': label });
    ta.value = value;
    ta.readOnly = !!readOnly;
    const fit = () => { ta.rows = Math.max(3, ta.value.split('\n').length + 1); };
    ta.addEventListener('input', fit);
    ta.addEventListener('keydown', (e) => {
      if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); const s0 = ta.selectionStart; ta.setRangeText('  ', s0, ta.selectionEnd, 'end'); fit(); ta.dispatchEvent(new Event('input')); }
    });
    fit();
    ta.fit = fit;
    return ta;
  }

  // Expandable "왜?" explanation for one inferred triple.
  function premiseItem(res, node, P) {
    const G = res.graph;
    const li = h('li', {});
    const line = h('div', { class: 'why-line' }, h('code', {}, tstr(node.t, P, G)), ' ',
      node.asserted ? h('span', { class: 'tag' }, '주장') : h('span', { class: 'tag good' }, '추론'));
    li.append(line);
    if (!node.asserted && node.rule) {
      const r = RULE[node.rule];
      const sub = h('ul', { class: 'why-tree' });
      const open = h('button', { type: 'button', class: 'why-btn' }, '왜?');
      let shown = false;
      open.addEventListener('click', () => {
        shown = !shown;
        open.textContent = shown ? '접기' : '왜?';
        sub.innerHTML = '';
        if (shown) {
          sub.append(h('li', { class: 'why-rule' }, `규칙 「${r ? r.label : node.rule}」 (${node.round}라운드), 근거:`));
          visiblePremises(node.premises, G).forEach((p) => sub.append(premiseItem(res, p, P)));
        }
      });
      line.append(' ', open);
      li.append(sub);
    }
    return li;
  }
  const visiblePremises = (list, G) => { const v = (list || []).filter((p) => p.t && !structural(p.t, G)); return v.length ? v : (list || []).filter((p) => p.t); };
  function whyView(res, key, P) {
    const tree = whyTree(res, key);
    const ul = h('ul', { class: 'why-tree why-root' });
    const r = RULE[tree.rule];
    ul.append(h('li', { class: 'why-rule' }, `규칙 「${r ? r.label : tree.rule}」 (${tree.round}라운드), 근거:`));
    visiblePremises(tree.premises, res.graph).forEach((p) => ul.append(premiseItem(res, p, P)));
    return ul;
  }
  // Premises of a conflict (keys into res.graph), each expandable like an inferred triple.
  function premiseView(res, keys, P) {
    const ul = h('ul', { class: 'why-tree why-root' });
    const nodes = keys.filter((k) => res.graph.keys.has(k)).map((k) => whyTree(res, k));
    visiblePremises(nodes, res.graph).forEach((p) => ul.append(premiseItem(res, p, P)));
    return ul;
  }

  function inferredTable(res, P, { filter, limit = 200 } = {}) {
    const list = res.inferred.filter((t) => !filter || filter(t));
    const t = h('table', { class: 'cy-table infer-table' }, h('tr', {}, h('th', {}, '추론된 트리플'), h('th', {}, '규칙'), h('th', {}, '')));
    if (!list.length) t.append(h('tr', {}, h('td', { colspan: 3, class: 'muted' }, '(추론된 트리플 없음)')));
    for (const x of list.slice(0, limit)) {
      const holder = h('td', { colspan: 3, class: 'why-holder' });
      const extra = h('tr', { style: 'display:none' }, holder);
      const btn = h('button', { type: 'button', class: 'why-btn' }, '왜?');
      btn.addEventListener('click', () => {
        const on = extra.style.display === 'none';
        extra.style.display = on ? '' : 'none';
        btn.textContent = on ? '접기' : '왜?';
        if (on && !holder.firstChild) holder.append(whyView(res, x.key, P));
      });
      t.append(h('tr', {}, h('td', { class: 'infer-t' }, tstr(x, P, res.graph)), h('td', { class: 'small' }, RULE[x.rule] ? RULE[x.rule].label : x.rule), h('td', {}, btn)), extra);
    }
    const wrap = h('div', { class: 'cy-table-wrap' }, t);
    if (list.length > limit) wrap.append(h('div', { class: 'small' }, `… 처음 ${limit}개만 표시 (전체 ${list.length}개)`));
    return wrap;
  }

  function summaryText(res, profile) {
    if (!res.rules.length) return `주장된 트리플 ${res.asserted.size}개. 추론을 껐으므로 질의는 주장된 트리플만 봅니다.`;
    let s = `주장된 트리플 ${res.asserted.size}개 + 추론된 트리플 ${res.inferred.length}개`;
    const used = res.rounds.filter((n) => n > 0).length;
    if (res.inferred.length) s += ` (라운드별 새 트리플: ${res.rounds.join(' → ')}, ${used}라운드 만에 더 나올 것이 없어 멈춤)`;
    s += '.';
    if (profile) s = `[${PROFILE_LABEL[profile] || profile}] ` + s;
    if (res.truncated) s += ' 트리플이 너무 많아져 중간에 멈췄습니다.';
    return s;
  }

  function conflictText(c, P, G) {
    const f = (x) => `<code>${esc(fx(x, P, G))}</code>`;
    if (c.kind === 'fp') return `${f(c.prop)}는 함수형 속성인데 ${f(c.node)}에 서로 다른 리터럴 값 ${c.values.map(f).join('와 ')}이 있습니다. 두 값이 같은 것(<code>owl:sameAs</code>)이라고 결론 낼 수 없는 데이터 값이므로, OWL에서는 이것이 <b>모순</b>입니다(Module 5).`;
    return c.text ? c.text(f) : esc(c.kind);
  }
  function conflictView(res, P) {
    if (!res.conflicts.length) return null;
    const box = h('div', { class: 'feedback show bad rdf-warning' }, h('strong', {}, res.conflicts.length > 1 ? `모순 ${res.conflicts.length}건` : '모순'));
    for (const c of res.conflicts) {
      const row = h('div', { class: 'conflict-row' }, h('span', { html: conflictText(c, P, res.graph) }));
      if (c.premiseKeys && c.premiseKeys.length) {
        const holder = h('div', { style: 'display:none' });
        const btn = h('button', { type: 'button', class: 'why-btn' }, '근거');
        btn.addEventListener('click', () => {
          const on = holder.style.display === 'none';
          holder.style.display = on ? '' : 'none';
          btn.textContent = on ? '접기' : '근거';
          if (on && !holder.firstChild) holder.append(h('div', { class: 'small' }, `규칙 「${RULE[c.rule] ? RULE[c.rule].label : c.rule}」, 근거:`), premiseView(res, c.premiseKeys, P));
        });
        row.append(' ', btn, holder);
      }
      box.append(row);
    }
    return box;
  }

  function parseWith(text, prefixes) {
    const r = R.graphFromTurtle(text, { prefixes: Object.assign({}, R.DEFAULT_PREFIXES, prefixes || {}) });
    r.graph.prefixes = Object.assign({}, R.DEFAULT_PREFIXES, prefixes || {}, r.prefixes);
    return r.graph;
  }

  /* ================================================================ */
  /* Inference playground                                              */
  /* ================================================================ */
  // opts: { text, profile, profiles, ruleToggles, rules, query, examples, pos, w, h, hideTypes, hidePredicates, typeOrder,
  //         graph, note, readOnly, filter(t) for the inferred table, prefixes, tableLimit }
  function InferencePlayground(opts) {
    const profiles = opts.profiles || ['none', 'rdfs', 'rdfsplus'];
    const RULESET = opts.ruleSet ? RULES.filter((r) => opts.ruleSet.includes(r.profile)) : RULES;
    let profile = opts.profile || profiles[profiles.length - 1];
    const ruleState = new Map(RULES.map((r) => [r.id, true]));
    if (opts.rules) RULES.forEach((r) => ruleState.set(r.id, opts.rules.includes(r.id)));
    const el = h('div', { class: 'cy-pg rdf-pg infer-pg' });
    const ta = codeArea(opts.text || '', 'Turtle (데이터와 스키마)', opts.readOnly);
    const msg = h('div', { class: 'cy-msg' });
    const conflictHost = h('div');
    const graphHost = h('div', { class: 'cy-graph' });
    const tableHost = h('div');
    const profRow = h('div', { class: 'btn-row rdf-tabs' });
    profiles.forEach((p) => profRow.append(h('button', { type: 'button', 'data-p': p, onclick: () => { profile = p; run(); } }, PROFILE_LABEL[p])));
    const resetBtn = h('button', { type: 'button', onclick: () => { ta.value = opts.text || ''; ta.fit(); profile = opts.profile || profiles[profiles.length - 1]; if (opts.rules) RULES.forEach((r) => ruleState.set(r.id, opts.rules.includes(r.id))); syncRules(); run(); el.dispatchEvent(new Event('edit')); } }, '처음 상태로');
    const top = h('div', { class: 'btn-row' }, h('span', { class: 'small', style: 'align-self:center' }, '추론:'), profRow, resetBtn);
    el.append(ta, top);
    let ruleBox = null;
    const syncRules = () => { if (ruleBox) ruleBox.querySelectorAll('input').forEach((c) => { c.checked = ruleState.get(c.dataset.r); }); };
    if (opts.ruleToggles) {
      ruleBox = h('details', { class: 'small rdf-prefixes infer-rules', open: opts.rulesOpen || null }, h('summary', {}, '규칙 하나씩 켜고 끄기'));
      const list = h('div', { class: 'infer-rule-list' });
      for (const r of RULESET) {
        if (opts.ruleToggles !== true && !opts.ruleToggles.includes(r.id)) continue;
        const cb = h('input', { type: 'checkbox', 'data-r': r.id });
        cb.checked = ruleState.get(r.id);
        cb.addEventListener('change', () => { ruleState.set(r.id, cb.checked); run(); });
        list.append(h('label', { class: 'switch infer-rule' }, cb, h('span', {}, h('b', {}, r.label), h('code', {}, r.text))));
      }
      ruleBox.append(list);
      el.append(ruleBox);
    }
    if (opts.note) el.append(h('div', { class: 'small', html: opts.note }));
    el.append(msg, conflictHost);
    if (opts.graph !== false) el.append(graphHost);
    el.append(tableHost);

    // optional query over the closure
    let qta = null, qOut = null, qMsg = null;
    if (opts.query != null) {
      qta = codeArea(opts.query, 'SPARQL 질의');
      qMsg = h('div', { class: 'cy-msg' });
      qOut = h('div');
      qta.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); runQuery(); } });
      const box = h('div', { class: 'infer-query' }, h('div', { class: 'small', style: 'font-weight:700;margin-top:10px' }, 'SPARQL 질의 (위에서 고른 추론 수준의 결과에 실행)'), qta,
        h('div', { class: 'btn-row' }, h('button', { class: 'primary', type: 'button', onclick: () => runQuery() }, '▶ 질의 실행'),
          h('span', { class: 'small', style: 'align-self:center' }, 'Ctrl/⌘ + Enter로 실행')));
      if (opts.examples && opts.examples.length) box.append(h('div', { class: 'btn-row cy-examples' }, h('span', { class: 'small', style: 'align-self:center' }, '예시:'),
        ...opts.examples.map((x) => h('button', { type: 'button', onclick: () => { qta.value = x.query; qta.fit(); if (x.profile) profile = x.profile; run(); } }, x.label))));
      box.append(qMsg, qOut);
      el.append(box);
    }

    const keep = new Map();
    let last = null, graphInput = null, timer = null;
    function currentRules() { return profile === 'none' ? [] : PROFILES[profile].filter((id) => ruleState.get(id)); }
    function run() {
      profRow.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.p === profile));
      conflictHost.innerHTML = ''; tableHost.innerHTML = '';
      try { graphInput = parseWith(ta.value, opts.prefixes); } catch (err) {
        msg.className = 'cy-msg bad'; msg.textContent = R.errorText(ta.value, err);
        last = null; graphHost.innerHTML = '';
        if (qOut) { qOut.innerHTML = ''; qMsg.className = 'cy-msg'; qMsg.textContent = ''; }
        el.dispatchEvent(new CustomEvent('inferred', { detail: { error: err } }));
        return null;
      }
      last = infer(graphInput, { rules: currentRules() });
      const P = graphInput.prefixes;
      msg.className = 'cy-msg good';
      msg.textContent = summaryText(last, profile) + (last.literalRange ? ` (리터럴 값의 타입 ${last.literalRange}건은 리터럴이 주어가 될 수 없어 트리플로 적지 않았습니다.)` : '');
      const cv = conflictView(last, P); if (cv) conflictHost.append(cv);
      if (opts.extra) { const x = opts.extra(last, P, profile); if (x) conflictHost.append(x); }
      if (opts.graph !== false) {
        R.renderGraph(graphHost, graphInput, { prefixes: P, fixedQ: opts.pos, keep, w: opts.w, h: opts.h, hideLiterals: opts.hideLiterals, hideTypes: opts.hideTypes,
          hidePredicates: opts.hidePredicates, typeOrder: opts.typeOrder, added: last.inferred.filter((t) => !opts.graphFilter || opts.graphFilter(t)), addedLabel: '(추론된 트리플)' });
      }
      if (last.rules.length) tableHost.append(inferredTable(last, P, { filter: opts.filter, limit: opts.tableLimit }));
      if (qta) runQuery();
      el.dispatchEvent(new CustomEvent('inferred', { detail: last }));
      return last;
    }
    function runQuery() {
      if (!last) { run(); return; }
      qOut.innerHTML = '';
      let res;
      try { res = R.query(last.graph, qta.value, { prefixes: graphInput.prefixes }); } catch (err) {
        qMsg.className = 'cy-msg bad'; qMsg.textContent = R.errorText(qta.value, err); return;
      }
      qMsg.className = 'cy-msg good';
      const n = res.kind === 'select' ? `${res.rows.length}행` : res.kind === 'ask' ? 'ASK 결과' : `CONSTRUCT: 트리플 ${res.graph.size}개`;
      qMsg.textContent = `${n} — ${profile === 'none' ? '주장된 트리플만' : PROFILE_LABEL[profile] + ' 추론 결과까지'} 보고 답했습니다.`;
      qOut.append(R.resultView(res, res.prefixes));
      el.dispatchEvent(new CustomEvent('queried', { detail: { res, profile } }));
    }
    ta.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 250); el.dispatchEvent(new Event('edit')); });
    const api = {
      el, textarea: ta,
      get text() { return ta.value; },
      set text(v) { ta.value = v; ta.fit(); },
      get profile() { return profile; },
      set profile(p) { profile = p; },
      get result() { return last; },
      get input() { return graphInput; },
      setRule(id, on) { ruleState.set(id, on); syncRules(); },
      setFilters({ graph, table } = {}) { if (graph !== undefined) opts.graphFilter = graph; if (table !== undefined) opts.filter = table; return run(); },
      setReadOnly(v) { ta.readOnly = v; },
      run, runQuery,
    };
    run();
    return api;
  }

  /* ================================================================ */
  /* Question types                                                    */
  /* ================================================================ */
  const codeKey = (id) => id && `${document.body.dataset.course}:${document.body.dataset.module}:code:${id}`;
  const saveCode = (id, v) => { try { if (id) localStorage.setItem(codeKey(id), v); } catch { /* ignore */ } };
  const loadCode = (id) => { try { return id ? localStorage.getItem(codeKey(id)) : null; } catch { return null; } };
  function feedbackBox() {
    const fb = h('div', { class: 'feedback' });
    fb.set = (ok, title, html) => {
      fb.className = 'feedback show ' + (ok ? 'good' : 'bad');
      fb.innerHTML = '';
      fb.append(h('strong', {}, title));
      if (html) fb.append(h('div', { html }));
    };
    return fb;
  }
  const solutionHtml = (sol, label = '모범 답안') => `<div class="small" style="margin-top:6px">${label}:</div><pre><code>${esc(sol)}</code></pre>`;
  const prefixesOf = (turtle) => { try { return R.parseTurtle(turtle || '').prefixes; } catch { return {}; } };
  const stripComments = (code) => code.replace(/#[^\n>]*$/gm, '');

  function dataBox(data, label = '주어진 데이터 (수정할 수 없음)') {
    return h('details', { class: 'small rdf-prefixes infer-data', open: true }, h('summary', {}, label), h('pre', { class: 'rdf-nt' }, h('code', {}, data.trim())));
  }

  // Run the learner's schema (Turtle) + the given data through the reasoner, then run every test query on the closure.
  // { type:'infer-tests', q, data, starter, solution, profile, tests:[{name, query, expect, ordered, data?}], require, forbid, hint, explain }
  function runInferTests(def, learnerText) {
    const pre = Object.assign({}, R.DEFAULT_PREFIXES, prefixesOf(def.data));
    let mine;
    try { mine = parseWith(learnerText, pre); } catch (e) { return { error: 'Turtle 해석 오류: ' + R.errorText(learnerText, e), results: [] }; }
    const code = stripComments(learnerText);
    for (const r of def.forbid || []) if (new RegExp(r.re, r.flags || '').test(code)) return { error: r.msg, html: true, results: [], mine };
    for (const r of def.require || []) if (!new RegExp(r.re, r.flags || '').test(code)) return { error: r.msg, html: true, results: [], mine };
    const results = [];
    let firstClosure = null;
    for (const t of def.tests) {
      try {
        const base = parseWith(t.data != null ? t.data : def.data || '', pre);
        const merged = R.merge([base, mine]);
        merged.prefixes = Object.assign({}, base.prefixes, mine.prefixes);
        const inf = infer(merged, { profile: def.profile || 'rdfsplus' });
        if (!firstClosure) firstClosure = inf;
        if (t.consistent != null && !t.query) {
          const ok = (inf.conflicts.length === 0) === t.consistent;
          results.push({ t, ok, inf, why: ok ? null : (t.consistent ? `모순이 ${inf.conflicts.length}건 발견되었습니다. 모순이 없어야 합니다.` : '모순이 발견되지 않았습니다. 이 데이터에서는 모순이 드러나야 합니다.') });
        } else results.push({ t, ...R.runTest(inf.graph, t.query, t, {}, merged.prefixes), inf });
      } catch (e) { results.push({ t, ok: false, why: R.errorText(t.query, e) }); }
    }
    return { results, mine, closure: firstClosure };
  }

  function InferTests(def, { mode = 'check', onSolved, id } = {}) {
    const root = h('div');
    root.append(h('div', { class: 'q-text', html: def.q }));
    if (def.data) root.append(dataBox(def.data));
    const saved = mode === 'check' ? loadCode(id) : null;
    const pre = Object.assign({}, R.DEFAULT_PREFIXES, prefixesOf(def.data));
    const ed = R.TurtleEditor({ text: saved ?? def.starter ?? '', views: ['table'], prefixes: pre,
      note: `내가 쓴 Turtle을 주어진 데이터와 병합한 뒤 <b>${PROFILE_LABEL[def.profile || 'rdfsplus']}</b> 추론을 돌리고, 그 결과에 테스트 질의를 실행합니다. 주어진 데이터의 접두사는 미리 선언되어 있습니다.` });
    root.append(ed.el);
    ed.el.addEventListener('edit', () => { if (mode === 'check') saveCode(id, ed.text); root.dispatchEvent(new Event('answer')); });
    const testsBox = h('div', { class: 'cy-tests' });
    const inferBox = h('div');
    const fb = feedbackBox();
    const testBody = (t) => h('div', { class: 'small' }, t.data != null ? h('div', {}, '이 테스트의 데이터 (주어진 데이터 대신):', h('pre', {}, h('code', {}, t.data.trim()))) : null,
      t.query ? h('pre', {}, h('code', {}, t.query)) : null,
      t.query ? h('div', {}, '기대 결과: ', h('code', {}, typeof t.expect === 'boolean' ? String(t.expect) : t.expect.length ? t.expect.map((r) => '[' + r.join(', ') + ']').join(' ') : '(결과 없음)'))
        : h('div', {}, '기대: ', t.consistent ? '추론 결과에 모순이 없어야 함' : '추론기가 모순을 찾아내야 함'));
    function render(out) {
      testsBox.innerHTML = ''; inferBox.innerHTML = '';
      if (out.error) { testsBox.append(h('div', { class: 'cy-tests-head' }, '테스트를 실행하지 못했습니다')); return false; }
      const pass = out.results.filter((r) => r.ok).length;
      testsBox.append(h('div', { class: 'cy-tests-head' }, `테스트 ${pass} / ${out.results.length} 통과`));
      for (const r of out.results) {
        const body = testBody(r.t);
        if (!r.t.query && r.inf) body.append(h('div', {}, '실제: ', r.inf.conflicts.length ? `모순 ${r.inf.conflicts.length}건` : '모순 없음'));
        if (r.res) {
          const P = r.res.prefixes;
          const act = r.res.kind === 'ask' ? String(r.res.value) : r.res.kind === 'select' ? (r.res.rows.length ? r.res.rows.map((row) => '[' + row.map((x) => (x ? fmt(x, P) : '–')).join(', ') + ']').join(' ') : '(결과 없음)') : '';
          body.append(h('div', {}, '실제 결과: ', h('code', {}, act)));
        }
        if (!r.ok && r.why) body.append(h('div', { style: 'color:var(--bad)' }, r.why));
        testsBox.append(h('details', { class: 'cy-test ' + (r.ok ? 'pass' : 'fail'), open: !r.ok || null }, h('summary', {}, (r.ok ? '✓ ' : '✗ ') + r.t.name), body));
      }
      if (out.closure) {
        const P = out.closure.graph.prefixes;
        inferBox.append(h('details', { class: 'small rdf-prefixes' }, h('summary', {}, `첫 테스트 데이터에서 추론된 트리플 ${out.closure.inferred.length}개 보기`), inferredTable(out.closure, P)));
        const cv = conflictView(out.closure, P); if (cv) inferBox.append(cv);
      }
      return pass === out.results.length;
    }
    testsBox.append(h('div', { class: 'cy-tests-head' }, `테스트 ${def.tests.length}개`),
      ...def.tests.map((t) => h('details', { class: 'cy-test' }, h('summary', {}, '○ ' + t.name), testBody(t))));
    const actions = h('div', { class: 'q-actions' });
    const sol = () => (def.solution ? solutionHtml(def.solution, '모범 답안 예시') : '');
    const grade = () => { const out = runInferTests(def, ed.text); return { out, ok: !out.error && out.results.every((r) => r.ok) }; };
    let fails = 0;
    if (mode === 'check') {
      const btn = h('button', { class: 'primary', type: 'button' }, '추론하고 테스트 실행');
      const showBtn = h('button', { type: 'button', style: 'display:none', onclick: () => fb.set(false, '모범 답안 예시', sol()) }, '모범 답안 보기');
      btn.addEventListener('click', () => {
        ed.render();
        const { out, ok } = grade();
        render(out);
        if (ok) { fb.set(true, '모든 테스트를 통과했습니다.', (def.explain || '') + sol()); onSolved && onSolved(); }
        else {
          fails++;
          fb.set(false, out.error ? '아직 채점할 수 없습니다.' : '실패한 테스트가 있습니다.', (out.error ? (out.html ? out.error : esc(out.error)) : '빨간 테스트를 펼쳐 기대 결과와 실제 결과를 비교하세요. 아래 "추론된 트리플 보기"에서 무엇이 추론되었는지(또는 안 되었는지) 확인할 수 있습니다.') +
            (def.hint ? `<div style="margin-top:6px"><b>힌트</b> ${def.hint}</div>` : ''));
          if (fails >= 2 && def.solution) showBtn.style.display = '';
        }
      });
      actions.append(btn, showBtn);
    }
    root.append(testsBox, inferBox, actions, fb);
    return {
      el: root,
      answered: () => !!ed.text.trim() && ed.text.trim() !== (def.starter || '').trim(),
      score: () => (grade().ok ? 1 : 0),
      lockAndReveal() {
        ed.setReadOnly(true);
        const { out, ok } = grade();
        render(out);
        fb.set(ok, ok ? '정답' : '오답', (out.error ? (out.html ? out.error : esc(out.error)) + '<br>' : '') + (def.explain || '') + sol());
        return ok ? 1 : 0;
      },
      solvedRestore() {
        fb.set(true, '이미 해결한 과제입니다.', (def.explain || '') + sol());
        actions.innerHTML = '';
        actions.append(h('button', { type: 'button', onclick: () => root.dispatchEvent(new Event('reset')) }, '다시 풀기'));
      },
    };
  }

  // Learner lists the triples the reasoner will ADD. { type:'infer-predict', q, data, profile, only:[qnames], starter, hint, explain }
  function predictTarget(def) {
    const g = parseWith(def.data, {});
    const res = infer(g, { profile: def.profile || 'rdfs', rules: def.rules });
    const P = g.prefixes;
    const only = def.only ? new Set(def.only.map((q) => { const m = /^([^:]*):(.*)$/.exec(q); return P[m[1]] + m[2]; })) : null;
    const target = new R.Graph();
    // Triples about unnamed class expressions or temporary witnesses cannot be written by the learner; leave them out.
    const named = (x) => x.t !== 'bnode' && !(R.isTemp && R.isTemp(x));
    for (const t of res.inferred) if ((!only || only.has(t.p.v)) && named(t.s) && named(t.o)) target.add(t.s, t.p, t.o);
    target.prefixes = P;
    return { target, res, P };
  }
  function gradePredict(def, text) {
    const { target, res, P } = predictTarget(def);
    let mine;
    try { mine = parseWith(text, P); } catch (e) { return { ok: false, why: 'Turtle 해석 오류: ' + R.errorText(text, e), target, P }; }
    const alreadyAsserted = mine.triples.filter((t) => res.asserted.has(tripleKey(t)));
    if (alreadyAsserted.length) return { ok: false, why: `${tstr(alreadyAsserted[0], P)} 는 데이터에 이미 주장된 트리플입니다. 추론으로 <em>새로</em> 생기는 트리플만 적으세요.`, html: true, target, P };
    const c = R.compareGraphs(mine, target, P);
    return { ok: c.ok, why: c.why, target, P, res };
  }
  function InferPredict(def, { mode = 'check', onSolved, id } = {}) {
    const root = h('div');
    root.append(h('div', { class: 'q-text', html: def.q }));
    root.append(dataBox(def.data, '데이터와 스키마'));
    const saved = mode === 'check' ? loadCode(id) : null;
    const { P } = predictTarget(def);
    const ed = R.TurtleEditor({ text: saved ?? def.starter ?? '', views: ['table'], prefixes: P, note: '추론으로 <b>새로 생길</b> 트리플을 Turtle로 적으세요. 위 데이터의 접두사는 미리 선언되어 있습니다. 이미 주장된 트리플은 적지 않습니다.' });
    root.append(ed.el);
    ed.el.addEventListener('edit', () => { if (mode === 'check') saveCode(id, ed.text); root.dispatchEvent(new Event('answer')); });
    const fb = feedbackBox();
    const answerHtml = () => {
      const { target, res } = predictTarget(def);
      return `<div class="small" style="margin-top:6px">추론기가 새로 만든 트리플 ${target.size}개:</div><pre><code>${esc(target.triples.map((t) => tstr(t, P) + ' .').join('\n') || '(없음)')}</code></pre>` +
        (res.literalRange ? '<div class="small">리터럴 값에 대한 range 결론은 리터럴이 주어가 될 수 없어 트리플로 적지 않습니다.</div>' : '');
    };
    const actions = h('div', { class: 'q-actions' });
    let fails = 0;
    if (mode === 'check') {
      const btn = h('button', { class: 'primary', type: 'button' }, '예측 채점하기');
      const showBtn = h('button', { type: 'button', style: 'display:none', onclick: () => fb.set(false, '추론 결과', answerHtml()) }, '추론 결과 보기');
      btn.addEventListener('click', () => {
        ed.render();
        const g = gradePredict(def, ed.text);
        if (g.ok) { fb.set(true, '정확히 예측했습니다.', (def.explain || '') + answerHtml()); onSolved && onSolved(); }
        else { fails++; fb.set(false, '추론 결과와 다릅니다.', (g.html ? g.why : esc(g.why)) + (def.hint ? `<div style="margin-top:6px"><b>힌트</b> ${def.hint}</div>` : '')); if (fails >= 2) showBtn.style.display = ''; }
      });
      actions.append(btn, showBtn);
    }
    root.append(actions, fb);
    return {
      el: root,
      answered: () => !!ed.text.trim() && ed.text.trim() !== (def.starter || '').trim(),
      score: () => (gradePredict(def, ed.text).ok ? 1 : 0),
      lockAndReveal() {
        ed.setReadOnly(true);
        const g = gradePredict(def, ed.text);
        fb.set(g.ok, g.ok ? '정답' : '오답', (g.ok ? '' : (g.html ? g.why : esc(g.why)) + '<br>') + (def.explain || '') + answerHtml());
        return g.ok ? 1 : 0;
      },
      solvedRestore() {
        fb.set(true, '이미 해결한 과제입니다.', (def.explain || '') + answerHtml());
        actions.innerHTML = '';
        actions.append(h('button', { type: 'button', onclick: () => root.dispatchEvent(new Event('reset')) }, '다시 풀기'));
      },
    };
  }

  window.COURSE_QUESTION_TYPES = Object.assign(window.COURSE_QUESTION_TYPES || {}, {
    'infer-tests': InferTests,
    'infer-predict': InferPredict,
  });

  Object.assign(window.Rdf, { infer, whyTree, RULES, RULE, PROFILES, PROFILE_LABEL, InferencePlayground, inferredTable, runInferTests, gradePredict, predictTarget, parseWith,
    conflictView, conflictText, whyView, premiseView, tstr });
})();
