/* Mini OWL reasoner for learning — adds OWL class-expression rules to assets/infer.js. Requires sparql.js and infer.js.
 *
 * Rules (profile 'owl'; most are named after the OWL 2 RL rule they follow):
 *   ABox:  svf (cls-svf1/2), avf (cls-avf), hv1/hv2 (cls-hv1/2), int1 + int-sub (cls-int1, scm-int), uni-sub (scm-uni),
 *          oo (cls-oo), maxc (cls-maxc1/2, cls-maxqc1-4 + "n+1 known-different values" generalisation),
 *          minc ("n known-different values ⇒ member of a min-n restriction", not in RL), chain (prp-spo2), key (prp-key)
 *   Contradictions (reported as conflicts with their premises): dw (cax-dw), adc (cax-adc), com (cls-com),
 *          nothing (cls-nothing2), diff (eq-diff1/2/3), maxc (too many known-different values)
 *   Class level: probe — for every named class C, put a temporary individual in C (plus temporary values for its
 *          someValuesFrom / min-cardinality restrictions) and run the rules. A contradiction ⇒ C rdfs:subClassOf owl:Nothing
 *          (unsatisfiable); any other named class D the individual lands in ⇒ C rdfs:subClassOf D (classification).
 * Simplifications (stated in the course text): no reasoning by cases (unionOf only gives subClassOf from its members),
 *   no complementOf membership (OWA: absence never proves "not"), datatypes are matched by datatype IRI only.
 *
 * Public API (added to window.Rdf): Rdf.classExpr(graph, term, prefixes), Rdf.isStructural(graph, triple),
 *   Rdf.classReport(result, prefixes), Rdf.owlSummary(result), Rdf.OWL_RULES.
 * Use with Rdf.infer(g, { profile: 'owl' }) or Rdf.InferencePlayground({ profile: 'owl', … }).
 */
