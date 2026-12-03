/* Mini SHACL — a SHACL Core validator for learning. Requires assets/sparql.js (window.Rdf); infer.js is optional
 * (needed only for the "RDFS inference before validation" switch).
 *
 * Supported: targets (sh:targetNode, sh:targetClass with rdf:type/rdfs:subClassOf* in the data graph, implicit class
 *   targets, sh:targetSubjectsOf, sh:targetObjectsOf), node and property shapes, paths (predicate, sh:inversePath,
 *   sequence lists, sh:alternativePath, sh:zeroOrMorePath, sh:oneOrMorePath, sh:zeroOrOnePath), and the Core components
 *   class, datatype, nodeKind, minCount, maxCount, min/maxInclusive, min/maxExclusive, minLength, maxLength, pattern/flags,
 *   languageIn, uniqueLang, equals, disjoint, lessThan, lessThanOrEquals, in, hasValue, not, and, or, xone, node,
 *   property, qualifiedValueShape (+ qualifiedMin/MaxCount, qualifiedValueShapesDisjoint), closed/ignoredProperties,
 *   plus sh:message, sh:severity, sh:deactivated.
 * Not supported: SHACL-SPARQL (sh:sparql), owl:imports, sh:entailment, recursive shapes (a cycle is treated as conforming).
 *
 * Public API (window.Shacl):
 *   Shacl.validate(dataGraph, shapesGraph, { inference: 'none'|'rdfs' }) → { conforms, results, focus, data }
 *   Shacl.parse(text, prefixes) → graph, Shacl.reportTurtle(report, prefixes), Shacl.Playground(opts)
 * Also registers question type 'shacl' in window.COURSE_QUESTION_TYPES.
 */