(function () {
  'use strict';
  const R = window.Rdf;
  if (!R || !R.infer) throw new Error('owl.js needs sparql.js and infer.js to be loaded first');
  const { RDF, RDFS, OWL, XSD, IRI, tkey, tripleKey, fmt } = R;
  const TYPE = IRI(RDF + 'type'), SC = IRI(RDFS + 'subClassOf'), SAME = IRI(OWL + 'sameAs'), DIFF = IRI(OWL + 'differentFrom');
  const FIRST = IRI(RDF + 'first'), REST = IRI(RDF + 'rest'), NIL = RDF + 'nil';
  const O = (n) => IRI(OWL + n);
  const ON = O('onProperty'), SVF = O('someValuesFrom'), AVF = O('allValuesFrom'), HV = O('hasValue');
  const INT = O('intersectionOf'), UNI = O('unionOf'), COM = O('complementOf'), ONEOF = O('oneOf');
  const DW = O('disjointWith'), MEMBERS = O('members'), DMEMBERS = O('distinctMembers');
  const THING = O('Thing'), NOTHING = O('Nothing'), ONCLASS = O('onClass');
  const CARD = { max: [O('maxCardinality'), O('maxQualifiedCardinality')], min: [O('minCardinality'), O('minQualifiedCardinality')], exact: [O('cardinality'), O('qualifiedCardinality')] };
  const CHAIN = O('propertyChainAxiom'), KEY = O('hasKey');
  const PROBE = 'urn:x-probe:';
  const eq = (a, b) => tkey(a) === tkey(b);
  const isProbe = (x) => x && x.t === 'iri' && x.v.startsWith(PROBE);
  const num = (lit) => (lit && lit.t === 'lit' && /^\d+$/.test(lit.v) ? parseInt(lit.v, 10) : null);
  const isDatatype = (c) => c.t === 'iri' && (c.v.startsWith(XSD) || c.v === RDFS + 'Literal' || c.v === RDF + 'langString');
  const dtMatch = (y, c) => y.t === 'lit' && (c.v === RDFS + 'Literal' || y.dt === c.v ||
    (c.v === XSD + 'integer' && /integer|int|long|short|byte/i.test(y.dt)) || (c.v === XSD + 'string' && y.dt === RDF + 'langString'));

  function list(m, head, seen = new Set()) {
    const out = [], prem = [];
    let cur = head;
    while (cur && !(cur.t === 'iri' && cur.v === NIL)) {
      if (seen.has(tkey(cur))) break;
      seen.add(tkey(cur));
      const f = m(cur, FIRST, null)[0], r = m(cur, REST, null)[0];
      if (!f || !r) break;
      out.push(f.o); prem.push(f, r);
      cur = r.o;
    }
    return { items: out, prem };
  }
  // y is a value of class c (owl:Thing matches anything; a datatype matches literals of that type)
  function memberTriple(m, y, c) {
    if (c.t === 'iri' && c.v === OWL + 'Thing') return { ok: true, prem: [] };
    if (y.t === 'lit') return { ok: isDatatype(c) && dtMatch(y, c), prem: [] };
    const t = m(y, TYPE, c)[0];
    return t ? { ok: true, prem: [t] } : { ok: false };
  }
  // Are a and b known to be different individuals? (Nonunique naming: different names are NOT enough.)
  function different(m, a, b) {
    if (eq(a, b)) return null;
    if (m(a, SAME, b).length) return null;
    if (a.t === 'lit' && b.t === 'lit') return [];
    if (a.t === 'lit' || b.t === 'lit') return null;
    const d = m(a, DIFF, b)[0] || m(b, DIFF, a)[0];
    if (d) return [d];
    // members of disjoint classes (or of a class and its complement) are different
    for (const ta of m(a, TYPE, null)) for (const tb of m(b, TYPE, null)) {
      const dj = disjointAxiom(m, ta.o, tb.o);
      if (dj) return [ta, tb, ...dj];
    }
    for (const k of [MEMBERS, DMEMBERS]) {
      for (const t of m(null, k, null)) {
        if (!m(t.s, TYPE, O('AllDifferent')).length) continue;
        const L = list(m, t.o);
        if (L.items.some((x) => eq(x, a)) && L.items.some((x) => eq(x, b))) return [t, m(t.s, TYPE, O('AllDifferent'))[0], ...L.prem];
      }
    }
    return null;
  }
  function disjointAxiom(m, A, B) {
    if (A.t === 'lit' || B.t === 'lit') return null;
    const d = m(A, DW, B)[0] || m(B, DW, A)[0] || m(A, COM, B)[0] || m(B, COM, A)[0];
    if (d) return [d];
    for (const t of m(null, MEMBERS, null)) {
      const ty = m(t.s, TYPE, O('AllDisjointClasses'))[0];
      if (!ty) continue;
      const L = list(m, t.o);
      if (!eq(A, B) && L.items.some((x) => eq(x, A)) && L.items.some((x) => eq(x, B))) return [ty, t, ...L.prem];
    }
    return null;
  }
  // largest set of pairwise-different values (greedy; good enough for small teaching data)
  function distinctSet(m, values) {
    const chosen = [], prem = [];
    for (const v of values) {
      const ps = [];
      let ok = true;
      for (const c of chosen) { const d = different(m, v.y, c.y); if (!d) { ok = false; break; } ps.push(...d); }
      if (ok) { chosen.push(v); prem.push(...ps); }
    }
    return { chosen, prem };
  }
  // restriction r: { r, p, prem, kind, n, cls }
  function restrictions(m) {
    const out = [];
    for (const on of m(null, ON, null)) {
      const r = on.s, p = on.o;
      const base = { r, p, on };
      for (const t of m(r, SVF, null)) out.push({ ...base, kind: 'some', cls: t.o, def: t });
      for (const t of m(r, AVF, null)) out.push({ ...base, kind: 'only', cls: t.o, def: t });
      for (const t of m(r, HV, null)) out.push({ ...base, kind: 'value', v: t.o, def: t });
      for (const [kind, preds] of Object.entries(CARD)) {
        for (const pr of preds) for (const t of m(r, pr, null)) {
          const n = num(t.o);
          if (n == null) continue;
          const oc = m(r, ONCLASS, null)[0];
          out.push({ ...base, kind, n, cls: oc ? oc.o : THING, def: t, oc });
        }
      }
    }
    return out;
  }
  const valuesOf = (m, x, p, cls) => {
    const out = [];
    for (const t of m(x, p, null)) { const mt = memberTriple(m, t.o, cls); if (mt.ok) out.push({ y: t.o, prem: [t, ...mt.prem] }); }
    return out;
  };
  const defPrem = (r) => [r.on, r.def, ...(r.oc ? [r.oc] : [])];
  // Known upper bounds on the number of ?p values of ?x: { x, p, k, prem, via: 'max'|'oneOf', r }
  function upperBounds(m, R0) {
    const out = [];
    for (const r of R0) {
      if ((r.kind === 'max' || r.kind === 'exact') && eq(r.cls, THING)) for (const a of m(null, TYPE, r.r)) out.push({ x: a.s, p: r.p, k: r.n, prem: [...defPrem(r), a], via: 'max', r: r.r });
      if (r.kind === 'only') {
        const oo = m(r.cls, ONEOF, null)[0];
        if (!oo) continue;
        const L = list(m, oo.o);
        for (const a of m(null, TYPE, r.r)) out.push({ x: a.s, p: r.p, k: L.items.length, prem: [...defPrem(r), a, oo, ...L.prem], via: 'oneOf', r: r.r });
      }
    }
    return out;
  }

  /* ================================================================ */
  /* Rules                                                             */
  /* ================================================================ */
  const RULES = [
    { id: 'svf', profile: 'owl', label: 'someValuesFrom: 값 하나로 소속 결정',
      text: 'IF ?r owl:onProperty ?p ; owl:someValuesFrom ?C . ?x ?p ?y . ?y a ?C\nTHEN ?x a ?r',
      fire(m, emit) {
        for (const r of restrictions(m)) if (r.kind === 'some') for (const t of m(null, r.p, null)) {
          const mt = memberTriple(m, t.o, r.cls);
          if (mt.ok) emit(t.s, TYPE, r.r, [...defPrem(r), t, ...mt.prem]);
        }
      } },
    { id: 'avf', profile: 'owl', label: 'allValuesFrom: 값들의 타입 결정',
      text: 'IF ?r owl:onProperty ?p ; owl:allValuesFrom ?C . ?x a ?r . ?x ?p ?y\nTHEN ?y a ?C',
      fire(m, emit) {
        for (const r of restrictions(m)) if (r.kind === 'only' && !isDatatype(r.cls)) for (const a of m(null, TYPE, r.r)) for (const t of m(a.s, r.p, null)) emit(t.o, TYPE, r.cls, [...defPrem(r), a, t]);
      } },
    { id: 'hv1', profile: 'owl', label: 'hasValue: 소속이면 그 값을 가짐',
      text: 'IF ?r owl:onProperty ?p ; owl:hasValue ?v . ?x a ?r\nTHEN ?x ?p ?v',
      fire(m, emit) { for (const r of restrictions(m)) if (r.kind === 'value' && r.p.t === 'iri') for (const a of m(null, TYPE, r.r)) emit(a.s, r.p, r.v, [...defPrem(r), a]); } },
    { id: 'hv2', profile: 'owl', label: 'hasValue: 그 값을 가지면 소속',
      text: 'IF ?r owl:onProperty ?p ; owl:hasValue ?v . ?x ?p ?v\nTHEN ?x a ?r',
      fire(m, emit) { for (const r of restrictions(m)) if (r.kind === 'value') for (const t of m(null, r.p, r.v)) emit(t.s, TYPE, r.r, [...defPrem(r), t]); } },
    { id: 'int1', profile: 'owl', label: 'intersectionOf: 모두에 속하면 교집합에 속함',
      text: 'IF ?c owl:intersectionOf (?C1 … ?Cn) . ?x a ?C1 , … , ?Cn\nTHEN ?x a ?c',
      fire(m, emit) {
        for (const d of m(null, INT, null)) {
          const L = list(m, d.o);
          if (!L.items.length) continue;
          const [first, ...rest] = L.items;
          for (const a of m(null, TYPE, first)) {
            const prem = [d, ...L.prem, a];
            if (rest.every((c) => { const mt = memberTriple(m, a.s, c); if (mt.ok) prem.push(...mt.prem); return mt.ok; })) emit(a.s, TYPE, d.s, prem);
          }
        }
      } },
    { id: 'int-sub', profile: 'owl', label: 'intersectionOf: 교집합은 각 클래스의 하위 클래스',
      text: 'IF ?c owl:intersectionOf (… ?Ci …)\nTHEN ?c rdfs:subClassOf ?Ci',
      fire(m, emit) { for (const d of m(null, INT, null)) { const L = list(m, d.o); for (const c of L.items) if (!eq(c, d.s)) emit(d.s, SC, c, [d, ...L.prem]); } } },
    { id: 'uni-sub', profile: 'owl', label: 'unionOf: 각 클래스는 합집합의 하위 클래스',
      text: 'IF ?c owl:unionOf (… ?Ci …)\nTHEN ?Ci rdfs:subClassOf ?c',
      fire(m, emit) { for (const d of m(null, UNI, null)) { const L = list(m, d.o); for (const c of L.items) if (!eq(c, d.s)) emit(c, SC, d.s, [d, ...L.prem]); } } },
    { id: 'oo', profile: 'owl', label: 'oneOf: 나열된 것은 그 클래스의 원소',
      text: 'IF ?c owl:oneOf (… ?x …)\nTHEN ?x a ?c',
      fire(m, emit) { for (const d of m(null, ONEOF, null)) { const L = list(m, d.o); for (const x of L.items) if (x.t !== 'lit') emit(x, TYPE, d.s, [d, ...L.prem]); } } },
    { id: 'maxc', profile: 'owl', label: 'maxCardinality: 값이 넘치면 같거나 모순',
      text: 'IF ?r owl:onProperty ?p ; owl:maxCardinality ?n . ?x a ?r\n   ?x ?p ?y1 , ?y2   (n = 1)          THEN ?y1 owl:sameAs ?y2\n   서로 다르다고 알려진 값이 n개보다 많음 THEN 모순',
      fire(m, emit, conflict) {
        for (const r of restrictions(m)) {
          if (r.kind !== 'max' && r.kind !== 'exact') continue;
          for (const a of m(null, TYPE, r.r)) {
            const vals = valuesOf(m, a.s, r.p, r.cls);
            if (vals.length <= r.n) continue;
            if (r.n === 0) {
              conflict({ kind: 'maxc', key: 'maxc0' + tkey(a.s) + tkey(r.r), premises: [...defPrem(r), a, ...vals[0].prem],
                text: (f) => `${f(a.s)}는 ${f(r.r)}에 속하므로 ${f(r.p)} 값을 가질 수 없는데(최대 0개), 값 ${f(vals[0].y)}가 있습니다.` });
              continue;
            }
            const D = distinctSet(m, vals);
            if (D.chosen.length > r.n) {
              conflict({ kind: 'maxc', key: 'maxc' + tkey(a.s) + tkey(r.r), premises: [...defPrem(r), a, ...D.chosen.flatMap((v) => v.prem), ...D.prem],
                text: (f) => `${f(a.s)}는 ${f(r.r)}에 속해 ${f(r.p)} 값을 최대 ${r.n}개만 가질 수 있는데, <b>서로 다르다고 알려진</b> 값이 ${D.chosen.length}개(${D.chosen.map((v) => f(v.y)).join(', ')}) 있습니다.` });
            } else if (r.n === 1) {
              for (let i = 0; i < vals.length; i++) for (let j = i + 1; j < vals.length; j++) {
                const u = vals[i], v = vals[j];
                if (u.y.t === 'lit' || v.y.t === 'lit') continue;
                emit(u.y, SAME, v.y, [...defPrem(r), a, ...u.prem, ...v.prem]);
              }
            }
          }
        }
      } },
    { id: 'minc', profile: 'owl', label: 'minCardinality: 서로 다른 값이 n개면 소속',
      text: 'IF ?r owl:onProperty ?p ; owl:minCardinality ?n . ?x ?p 서로 다르다고 알려진 값 n개\nTHEN ?x a ?r',
      fire(m, emit) {
        for (const r of restrictions(m)) {
          if (r.kind !== 'min') continue;
          const subjects = new Map();
          for (const t of m(null, r.p, null)) subjects.set(tkey(t.s), t.s);
          for (const x of subjects.values()) {
            if (r.n === 0) { emit(x, TYPE, r.r, defPrem(r)); continue; }
            const D = distinctSet(m, valuesOf(m, x, r.p, r.cls));
            if (D.chosen.length >= r.n) emit(x, TYPE, r.r, [...defPrem(r), ...D.chosen.slice(0, r.n).flatMap((v) => v.prem), ...D.prem]);
          }
        }
      } },
    { id: 'card-sub', profile: 'owl', label: '카디널리티 산수: 제한 사이의 포함 관계',
      text: 'IF ?a = (?p exactly|min n [C]) . ?b = (?p min m [D]) . m ≤ n , C ⊑ D\nTHEN ?a rdfs:subClassOf ?b   (max도 같은 방식: n ≤ m 이면 (max n) ⊑ (max m))\n?a = (?p some C) , m = 1 이어도 같음',
      fire(m, emit) {
        const rs = restrictions(m);
        const within = (c, d) => eq(c, d) || eq(d, THING) || m(c, SC, d).length > 0;
        const lower = (r) => (r.kind === 'exact' || r.kind === 'min' ? r.n : r.kind === 'some' && r.cls.t === 'iri' ? 1 : null);
        const upper = (r) => (r.kind === 'exact' || r.kind === 'max' ? r.n : null);
        for (const a of rs) for (const b of rs) {
          if (eq(a.r, b.r) || !eq(a.p, b.p)) continue;
          const lo = lower(a), up = upper(a);
          const prem = [...defPrem(a), ...defPrem(b)];
          if (b.kind === 'min' && lo != null && b.n <= lo && within(a.cls, b.cls)) {
            const sc = eq(a.cls, b.cls) || eq(b.cls, THING) ? [] : m(a.cls, SC, b.cls).slice(0, 1);
            emit(a.r, SC, b.r, [...prem, ...sc]);
          }
          if (b.kind === 'max' && up != null && up <= b.n && eq(a.cls, b.cls)) emit(a.r, SC, b.r, prem);
        }
      } },
    { id: 'oo-elim', profile: 'owl', label: 'oneOf: 나머지를 지우면 남는 하나',
      text: 'IF ?c owl:oneOf (?a1 … ?an) . ?x a ?c . ?x owl:differentFrom 하나만 빼고 모두\nTHEN ?x owl:sameAs (남은 하나)   — 모두와 다르면 모순',
      fire(m, emit, conflict) {
        for (const d of m(null, ONEOF, null)) {
          const L = list(m, d.o);
          for (const a of m(null, TYPE, d.s)) {
            if (L.items.some((y) => eq(y, a.s)) || a.s.t === 'lit') continue;
            const left = [], prem = [d, ...L.prem, a];
            for (const y of L.items) { const df = different(m, a.s, y); if (df) prem.push(...df); else left.push(y); }
            if (left.length === 1) emit(a.s, SAME, left[0], prem);
            else if (!left.length && L.items.length) conflict({ kind: 'oo', key: 'oo' + tkey(a.s) + tkey(d.s), premises: prem,
              text: (f) => `${f(a.s)}는 ${f(d.s)}에 속하는데, ${f(d.s)}의 원소로 나열된 것 모두와 다르다고 알려져 있습니다. 나열된 것 말고는 원소가 없으므로 모순입니다.` });
          }
        }
      } },
    { id: 'max-bound', profile: 'owl', label: '값의 개수 상한으로 소속 결정',
      text: 'IF ?x의 ?p 값이 많아야 k개임이 알려짐 (maxCardinality k, 또는 allValuesFrom 원소 k개짜리 oneOf)\n   ?r owl:onProperty ?p ; owl:maxCardinality ?n (k ≤ n)\nTHEN ?x a ?r',
      fire(m, emit) {
        const R0 = restrictions(m);
        const maxR = R0.filter((r) => r.kind === 'max' && eq(r.cls, THING));
        if (!maxR.length) return;
        for (const b of upperBounds(m, R0)) for (const r of maxR) if (eq(r.p, b.p) && b.k <= r.n && !eq(r.r, b.r)) emit(b.x, TYPE, r.r, [...defPrem(r), ...b.prem]);
      } },
    { id: 'avf-closed', profile: 'owl', label: '닫힌 세계에서 allValuesFrom 소속',
      text: 'IF ?x의 ?p 값이 많아야 k개 (cardinality로 닫힘) . 서로 다른 값 k개가 모두 ?C에 속함\n   ?r owl:onProperty ?p ; owl:allValuesFrom ?C\nTHEN ?x a ?r   (k = 0이면 값이 없으므로 저절로 성립)',
      fire(m, emit) {
        const R0 = restrictions(m);
        const avfR = R0.filter((r) => r.kind === 'only');
        if (!avfR.length) return;
        for (const b of upperBounds(m, R0)) {
          if (b.via !== 'max') continue;
          for (const r of avfR) {
            if (!eq(r.p, b.p)) continue;
            const vals = m(b.x, r.p, null);
            if (vals.length > b.k) continue;
            const inC = vals.map((t) => ({ y: t.o, mt: memberTriple(m, t.o, r.cls), t }));
            if (inC.some((v) => !v.mt.ok)) continue;
            const D = distinctSet(m, inC.map((v) => ({ y: v.y, prem: [v.t, ...v.mt.prem] })));
            if (D.chosen.length < b.k) continue;
            emit(b.x, TYPE, r.r, [...defPrem(r), ...b.prem, ...D.chosen.flatMap((v) => v.prem), ...D.prem]);
          }
        }
      } },
    { id: 'fill', profile: 'owl', label: '개수가 꽉 차면 값이 정해짐',
      text: 'IF ?x a (?p min n ?C) . ?x의 ?p 값은 모두 oneOf로 닫힌 클래스 ?K (서로 다른 원소 n개)에 속함\nTHEN ?x ?p (?K의 원소 각각)   — 원소가 n개보다 적으면 모순',
      fire(m, emit, conflict) {
        const R0 = restrictions(m);
        for (const r of R0) {
          if ((r.kind !== 'min' && r.kind !== 'exact') || r.n < 1) continue;
          for (const a of m(null, TYPE, r.r)) {
            if (isProbe(a.s)) continue;
            // closed classes the values must come from
            const closed = [];
            const oo = m(r.cls, ONEOF, null)[0];
            if (oo) closed.push({ prem: [oo], L: list(m, oo.o) });
            for (const o of R0) if (o.kind === 'only' && eq(o.p, r.p) && eq(r.cls, THING)) {
              const mem = m(a.s, TYPE, o.r)[0], oo2 = m(o.cls, ONEOF, null)[0];
              if (mem && oo2) closed.push({ prem: [...defPrem(o), mem, oo2], L: list(m, oo2.o) });
            }
            for (const c of closed) {
              const items = c.L.items, prem = [...defPrem(r), a, ...c.prem, ...c.L.prem];
              if (items.length < r.n) {
                conflict({ kind: 'fill', key: 'fill' + tkey(a.s) + tkey(r.r), premises: prem,
                  text: (f) => `${f(a.s)}는 ${f(r.p)} 값이 적어도 ${r.n}개 있어야 하는데, 가능한 값은 ${items.map(f).join(', ')}뿐입니다.` });
                continue;
              }
              if (items.length !== r.n) continue;
              let ok = true;
              for (let i = 0; i < items.length && ok; i++) for (let j = i + 1; j < items.length; j++) { const df = different(m, items[i], items[j]); if (!df) { ok = false; break; } prem.push(...df); }
              if (ok) for (const y of items) emit(a.s, r.p, y, prem);
            }
          }
        }
      } },
    { id: 'chain', profile: 'owl', label: 'propertyChainAxiom: 속성 이어 붙이기',
      text: 'IF ?p owl:propertyChainAxiom (?p1 ?p2) . ?x ?p1 ?y . ?y ?p2 ?z\nTHEN ?x ?p ?z',
      fire(m, emit) {
        for (const d of m(null, CHAIN, null)) {
          const L = list(m, d.o);
          if (L.items.length < 2 || d.s.t !== 'iri') continue;
          let paths = m(null, L.items[0], null).map((t) => ({ s: t.s, o: t.o, prem: [t] }));
          for (const q of L.items.slice(1)) paths = paths.flatMap((pa) => m(pa.o, q, null).map((t) => ({ s: pa.s, o: t.o, prem: [...pa.prem, t] })));
          for (const pa of paths) emit(pa.s, d.s, pa.o, [d, ...L.prem, ...pa.prem]);
        }
      } },
    { id: 'key', profile: 'owl', label: 'hasKey: 키 값이 모두 같으면 같은 개체',
      text: 'IF ?C owl:hasKey (?k1 … ?kn) . ?x, ?y a ?C . ?x와 ?y의 ?k1 … ?kn 값이 모두 같음\nTHEN ?x owl:sameAs ?y',
      fire(m, emit) {
        for (const d of m(null, KEY, null)) {
          const L = list(m, d.o);
          if (!L.items.length) continue;
          const members = m(null, TYPE, d.s).filter((t) => t.s.t === 'iri');
          for (let i = 0; i < members.length; i++) for (let j = i + 1; j < members.length; j++) {
            const a = members[i], b = members[j], prem = [d, ...L.prem, a, b];
            const ok = L.items.every((k) => {
              const va = m(a.s, k, null);
              const hit = va.map((t) => [t, m(b.s, k, t.o)[0]]).find((x) => x[1]);
              if (hit) prem.push(hit[0], hit[1]);
              return !!hit;
            });
            if (ok) emit(a.s, SAME, b.s, prem);
          }
        }
      } },
    /* ---------------- contradictions ---------------- */
    { id: 'dw', profile: 'owl', label: 'disjointWith: 겹칠 수 없는 클래스',
      text: 'IF ?A owl:disjointWith ?B . ?x a ?A , ?B\nTHEN 모순',
      fire(m, emit, conflict) {
        const pairs = m(null, DW, null).map((d) => ({ A: d.s, B: d.o, prem: [d] }));
        for (const k of [MEMBERS]) for (const t of m(null, k, null)) {
          const ty = m(t.s, TYPE, O('AllDisjointClasses'))[0];
          if (!ty) continue;
          const L = list(m, t.o);
          for (let i = 0; i < L.items.length; i++) for (let j = i + 1; j < L.items.length; j++) pairs.push({ A: L.items[i], B: L.items[j], prem: [ty, t, ...L.prem] });
        }
        for (const { A, B, prem } of pairs) for (const a of m(null, TYPE, A)) {
          const b = m(a.s, TYPE, B)[0];
          if (b) conflict({ kind: 'dw', key: 'dw' + tkey(a.s) + [tkey(A), tkey(B)].sort().join(), premises: [...prem, a, b],
            text: (f) => `${f(a.s)}가 서로소(disjoint)인 두 클래스 ${f(A)}와 ${f(B)}에 동시에 속합니다.` });
        }
      } },
    { id: 'com', profile: 'owl', label: 'complementOf: 클래스와 그 여집합',
      text: 'IF ?c owl:complementOf ?A . ?x a ?c , ?A\nTHEN 모순',
      fire(m, emit, conflict) {
        for (const d of m(null, COM, null)) for (const a of m(null, TYPE, d.s)) {
          const b = m(a.s, TYPE, d.o)[0];
          if (b) conflict({ kind: 'com', key: 'com' + tkey(a.s) + tkey(d.s), premises: [d, a, b],
            text: (f) => `${f(a.s)}가 ${f(d.o)}에도 속하고 그 여집합 ${f(d.s)}에도 속합니다.` });
        }
      } },
    { id: 'nothing', profile: 'owl', label: 'owl:Nothing에는 원소가 없음',
      text: 'IF ?x a owl:Nothing\nTHEN 모순',
      fire(m, emit, conflict) {
        for (const a of m(null, TYPE, NOTHING)) conflict({ kind: 'nothing', key: 'nothing' + tkey(a.s), premises: [a],
          text: (f) => `${f(a.s)}가 원소를 가질 수 없는 클래스 <code>owl:Nothing</code>에 속합니다. 어떤 클래스가 만족 불가능한데 그 클래스에 개체가 있다는 뜻입니다.` });
      } },
    { id: 'diff', profile: 'owl', label: 'sameAs와 differentFrom의 충돌',
      text: 'IF ?x owl:sameAs ?y . ?x owl:differentFrom ?y (또는 AllDifferent)\nTHEN 모순',
      fire(m, emit, conflict) {
        for (const s of m(null, SAME, null)) {
          if (tkey(s.s) > tkey(s.o)) continue;
          const d = different(m, s.s, s.o);
          if (d && d.length) conflict({ kind: 'diff', key: 'diff' + tkey(s.s) + tkey(s.o), premises: [s, ...d],
            text: (f) => `${f(s.s)}와 ${f(s.o)}가 같다고(<code>owl:sameAs</code>) 추론되었는데, 둘은 서로 다르다고 선언되어 있습니다.` });
        }
      } },
    /* ---------------- whole-model checks ---------------- */
    { id: 'exist', profile: 'owl', label: '반드시 있는 값으로 따져 보기',
      text: '?x a (?p some ?C) 이면 ?x에게는 ?C에 속하는 ?p 값이 (이름은 몰라도) 반드시 있다.\n그 값을 임시로 만들어 규칙을 다시 돌린다 → 모순이나 개수 결론을 찾는다',
      post: existenceCheck },
    { id: 'probe', profile: 'owl', label: '임시 개체로 클래스 검사',
      text: '각 이름 있는 클래스 C에 임시 개체를 하나 넣고 규칙을 돌린다.\n모순 → C rdfs:subClassOf owl:Nothing (만족 불가능)\n임시 개체가 D에도 속함 → C rdfs:subClassOf D',
      post: probeClasses },
  ];

  /* ================================================================ */
  /* Probing classes                                                   */
  /* ================================================================ */
  const BUILTIN = [RDF, RDFS, OWL, XSD];
  function namedClasses(g) {
    const m = (s, p, o) => g.find(s, p, o).map((i) => g.triples[i]);
    const seen = new Map();
    const add = (c) => { if (c && c.t === 'iri' && !BUILTIN.some((ns) => c.v.startsWith(ns)) && !c.v.startsWith(PROBE)) seen.set(tkey(c), c); };
    for (const t of m(null, SC, null)) { add(t.s); add(t.o); }
    for (const p of [O('equivalentClass'), DW, INT, UNI, COM, ONEOF, KEY]) for (const t of m(null, p, null)) { add(t.s); if (t.o.t === 'iri') add(t.o); }
    for (const t of m(null, TYPE, O('Class'))) add(t.s);
    for (const p of [SVF, AVF, ONCLASS, IRI(RDFS + 'domain'), IRI(RDFS + 'range')]) for (const t of m(null, p, null)) add(t.o);
    for (const p of [INT, UNI]) for (const t of m(null, p, null)) list(m, t.o).items.forEach(add);
    for (const t of m(null, MEMBERS, null)) if (m(t.s, TYPE, O('AllDisjointClasses')).length) list(m, t.o).items.forEach(add);
    return [...seen.values()];
  }

  // Temporary values for someValuesFrom / min-cardinality memberships (used only inside probe / existence runs).
  const TEMP = new Map(); // iri → { parent, p, cls } or { probeOf }
  const tempDepth = (x) => (isProbe(x) ? x.v.slice(PROBE.length).split('/').length : 0);
  const SKOLEM = { id: 'skolem', profile: 'owl-internal', label: '임시 값 만들기', text: '?x a (?p some ?C) 이면 이름 없는 임시 값 ?y를 만들어 ?x ?p ?y . ?y a ?C',
    fire(m, emit) {
      for (const r of restrictions(m)) {
        let n = 0;
        if (r.kind === 'some') n = 1;
        else if ((r.kind === 'min' || r.kind === 'exact') && r.n > 0) n = Math.min(r.n, 4);
        if (!n) continue;
        for (const a of m(null, TYPE, r.r)) {
          if (a.s.t === 'lit' || tempDepth(a.s) > 3) continue;
          if (r.cls && isDatatype(r.cls)) continue;
          if (valuesOf(m, a.s, r.p, r.cls).length >= n) continue;
          const base = isProbe(a.s) ? a.s.v : PROBE + 'v:' + (a.s.t === 'bnode' ? 'b' + a.s.v : a.s.v.replace(/^.*[#/]/, ''));
          const kids = [];
          for (let i = 0; i < n; i++) {
            const y = IRI(`${base}/${r.p.v.replace(/^.*[#/]/, '')}${r.cls.t === 'iri' ? '-' + r.cls.v.replace(/^.*[#/]/, '') : ''}${n > 1 ? i + 1 : ''}`);
            if (!TEMP.has(y.v)) TEMP.set(y.v, { parent: a.s, p: r.p, cls: r.cls, i: n > 1 ? i + 1 : 0 });
            kids.push(y);
            emit(a.s, r.p, y, [...defPrem(r), a]);
            if (!eq(r.cls, THING)) emit(y, TYPE, r.cls, [...defPrem(r), a]);
          }
          for (let i = 0; i < kids.length; i++) for (let j = i + 1; j < kids.length; j++) emit(kids[i], DIFF, kids[j], [...defPrem(r), a]);
        }
      }
    } };
  const RULE_IDS = RULES.map((r) => r.id);

  // Run the rules (plus temporary values) on a copy of the closure; map results back to triples of the main graph.
  function subRun(ctx, extra) {
    const g = ctx.graph;
    const pg = new R.Graph();
    for (const t of g.triples) pg.add(t.s, t.p, t.o);
    for (const t of extra) pg.add(t.s, t.p, t.o);
    pg.prefixes = g.prefixes;
    const rules = ctx.ids.filter((id) => !R.RULE[id] || !R.RULE[id].post).concat('skolem');
    const res = ctx.infer(pg, { rules, max: 3000 });
    const memo = new Map();
    // flat(key) → { keys: main-graph premise keys, temp: whether a temporary individual was needed }
    const flat = (k, seen = new Set()) => {
      if (memo.has(k)) return memo.get(k);
      if (seen.has(k)) return { keys: [], temp: false };
      seen.add(k);
      let out;
      if (g.keys.has(k)) out = { keys: [k], temp: false };
      else {
        const w = res.why.get(k);
        if (!w) out = { keys: [], temp: true };
        else {
          const parts = w.premises.map((p) => flat(p, seen));
          out = { keys: [...new Set(parts.flatMap((x) => x.keys))], temp: w.rule === 'skolem' || parts.some((x) => x.temp) };
        }
      }
      memo.set(k, out);
      return out;
    };
    const flatKeys = (keys) => { const parts = keys.map((k) => flat(k)); return { keys: [...new Set(parts.flatMap((x) => x.keys))], temp: parts.some((x) => x.temp) }; };
    return { res, flat, flatKeys };
  }
  const mentionsTemp = (t) => isProbe(t.s) || isProbe(t.o);

  // Existence check: give every someValuesFrom / min-cardinality membership a temporary value and look again.
  // Finds contradictions like "only JamesDean movies" + "some JudyGarland movie" and counting results like min 4.
  function existenceCheck(ctx) {
    const { graph: g, add, conflicts } = ctx;
    const has = restrictions((s, p, o) => g.find(s, p, o).map((i) => g.triples[i])).some((r) => r.kind === 'some' || ((r.kind === 'min' || r.kind === 'exact') && r.n > 0));
    if (!has) return 0;
    const main = new Set(conflicts.map((c) => c.key));
    const { res, flat, flatKeys } = subRun(ctx, []);
    let added = 0;
    for (const c of res.conflicts) {
      if (main.has(c.key)) continue;
      const F = flatKeys(c.premiseKeys);
      if (!F.temp) continue;
      ctx.conflict(Object.assign({}, c, { key: c.key, premiseKeys: F.keys, premises: undefined }));
    }
    for (const t of res.inferred) {
      if (mentionsTemp(t) || g.keys.has(t.key)) continue;
      const F = flat(t.key);
      if (!F.temp) continue; // the main rules can find it on their own
      if (add(t.s, t.p, t.o, F.keys)) added++;
    }
    return added;
  }

  function probeClasses(ctx) {
    const { graph: g, add, conflicts } = ctx;
    const mainConflicts = new Set(conflicts.map((c) => c.key));
    let added = 0;
    for (const C of namedClasses(g)) {
      if (g.has({ s: C, p: SC, o: NOTHING })) continue;
      const x = IRI(PROBE + 'c:' + C.v.replace(/^.*[#/]/, ''));
      TEMP.set(x.v, { probeOf: C });
      const { res, flat, flatKeys } = subRun(ctx, [{ s: x, p: TYPE, o: C }]);
      // only contradictions that need the temporary individual count (others are about the data itself)
      const fresh = res.conflicts.filter((c) => !mainConflicts.has(c.key)).map((c) => flatKeys(c.premiseKeys)).filter((F) => F.temp);
      if (fresh.length) {
        if (add(C, SC, NOTHING, fresh[0].keys)) added++;
        continue;
      }
      for (const t of res.graph.triples) {
        if (!eq(t.s, x) || !eq(t.p, TYPE) || t.o.t !== 'iri' || eq(t.o, C) || BUILTIN.some((ns) => t.o.v.startsWith(ns))) continue;
        if (g.has({ s: C, p: SC, o: t.o })) continue;
        if (add(C, SC, t.o, flat(tripleKey(t)).keys)) added++;
      }
    }
    return added;
  }

  R.RULES.push(...RULES, SKOLEM);
  for (const r of [...RULES, SKOLEM]) R.RULE[r.id] = r;
  R.PROFILES.owl = R.PROFILES.rdfsplus.concat(RULE_IDS);
  R.PROFILE_LABEL.owl = 'OWL';

  /* ================================================================ */
  /* Class expressions in Manchester-style shorthand                    */
  /* ================================================================ */
  const STRUCT = new Set([ON, SVF, AVF, HV, INT, UNI, COM, ONEOF, ONCLASS, FIRST, REST, ...Object.values(CARD).flat()].map((x) => x.v));
  function tempLabel(x, P, depth = 0) {
    const info = TEMP.get(x.v);
    if (!info) return '[임시 개체]';
    if (info.probeOf) return `[${fmt(info.probeOf, P)}의 임시 개체]`;
    const parent = isProbe(info.parent) && depth < 4 ? tempLabel(info.parent, P, depth + 1) : fmt(info.parent, P);
    return `[${parent}의 어떤 ${fmt(info.p, P)} 값${info.i ? ' #' + info.i : ''}]`;
  }
  const isTemp = (x) => isProbe(x);
  function classExpr(g, x, P, depth = 0) {
    if (!x) return '';
    if (isProbe(x)) return tempLabel(x, P);
    if (x.t !== 'bnode') return fmt(x, P);
    if (depth > 4) return '…';
    const m = (s, p, o) => g.find(s, p, o).map((i) => g.triples[i]);
    const one = (p) => { const t = m(x, p, null)[0]; return t ? t.o : null; };
    const sub = (y) => (y.t === 'bnode' ? classExpr(g, y, P, depth + 1) : fmt(y, P));
    const on = one(ON);
    if (on) {
      const p = fmt(on, P);
      let y;
      if ((y = one(SVF))) return `(${p} some ${sub(y)})`;
      if ((y = one(AVF))) return `(${p} only ${sub(y)})`;
      if ((y = one(HV))) return `(${p} value ${fmt(y, P)})`;
      const oc = one(ONCLASS);
      for (const [kind, preds] of Object.entries(CARD)) for (const pr of preds) {
        if ((y = one(pr))) return `(${p} ${kind === 'exact' ? 'exactly' : kind} ${y.v}${oc ? ' ' + sub(oc) : ''})`;
      }
      return `(${p} …)`;
    }
    let y;
    if (one(FIRST)) return '( ' + list(m, x).items.map(sub).join(' ') + ' )';
    if ((y = one(INT))) return '(' + list(m, y).items.map(sub).join(' and ') + ')';
    if ((y = one(UNI))) return '(' + list(m, y).items.map(sub).join(' or ') + ')';
    if ((y = one(COM))) return `(not ${sub(y)})`;
    if ((y = one(ONEOF))) return '{' + list(m, y).items.map((v) => fmt(v, P)).join(', ') + '}';
    return null;
  }
  const isClassBnode = (g, x) => x.t === 'bnode' && g.find(x, null, null).some((i) => STRUCT.has(g.triples[i].p.v));
  function isStructural(g, t) {
    if (t.s.t !== 'bnode') return false;
    if (STRUCT.has(t.p.v)) return true;
    if (t.p.v === RDF + 'type' && (t.o.v === OWL + 'Restriction' || t.o.v === OWL + 'Class') && isClassBnode(g, t.s)) return true;
    return false;
  }

  /* ================================================================ */
  /* Report UI                                                         */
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
  function owlSummary(res) {
    const unsat = res.inferred.filter((t) => t.p.v === RDFS + 'subClassOf' && t.o.v === OWL + 'Nothing' && t.s.t === 'iri' && !isTemp(t.s));
    const sub = res.inferred.filter((t) => t.p.v === RDFS + 'subClassOf' && t.s.t === 'iri' && t.o.t === 'iri' && t.o.v !== OWL + 'Nothing' && !BUILTIN.some((ns) => t.o.v.startsWith(ns)));
    const types = res.inferred.filter((t) => t.p.v === RDF + 'type' && t.s.t === 'iri' && t.o.t === 'iri' && !BUILTIN.some((ns) => t.o.v.startsWith(ns)));
    return { unsat, sub, types, consistent: res.conflicts.length === 0 };
  }
  // A compact "what did the reasoner find" panel: consistency, unsatisfiable classes, inferred class relationships.
  function classReport(res, P) {
    if (!res || !res.rules.includes('probe')) return null;
    const S = owlSummary(res);
    const box = h('div', { class: 'owl-report' });
    const why = (t) => {
      const holder = h('div', { style: 'display:none' });
      const b = h('button', { type: 'button', class: 'why-btn' }, '왜?');
      b.addEventListener('click', () => { const on = holder.style.display === 'none'; holder.style.display = on ? '' : 'none'; b.textContent = on ? '접기' : '왜?'; if (on && !holder.firstChild) holder.append(R.whyView(res, t.key, P)); });
      return [b, holder];
    };
    box.append(h('div', { class: 'owl-report-row' }, h('span', { class: 'tag ' + (S.consistent ? 'good' : 'bad') }, S.consistent ? '일관됨 (모순 없음)' : `모순 ${res.conflicts.length}건`),
      h('span', { class: 'tag ' + (S.unsat.length ? 'warn' : '') }, `만족 불가능한 클래스 ${S.unsat.length}개`),
      h('span', { class: 'tag accent' }, `새로 찾은 클래스 관계 ${S.sub.length}개`)));
    if (S.unsat.length) {
      const ul = h('ul', { class: 'owl-list' });
      S.unsat.forEach((t) => { const [b, holder] = why(t); ul.append(h('li', {}, h('code', {}, fmt(t.s, P)), ' 는 만족 불가능 (어떤 개체도 속할 수 없음) ', b, holder)); });
      box.append(h('div', { class: 'small', style: 'font-weight:700;margin-top:6px' }, '만족 불가능한 클래스'), ul);
    }
    if (S.sub.length) {
      const ul = h('ul', { class: 'owl-list' });
      S.sub.forEach((t) => { const [b, holder] = why(t); ul.append(h('li', {}, h('code', {}, `${fmt(t.s, P)} rdfs:subClassOf ${fmt(t.o, P)}`), ' ', b, holder)); });
      box.append(h('div', { class: 'small', style: 'font-weight:700;margin-top:6px' }, '추론된 클래스 관계 (이름 있는 클래스끼리)'), ul);
    }
    return box;
  }

  Object.assign(R, { classExpr, isStructural, isTemp, classReport, owlSummary, OWL_RULES: RULES, namedClasses });
})();