(function () {
  'use strict';
  const R = window.Rdf;
  if (!R) throw new Error('shacl.js needs sparql.js to be loaded first');
  const { RDF, RDFS, XSD, IRI, LIT, tkey, fmt } = R;
  const SH = 'http://www.w3.org/ns/shacl#';
  const S = (n) => IRI(SH + n);
  const TYPE = IRI(RDF + 'type'), SC = IRI(RDFS + 'subClassOf'), FIRST = IRI(RDF + 'first'), REST = IRI(RDF + 'rest');
  const PREFIXES = Object.assign({}, R.DEFAULT_PREFIXES, { sh: SH });
  const eq = (a, b) => tkey(a) === tkey(b);
  const local = (v) => v.replace(/^.*[#/]/, '');

  function parse(text, prefixes) {
    const r = R.graphFromTurtle(text, { prefixes: Object.assign({}, PREFIXES, prefixes || {}) });
    r.graph.prefixes = Object.assign({}, PREFIXES, prefixes || {}, r.prefixes);
    return r.graph;
  }
  const finder = (g) => (s, p, o) => g.find(s, p, o).map((i) => g.triples[i]);

  /* ================================================================ */
  /* Paths                                                             */
  /* ================================================================ */
  function list(m, head) {
    const out = [];
    let cur = head, guard = 0;
    while (cur && !(cur.t === 'iri' && cur.v === RDF + 'nil') && guard++ < 200) {
      const f = m(cur, FIRST, null)[0], r = m(cur, REST, null)[0];
      if (!f) break;
      out.push(f.o);
      cur = r ? r.o : null;
    }
    return out;
  }
  // path term (in shapes graph) → { kind, ... }
  function readPath(sm, p) {
    if (p.t === 'iri') return { kind: 'pred', p };
    if (sm(p, FIRST, null).length) return { kind: 'seq', items: list(sm, p).map((x) => readPath(sm, x)) };
    const one = (n) => { const t = sm(p, S(n), null)[0]; return t ? t.o : null; };
    let x;
    if ((x = one('inversePath'))) return { kind: 'inv', path: readPath(sm, x) };
    if ((x = one('alternativePath'))) return { kind: 'alt', items: list(sm, x).map((y) => readPath(sm, y)) };
    if ((x = one('zeroOrMorePath'))) return { kind: 'star', path: readPath(sm, x) };
    if ((x = one('oneOrMorePath'))) return { kind: 'plus', path: readPath(sm, x) };
    if ((x = one('zeroOrOnePath'))) return { kind: 'opt', path: readPath(sm, x) };
    return { kind: 'pred', p };
  }
  function pathText(path, P) {
    const wrap = (x) => (x.kind === 'pred' || x.kind === 'inv' ? pathText(x, P) : '(' + pathText(x, P) + ')');
    switch (path.kind) {
      case 'pred': return fmt(path.p, P);
      case 'inv': return '^' + wrap(path.path);
      case 'seq': return path.items.map(wrap).join('/');
      case 'alt': return path.items.map(wrap).join('|');
      case 'star': return wrap(path.path) + '*';
      case 'plus': return wrap(path.path) + '+';
      case 'opt': return wrap(path.path) + '?';
      default: return '?';
    }
  }
  function evalPath(dm, x, path) {
    const uniq = (arr) => { const m = new Map(); arr.forEach((t) => m.set(tkey(t), t)); return [...m.values()]; };
    switch (path.kind) {
      case 'pred': return uniq(dm(x, path.p, null).map((t) => t.o));
      case 'inv': {
        if (path.path.kind === 'pred') return uniq(dm(null, path.path.p, x).map((t) => t.s));
        // general inverse: search all nodes
        const all = new Map();
        for (const t of dm(null, null, null)) { all.set(tkey(t.s), t.s); all.set(tkey(t.o), t.o); }
        return [...all.values()].filter((y) => evalPath(dm, y, path.path).some((z) => eq(z, x)));
      }
      case 'seq': {
        let cur = [x];
        for (const p of path.items) cur = uniq(cur.flatMap((y) => evalPath(dm, y, p)));
        return cur;
      }
      case 'alt': return uniq(path.items.flatMap((p) => evalPath(dm, x, p)));
      case 'opt': return uniq([x, ...evalPath(dm, x, path.path)]);
      case 'star': case 'plus': {
        const seen = new Map();
        if (path.kind === 'star') seen.set(tkey(x), x);
        let frontier = [x];
        while (frontier.length) {
          const next = [];
          for (const y of frontier) for (const z of evalPath(dm, y, path.path)) if (!seen.has(tkey(z))) { seen.set(tkey(z), z); next.push(z); }
          frontier = next;
        }
        return [...seen.values()];
      }
      default: return [];
    }
  }

  /* ================================================================ */
  /* Value checks                                                      */
  /* ================================================================ */
  const LEX = {
    integer: /^[+-]?\d+$/, int: /^[+-]?\d+$/, long: /^[+-]?\d+$/, nonNegativeInteger: /^\+?\d+$/, positiveInteger: /^\+?0*[1-9]\d*$/,
    decimal: /^[+-]?(\d+(\.\d*)?|\.\d+)$/, double: /^[+-]?((\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?|INF|NaN)$/, float: /^[+-]?((\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?|INF|NaN)$/,
    boolean: /^(true|false|0|1)$/, gYear: /^-?\d{4}(Z|[+-]\d{2}:\d{2})?$/,
    date: /^-?\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])(Z|[+-]\d{2}:\d{2})?$/,
    dateTime: /^-?\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])T([01]\d|2[0-3]):[0-5]\d:[0-5]\d(\.\d+)?(Z|[+-]\d{2}:\d{2})?$/,
  };
  function datatypeOk(v, dt) {
    if (v.t !== 'lit' || v.dt !== dt.v) return false;
    if (dt.v.startsWith(XSD) && LEX[local(dt.v)]) return LEX[local(dt.v)].test(v.v);
    return true;
  }
  const NUMERIC = new Set(['integer', 'int', 'long', 'short', 'byte', 'decimal', 'double', 'float', 'nonNegativeInteger', 'positiveInteger', 'nonPositiveInteger', 'negativeInteger', 'unsignedInt'].map((x) => XSD + x));
  const DATES = new Set(['date', 'dateTime', 'gYear'].map((x) => XSD + x));
  // -1/0/1, or null if not comparable
  function cmp(a, b) {
    if (a.t !== 'lit' || b.t !== 'lit') return null;
    if (NUMERIC.has(a.dt) && NUMERIC.has(b.dt)) { const x = parseFloat(a.v), y = parseFloat(b.v); return x < y ? -1 : x > y ? 1 : 0; }
    if (DATES.has(a.dt) && a.dt === b.dt) return a.v < b.v ? -1 : a.v > b.v ? 1 : 0;
    if ((a.dt === XSD + 'string' && b.dt === XSD + 'string')) return a.v < b.v ? -1 : a.v > b.v ? 1 : 0;
    return null;
  }
  const NODEKIND = {
    IRI: (v) => v.t === 'iri', BlankNode: (v) => v.t === 'bnode', Literal: (v) => v.t === 'lit',
    BlankNodeOrIRI: (v) => v.t !== 'lit', BlankNodeOrLiteral: (v) => v.t !== 'iri', IRIOrLiteral: (v) => v.t !== 'bnode',
  };
  const langMatch = (tag, range) => { tag = (tag || '').toLowerCase(); range = range.toLowerCase(); return range === '*' ? !!tag : tag === range || tag.startsWith(range + '-'); };

  /* ================================================================ */
  /* Validation                                                        */
  /* ================================================================ */
  const COMPONENT_LABEL = {
    Class: '클래스', Datatype: '데이터 타입', NodeKind: '노드 종류', MinCount: '최소 개수', MaxCount: '최대 개수',
    MinInclusive: '최솟값(이상)', MaxInclusive: '최댓값(이하)', MinExclusive: '최솟값(초과)', MaxExclusive: '최댓값(미만)',
    MinLength: '최소 길이', MaxLength: '최대 길이', Pattern: '패턴', LanguageIn: '허용 언어', UniqueLang: '언어별 하나',
    Equals: '같은 값', Disjoint: '겹치지 않는 값', LessThan: '더 작은 값', LessThanOrEquals: '작거나 같은 값',
    In: '허용 목록', HasValue: '반드시 가질 값', Not: 'not', And: 'and', Or: 'or', Xone: 'xone', Node: '노드 모양',
    QualifiedMinCount: '조건부 최소 개수', QualifiedMaxCount: '조건부 최대 개수', Closed: '닫힌 모양',
  };

  function validate(dataIn, shapes, opts = {}) {
    let data = dataIn;
    if (opts.inference && opts.inference !== 'none' && R.infer) {
      const inf = R.infer(dataIn, { profile: opts.inference });
      data = inf.graph;
      data.inferredCount = inf.inferred.length;
    }
    const dm = finder(data), sm = finder(shapes);
    const P = Object.assign({}, data.prefixes, shapes.prefixes);
    const one = (s, n) => { const t = sm(s, S(n), null)[0]; return t ? t.o : null; };
    const all = (s, n) => sm(s, S(n), null).map((t) => t.o);
    const classesOf = new Map();
    function superClasses(c) {
      const k = tkey(c);
      if (classesOf.has(k)) return classesOf.get(k);
      const seen = new Map([[k, c]]);
      let fr = [c];
      while (fr.length) { const nx = []; for (const x of fr) for (const t of dm(x, SC, null)) if (!seen.has(tkey(t.o))) { seen.set(tkey(t.o), t.o); nx.push(t.o); } fr = nx; }
      classesOf.set(k, seen);
      return seen;
    }
    const instanceOf = (x, C) => dm(x, TYPE, null).some((t) => superClasses(t.o).has(tkey(C)));

    // which shapes exist
    const shapeSet = new Map();
    const addShape = (x) => shapeSet.set(tkey(x), x);
    for (const t of sm(null, TYPE, S('NodeShape'))) addShape(t.s);
    for (const t of sm(null, TYPE, S('PropertyShape'))) addShape(t.s);
    for (const n of ['targetClass', 'targetNode', 'targetSubjectsOf', 'targetObjectsOf', 'path', 'property']) for (const t of sm(null, S(n), null)) addShape(t.s);
    for (const t of sm(null, S('property'), null)) addShape(t.o);

    // focus nodes per shape
    function targets(shape) {
      const out = new Map();
      const add = (x, why) => { if (!out.has(tkey(x))) out.set(tkey(x), { node: x, why }); };
      for (const n of all(shape, 'targetNode')) add(n, 'targetNode');
      const classes = all(shape, 'targetClass').map((c) => ({ c, why: 'targetClass ' + fmt(c, P) }));
      if (sm(shape, TYPE, IRI(RDFS + 'Class')).length || sm(shape, TYPE, IRI(R.OWL + 'Class')).length) classes.push({ c: shape, why: '암묵적 클래스 대상' });
      for (const { c, why } of classes) for (const t of dm(null, TYPE, null)) if (superClasses(t.o).has(tkey(c))) add(t.s, why);
      for (const p of all(shape, 'targetSubjectsOf')) for (const t of dm(null, p, null)) add(t.s, 'targetSubjectsOf ' + fmt(p, P));
      for (const p of all(shape, 'targetObjectsOf')) for (const t of dm(null, p, null)) add(t.o, 'targetObjectsOf ' + fmt(p, P));
      return [...out.values()];
    }

    const stack = new Set();
    let cycle = false;
    function conforms(x, shape) { return run(x, shape).length === 0; }
    function run(focus, shape) {
      const key = tkey(focus) + '|' + tkey(shape);
      if (stack.has(key)) { cycle = true; return []; }
      const deact = one(shape, 'deactivated');
      if (deact && deact.v === 'true') return [];
      stack.add(key);
      try { return check(focus, shape); } finally { stack.delete(key); }
    }
    function check(focus, shape) {
      const pathT = one(shape, 'path');
      const path = pathT ? readPath(sm, pathT) : null;
      const values = path ? evalPath(dm, focus, path) : [focus];
      const sev = one(shape, 'severity') || S('Violation');
      const msgs = all(shape, 'message');
      const out = [];
      const res = (comp, value, auto) => out.push({
        focus, path, pathText: path ? pathText(path, P) : null, value: value || null, shape, component: comp,
        severity: sev, message: msgs.length ? msgs.map((m) => m.v).join(' / ') : auto, custom: !!msgs.length,
      });
      const F = (x) => fmt(x, P);
      for (const C of all(shape, 'class')) for (const v of values) if (v.t === 'lit' || !instanceOf(v, C)) res('Class', v, `${F(v)}는 ${F(C)}의 인스턴스가 아닙니다 (rdf:type/rdfs:subClassOf*로 찾지 못함)`);
      for (const D of all(shape, 'datatype')) for (const v of values) if (!datatypeOk(v, D)) res('Datatype', v, v.t === 'lit' && v.dt === D.v ? `${F(v)}는 ${F(D)}의 올바른 값 형식이 아닙니다` : `${F(v)}의 데이터 타입이 ${F(D)}가 아닙니다`);
      for (const K of all(shape, 'nodeKind')) for (const v of values) { const ok = NODEKIND[local(K.v)]; if (ok && !ok(v)) res('NodeKind', v, `${F(v)}는 노드 종류가 ${F(K)}가 아닙니다`); }
      if (path) {
        const mn = one(shape, 'minCount'), mx = one(shape, 'maxCount');
        if (mn && values.length < +mn.v) res('MinCount', null, `값이 ${values.length}개입니다. 적어도 ${mn.v}개 필요합니다`);
        if (mx && values.length > +mx.v) res('MaxCount', null, `값이 ${values.length}개입니다. 많아야 ${mx.v}개여야 합니다`);
      }
      const range = [['minInclusive', (c) => c >= 0, '이상'], ['maxInclusive', (c) => c <= 0, '이하'], ['minExclusive', (c) => c > 0, '초과'], ['maxExclusive', (c) => c < 0, '미만']];
      for (const [n, ok, word] of range) for (const b of all(shape, n)) for (const v of values) { const c = cmp(v, b); if (c == null || !ok(c)) res(n[0].toUpperCase() + n.slice(1), v, `${F(v)}는 ${F(b)} ${word}여야 합니다`); }
      const strOf = (v) => (v.t === 'bnode' ? null : v.v);
      for (const b of all(shape, 'minLength')) for (const v of values) { const s = strOf(v); if (s == null || [...s].length < +b.v) res('MinLength', v, `${F(v)}의 길이가 ${b.v}보다 짧습니다`); }
      for (const b of all(shape, 'maxLength')) for (const v of values) { const s = strOf(v); if (s == null || [...s].length > +b.v) res('MaxLength', v, `${F(v)}의 길이가 ${b.v}보다 깁니다`); }
      for (const pat of all(shape, 'pattern')) {
        const fl = one(shape, 'flags');
        let re;
        try { re = new RegExp(pat.v, (fl ? fl.v : '').replace(/[^imsu]/g, '')); } catch { re = null; }
        for (const v of values) { const s = strOf(v); if (s == null || !re || !re.test(s)) res('Pattern', v, `${F(v)}가 패턴 ${JSON.stringify(pat.v)}와 맞지 않습니다`); }
      }
      for (const L of all(shape, 'languageIn')) { const tags = list(sm, L).map((x) => x.v); for (const v of values) if (v.t !== 'lit' || !tags.some((r) => langMatch(v.lang, r))) res('LanguageIn', v, `${F(v)}의 언어 태그가 (${tags.join(', ')}) 중 하나가 아닙니다`); }
      const ul = one(shape, 'uniqueLang');
      if (ul && ul.v === 'true' && path) {
        const by = new Map();
        for (const v of values) if (v.t === 'lit' && v.lang) by.set(v.lang, (by.get(v.lang) || 0) + 1);
        for (const [lang, n] of by) if (n > 1) res('UniqueLang', null, `언어 태그 @${lang}인 값이 ${n}개 있습니다`);
      }
      const others = (p) => dm(focus, p, null).map((t) => t.o);
      for (const p of all(shape, 'equals')) {
        const o = others(p);
        for (const v of values) if (!o.some((x) => eq(x, v))) res('Equals', v, `${F(v)}가 ${F(p)} 값에 없습니다`);
        for (const x of o) if (!values.some((v) => eq(x, v))) res('Equals', x, `${F(p)} 값 ${F(x)}가 이 경로의 값에 없습니다`);
      }
      for (const p of all(shape, 'disjoint')) { const o = others(p); for (const v of values) if (o.some((x) => eq(x, v))) res('Disjoint', v, `${F(v)}가 ${F(p)} 값과 겹칩니다`); }
      for (const [n, ok, word] of [['lessThan', (c) => c < 0, '보다 작아야'], ['lessThanOrEquals', (c) => c <= 0, '보다 작거나 같아야']]) {
        for (const p of all(shape, n)) { const o = others(p); for (const v of values) for (const x of o) { const c = cmp(v, x); if (c == null || !ok(c)) res(n === 'lessThan' ? 'LessThan' : 'LessThanOrEquals', v, `${F(v)}는 ${F(p)} 값 ${F(x)}${word} 합니다`); } }
      }
      for (const L of all(shape, 'in')) { const items = list(sm, L); for (const v of values) if (!items.some((x) => eq(x, v))) res('In', v, `${F(v)}가 허용 목록 (${items.map(F).join(' ')})에 없습니다`); }
      for (const hv of all(shape, 'hasValue')) {
        if (!values.some((v) => eq(v, hv))) res('HasValue', path ? null : focus, path ? `값 ${F(hv)}가 없습니다` : `${F(focus)}는 ${F(hv)}여야 합니다`);
      }
      for (const N of all(shape, 'not')) for (const v of values) if (conforms(v, N)) res('Not', v, `${F(v)}가 sh:not 안의 모양을 만족합니다 (만족하지 않아야 함)`);
      for (const L of all(shape, 'and')) { const parts = list(sm, L); for (const v of values) if (!parts.every((s) => conforms(v, s))) res('And', v, `${F(v)}가 sh:and의 모양 중 일부를 만족하지 않습니다`); }
      for (const L of all(shape, 'or')) { const parts = list(sm, L); for (const v of values) if (!parts.some((s) => conforms(v, s))) res('Or', v, `${F(v)}가 sh:or의 모양 중 어느 것도 만족하지 않습니다`); }
      for (const L of all(shape, 'xone')) { const parts = list(sm, L); for (const v of values) { const n = parts.filter((s) => conforms(v, s)).length; if (n !== 1) res('Xone', v, `${F(v)}가 sh:xone의 모양 중 ${n}개를 만족합니다 (정확히 1개여야 함)`); } }
      for (const N of all(shape, 'node')) for (const v of values) if (!conforms(v, N)) res('Node', v, `${F(v)}가 모양 ${F(N)}를 만족하지 않습니다`);
      for (const Q of all(shape, 'qualifiedValueShape')) {
        const qmin = one(shape, 'qualifiedMinCount'), qmax = one(shape, 'qualifiedMaxCount');
        const dj = one(shape, 'qualifiedValueShapesDisjoint');
        let siblings = [];
        if (dj && dj.v === 'true') {
          const parents = sm(null, S('property'), shape).map((t) => t.s);
          for (const par of parents) for (const ps of all(par, 'property')) if (!eq(ps, shape)) siblings.push(...all(ps, 'qualifiedValueShape'));
        }
        const n = values.filter((v) => conforms(v, Q) && !siblings.some((s) => conforms(v, s))).length;
        if (qmin && n < +qmin.v) res('QualifiedMinCount', null, `조건 모양을 만족하는 값이 ${n}개입니다. 적어도 ${qmin.v}개 필요합니다`);
        if (qmax && n > +qmax.v) res('QualifiedMaxCount', null, `조건 모양을 만족하는 값이 ${n}개입니다. 많아야 ${qmax.v}개여야 합니다`);
      }
      const closed = one(shape, 'closed');
      if (closed && closed.v === 'true') {
        const allowed = new Set(all(shape, 'property').map((ps) => one(ps, 'path')).filter((x) => x && x.t === 'iri').map((x) => x.v));
        const ign = one(shape, 'ignoredProperties');
        if (ign) list(sm, ign).forEach((x) => allowed.add(x.v));
        for (const v of values) for (const t of dm(v, null, null)) if (!allowed.has(t.p.v)) {
          out.push({ focus: v, path: { kind: 'pred', p: t.p }, pathText: F(t.p), value: t.o, shape, component: 'Closed', severity: sev, custom: !!msgs.length,
            message: msgs.length ? msgs.map((m) => m.v).join(' / ') : `닫힌 모양에 없는 속성 ${F(t.p)}가 쓰였습니다` });
        }
      }
      for (const ps of all(shape, 'property')) for (const v of values) out.push(...run(v, ps));
      return out;
    }

    const results = [], focusList = [];
    for (const shape of shapeSet.values()) {
      const ts = targets(shape);
      for (const { node, why } of ts) {
        const r = run(node, shape);
        results.push(...r);
        focusList.push({ node, shape, why, ok: r.length === 0, n: r.length });
      }
    }
    return { conforms: results.length === 0, results, focus: focusList, data, prefixes: P, cycle, inferredCount: data.inferredCount || 0 };
  }

  function reportTurtle(rep, P) {
    const F = (x) => fmt(x, P);
    const lines = ['[] a sh:ValidationReport ;', `   sh:conforms ${rep.conforms}` + (rep.results.length ? ' ;' : ' .')];
    rep.results.forEach((r, i) => {
      const parts = [`a sh:ValidationResult`, `sh:resultSeverity ${F(r.severity)}`, `sh:sourceConstraintComponent sh:${r.component}ConstraintComponent`,
        `sh:sourceShape ${r.shape.t === 'bnode' ? '[ … ]' : F(r.shape)}`, `sh:focusNode ${F(r.focus)}`];
      if (r.pathText) parts.push(`sh:resultPath ${r.path.kind === 'pred' ? r.pathText : '[ … ]  # ' + r.pathText}`);
      if (r.value) parts.push(`sh:value ${F(r.value)}`);
      parts.push(`sh:resultMessage ${JSON.stringify(r.message)}`);
      lines.push(`   sh:result [ ${parts.join(' ;\n               ')} ]` + (i === rep.results.length - 1 ? ' .' : ' ,'));
    });
    return lines.join('\n');
  }

  /* ================================================================ */
  /* UI                                                                */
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
  const SEV = { Violation: ['bad', '위반'], Warning: ['warn', '경고'], Info: ['', '정보'] };

  function reportView(rep, { showFocus = true } = {}) {
    const P = rep.prefixes, F = (x) => fmt(x, P);
    const box = h('div', { class: 'shacl-report' });
    const nFocus = rep.focus.length;
    box.append(h('div', { class: 'owl-report-row' },
      h('span', { class: 'tag ' + (rep.conforms ? 'good' : 'bad') }, rep.conforms ? 'sh:conforms true — 위반 없음' : `sh:conforms false — 결과 ${rep.results.length}건`),
      h('span', { class: 'tag' }, `검사한 초점 노드 ${new Set(rep.focus.map((f) => tkey(f.node))).size}개`),
      rep.inferredCount ? h('span', { class: 'tag accent' }, `검증 전 RDFS 추론으로 트리플 ${rep.inferredCount}개 추가`) : null));
    if (rep.cycle) box.append(h('div', { class: 'small', style: 'color:var(--warn)' }, '모양이 자기 자신을 참조합니다(재귀). SHACL 표준은 재귀 모양의 결과를 정하지 않으므로, 이 검증기는 순환에 들어서면 만족한 것으로 봅니다.'));
    if (rep.results.length) {
      const t = h('table', { class: 'cy-table shacl-table' }, h('tr', {}, h('th', {}, '초점 노드'), h('th', {}, '경로'), h('th', {}, '값'), h('th', {}, '제약'), h('th', {}, '메시지')));
      for (const r of rep.results) {
        const [cls, word] = SEV[local(r.severity.v)] || ['', local(r.severity.v)];
        t.append(h('tr', {}, h('td', {}, h('code', {}, F(r.focus))), h('td', {}, r.pathText ? h('code', {}, r.pathText) : h('span', { class: 'muted' }, '—')),
          h('td', {}, r.value ? h('code', {}, F(r.value)) : h('span', { class: 'muted' }, '—')),
          h('td', {}, h('code', { title: `sh:${r.component}ConstraintComponent` }, 'sh:' + r.component[0].toLowerCase() + r.component.slice(1)), ' ', cls || word !== '위반' ? h('span', { class: 'tag ' + cls }, word) : null),
          h('td', { class: 'small' }, r.message)));
      }
      box.append(h('div', { class: 'cy-table-wrap' }, t));
    }
    if (showFocus && nFocus) {
      const ft = h('table', { class: 'cy-table' }, h('tr', {}, h('th', {}, '초점 노드'), h('th', {}, '모양'), h('th', {}, '대상이 된 이유'), h('th', {}, '결과')));
      for (const f of rep.focus) ft.append(h('tr', {}, h('td', {}, h('code', {}, F(f.node))), h('td', {}, h('code', {}, f.shape.t === 'bnode' ? '[ … ]' : F(f.shape))), h('td', { class: 'small' }, f.why),
        h('td', {}, h('span', { class: 'tag ' + (f.ok ? 'good' : 'bad') }, f.ok ? '통과' : `결과 ${f.n}건`))));
      box.append(h('details', { class: 'small rdf-prefixes' }, h('summary', {}, '어떤 노드를 어떤 모양으로 검사했나 (대상 선언 결과)'), h('div', { class: 'cy-table-wrap' }, ft)));
    } else if (showFocus) box.append(h('div', { class: 'small muted' }, '대상(target)으로 선택된 노드가 하나도 없어 아무것도 검사하지 않았습니다.'));
    box.append(h('details', { class: 'small rdf-prefixes' }, h('summary', {}, '검증 보고서 (Turtle)'), h('pre', { class: 'rdf-nt' }, h('code', {}, reportTurtle(rep, P)))));
    return box;
  }

  // opts: { data, shapes, inference: 'none'|'rdfs', inferenceToggle, dataLabel, shapesLabel, note, readOnlyData, readOnlyShapes, examples:[{label, data?, shapes?}] }
  function Playground(opts) {
    const el = h('div', { class: 'cy-pg rdf-pg shacl-pg' });
    const dTa = codeArea(opts.data || '', '데이터 그래프', opts.readOnlyData);
    const sTa = codeArea(opts.shapes || '', '모양 그래프', opts.readOnlyShapes);
    let inference = opts.inference || 'none';
    const msg = h('div', { class: 'cy-msg' });
    const out = h('div');
    el.append(h('div', { class: 'side-by-side' },
      h('div', {}, h('div', { class: 'small', style: 'font-weight:700' }, opts.dataLabel || '데이터 그래프'), dTa),
      h('div', {}, h('div', { class: 'small', style: 'font-weight:700' }, opts.shapesLabel || '모양 그래프 (SHACL)'), sTa)));
    const row = h('div', { class: 'btn-row' });
    const reset = h('button', { type: 'button', onclick: () => { dTa.value = opts.data || ''; sTa.value = opts.shapes || ''; dTa.fit(); sTa.fit(); inference = opts.inference || 'none'; sync(); run(); el.dispatchEvent(new Event('edit')); } }, '처음 상태로');
    row.append(h('button', { class: 'primary', type: 'button', onclick: () => run() }, '▶ 검증'), reset);
    let infBox = null;
    if (opts.inferenceToggle && R.infer) {
      infBox = h('input', { type: 'checkbox' });
      infBox.checked = inference !== 'none';
      infBox.addEventListener('change', () => { inference = infBox.checked ? 'rdfs' : 'none'; run(); });
      row.append(h('label', { class: 'switch' }, infBox, h('span', {}, '검증 전에 RDFS 추론 실행')));
    }
    const sync = () => { if (infBox) infBox.checked = inference !== 'none'; };
    el.append(row);
    if (opts.examples && opts.examples.length) el.append(h('div', { class: 'btn-row cy-examples' }, h('span', { class: 'small', style: 'align-self:center' }, '예시:'),
      ...opts.examples.map((x) => h('button', { type: 'button', onclick: () => { if (x.data != null) { dTa.value = x.data; dTa.fit(); } if (x.shapes != null) { sTa.value = x.shapes; sTa.fit(); } if (x.inference) { inference = x.inference; sync(); } run(); } }, x.label))));
    if (opts.note) el.append(h('div', { class: 'small', html: opts.note }));
    el.append(msg, out);
    let last = null, timer = null;
    function run() {
      out.innerHTML = '';
      let dg, sg;
      try { dg = parse(dTa.value, opts.prefixes); } catch (e) { msg.className = 'cy-msg bad'; msg.textContent = '데이터: ' + R.errorText(dTa.value, e); last = null; return null; }
      try { sg = parse(sTa.value, opts.prefixes); } catch (e) { msg.className = 'cy-msg bad'; msg.textContent = '모양: ' + R.errorText(sTa.value, e); last = null; return null; }
      last = validate(dg, sg, { inference });
      msg.className = 'cy-msg good';
      msg.textContent = `데이터 트리플 ${dg.size}개, 모양 트리플 ${sg.size}개를 해석했습니다.`;
      out.append(reportView(last));
      el.dispatchEvent(new CustomEvent('validated', { detail: last }));
      return last;
    }
    for (const ta of [dTa, sTa]) ta.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 300); el.dispatchEvent(new Event('edit')); });
    run();
    return {
      el, run, get report() { return last; },
      get data() { return dTa.value; }, set data(v) { dTa.value = v; dTa.fit(); },
      get shapes() { return sTa.value; }, set shapes(v) { sTa.value = v; sTa.fit(); },
      set inference(v) { inference = v; sync(); },
    };
  }

  /* ================================================================ */
  /* Question type 'shacl'                                             */
  /* ================================================================ */
  // { type:'shacl', q, mode:'shapes'|'data', data, shapes, starter, solution,
  //   tests:[{ name, data?, shapes?, conforms?, focus?:[qnames that must have results], clean?:[qnames that must not], components?:[names] }],
  //   inference, require:[{re,flags,msg}], forbid, hint, explain }
  const codeKey = (id) => id && `${document.body.dataset.course}:${document.body.dataset.module}:code:${id}`;
  const saveCode = (id, v) => { try { if (id) localStorage.setItem(codeKey(id), v); } catch { /* ignore */ } };
  const loadCode = (id) => { try { return id ? localStorage.getItem(codeKey(id)) : null; } catch { return null; } };
  const stripComments = (code) => code.replace(/#[^\n>]*$/gm, '');
  function expandQ(q, P) { const m = /^([^:]*):(.*)$/.exec(q); return m && P[m[1]] != null ? '<' + P[m[1]] + m[2] + '>' : q.startsWith('_:') ? q : '<' + q + '>'; }

  function runShaclTests(def, text) {
    const mode = def.mode || 'shapes';
    const code = stripComments(text);
    for (const r of def.forbid || []) if (new RegExp(r.re, r.flags || '').test(code)) return { error: r.msg, results: [] };
    for (const r of def.require || []) if (!new RegExp(r.re, r.flags || '').test(code)) return { error: r.msg, results: [] };
    const results = [];
    for (const t of def.tests) {
      try {
        const dataText = mode === 'data' ? text : (t.data != null ? t.data : def.data || '');
        const shapesText = mode === 'shapes' ? text : (t.shapes != null ? t.shapes : def.shapes || '');
        const dg = parse(dataText), sg = parse(shapesText);
        const rep = validate(dg, sg, { inference: t.inference || def.inference || 'none' });
        const P = rep.prefixes;
        const bad = new Set(rep.results.map((r) => tkey(r.focus)));
        const why = [];
        if (t.conforms != null && rep.conforms !== t.conforms) why.push(t.conforms ? `위반이 없어야 하는데 결과가 ${rep.results.length}건 나왔습니다.` : '위반이 나와야 하는데 sh:conforms true입니다.');
        for (const q of t.focus || []) if (!bad.has(expandQ(q, P))) why.push(`${q}에 대한 위반 결과가 나와야 합니다.`);
        for (const q of t.clean || []) if (bad.has(expandQ(q, P))) why.push(`${q}는 위반이 없어야 합니다.`);
        if (t.only) { const want = new Set(t.only.map((q) => expandQ(q, P))); for (const k of bad) if (!want.has(k)) why.push(`위반이 나오면 안 되는 노드 ${fmt(rep.results.find((r) => tkey(r.focus) === k).focus, P)}에서 위반이 나왔습니다.`); }
        for (const c of t.components || []) if (!rep.results.some((r) => r.component === c)) why.push(`sh:${c[0].toLowerCase() + c.slice(1)} 제약 위반이 나와야 합니다.`);
        if (t.focusCount != null) { const n = new Set(rep.focus.map((f) => tkey(f.node))).size; if (n !== t.focusCount) why.push(`검사한 초점 노드가 ${n}개입니다. ${t.focusCount}개여야 합니다.`); }
        results.push({ t, ok: !why.length, why: why.join(' '), rep });
      } catch (e) { results.push({ t, ok: false, why: '해석 오류: ' + R.errorText(mode === 'data' ? text : text, e) }); }
    }
    return { results };
  }

  function ShaclQuestion(def, { mode = 'check', onSolved, id } = {}) {
    const qmode = def.mode || 'shapes';
    const root = h('div');
    root.append(h('div', { class: 'q-text', html: def.q }));
    const given = qmode === 'shapes' ? def.data : def.shapes;
    if (given) root.append(h('details', { class: 'small rdf-prefixes infer-data', open: true }, h('summary', {}, qmode === 'shapes' ? '주어진 데이터 (수정할 수 없음)' : '주어진 모양 (수정할 수 없음)'), h('pre', { class: 'rdf-nt' }, h('code', {}, given.trim()))));
    const saved = mode === 'check' ? loadCode(id) : null;
    const ta = codeArea(saved ?? def.starter ?? '', qmode === 'shapes' ? '모양 그래프' : '데이터 그래프');
    const parseMsg = h('div', { class: 'cy-msg' });
    const live = () => {
      try { const g = parse(ta.value); parseMsg.className = 'cy-msg good'; parseMsg.textContent = `트리플 ${g.size}개 (sh: rdf: rdfs: xsd: owl: 접두사는 미리 선언됨)`; } catch (e) { parseMsg.className = 'cy-msg bad'; parseMsg.textContent = R.errorText(ta.value, e); }
    };
    let timer = null;
    ta.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(live, 250); if (mode === 'check') saveCode(id, ta.value); root.dispatchEvent(new Event('answer')); });
    root.append(h('div', { class: 'small', style: 'font-weight:700' }, qmode === 'shapes' ? '내 모양 그래프 (SHACL)' : '내 데이터 그래프'), ta, parseMsg);
    live();
    const testsBox = h('div', { class: 'cy-tests' });
    const fb = h('div', { class: 'feedback' });
    fb.set = (ok, title, html) => { fb.className = 'feedback show ' + (ok ? 'good' : 'bad'); fb.innerHTML = ''; fb.append(h('strong', {}, title)); if (html) fb.append(h('div', { html })); };
    const expectText = (t) => [t.conforms === true ? '위반 없음' : t.conforms === false ? '위반 있음' : null,
      t.focus && t.focus.length ? `위반 노드에 ${t.focus.join(', ')} 포함` : null, t.clean && t.clean.length ? `${t.clean.join(', ')}는 통과` : null,
      t.only ? `위반 노드는 ${t.only.join(', ') || '없음'}뿐` : null,
      t.components ? `${t.components.map((c) => 'sh:' + c[0].toLowerCase() + c.slice(1)).join(', ')} 위반` : null, t.focusCount != null ? `초점 노드 ${t.focusCount}개` : null].filter(Boolean).join(' · ');
    const body = (t) => h('div', { class: 'small' },
      t.data != null && qmode === 'shapes' ? h('div', {}, '이 테스트의 데이터:', h('pre', {}, h('code', {}, t.data.trim()))) : null,
      t.shapes != null && qmode === 'data' ? h('div', {}, '이 테스트의 모양:', h('pre', {}, h('code', {}, t.shapes.trim()))) : null,
      h('div', {}, '기대: ', expectText(t)));
    function render(out) {
      testsBox.innerHTML = '';
      if (out.error) { testsBox.append(h('div', { class: 'cy-tests-head' }, '테스트를 실행하지 못했습니다')); return; }
      const pass = out.results.filter((r) => r.ok).length;
      testsBox.append(h('div', { class: 'cy-tests-head' }, `테스트 ${pass} / ${out.results.length} 통과`));
      for (const r of out.results) {
        const b = body(r.t);
        if (r.rep) b.append(h('div', {}, '실제: ', r.rep.conforms ? '위반 없음' : `결과 ${r.rep.results.length}건 (${[...new Set(r.rep.results.map((x) => fmt(x.focus, r.rep.prefixes)))].join(', ')})`), reportView(r.rep, { showFocus: true }));
        if (!r.ok && r.why) b.append(h('div', { style: 'color:var(--bad)' }, r.why));
        testsBox.append(h('details', { class: 'cy-test ' + (r.ok ? 'pass' : 'fail'), open: !r.ok || null }, h('summary', {}, (r.ok ? '✓ ' : '✗ ') + r.t.name), b));
      }
    }
    testsBox.append(h('div', { class: 'cy-tests-head' }, `테스트 ${def.tests.length}개`), ...def.tests.map((t) => h('details', { class: 'cy-test' }, h('summary', {}, '○ ' + t.name), body(t))));
    const sol = () => (def.solution ? `<div class="small" style="margin-top:6px">모범 답안 예시:</div><pre><code>${esc(def.solution)}</code></pre>` : '');
    const grade = () => { const out = runShaclTests(def, ta.value); return { out, ok: !out.error && out.results.every((r) => r.ok) }; };
    const actions = h('div', { class: 'q-actions' });
    let fails = 0;
    if (mode === 'check') {
      const btn = h('button', { class: 'primary', type: 'button' }, '검증하고 테스트 실행');
      const showBtn = h('button', { type: 'button', style: 'display:none', onclick: () => fb.set(false, '모범 답안 예시', sol()) }, '모범 답안 보기');
      btn.addEventListener('click', () => {
        const { out, ok } = grade();
        render(out);
        if (ok) { fb.set(true, '모든 테스트를 통과했습니다.', (def.explain || '') + sol()); onSolved && onSolved(); }
        else {
          fails++;
          fb.set(false, out.error ? '아직 채점할 수 없습니다.' : '실패한 테스트가 있습니다.', (out.error || '빨간 테스트를 펼쳐 기대와 실제 검증 결과를 비교하세요.') + (def.hint ? `<div style="margin-top:6px"><b>힌트</b> ${def.hint}</div>` : ''));
          if (fails >= 2 && def.solution) showBtn.style.display = '';
        }
      });
      actions.append(btn, showBtn);
    }
    root.append(testsBox, actions, fb);
    return {
      el: root,
      answered: () => !!ta.value.trim() && ta.value.trim() !== (def.starter || '').trim(),
      score: () => (grade().ok ? 1 : 0),
      lockAndReveal() {
        ta.readOnly = true;
        const { out, ok } = grade();
        render(out);
        fb.set(ok, ok ? '정답' : '오답', (out.error ? esc(out.error) + '<br>' : '') + (def.explain || '') + sol());
        return ok ? 1 : 0;
      },
      solvedRestore() {
        fb.set(true, '이미 해결한 과제입니다.', (def.explain || '') + sol());
        actions.innerHTML = '';
        actions.append(h('button', { type: 'button', onclick: () => root.dispatchEvent(new Event('reset')) }, '다시 풀기'));
      },
    };
  }

  window.COURSE_QUESTION_TYPES = Object.assign(window.COURSE_QUESTION_TYPES || {}, { shacl: ShaclQuestion });
  window.Shacl = { SH, PREFIXES, parse, validate, reportTurtle, reportView, Playground, runShaclTests, COMPONENT_LABEL };
})();
