/* Mini RDF — a Turtle parser, an in-memory triple store, and a small SPARQL 1.1 engine for learning.
 *
 * Turtle:   @prefix/PREFIX, @base/BASE, IRIs, prefixed names, `a`, ; and , lists, strings (short/long, escapes),
 *           language tags, ^^datatypes, numbers, booleans, blank nodes (_:x and [ … ]), collections ( … ).
 * SPARQL:   SELECT [DISTINCT] (vars | * | (expr AS ?v)), ASK, CONSTRUCT {template} WHERE {…}, CONSTRUCT WHERE {…},
 *           triple patterns with ; , [ ], FILTER, OPTIONAL, UNION, MINUS, FILTER [NOT] EXISTS, BIND, VALUES,
 *           sub-SELECT, SERVICE (against simulated in-memory endpoints), property paths (/ | ^ * + ? and groups),
 *           GROUP BY, HAVING, aggregates (COUNT SUM AVG MIN MAX SAMPLE GROUP_CONCAT), ORDER BY, LIMIT, OFFSET,
 *           common functions (STR LANG DATATYPE BOUND REGEX CONTAINS STRSTARTS … YEAR IF COALESCE, xsd casts).
 * Not supported: DESCRIBE, FROM/GRAPH (named graphs), SPARQL Update, negated property sets.
 *
 * Public API (window.Rdf):
 *   Rdf.parseTurtle(src, { prefixes }) → { triples, prefixes }, Rdf.Graph, Rdf.graphFromTurtle(src) → { graph, prefixes },
 *   Rdf.query(graph, src, { prefixes, services }) → result, Rdf.build(datasetOrName), Rdf.merge(graphs),
 *   Rdf.fmt(term, prefixes), Rdf.toTurtle(graph, prefixes), Rdf.toNTriples(graph), Rdf.compareResults, Rdf.compareGraphs,
 *   Rdf.renderGraph(host, graph, opts), Rdf.Playground(opts), Rdf.TurtleEditor(opts).
 * Also registers question types 'sparql', 'sparql-tests' and 'turtle' in window.COURSE_QUESTION_TYPES.
 * Datasets live in MODULE_DATA.rdf[name] = { turtle, pos: { qname: [x, y] }, w, h, hideLiterals, hideTypes, services }.
 */
(function () {
  'use strict';

  const RDF = 'http://www.w3.org/1999/02/22-rdf-syntax-ns#';
  const RDFS = 'http://www.w3.org/2000/01/rdf-schema#';
  const XSD = 'http://www.w3.org/2001/XMLSchema#';
  const OWL = 'http://www.w3.org/2002/07/owl#';
  const DEFAULT_PREFIXES = { rdf: RDF, rdfs: RDFS, xsd: XSD, owl: OWL };

  class RdfError extends Error {
    constructor(msg, pos) { super(msg); this.pos = pos; }
  }

  /* ================================================================ */
  /* Terms                                                             */
  /* ================================================================ */
  const IRI = (v) => ({ t: 'iri', v });
  const BN = (v) => ({ t: 'bnode', v });
  const LIT = (v, dt, lang) => (lang
    ? { t: 'lit', v: String(v), dt: RDF + 'langString', lang: lang.toLowerCase() }
    : { t: 'lit', v: String(v), dt: dt || XSD + 'string', lang: null });
  const VAR = (v) => ({ t: 'var', v });
  const TRUE = LIT('true', XSD + 'boolean'), FALSE = LIT('false', XSD + 'boolean');
  const bool = (b) => (b ? TRUE : FALSE);
  const RDF_TYPE = IRI(RDF + 'type');

  function tkey(x) {
    if (!x) return '';
    if (x.t === 'iri') return '<' + x.v + '>';
    if (x.t === 'bnode') return '_:' + x.v;
    if (x.t === 'var') return '?' + x.v;
    return JSON.stringify(x.v) + (x.lang ? '@' + x.lang : x.dt === XSD + 'string' ? '' : '^^<' + x.dt + '>');
  }
  const tripleKey = (t) => tkey(t.s) + ' ' + tkey(t.p) + ' ' + tkey(t.o);

  const INT_TYPES = new Set(['integer', 'int', 'long', 'short', 'byte', 'nonNegativeInteger', 'positiveInteger', 'nonPositiveInteger',
    'negativeInteger', 'unsignedInt', 'unsignedLong', 'unsignedShort', 'unsignedByte'].map((x) => XSD + x));
  const NUM_TYPES = new Set([...INT_TYPES, XSD + 'decimal', XSD + 'double', XSD + 'float']);
  const isNum = (t) => t && t.t === 'lit' && NUM_TYPES.has(t.dt);
  const isStr = (t) => t && t.t === 'lit' && (t.dt === XSD + 'string' || t.dt === RDF + 'langString');
  const DATE_TYPES = new Set([XSD + 'date', XSD + 'dateTime', XSD + 'gYear', XSD + 'time']);
  const numVal = (t) => Number(t.v);

  /* ================================================================ */
  /* Lexer (shared by Turtle and SPARQL)                               */
  /* ================================================================ */
  const PN_BASE = 'A-Za-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD';
  const PN_U = PN_BASE + '_';
  const PN = PN_U + '\\-0-9\\u00B7\\u0300-\\u036F\\u203F-\\u2040';
  const ESC = "\\\\[_~.!$&'()*+,;=/?#@%-]";
  const PCT = '%[0-9A-Fa-f]{2}';
  const RE_PNAME = new RegExp(`^(?:([${PN_BASE}](?:[${PN}.]*[${PN}])?)?):((?:[${PN_U}:0-9]|${PCT}|${ESC})(?:(?:[${PN}.:]|${PCT}|${ESC})*(?:[${PN}:]|${PCT}|${ESC}))?)?`);
  const RE_BNODE = new RegExp(`^_:([${PN_U}0-9](?:[${PN}.]*[${PN}])?)`);
  const RE_VAR = new RegExp(`^[?$]([${PN_U}0-9][${PN_U}0-9\\u00B7\\u0300-\\u036F\\u203F-\\u2040]*)`);
  const RE_NUM = /^(?:\d+\.\d*[eE][+-]?\d+|\.?\d+[eE][+-]?\d+|\d*\.\d+|\d+)/;
  const PUNCT2 = ['^^', '||', '&&', '!=', '<=', '>='];
  const PUNCT1 = '{}()[];,.=<>!+-*/^|?';

  function lex(src) {
    const toks = [];
    let i = 0;
    const n = src.length;
    while (i < n) {
      const c = src[i];
      if (c === ' ' || c === '\t' || c === '\n' || c === '\r' || c === ' ') { i++; continue; }
      if (c === '#') { while (i < n && src[i] !== '\n') i++; continue; }
      const rest = src.slice(i, i + 400);
      let m;
      if (c === '<' && (m = /^<([^<>"{}|^`\\\x00-\x20]*)>/.exec(src.slice(i)))) {
        toks.push({ k: 'iri', v: m[1], pos: i }); i += m[0].length; continue;
      }
      if ('“”„‘’'.includes(c)) throw new RdfError('“둥근 따옴표”가 들어 있습니다. 키보드의 곧은 따옴표(" 또는 \')를 쓰세요.', i);
      if (c === '"' || c === "'") {
        const long = src.startsWith(c + c + c, i);
        let j = i + (long ? 3 : 1), out = '';
        for (;;) {
          if (j >= n) throw new RdfError('문자열이 닫히지 않았습니다. 여는 따옴표와 같은 따옴표로 닫으세요.', i);
          const ch = src[j];
          if (long ? src.startsWith(c + c + c, j) : ch === c) { j += long ? 3 : 1; break; }
          if (!long && (ch === '\n' || ch === '\r')) throw new RdfError('따옴표 하나로 연 문자열 안에서는 줄을 바꿀 수 없습니다. 여러 줄이면 """ … """를 쓰세요.', i);
          if (ch === '\\') {
            const e = src[j + 1];
            const simple = { t: '\t', b: '\b', n: '\n', r: '\r', f: '\f', '"': '"', "'": "'", '\\': '\\' };
            if (e in simple) { out += simple[e]; j += 2; continue; }
            if (e === 'u' && /^[0-9A-Fa-f]{4}$/.test(src.substr(j + 2, 4))) { out += String.fromCodePoint(parseInt(src.substr(j + 2, 4), 16)); j += 6; continue; }
            if (e === 'U' && /^[0-9A-Fa-f]{8}$/.test(src.substr(j + 2, 8))) { out += String.fromCodePoint(parseInt(src.substr(j + 2, 8), 16)); j += 10; continue; }
            throw new RdfError('알 수 없는 이스케이프 문자입니다: \\' + (e || ''), j);
          }
          out += ch; j++;
        }
        toks.push({ k: 'str', v: out, pos: i }); i = j; continue;
      }
      if (c === '_' && src[i + 1] === ':') {
        m = RE_BNODE.exec(rest);
        if (!m) throw new RdfError('블랭크 노드 이름이 올바르지 않습니다. _:b1 처럼 쓰세요.', i);
        toks.push({ k: 'bnode', v: m[1], pos: i }); i += m[0].length; continue;
      }
      if ((c === '?' || c === '$') && (m = RE_VAR.exec(rest))) { toks.push({ k: 'var', v: m[1], pos: i }); i += m[0].length; continue; }
      if (c === '@') {
        m = /^@([A-Za-z]+(?:-[A-Za-z0-9]+)*)/.exec(rest);
        if (!m) throw new RdfError("'@' 뒤에 prefix, base 또는 언어 태그(ko, en …)가 와야 합니다.", i);
        const low = m[1].toLowerCase();
        toks.push({ k: low === 'prefix' || low === 'base' ? 'dir' : 'lang', v: low === 'prefix' || low === 'base' ? low : m[1], pos: i });
        i += m[0].length; continue;
      }
      if ((c >= '0' && c <= '9') || (c === '.' && src[i + 1] >= '0' && src[i + 1] <= '9')) {
        m = RE_NUM.exec(rest);
        const lexv = m[0];
        const dt = /[eE]/.test(lexv) ? XSD + 'double' : lexv.includes('.') ? XSD + 'decimal' : XSD + 'integer';
        toks.push({ k: 'num', v: lexv, dt, pos: i }); i += lexv.length; continue;
      }
      if ((m = RE_PNAME.exec(rest))) {
        toks.push({ k: 'pname', v: { p: m[1] || '', l: (m[2] || '').replace(/\\(.)/g, '$1') }, raw: m[0], pos: i });
        i += m[0].length; continue;
      }
      if ((m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(rest))) { toks.push({ k: 'word', v: m[0], pos: i }); i += m[0].length; continue; }
      const two = src.substr(i, 2);
      if (PUNCT2.includes(two)) { toks.push({ k: 'p', v: two, pos: i }); i += 2; continue; }
      if (PUNCT1.includes(c)) { toks.push({ k: 'p', v: c, pos: i }); i++; continue; }
      throw new RdfError(`이 자리에 올 수 없는 문자입니다: '${c}'`, i);
    }
    toks.push({ k: 'eof', pos: n });
    return toks;
  }

  function desc(t) {
    if (!t || t.k === 'eof') return '입력의 끝';
    if (t.k === 'p') return `'${t.v}'`;
    if (t.k === 'iri') return `<${t.v}>`;
    if (t.k === 'pname') return t.raw;
    if (t.k === 'str') return `"${t.v.length > 12 ? t.v.slice(0, 12) + '…' : t.v}"`;
    if (t.k === 'var') return '?' + t.v;
    if (t.k === 'bnode') return '_:' + t.v;
    if (t.k === 'dir') return '@' + t.v;
    if (t.k === 'lang') return '@' + t.v;
    return String(t.v);
  }

  class Base {
    constructor(src, prefixes) {
      this.src = src;
      this.toks = lex(src);
      this.i = 0;
      this.prefixes = Object.assign({}, prefixes || {});
      this.base = '';
    }
    peek(o = 0) { return this.toks[Math.min(this.i + o, this.toks.length - 1)]; }
    next() { const t = this.peek(); if (this.i < this.toks.length - 1) this.i++; return t; }
    isP(v, o = 0) { const t = this.peek(o); return t.k === 'p' && t.v === v; }
    eatP(v) { if (this.isP(v)) { this.i++; return true; } return false; }
    expectP(v, msg) { if (!this.eatP(v)) this.fail(msg || `'${v}' 기호가 필요합니다.`, this.peek()); }
    isW(w, o = 0) { const t = this.peek(o); return t.k === 'word' && t.v.toUpperCase() === w; }
    eatW(w) { if (this.isW(w)) { this.i++; return true; } return false; }
    fail(msg, tok) { throw new RdfError(msg + (tok ? ` (이 자리: ${desc(tok)})` : ''), tok ? tok.pos : 0); }
    resolveIri(v) {
      if (/^[A-Za-z][A-Za-z0-9+.-]*:/.test(v) || !this.base) return v;
      if (v.startsWith('#')) return this.base.replace(/#.*$/, '') + v;
      return this.base.replace(/[^/#]*$/, '') + v;
    }
    pname(t) {
      const ns = this.prefixes[t.v.p];
      if (ns == null) {
        this.fail(`선언되지 않은 접두사입니다: '${t.v.p}:'. 맨 위에 ${t.v.p ? '@prefix ' + t.v.p : '@prefix '}: <…> . 처럼 선언하세요.`, t);
      }
      return IRI(ns + t.v.l);
    }
    prefixDecl() {
      const t = this.next();
      if (t.k !== 'pname' || t.v.l) this.fail("접두사 이름은 'ex:'처럼 콜론으로 끝나야 합니다.", t);
      const i = this.next();
      if (i.k !== 'iri') this.fail('접두사에 연결할 IRI를 <…> 안에 쓰세요.', i);
      this.prefixes[t.v.p] = this.resolveIri(i.v);
    }
    baseDecl() {
      const i = this.next();
      if (i.k !== 'iri') this.fail('BASE 다음에는 <…> 안에 IRI를 쓰세요.', i);
      this.base = this.resolveIri(i.v);
    }
    literal() {
      const t = this.peek();
      if (t.k === 'str') {
        this.next();
        if (this.peek().k === 'lang') return LIT(t.v, null, this.next().v);
        if (this.eatP('^^')) {
          const d = this.next();
          if (d.k === 'iri') return LIT(t.v, this.resolveIri(d.v));
          if (d.k === 'pname') return LIT(t.v, this.pname(d).v);
          this.fail("'^^' 뒤에는 데이터 타입 IRI(예: xsd:date)가 와야 합니다.", d);
        }
        return LIT(t.v);
      }
      if (t.k === 'num') { this.next(); return LIT(t.v, t.dt); }
      if ((t.k === 'p' && (t.v === '-' || t.v === '+')) && this.peek(1).k === 'num' && this.peek(1).pos === t.pos + 1) {
        this.next(); const nt = this.next(); return LIT((t.v === '-' ? '-' : '') + nt.v, nt.dt);
      }
      if (t.k === 'word' && (t.v === 'true' || t.v === 'false')) { this.next(); return LIT(t.v, XSD + 'boolean'); }
      return null;
    }
    isLiteralStart(o = 0) {
      const t = this.peek(o);
      return t.k === 'str' || t.k === 'num' || (t.k === 'word' && (t.v === 'true' || t.v === 'false')) ||
        (t.k === 'p' && (t.v === '-' || t.v === '+') && this.peek(o + 1).k === 'num');
    }
    bareWordError(t) {
      this.fail(`따옴표도 접두사도 없는 단어 '${t.v}'는 쓸 수 없습니다. 문자열이면 "${t.v}", IRI면 :${t.v}처럼 접두사를 붙이세요.`, t);
    }
  }

  /* ================================================================ */
  /* Turtle parser                                                     */
  /* ================================================================ */
  class TurtleParser extends Base {
    constructor(src, opts = {}) {
      super(src, opts.prefixes);
      this.triples = [];
      this.labels = new Set(this.toks.filter((t) => t.k === 'bnode').map((t) => t.v));
      this.gen = 1;
      this.labelMap = new Map();
    }
    fresh() { let l; do { l = 'b' + this.gen++; } while (this.labels.has(l)); return BN(l); }
    parse() {
      while (this.peek().k !== 'eof') this.statement();
      return { triples: this.triples, prefixes: this.prefixes };
    }
    statement() {
      const t = this.peek();
      if (t.k === 'dir') {
        this.next();
        if (t.v === 'prefix') this.prefixDecl(); else this.baseDecl();
        this.expectP('.', `@${t.v} 선언은 '.'으로 끝나야 합니다.`);
        return;
      }
      if (this.isW('PREFIX')) { this.next(); this.prefixDecl(); return; }
      if (this.isW('BASE')) { this.next(); this.baseDecl(); return; }
      this.stmtPos = t.pos;
      if (this.isP('[')) {
        const b = this.blankPropList();
        if (!this.isP('.')) this.predObjList(b);
      } else {
        this.predObjList(this.subject());
      }
      if (!this.eatP('.')) {
        const nt = this.peek();
        this.fail("트리플 문장이 '.'으로 끝나지 않았습니다. 문장 끝에 마침표를 찍으세요. 같은 주어로 이어 가려면 ';', 같은 주어·술어로 목적어를 더 쓰려면 ','를 씁니다.", nt);
      }
    }
    term(t) {
      if (t.k === 'iri') return IRI(this.resolveIri(t.v));
      if (t.k === 'pname') return this.pname(t);
      if (t.k === 'bnode') return BN(t.v);
      return null;
    }
    subject() {
      const t = this.peek();
      if (t.k === 'iri' || t.k === 'pname' || t.k === 'bnode') { this.next(); return this.term(t); }
      if (this.isP('(')) return this.collection();
      if (this.isLiteralStart()) this.fail('리터럴(문자열·숫자)은 주어가 될 수 없습니다. 주어는 IRI나 블랭크 노드여야 합니다.', t);
      if (t.k === 'word') this.bareWordError(t);
      this.fail('트리플의 주어(IRI 또는 블랭크 노드)가 필요합니다.', t);
    }
    verb() {
      const t = this.peek();
      if (t.k === 'word' && t.v === 'a') { this.next(); return RDF_TYPE; }
      if (t.k === 'iri' || t.k === 'pname') { this.next(); return this.term(t); }
      if (this.isLiteralStart()) this.fail('술어 자리에 리터럴은 올 수 없습니다. 술어는 IRI여야 합니다.', t);
      if (t.k === 'bnode' || this.isP('[')) this.fail('술어 자리에 블랭크 노드는 올 수 없습니다. 술어는 IRI여야 합니다.', t);
      if (t.k === 'word') this.bareWordError(t);
      this.fail('술어(IRI 또는 a)가 필요합니다.', t);
    }
    predObjList(s) {
      for (;;) {
        const p = this.verb();
        do { this.add(s, p, this.object()); } while (this.eatP(','));
        if (!this.eatP(';')) return;
        while (this.eatP(';'));
        if (this.isP('.') || this.isP(']') || this.peek().k === 'eof') return;
      }
    }
    object() {
      const t = this.peek();
      if (t.k === 'iri' || t.k === 'pname' || t.k === 'bnode') { this.next(); return this.term(t); }
      if (this.isP('[')) return this.blankPropList();
      if (this.isP('(')) return this.collection();
      const l = this.literal();
      if (l) return l;
      if (t.k === 'word') this.bareWordError(t);
      if (this.isP('.') || this.isP(';') || this.isP(',')) this.fail('목적어가 빠졌습니다.', t);
      this.fail('목적어(IRI, 블랭크 노드, 리터럴)가 필요합니다.', t);
    }
    blankPropList() {
      this.expectP('[');
      const b = this.fresh();
      if (this.eatP(']')) return b;
      this.predObjList(b);
      this.expectP(']', "블랭크 노드를 닫는 ']'가 필요합니다.");
      return b;
    }
    collection() {
      this.expectP('(');
      const items = [];
      while (!this.eatP(')')) {
        if (this.peek().k === 'eof') this.fail("목록을 닫는 ')'가 필요합니다.", this.peek());
        items.push(this.object());
      }
      if (!items.length) return IRI(RDF + 'nil');
      const nodes = items.map(() => this.fresh());
      nodes.forEach((nd, k) => {
        this.add(nd, IRI(RDF + 'first'), items[k]);
        this.add(nd, IRI(RDF + 'rest'), k + 1 < nodes.length ? nodes[k + 1] : IRI(RDF + 'nil'));
      });
      return nodes[0];
    }
    add(s, p, o) { this.triples.push({ s, p, o, pos: this.stmtPos }); }
  }
  const parseTurtle = (src, opts) => new TurtleParser(src, opts).parse();

  /* ================================================================ */
  /* Graph (triple store)                                              */
  /* ================================================================ */
  class Graph {
    constructor() { this.triples = []; this.keys = new Map(); this.S = new Map(); this.P = new Map(); this.O = new Map(); this.prefixes = {}; }
    add(s, p, o, extra) {
      const t = { s, p, o };
      if (extra) Object.assign(t, extra);
      const k = tripleKey(t);
      if (this.keys.has(k)) return -1;
      const idx = this.triples.length;
      this.triples.push(t);
      this.keys.set(k, idx);
      for (const [m, x] of [[this.S, s], [this.P, p], [this.O, o]]) {
        const kk = tkey(x);
        if (!m.has(kk)) m.set(kk, []);
        m.get(kk).push(idx);
      }
      return idx;
    }
    has(t) { return this.keys.has(tripleKey(t)); }
    get size() { return this.triples.length; }
    find(s, p, o) {
      const lists = [];
      if (s) lists.push(this.S.get(tkey(s)) || []);
      if (p) lists.push(this.P.get(tkey(p)) || []);
      if (o) lists.push(this.O.get(tkey(o)) || []);
      if (!lists.length) return this.triples.map((_, i) => i);
      lists.sort((a, b) => a.length - b.length);
      const [first, ...others] = lists;
      if (!others.length) return first;
      const sets = others.map((l) => new Set(l));
      return first.filter((i) => sets.every((st) => st.has(i)));
    }
    clone() { const g = new Graph(); for (const t of this.triples) g.add(t.s, t.p, t.o); g.prefixes = { ...this.prefixes }; return g; }
    nodes() {
      const m = new Map();
      for (const t of this.triples) { m.set(tkey(t.s), t.s); m.set(tkey(t.o), t.o); }
      return [...m.values()];
    }
  }

  function graphFromTurtle(src, opts = {}) {
    const r = parseTurtle(src, opts);
    const g = new Graph();
    for (const t of r.triples) g.add(t.s, t.p, t.o, { pos: t.pos });
    g.prefixes = r.prefixes;
    return { graph: g, prefixes: r.prefixes, parsed: r.triples.length };
  }

  // Merge = set union of triples. Blank nodes are local to their source, so they are renamed apart.
  function merge(graphs, { renameBlank = true } = {}) {
    const g = new Graph();
    graphs.forEach((src, k) => {
      const ren = (x) => (x.t === 'bnode' && renameBlank ? BN(x.v + '_' + (k + 1)) : x);
      for (const t of src.triples) g.add(ren(t.s), t.p, ren(t.o), { src: k });
      Object.assign(g.prefixes, src.prefixes || {});
    });
    return g;
  }

  /* ================================================================ */
  /* Formatting                                                        */
  /* ================================================================ */
  const LOCAL_OK = new RegExp(`^(?:[${PN_U}0-9](?:[${PN}.]*[${PN}])?)?$`);
  function compactIri(v, prefixes) {
    let best = null;
    for (const [p, ns] of Object.entries(prefixes || {})) {
      if (ns && v.startsWith(ns) && LOCAL_OK.test(v.slice(ns.length)) && (!best || ns.length > best[1].length)) best = [p, ns];
    }
    return best ? best[0] + ':' + v.slice(best[1].length) : '<' + v + '>';
  }
  const quote = (s) => '"' + s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t') + '"';
  function fmt(x, prefixes, { bare = false } = {}) {
    if (!x) return '';
    if (x.t === 'iri') return compactIri(x.v, prefixes);
    if (x.t === 'bnode') return '_:' + x.v;
    if (x.t === 'var') return '?' + x.v;
    if (x.lang) return quote(x.v) + '@' + x.lang;
    if (x.dt === XSD + 'string') return bare ? x.v : quote(x.v);
    if ((INT_TYPES.has(x.dt) && x.dt === XSD + 'integer' && /^[+-]?\d+$/.test(x.v)) || (x.dt === XSD + 'decimal' && /^[+-]?\d*\.\d+$/.test(x.v)) ||
      (x.dt === XSD + 'boolean' && /^(true|false)$/.test(x.v)) || (x.dt === XSD + 'double' && /[eE]/.test(x.v))) return x.v;
    return quote(x.v) + '^^' + compactIri(x.dt, prefixes);
  }
  function toNTriples(graph) {
    const nt = (x) => (x.t === 'lit' ? tkey(x).replace(/^"(.*)"/, (_, b) => quote(JSON.parse('"' + b + '"'))) : tkey(x));
    return graph.triples.map((t) => `${nt(t.s)} ${nt(t.p)} ${nt(t.o)} .`).join('\n');
  }
  function toTurtle(graph, prefixes, { header = true } = {}) {
    const used = new Set();
    const f = (x, isPred) => {
      if (isPred && x.t === 'iri' && x.v === RDF + 'type') return 'a';
      const s = fmt(x, prefixes);
      const m = /^([^:<"_][^:]*|):/.exec(s);
      if (x.t === 'iri' && m) used.add(m[1]);
      if (x.t === 'lit' && /\^\^([^:<]*):/.test(s)) used.add(/\^\^([^:<]*):/.exec(s)[1]);
      return s;
    };
    const bySubj = new Map();
    for (const t of graph.triples) {
      const k = tkey(t.s);
      if (!bySubj.has(k)) bySubj.set(k, { s: t.s, ps: new Map() });
      const e = bySubj.get(k);
      const pk = tkey(t.p);
      if (!e.ps.has(pk)) e.ps.set(pk, { p: t.p, os: [] });
      e.ps.get(pk).os.push(t.o);
    }
    const body = [];
    for (const { s, ps } of bySubj.values()) {
      const lines = [...ps.values()].map(({ p, os }) => f(p, true) + ' ' + os.map((o) => f(o)).join(', '));
      body.push(f(s) + ' ' + lines.join(' ;\n    ') + ' .');
    }
    const head = header ? Object.entries(prefixes || {}).filter(([p]) => used.has(p)).map(([p, ns]) => `@prefix ${p}: <${ns}> .`) : [];
    return (head.length ? head.join('\n') + '\n\n' : '') + body.join('\n');
  }

  /* ================================================================ */
  /* SPARQL parser                                                     */
  /* ================================================================ */
  const AGGS = new Set(['COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'SAMPLE', 'GROUP_CONCAT']);
  const BUILTINS = {
    STR: 1, LANG: 1, LANGMATCHES: 2, DATATYPE: 1, BOUND: 1, IRI: 1, URI: 1, ABS: 1, CEIL: 1, FLOOR: 1, ROUND: 1,
    CONCAT: -1, STRLEN: 1, UCASE: 1, LCASE: 1, CONTAINS: 2, STRSTARTS: 2, STRENDS: 2, STRBEFORE: 2, STRAFTER: 2,
    SUBSTR: [2, 3], REPLACE: [3, 4], REGEX: [2, 3], YEAR: 1, MONTH: 1, DAY: 1, ISIRI: 1, ISURI: 1, ISBLANK: 1,
    ISLITERAL: 1, ISNUMERIC: 1, SAMETERM: 2, IF: 3, COALESCE: -1, STRDT: 2, STRLANG: 2,
  };
  const UNSUPPORTED = { DESCRIBE: 'DESCRIBE', INSERT: 'INSERT (SPARQL Update)', DELETE: 'DELETE (SPARQL Update)', LOAD: 'LOAD', CLEAR: 'CLEAR', DROP: 'DROP', FROM: 'FROM (데이터셋 지정)', GRAPH: 'GRAPH (이름 있는 그래프)' };

  class SparqlParser extends Base {
    constructor(src, prefixes) {
      super(src, Object.assign({}, DEFAULT_PREFIXES, prefixes || {}));
      this.anon = 0;
      this.declared = {};
    }
    parse() {
      for (;;) {
        if (this.eatW('PREFIX')) { const t = this.peek(); this.prefixDecl(); this.declared[t.v.p] = this.prefixes[t.v.p]; continue; }
        if (this.eatW('BASE')) { this.baseDecl(); continue; }
        if (this.peek().k === 'dir') this.fail("SPARQL에서는 '@prefix'가 아니라 'PREFIX ex: <…>'로 씁니다 (끝에 '.' 없음).", this.peek());
        break;
      }
      this.checkUnsupported();
      let q;
      if (this.isW('SELECT')) q = this.selectQuery();
      else if (this.isW('ASK')) q = this.askQuery();
      else if (this.isW('CONSTRUCT')) q = this.constructQuery();
      else this.fail('질의는 SELECT, ASK, CONSTRUCT 중 하나로 시작해야 합니다.', this.peek());
      if (this.peek().k !== 'eof') {
        this.checkUnsupported();
        this.fail('질의 끝에 해석할 수 없는 내용이 남아 있습니다. 중괄호 짝이 맞는지 확인하세요.', this.peek());
      }
      q.prefixes = this.prefixes;
      q.declared = this.declared;
      return q;
    }
    checkUnsupported() {
      const t = this.peek();
      if (t.k === 'word' && UNSUPPORTED[t.v.toUpperCase()]) this.fail(`이 학습용 엔진은 ${UNSUPPORTED[t.v.toUpperCase()]}를 지원하지 않습니다.`, t);
    }
    selectQuery() {
      this.eatW('SELECT');
      const q = { form: 'select', distinct: false, projection: [], star: false };
      if (this.eatW('DISTINCT')) q.distinct = true; else if (this.eatW('REDUCED')) q.distinct = true;
      if (this.eatP('*')) q.star = true;
      else {
        while (this.peek().k === 'var' || this.isP('(')) {
          if (this.peek().k === 'var') q.projection.push({ v: this.next().v });
          else {
            this.next();
            const expr = this.expr();
            if (!this.eatW('AS')) this.fail('SELECT 안의 식은 (식 AS ?이름) 형태로 이름을 붙여야 합니다.', this.peek());
            const v = this.next();
            if (v.k !== 'var') this.fail('AS 다음에는 ?이름 변수가 와야 합니다.', v);
            this.expectP(')', "식을 닫는 ')'가 필요합니다.");
            q.projection.push({ v: v.v, expr });
          }
        }
        if (!q.projection.length) this.fail('SELECT 다음에는 결과로 받을 변수(?x)나 *가 와야 합니다.', this.peek());
      }
      this.checkUnsupported();
      this.eatW('WHERE');
      if (!this.isP('{')) this.fail("WHERE 다음에는 '{'로 시작하는 그래프 패턴이 와야 합니다.", this.peek());
      q.where = this.group();
      this.modifiers(q);
      return q;
    }
    askQuery() {
      this.eatW('ASK');
      this.checkUnsupported();
      this.eatW('WHERE');
      if (!this.isP('{')) this.fail("ASK 다음에는 '{'로 시작하는 그래프 패턴이 와야 합니다.", this.peek());
      const q = { form: 'ask', where: this.group() };
      this.modifiers(q);
      return q;
    }
    constructQuery() {
      this.eatW('CONSTRUCT');
      const q = { form: 'construct' };
      if (this.eatW('WHERE')) {
        this.expectP('{');
        const triples = [];
        while (!this.isP('}')) { this.triplesSameSubject(triples, true); if (!this.eatP('.')) break; }
        this.expectP('}', "'}'가 필요합니다.");
        q.template = triples;
        q.where = { elements: [{ type: 'bgp', triples }] };
      } else {
        if (!this.isP('{')) this.fail("CONSTRUCT 다음에는 만들 트리플의 틀을 '{ … }' 안에 씁니다.", this.peek());
        this.next();
        const triples = [];
        while (!this.isP('}')) {
          if (this.peek().k === 'eof') this.fail("CONSTRUCT 틀을 닫는 '}'가 필요합니다.", this.peek());
          this.triplesSameSubject(triples, true, true);
          if (!this.eatP('.')) break;
        }
        this.expectP('}', "CONSTRUCT 틀을 닫는 '}'가 필요합니다. 틀 안에는 트리플만 쓸 수 있습니다.");
        q.template = triples;
        this.checkUnsupported();
        if (!this.eatW('WHERE') && !this.isP('{')) this.fail("CONSTRUCT { … } 다음에는 WHERE { … }가 와야 합니다.", this.peek());
        q.where = this.group();
      }
      this.modifiers(q);
      return q;
    }
    modifiers(q) {
      q.groupBy = []; q.having = []; q.orderBy = []; q.limit = null; q.offset = 0;
      if (this.isW('GROUP')) {
        this.next();
        if (!this.eatW('BY')) this.fail('GROUP 다음에는 BY가 와야 합니다.', this.peek());
        while (this.peek().k === 'var' || this.isP('(') || this.isBuiltinStart()) {
          if (this.peek().k === 'var') { const v = this.next().v; q.groupBy.push({ expr: { type: 'var', v }, v }); }
          else if (this.eatP('(')) {
            const expr = this.expr(); let v = null;
            if (this.eatW('AS')) { const t = this.next(); if (t.k !== 'var') this.fail('AS 다음에는 ?이름이 와야 합니다.', t); v = t.v; }
            this.expectP(')'); q.groupBy.push({ expr, v });
          } else q.groupBy.push({ expr: this.primary(), v: null });
        }
        if (!q.groupBy.length) this.fail('GROUP BY 다음에는 묶을 변수가 와야 합니다.', this.peek());
      }
      if (this.eatW('HAVING')) {
        while (this.isP('(') || this.isBuiltinStart()) q.having.push(this.constraint());
        if (!q.having.length) this.fail('HAVING 다음에는 (조건)이 와야 합니다.', this.peek());
      }
      if (this.isW('ORDER')) {
        this.next();
        if (!this.eatW('BY')) this.fail('ORDER 다음에는 BY가 와야 합니다.', this.peek());
        for (;;) {
          if (this.isW('ASC') || this.isW('DESC')) {
            const desc_ = this.next().v.toUpperCase() === 'DESC';
            if (!this.isP('(')) this.fail('ASC/DESC 다음에는 괄호로 감싼 식이 옵니다. 예: DESC(?date)', this.peek());
            q.orderBy.push({ expr: this.primary(), desc: desc_ });
          } else if (this.peek().k === 'var') q.orderBy.push({ expr: { type: 'var', v: this.next().v }, desc: false });
          else if (this.isP('(') || this.isBuiltinStart()) q.orderBy.push({ expr: this.primary(), desc: false });
          else break;
        }
        if (!q.orderBy.length) this.fail('ORDER BY 다음에는 정렬 기준이 와야 합니다.', this.peek());
      }
      for (let k = 0; k < 2; k++) {
        if (this.eatW('LIMIT')) { const t = this.next(); if (t.k !== 'num') this.fail('LIMIT 다음에는 숫자가 와야 합니다.', t); q.limit = parseInt(t.v, 10); }
        if (this.eatW('OFFSET')) { const t = this.next(); if (t.k !== 'num') this.fail('OFFSET 다음에는 숫자가 와야 합니다.', t); q.offset = parseInt(t.v, 10); }
      }
    }
    isBuiltinStart() {
      const t = this.peek();
      return t.k === 'word' && (BUILTINS[t.v.toUpperCase()] !== undefined || AGGS.has(t.v.toUpperCase()) || t.v.toUpperCase() === 'NOT' || t.v.toUpperCase() === 'EXISTS');
    }
    /* group graph pattern */
    group() {
      const open = this.peek();
      this.expectP('{', "'{'가 필요합니다.");
      if (this.isW('SELECT')) {
        const sub = this.selectQuery();
        this.expectP('}', "하위 질의를 닫는 '}'가 필요합니다.");
        return { elements: [{ type: 'subquery', query: sub }] };
      }
      const els = [];
      const pushTriples = (triples) => {
        const last = els[els.length - 1];
        if (last && last.type === 'bgp') last.triples.push(...triples); else els.push({ type: 'bgp', triples });
      };
      while (!this.isP('}')) {
        const t = this.peek();
        if (t.k === 'eof') this.fail("'{'에 짝이 맞는 '}'가 없습니다.", open);
        this.checkUnsupported();
        if (this.eatP('.')) continue;
        if (this.eatW('FILTER')) { els.push({ type: 'filter', expr: this.constraint(), pos: t.pos }); continue; }
        if (this.eatW('OPTIONAL')) { els.push({ type: 'optional', group: this.group() }); continue; }
        if (this.eatW('MINUS')) { els.push({ type: 'minus', group: this.group() }); continue; }
        if (this.eatW('BIND')) {
          this.expectP('(', "BIND 다음에는 '('가 와야 합니다.");
          const expr = this.expr();
          if (!this.eatW('AS')) this.fail('BIND(식 AS ?이름) 형태로 써야 합니다.', this.peek());
          const v = this.next();
          if (v.k !== 'var') this.fail('AS 다음에는 ?이름이 와야 합니다.', v);
          this.expectP(')');
          els.push({ type: 'bind', expr, v: v.v });
          continue;
        }
        if (this.eatW('SERVICE')) {
          const silent = this.eatW('SILENT');
          const it = this.next();
          let iri;
          if (it.k === 'iri') iri = this.resolveIri(it.v); else if (it.k === 'pname') iri = this.pname(it).v; else this.fail('SERVICE 다음에는 엔드포인트 IRI <…>가 와야 합니다.', it);
          els.push({ type: 'service', iri, silent, group: this.group() });
          continue;
        }
        if (this.eatW('VALUES')) { els.push(this.values()); continue; }
        if (this.isP('{')) {
          const alts = [this.group()];
          while (this.eatW('UNION')) alts.push(this.group());
          els.push(alts.length > 1 ? { type: 'union', alts } : { type: 'group', group: alts[0] });
          continue;
        }
        if (this.isW('UNION')) this.fail('UNION은 { 패턴 } UNION { 패턴 } 처럼 중괄호로 감싼 두 패턴 사이에 씁니다.', t);
        const triples = [];
        this.triplesSameSubject(triples, false);
        pushTriples(triples);
        if (!this.eatP('.')) {
          const nt = this.peek();
          const startsTriple = nt.k === 'var' || nt.k === 'iri' || nt.k === 'pname' || nt.k === 'bnode' || (nt.k === 'p' && nt.v === '[');
          if (startsTriple) this.fail("트리플 패턴 사이에는 '.'이 필요합니다.", nt);
        }
      }
      this.next();
      return { elements: els };
    }
    values() {
      const vars = [];
      let single = false;
      if (this.peek().k === 'var') { vars.push(this.next().v); single = true; } else {
        this.expectP('(');
        while (this.peek().k === 'var') vars.push(this.next().v);
        this.expectP(')');
      }
      this.expectP('{');
      const rows = [];
      while (!this.eatP('}')) {
        if (single) rows.push([this.valueTerm()]);
        else {
          this.expectP('(');
          const r = [];
          while (!this.eatP(')')) r.push(this.valueTerm());
          rows.push(r);
        }
      }
      return { type: 'values', vars, rows };
    }
    valueTerm() {
      if (this.isW('UNDEF')) { this.next(); return null; }
      const t = this.peek();
      if (t.k === 'iri') { this.next(); return IRI(this.resolveIri(t.v)); }
      if (t.k === 'pname') { this.next(); return this.pname(t); }
      const l = this.literal();
      if (l) return l;
      this.fail('VALUES 안에는 IRI나 리터럴이 와야 합니다.', t);
    }
    /* triples in patterns and templates */
    qterm(t, template) {
      if (t.k === 'var') return VAR(t.v);
      if (t.k === 'iri') return IRI(this.resolveIri(t.v));
      if (t.k === 'pname') return this.pname(t);
      if (t.k === 'bnode') return template ? BN(t.v) : VAR('_:' + t.v);
      return null;
    }
    freshQ(template) { this.anon++; return template ? BN('t' + this.anon) : VAR('_:anon' + this.anon); }
    triplesSameSubject(out, template, inTemplate) {
      const t = this.peek();
      if (this.isP('[')) {
        const b = this.blankQ(out, template);
        if (!this.isP('.') && !this.isP('}')) this.propList(b, out, template);
        return;
      }
      let s;
      if (this.isP('(')) s = this.collectionQ(out, template);
      else {
        this.next();
        s = this.qterm(t, template);
        if (!s) {
          if (t.k === 'word') this.bareWordError(t);
          if (t.k === 'str' || t.k === 'num') this.fail('리터럴은 주어 자리에 올 수 없습니다.', t);
          this.fail(inTemplate ? 'CONSTRUCT 틀에는 트리플만 쓸 수 있습니다.' : '트리플 패턴의 주어(변수, IRI)가 필요합니다.', t);
        }
      }
      this.propList(s, out, template);
    }
    propList(s, out, template) {
      for (;;) {
        const p = this.verbQ(template);
        do { out.push({ s, p, o: this.objectQ(out, template) }); } while (this.eatP(','));
        if (!this.eatP(';')) return;
        while (this.eatP(';'));
        if (this.isP('.') || this.isP(']') || this.isP('}')) return;
      }
    }
    verbQ(template) {
      const t = this.peek();
      if (t.k === 'var') { this.next(); return VAR(t.v); }
      if (t.k === 'word' && t.v === 'a' && !(this.isP('/', 1) || this.isP('|', 1) || this.isP('*', 1) || this.isP('+', 1) || this.isP('?', 1))) { this.next(); return RDF_TYPE; }
      if (t.k === 'str' || t.k === 'num') this.fail('술어 자리에 리터럴은 올 수 없습니다.', t);
      if (t.k === 'word' && t.v !== 'a') this.bareWordError(t);
      const path = this.path();
      if (path.pt === 'link') return path.iri;
      if (template) this.fail('CONSTRUCT 틀에는 프로퍼티 경로(*, +, /, ^ …)를 쓸 수 없습니다.', t);
      return { t: 'path', path };
    }
    path() {
      const alts = [this.pathSeq()];
      while (this.eatP('|')) alts.push(this.pathSeq());
      return alts.length > 1 ? { pt: 'alt', a: alts } : alts[0];
    }
    pathSeq() {
      const seq = [this.pathEltInv()];
      while (this.eatP('/')) seq.push(this.pathEltInv());
      return seq.length > 1 ? { pt: 'seq', a: seq } : seq[0];
    }
    pathEltInv() {
      if (this.eatP('^')) return { pt: 'inv', p: this.pathElt() };
      return this.pathElt();
    }
    pathElt() {
      const t = this.peek();
      let prim;
      if (t.k === 'iri' || t.k === 'pname') { this.next(); prim = { pt: 'link', iri: this.qterm(t) }; }
      else if (t.k === 'word' && t.v === 'a') { this.next(); prim = { pt: 'link', iri: RDF_TYPE }; }
      else if (this.eatP('(')) { prim = this.path(); this.expectP(')', "경로를 닫는 ')'가 필요합니다."); }
      else if (this.isP('!')) this.fail('부정 프로퍼티 집합(!)은 이 학습용 엔진에서 지원하지 않습니다.', t);
      else this.fail('술어(IRI, a, 변수 또는 프로퍼티 경로)가 필요합니다.', t);
      const m = this.peek();
      if (m.k === 'p' && (m.v === '*' || m.v === '+' || m.v === '?')) { this.next(); return { pt: 'mod', p: prim, m: m.v }; }
      return prim;
    }
    objectQ(out, template) {
      const t = this.peek();
      if (t.k === 'var' || t.k === 'iri' || t.k === 'pname' || t.k === 'bnode') { this.next(); return this.qterm(t, template); }
      if (this.isP('[')) return this.blankQ(out, template);
      if (this.isP('(')) return this.collectionQ(out, template);
      const l = this.literal();
      if (l) return l;
      if (t.k === 'word') this.bareWordError(t);
      this.fail('목적어(변수, IRI, 리터럴)가 필요합니다.', t);
    }
    blankQ(out, template) {
      this.expectP('[');
      const b = this.freshQ(template);
      if (this.eatP(']')) return b;
      this.propList(b, out, template);
      this.expectP(']', "']'가 필요합니다.");
      return b;
    }
    collectionQ(out, template) {
      this.expectP('(');
      const items = [];
      while (!this.eatP(')')) items.push(this.objectQ(out, template));
      if (!items.length) return IRI(RDF + 'nil');
      const nodes = items.map(() => this.freshQ(template));
      nodes.forEach((nd, k) => {
        out.push({ s: nd, p: IRI(RDF + 'first'), o: items[k] });
        out.push({ s: nd, p: IRI(RDF + 'rest'), o: k + 1 < nodes.length ? nodes[k + 1] : IRI(RDF + 'nil') });
      });
      return nodes[0];
    }
    /* expressions */
    constraint() {
      if (this.isP('(')) { this.next(); const e = this.expr(); this.expectP(')', "조건을 닫는 ')'가 필요합니다."); return e; }
      if (this.isBuiltinStart() || this.peek().k === 'pname' || this.peek().k === 'iri') return this.primary();
      this.fail("FILTER 다음에는 괄호로 감싼 조건이 와야 합니다. 예: FILTER (?year > 1955)", this.peek());
    }
    expr() { return this.orExpr(); }
    orExpr() { let e = this.andExpr(); while (this.eatP('||')) e = { type: 'or', a: e, b: this.andExpr() }; return e; }
    andExpr() { let e = this.relExpr(); while (this.eatP('&&')) e = { type: 'and', a: e, b: this.relExpr() }; return e; }
    relExpr() {
      const a = this.addExpr();
      const t = this.peek();
      if (t.k === 'p' && ['=', '!=', '<', '>', '<=', '>='].includes(t.v)) { this.next(); return { type: 'cmp', op: t.v, a, b: this.addExpr() }; }
      if (this.isW('IN')) { this.next(); return { type: 'in', a, list: this.argList(), not: false }; }
      if (this.isW('NOT') && this.isW('IN', 1)) { this.next(); this.next(); return { type: 'in', a, list: this.argList(), not: true }; }
      return a;
    }
    addExpr() {
      let e = this.mulExpr();
      for (;;) {
        if (this.isP('+') || this.isP('-')) { const op = this.next().v; e = { type: 'arith', op, a: e, b: this.mulExpr() }; }
        else if (this.peek().k === 'num' && /^[+-]/.test(this.peek().v)) { const t = this.next(); e = { type: 'arith', op: '+', a: e, b: { type: 'term', term: LIT(t.v, t.dt) } }; }
        else return e;
      }
    }
    mulExpr() {
      let e = this.unary();
      while (this.isP('*') || this.isP('/')) { const op = this.next().v; e = { type: 'arith', op, a: e, b: this.unary() }; }
      return e;
    }
    unary() {
      if (this.eatP('!')) return { type: 'not', a: this.unary() };
      if (this.eatP('-')) return { type: 'neg', a: this.unary() };
      if (this.eatP('+')) return this.unary();
      return this.primary();
    }
    argList() {
      this.expectP('(', "'('가 필요합니다.");
      const args = [];
      if (this.eatP(')')) return args;
      do { args.push(this.expr()); } while (this.eatP(','));
      this.expectP(')', "인자 목록을 닫는 ')'가 필요합니다.");
      return args;
    }
    primary() {
      const t = this.peek();
      if (this.eatP('(')) { const e = this.expr(); this.expectP(')', "')'가 필요합니다."); return e; }
      if (t.k === 'var') { this.next(); return { type: 'var', v: t.v }; }
      if (t.k === 'iri' || t.k === 'pname') {
        this.next();
        const iri = t.k === 'iri' ? IRI(this.resolveIri(t.v)) : this.pname(t);
        if (this.isP('(')) return { type: 'cast', iri: iri.v, args: this.argList(), pos: t.pos };
        return { type: 'term', term: iri };
      }
      const l = this.literal();
      if (l) return { type: 'term', term: l };
      if (t.k === 'word') {
        const w = t.v.toUpperCase();
        if (w === 'NOT' && this.isW('EXISTS', 1)) { this.next(); this.next(); return { type: 'exists', not: true, group: this.group() }; }
        if (w === 'EXISTS') { this.next(); return { type: 'exists', not: false, group: this.group() }; }
        if (AGGS.has(w)) {
          this.next();
          this.expectP('(', `${w} 다음에는 '('가 와야 합니다.`);
          const distinct = this.eatW('DISTINCT');
          let arg = null, star = false, sep = ' ';
          if (this.eatP('*')) { if (w !== 'COUNT') this.fail('*는 COUNT(*)에서만 쓸 수 있습니다.', t); star = true; } else arg = this.expr();
          if (w === 'GROUP_CONCAT' && this.eatP(';')) {
            if (!this.eatW('SEPARATOR')) this.fail('GROUP_CONCAT(?x ; SEPARATOR=", ") 형태로 씁니다.', this.peek());
            this.expectP('=');
            const st = this.next();
            if (st.k !== 'str') this.fail('SEPARATOR에는 문자열을 줍니다.', st);
            sep = st.v;
          }
          this.expectP(')', `${w}(…)를 닫는 ')'가 필요합니다.`);
          return { type: 'agg', name: w, distinct, arg, star, sep };
        }
        if (BUILTINS[w] !== undefined) {
          this.next();
          const args = this.argList();
          const ar = BUILTINS[w];
          const ok = ar === -1 ? true : Array.isArray(ar) ? args.length >= ar[0] && args.length <= ar[1] : args.length === ar;
          if (!ok) this.fail(`${w} 함수의 인자 개수가 맞지 않습니다.`, t);
          return { type: 'call', name: w, args, pos: t.pos };
        }
        if (t.v === 'a') this.fail("식 안에서는 'a'를 쓸 수 없습니다.", t);
        this.fail(`알 수 없는 함수나 단어입니다: '${t.v}'`, t);
      }
      this.fail('식(변수, 값, 함수 호출)이 필요합니다.', t);
    }
  }
  const parseSparql = (src, prefixes) => new SparqlParser(src, prefixes).parse();

  /* ================================================================ */
  /* Evaluator                                                         */
  /* ================================================================ */
  class ExprError extends Error {}
  const EE = (m) => new ExprError(m || 'type error');

  function ebv(t) {
    if (!t) throw EE();
    if (t.t !== 'lit') throw EE();
    if (t.dt === XSD + 'boolean') return t.v === 'true' || t.v === '1';
    if (isNum(t)) { const x = numVal(t); return !(x === 0 || Number.isNaN(x)); }
    if (isStr(t)) return t.v.length > 0;
    throw EE();
  }
  function numLit(x, a, b, op) {
    const types = [a.dt, b ? b.dt : a.dt];
    let dt = XSD + 'decimal';
    if (types.some((d) => d === XSD + 'double' || d === XSD + 'float')) dt = XSD + 'double';
    else if (types.every((d) => INT_TYPES.has(d)) && op !== '/') dt = XSD + 'integer';
    if (!Number.isFinite(x)) throw EE('division');
    let v;
    if (dt === XSD + 'integer') v = String(Math.trunc(x));
    else if (dt === XSD + 'decimal') { v = String(Math.round(x * 1e9) / 1e9); if (!v.includes('.')) v += '.0'; }
    else v = x.toExponential().replace('e+', 'E').replace('e', 'E');
    return LIT(v, dt);
  }
  function sameTerm(a, b) { return tkey(a) === tkey(b); }

  function orderCmp(a, b) {
    const rank = (x) => (!x ? 0 : x.t === 'bnode' ? 1 : x.t === 'iri' ? 2 : 3);
    const ra = rank(a), rb = rank(b);
    if (ra !== rb) return ra - rb;
    if (!a) return 0;
    if (isNum(a) && isNum(b)) return numVal(a) - numVal(b);
    return a.v < b.v ? -1 : a.v > b.v ? 1 : 0;
  }

  const sol0 = () => ({ b: Object.create(null), tr: [] });
  function extend(m, v, term) { const b = Object.assign(Object.create(null), m.b); b[v] = term; return { b, tr: m.tr }; }
  function compatible(a, b) { for (const k in a.b) if (k in b.b && !sameTerm(a.b[k], b.b[k])) return false; return true; }
  function joinSol(a, b) { return { b: Object.assign(Object.create(null), a.b, b.b), tr: a.tr.concat(b.tr) }; }

  function patternVars(group, acc = new Set()) {
    for (const el of group.elements) {
      if (el.type === 'bgp') for (const tp of el.triples) for (const x of [tp.s, tp.p, tp.o]) if (x && x.t === 'var') acc.add(x.v);
      if (el.type === 'optional' || el.type === 'minus' || el.type === 'group' || el.type === 'service') patternVars(el.group, acc);
      if (el.type === 'union') el.alts.forEach((g) => patternVars(g, acc));
      if (el.type === 'bind') acc.add(el.v);
      if (el.type === 'values') el.vars.forEach((v) => acc.add(v));
      if (el.type === 'subquery') {
        const q = el.query;
        if (q.star) patternVars(q.where, acc); else q.projection.forEach((p) => acc.add(p.v));
      }
    }
    return acc;
  }
  function exprVars(e, acc = new Set()) {
    if (!e || typeof e !== 'object') return acc;
    if (e.type === 'var') acc.add(e.v);
    if (e.type === 'exists') return acc;
    for (const k of ['a', 'b', 'arg']) if (e[k]) exprVars(e[k], acc);
    for (const k of ['args', 'list']) if (e[k]) e[k].forEach((x) => exprVars(x, acc));
    return acc;
  }
  const hasAgg = (e) => !!e && typeof e === 'object' && (e.type === 'agg' || ['a', 'b', 'arg'].some((k) => hasAgg(e[k])) || ['args', 'list'].some((k) => (e[k] || []).some(hasAgg)));

  class Exec {
    constructor(graph, opts = {}) {
      this.main = graph;
      this.g = graph;
      this.services = opts.services || {};
      this.prefixes = opts.prefixes || {};
      this.warnings = new Set();
      this.bseq = 0;
      this.bgpTrace = null;
    }
    res(x, m) {
      if (!x) return null;
      if (x.t === 'var') return m.b[x.v] || null;
      return x;
    }
    bindTerm(m, pat, val) {
      if (pat.t !== 'var') return m;
      const cur = m.b[pat.v];
      if (cur) return sameTerm(cur, val) ? m : null;
      return extend(m, pat.v, val);
    }
    evalBGP(triples, sols) {
      const trace = this.bgpTrace && !this.bgpTrace.done ? this.bgpTrace : null;
      for (const tp of triples) {
        const next = [];
        for (const m of sols) {
          const s = this.res(tp.s, m), o = this.res(tp.o, m);
          if (tp.p.t === 'path') {
            for (const [ps, po, tr] of this.pathPairs(tp.p.path, s, o)) {
              let m2 = this.bindTerm(m, tp.s, ps);
              if (m2) m2 = this.bindTerm(m2, tp.o, po);
              if (m2) next.push(this.g === this.main ? { b: m2.b, tr: m.tr.concat(tr) } : m2);
            }
            continue;
          }
          const p = this.res(tp.p, m);
          for (const idx of this.g.find(s, p, o)) {
            const t = this.g.triples[idx];
            let m2 = this.bindTerm(m, tp.s, t.s);
            if (m2) m2 = this.bindTerm(m2, tp.p, t.p);
            if (m2) m2 = this.bindTerm(m2, tp.o, t.o);
            if (m2) next.push(this.g === this.main ? { b: m2.b, tr: m.tr.concat([idx]) } : m2);
          }
        }
        sols = next;
        if (trace) trace.push({ tp, n: sols.length });
      }
      if (trace) trace.done = true;
      return sols;
    }
    /* property paths → array of [s, o, triple-indices] */
    pathPairs(path, s, o) {
      const g = this.g;
      const main = g === this.main;
      switch (path.pt) {
        case 'link':
          return g.find(s, path.iri, o).map((i) => [g.triples[i].s, g.triples[i].o, main ? [i] : []]);
        case 'inv':
          return this.pathPairs(path.p, o, s).map(([a, b, tr]) => [b, a, tr]);
        case 'alt':
          return path.a.flatMap((p) => this.pathPairs(p, s, o));
        case 'seq': {
          const [first, ...restSeq] = path.a;
          const rest = restSeq.length > 1 ? { pt: 'seq', a: restSeq } : restSeq[0];
          const out = [];
          if (!s && o) {
            const last = path.a[path.a.length - 1];
            const init = path.a.length > 2 ? { pt: 'seq', a: path.a.slice(0, -1) } : path.a[0];
            for (const [y, z, tr1] of this.pathPairs(last, null, o)) for (const [x, , tr2] of this.pathPairs(init, null, y)) out.push([x, z, tr2.concat(tr1)]);
            return out;
          }
          for (const [x, y, tr1] of this.pathPairs(first, s, null)) for (const [, z, tr2] of this.pathPairs(rest, y, o)) out.push([x, z, tr1.concat(tr2)]);
          return out;
        }
        case 'mod': {
          const step = (x, fwd) => (fwd ? this.pathPairs(path.p, x, null).map(([, b, tr]) => [b, tr]) : this.pathPairs(path.p, null, x).map(([a, , tr]) => [a, tr]));
          const reach = (start, fwd) => {
            const seen = new Map();
            if (path.m !== '+') seen.set(tkey(start), [start, []]);
            let frontier = [[start, []]];
            let depth = 0;
            while (frontier.length && (path.m !== '?' || depth < 1)) {
              depth++;
              const nf = [];
              for (const [x, tr] of frontier) for (const [y, tr2] of step(x, fwd)) {
                const k = tkey(y);
                if (seen.has(k)) continue;
                const t2 = tr.concat(tr2);
                seen.set(k, [y, t2]);
                nf.push([y, t2]);
              }
              frontier = nf;
            }
            return [...seen.values()];
          };
          if (s) {
            const r = reach(s, true).map(([y, tr]) => [s, y, tr]);
            return o ? r.filter(([, y]) => sameTerm(y, o)) : r;
          }
          if (o) return reach(o, false).map(([x, tr]) => [x, o, tr]);
          return g.nodes().flatMap((x) => reach(x, true).map(([y, tr]) => [x, y, tr]));
        }
      }
      return [];
    }
    evalGroup(group, input) {
      let sols = input;
      const filters = [];
      for (const el of group.elements) {
        switch (el.type) {
          case 'bgp': sols = this.evalBGP(el.triples, sols); break;
          case 'filter': filters.push(el.expr); break;
          case 'optional':
            sols = sols.flatMap((m) => { const r = this.evalGroup(el.group, [m]); return r.length ? r : [m]; });
            break;
          case 'union':
            sols = sols.flatMap((m) => el.alts.flatMap((a) => this.evalGroup(a, [m])));
            break;
          case 'group': sols = this.evalGroup(el.group, sols); break;
          case 'minus': {
            const right = this.evalGroup(el.group, [sol0()]);
            sols = sols.filter((m) => !right.some((r) => compatible(m, r) && Object.keys(r.b).some((k) => k in m.b)));
            break;
          }
          case 'bind':
            sols = sols.map((m) => {
              if (m.b[el.v]) throw new RdfError(`BIND의 ?${el.v}는 이미 앞의 패턴에서 값이 정해진 변수입니다. 새 이름을 쓰세요.`, 0);
              try { return extend(m, el.v, this.evalExpr(el.expr, m)); } catch (e) { if (e instanceof ExprError) return m; throw e; }
            });
            break;
          case 'values': {
            const rows = el.rows.map((r) => { const s = sol0(); el.vars.forEach((v, k) => { if (r[k]) s.b[v] = r[k]; }); return s; });
            sols = sols.flatMap((m) => rows.filter((r) => compatible(m, r)).map((r) => joinSol(m, r)));
            break;
          }
          case 'service': {
            const sg = this.services[el.iri];
            if (!sg) {
              if (el.silent) break;
              throw new RdfError(`이 실습 환경에는 <${el.iri}> 엔드포인트가 없습니다. 사용할 수 있는 엔드포인트: ${Object.keys(this.services).map((x) => '<' + x + '>').join(', ') || '(없음)'}`, 0);
            }
            const saved = this.g;
            this.g = sg;
            try { sols = sols.flatMap((m) => this.evalGroup(el.group, [m])); } finally { this.g = saved; }
            break;
          }
          case 'subquery': {
            const r = this.select(el.query, [sol0()], true);
            sols = sols.flatMap((m) => r.filter((x) => compatible(m, x)).map((x) => joinSol(m, x)));
            break;
          }
        }
      }
      if (filters.length) sols = sols.filter((m) => filters.every((f) => this.test(f, m)));
      return sols;
    }
    test(e, m, group) {
      try { return ebv(this.evalExpr(e, m, group)); } catch (err) { if (err instanceof ExprError) return false; throw err; }
    }
    cmp(op, a, b) {
      if (op === '=' || op === '!=') {
        let eq;
        if (a.t === 'lit' && b.t === 'lit') {
          if (isNum(a) && isNum(b)) eq = numVal(a) === numVal(b);
          else if (a.dt === b.dt && a.lang === b.lang) eq = a.v === b.v;
          else if ((DATE_TYPES.has(a.dt) && isStr(b)) || (DATE_TYPES.has(b.dt) && isStr(a))) { this.warnDate(a, b); throw EE(); }
          else if (isNum(a) !== isNum(b) && (isStr(a) || isStr(b))) { this.warnNumStr(); throw EE(); }
          else eq = false;
        } else eq = sameTerm(a, b);
        return bool(op === '=' ? eq : !eq);
      }
      let c;
      if (isNum(a) && isNum(b)) c = numVal(a) - numVal(b);
      else if (isStr(a) && isStr(b)) c = a.v < b.v ? -1 : a.v > b.v ? 1 : 0;
      else if (a.t === 'lit' && b.t === 'lit' && a.dt === b.dt && (DATE_TYPES.has(a.dt) || a.dt === XSD + 'boolean')) c = a.v < b.v ? -1 : a.v > b.v ? 1 : 0;
      else {
        if (a.t === 'lit' && b.t === 'lit') {
          if ((DATE_TYPES.has(a.dt) && isStr(b)) || (DATE_TYPES.has(b.dt) && isStr(a))) this.warnDate(a, b);
          else if ((isNum(a) && isStr(b)) || (isStr(a) && isNum(b))) this.warnNumStr();
        }
        throw EE();
      }
      return bool(op === '<' ? c < 0 : op === '>' ? c > 0 : op === '<=' ? c <= 0 : c >= 0);
    }
    warnDate(a, b) {
      const d = DATE_TYPES.has(a.dt) ? a : b;
      this.warnings.add(`날짜 값(${compactIri(d.dt, this.prefixes)} 타입)을 타입 없는 문자열과 비교했습니다. SPARQL은 이 비교를 오류로 보고 그 행을 버립니다. "1960-01-01"^^xsd:date처럼 데이터 타입을 붙이세요.`);
    }
    warnNumStr() { this.warnings.add('숫자와 문자열을 비교했습니다. SPARQL은 이 비교를 오류로 보고 그 행을 버립니다. 숫자는 따옴표 없이 쓰세요.'); }
    evalExpr(e, m, group) {
      switch (e.type) {
        case 'var': { const v = m.b[e.v]; if (!v) throw EE('unbound'); return v; }
        case 'term': return e.term;
        case 'or': {
          let err = null;
          for (const x of [e.a, e.b]) { try { if (ebv(this.evalExpr(x, m, group))) return TRUE; } catch (z) { if (!(z instanceof ExprError)) throw z; err = z; } }
          if (err) throw err;
          return FALSE;
        }
        case 'and': {
          let err = null;
          for (const x of [e.a, e.b]) { try { if (!ebv(this.evalExpr(x, m, group))) return FALSE; } catch (z) { if (!(z instanceof ExprError)) throw z; err = z; } }
          if (err) throw err;
          return TRUE;
        }
        case 'not': return bool(!ebv(this.evalExpr(e.a, m, group)));
        case 'neg': { const a = this.evalExpr(e.a, m, group); if (!isNum(a)) throw EE(); return numLit(-numVal(a), a, null, '-'); }
        case 'cmp': return this.cmp(e.op, this.evalExpr(e.a, m, group), this.evalExpr(e.b, m, group));
        case 'in': {
          const a = this.evalExpr(e.a, m, group);
          let found = false;
          for (const x of e.list) { try { if (ebv(this.cmp('=', a, this.evalExpr(x, m, group)))) { found = true; break; } } catch (z) { if (!(z instanceof ExprError)) throw z; } }
          return bool(e.not ? !found : found);
        }
        case 'arith': {
          const a = this.evalExpr(e.a, m, group), b = this.evalExpr(e.b, m, group);
          if (!isNum(a) || !isNum(b)) throw EE();
          const x = numVal(a), y = numVal(b);
          const r = e.op === '+' ? x + y : e.op === '-' ? x - y : e.op === '*' ? x * y : y === 0 ? NaN : x / y;
          return numLit(r, a, b, e.op);
        }
        case 'exists': {
          const r = this.evalGroup(e.group, [m]);
          return bool(e.not ? r.length === 0 : r.length > 0);
        }
        case 'agg': return this.aggregate(e, group);
        case 'cast': return this.cast(e, m, group);
        case 'call': return this.call(e, m, group);
      }
      throw EE();
    }
    aggregate(e, group) {
      if (!group) throw new RdfError(`${e.name}(…) 같은 집계 함수는 SELECT의 (식 AS ?이름), HAVING, ORDER BY에서만 쓸 수 있습니다.`, 0);
      let vals;
      if (e.star) vals = group.map(() => TRUE);
      else {
        vals = [];
        for (const s of group) { try { vals.push(this.evalExpr(e.arg, s)); } catch (z) { if (!(z instanceof ExprError)) throw z; } }
      }
      if (e.distinct) { const seen = new Set(); vals = vals.filter((v) => { const k = tkey(v); if (seen.has(k)) return false; seen.add(k); return true; }); }
      switch (e.name) {
        case 'COUNT': return LIT(String(e.star && e.distinct ? new Set(group.map((s) => Object.keys(s.b).sort().map((k) => k + '=' + tkey(s.b[k])).join('|'))).size : vals.length), XSD + 'integer');
        case 'SUM': {
          if (!vals.length) return LIT('0', XSD + 'integer');
          if (!vals.every(isNum)) throw EE();
          let acc = vals[0];
          for (const v of vals.slice(1)) acc = numLit(numVal(acc) + numVal(v), acc, v, '+');
          return acc;
        }
        case 'AVG': {
          if (!vals.length) return LIT('0', XSD + 'integer');
          if (!vals.every(isNum)) throw EE();
          const sum = vals.reduce((a, v) => a + numVal(v), 0);
          return numLit(sum / vals.length, vals[0], vals[0], '/');
        }
        case 'MIN': case 'MAX': {
          if (!vals.length) throw EE();
          return vals.reduce((a, v) => ((e.name === 'MIN' ? orderCmp(v, a) < 0 : orderCmp(v, a) > 0) ? v : a));
        }
        case 'SAMPLE': if (!vals.length) throw EE(); return vals[0];
        case 'GROUP_CONCAT': return LIT(vals.map((v) => v.v).join(e.sep));
      }
      throw EE();
    }
    cast(e, m, group) {
      const a = this.evalExpr(e.args[0], m, group);
      const dt = e.iri;
      if (a.t === 'bnode') throw EE();
      const lexv = a.v;
      if (dt === XSD + 'string') return LIT(lexv);
      if (INT_TYPES.has(dt)) { const x = Number(lexv); if (!Number.isFinite(x)) throw EE(); return LIT(String(Math.trunc(x)), XSD + 'integer'); }
      if (dt === XSD + 'decimal' || dt === XSD + 'double' || dt === XSD + 'float') { const x = Number(lexv); if (!Number.isFinite(x)) throw EE(); return numLit(x, LIT('0', dt), null, '+'); }
      if (dt === XSD + 'boolean') return bool(lexv === 'true' || lexv === '1');
      if (dt === XSD + 'date' || dt === XSD + 'dateTime') return LIT(lexv, dt);
      throw new RdfError(`이 학습용 엔진은 ${compactIri(dt, this.prefixes)}(…) 함수를 지원하지 않습니다.`, e.pos);
    }
    call(e, m, group) {
      const N = e.name;
      if (N === 'BOUND') { if (e.args[0].type !== 'var') throw EE(); return bool(!!m.b[e.args[0].v]); }
      if (N === 'IF') { return ebv(this.evalExpr(e.args[0], m, group)) ? this.evalExpr(e.args[1], m, group) : this.evalExpr(e.args[2], m, group); }
      if (N === 'COALESCE') { for (const x of e.args) { try { return this.evalExpr(x, m, group); } catch (z) { if (!(z instanceof ExprError)) throw z; } } throw EE(); }
      const A = e.args.map((x) => this.evalExpr(x, m, group));
      const s0 = () => { if (A[0].t !== 'lit') throw EE(); return A[0].v; };
      const sameLit = (v) => LIT(v, A[0].lang ? null : XSD + 'string', A[0].lang);
      switch (N) {
        case 'STR': if (A[0].t === 'bnode') throw EE(); return LIT(A[0].v);
        case 'LANG': if (A[0].t !== 'lit') throw EE(); return LIT(A[0].lang || '');
        case 'LANGMATCHES': { const l = s0().toLowerCase(), r = A[1].v.toLowerCase(); return bool(r === '*' ? l !== '' : l === r || l.startsWith(r + '-')); }
        case 'DATATYPE': if (A[0].t !== 'lit') throw EE(); return IRI(A[0].dt);
        case 'IRI': case 'URI': if (A[0].t === 'iri') return A[0]; return IRI(s0());
        case 'ABS': case 'CEIL': case 'FLOOR': case 'ROUND': {
          if (!isNum(A[0])) throw EE();
          const f = { ABS: Math.abs, CEIL: Math.ceil, FLOOR: Math.floor, ROUND: Math.round }[N];
          return numLit(f(numVal(A[0])), A[0], null, '+');
        }
        case 'CONCAT': return LIT(A.map((x) => { if (x.t !== 'lit') throw EE(); return x.v; }).join(''));
        case 'STRLEN': return LIT(String([...s0()].length), XSD + 'integer');
        case 'UCASE': return sameLit(s0().toUpperCase());
        case 'LCASE': return sameLit(s0().toLowerCase());
        case 'CONTAINS': return bool(s0().includes(A[1].v));
        case 'STRSTARTS': return bool(s0().startsWith(A[1].v));
        case 'STRENDS': return bool(s0().endsWith(A[1].v));
        case 'STRBEFORE': { const s = s0(), k = s.indexOf(A[1].v); return k < 0 ? LIT('') : sameLit(s.slice(0, k)); }
        case 'STRAFTER': { const s = s0(), k = s.indexOf(A[1].v); return k < 0 ? LIT('') : sameLit(s.slice(k + A[1].v.length)); }
        case 'SUBSTR': { const chars = [...s0()]; const st = Math.round(numVal(A[1])) - 1; const len = A[2] ? Math.round(numVal(A[2])) : chars.length; return sameLit(chars.slice(Math.max(st, 0), Math.max(st, 0) + len + Math.min(st, 0)).join('')); }
        case 'REPLACE': { let re; try { re = new RegExp(A[1].v, 'g' + (A[3] ? A[3].v.replace(/[^imsu]/g, '') : '')); } catch { throw EE(); } return sameLit(s0().replace(re, A[2].v.replace(/\$(\d)/g, '$$$1'))); }
        case 'REGEX': { let re; try { re = new RegExp(A[1].v, A[2] ? A[2].v.replace(/[^imsu]/g, '') : ''); } catch { throw EE(); } return bool(re.test(s0())); }
        case 'YEAR': case 'MONTH': case 'DAY': {
          const mm = /^(-?\d{4,})-(\d{2})-(\d{2})/.exec(s0());
          if (!mm) { if (N === 'YEAR' && /^\d{4}$/.test(A[0].v)) return LIT(A[0].v, XSD + 'integer'); throw EE(); }
          return LIT(String(parseInt(mm[N === 'YEAR' ? 1 : N === 'MONTH' ? 2 : 3], 10)), XSD + 'integer');
        }
        case 'ISIRI': case 'ISURI': return bool(A[0].t === 'iri');
        case 'ISBLANK': return bool(A[0].t === 'bnode');
        case 'ISLITERAL': return bool(A[0].t === 'lit');
        case 'ISNUMERIC': return bool(isNum(A[0]));
        case 'SAMETERM': return bool(sameTerm(A[0], A[1]));
        case 'STRDT': return LIT(s0(), A[1].v);
        case 'STRLANG': return LIT(s0(), null, A[1].v);
      }
      throw EE();
    }
    /* query forms */
    staticChecks(q) {
      const vars = patternVars(q.where);
      const walk = (group) => {
        for (const el of group.elements) {
          if (el.type === 'filter') for (const v of exprVars(el.expr)) if (!vars.has(v)) this.warnings.add(`FILTER에 쓴 ?${v}는 그래프 패턴 어디에도 나오지 않습니다. 패턴이 값을 정해 주지 않은 변수는 항상 바인딩이 없으므로 이 FILTER를 통과하는 행이 없습니다. 변수의 의미는 이름이 아니라 패턴의 트리플이 정합니다.`);
          if (el.group) walk(el.group);
          if (el.alts) el.alts.forEach(walk);
        }
      };
      walk(q.where);
      if (q.form === 'select' && !q.star) for (const p of q.projection) if (!p.expr && !vars.has(p.v) && !q.groupBy.some((g) => g.v === p.v)) this.warnings.add(`SELECT의 ?${p.v}는 WHERE 패턴에 나오지 않아서 이 열은 항상 비어 있습니다.`);
      if (q.form === 'construct') for (const tp of q.template) for (const x of [tp.s, tp.p, tp.o]) if (x.t === 'var' && !vars.has(x.v)) this.warnings.add(`CONSTRUCT 틀의 ?${x.v}는 WHERE 패턴에 나오지 않아서, 이 변수가 들어간 트리플은 만들어지지 않습니다.`);
    }
    order(rows, q) {
      if (!q.orderBy.length) return rows;
      const keyed = rows.map((r) => ({ r, k: q.orderBy.map((o) => { try { return this.evalExpr(o.expr, r, r.group); } catch (z) { if (z instanceof ExprError) return null; throw z; } }) }));
      keyed.sort((x, y) => {
        for (let i = 0; i < q.orderBy.length; i++) {
          const c = orderCmp(x.k[i], y.k[i]);
          if (c) return q.orderBy[i].desc ? -c : c;
        }
        return 0;
      });
      return keyed.map((x) => x.r);
    }
    select(q, input, asSolutions) {
      let sols = this.evalGroup(q.where, input);
      const aggMode = q.groupBy.length > 0 || q.projection.some((p) => hasAgg(p.expr)) || q.having.length > 0;
      let rows;
      if (aggMode) {
        const gvars = new Set(q.groupBy.filter((g) => g.v || g.expr.type === 'var').map((g) => g.v || g.expr.v));
        if (q.star) throw new RdfError('집계나 GROUP BY를 쓰는 질의에서는 SELECT *를 쓸 수 없습니다.', 0);
        for (const p of q.projection) if (!p.expr && !gvars.has(p.v)) {
          throw new RdfError(`집계(COUNT 등)를 쓰는 질의에서 ?${p.v}를 그대로 SELECT하려면 GROUP BY ?${p.v}로 묶어야 합니다. 묶지 않을 변수라면 집계 함수로 감싸세요.`, 0);
        }
        const groups = new Map();
        if (!q.groupBy.length) groups.set('', { b: Object.create(null), sols });
        else for (const m of sols) {
          const vals = q.groupBy.map((g) => { try { return this.evalExpr(g.expr, m); } catch (z) { if (z instanceof ExprError) return null; throw z; } });
          const k = vals.map(tkey).join('\u0001');
          if (!groups.has(k)) {
            const b = Object.create(null);
            q.groupBy.forEach((g, i) => { const name = g.v || (g.expr.type === 'var' ? g.expr.v : null); if (name && vals[i]) b[name] = vals[i]; });
            groups.set(k, { b, sols: [] });
          }
          groups.get(k).sols.push(m);
        }
        rows = [...groups.values()].map((g) => ({ b: g.b, tr: g.sols.flatMap((s) => s.tr), group: g.sols }));
        if (q.having.length) rows = rows.filter((r) => q.having.every((h) => this.test(h, r, r.group)));
      } else rows = sols;
      rows = this.order(rows, q);
      const columns = q.star ? [...patternVars(q.where)].filter((v) => !v.startsWith('_:')) : q.projection.map((p) => p.v);
      let out = rows.map((r) => {
        const b = Object.assign(Object.create(null), aggMode ? r.b : r.b);
        const res = Object.create(null);
        for (const p of (q.star ? columns.map((v) => ({ v })) : q.projection)) {
          if (p.expr) {
            try { const v = this.evalExpr(p.expr, { b, tr: r.tr }, r.group); res[p.v] = v; b[p.v] = v; } catch (z) { if (!(z instanceof ExprError)) throw z; }
          } else if (b[p.v]) res[p.v] = b[p.v];
        }
        return { b: res, tr: r.tr };
      });
      if (q.distinct) {
        const seen = new Set();
        out = out.filter((r) => { const k = columns.map((c) => tkey(r.b[c])).join('\u0001'); if (seen.has(k)) return false; seen.add(k); return true; });
      }
      if (q.offset) out = out.slice(q.offset);
      if (q.limit != null) out = out.slice(0, q.limit);
      if (asSolutions) return out;
      return { kind: 'select', columns, rows: out.map((r) => columns.map((c) => r.b[c] || null)), trace: new Set(out.flatMap((r) => r.tr)) };
    }
    run(q) {
      this.staticChecks(q);
      if (q.form === 'select') return this.select(q, [sol0()]);
      let sols = this.evalGroup(q.where, [sol0()]);
      if (q.form === 'ask') return { kind: 'ask', value: sols.length > 0, trace: new Set(sols.flatMap((s) => s.tr)) };
      sols = this.order(sols, q);
      if (q.offset) sols = sols.slice(q.offset);
      if (q.limit != null) sols = sols.slice(0, q.limit);
      const out = new Graph();
      let skipped = 0;
      sols.forEach((m) => {
        const bmap = new Map();
        const inst = (x) => {
          if (x.t === 'var') return m.b[x.v] || null;
          if (x.t === 'bnode') { if (!bmap.has(x.v)) bmap.set(x.v, BN('c' + ++this.bseq)); return bmap.get(x.v); }
          return x;
        };
        for (const tp of q.template) {
          const s = inst(tp.s), p = inst(tp.p), o = inst(tp.o);
          if (!s || !p || !o || s.t === 'lit' || p.t !== 'iri') { skipped++; continue; }
          out.add(s, p, o);
        }
      });
      out.prefixes = { ...this.prefixes };
      return { kind: 'construct', graph: out, solutions: sols.length, skipped, trace: new Set(sols.flatMap((s) => s.tr)) };
    }
  }

  function query(graph, src, opts = {}) {
    const prefixes = Object.assign({}, DEFAULT_PREFIXES, graph.prefixes || {}, opts.prefixes || {});
    const q = parseSparql(src, prefixes);
    const ex = new Exec(graph, { services: opts.services, prefixes: q.prefixes });
    if (opts.traceBGP) ex.bgpTrace = [];
    const res = ex.run(q);
    res.warnings = [...ex.warnings];
    res.prefixes = q.prefixes;
    res.bgpTrace = ex.bgpTrace;
    res.form = q.form;
    return res;
  }

  /* ================================================================ */
  /* Datasets, comparison, errors                                      */
  /* ================================================================ */
  const rdfSets = () => (window.MODULE_DATA && window.MODULE_DATA.rdf) || {};
  const cache = new Map();
  function build(ds) {
    if (typeof ds === 'string') {
      const name = ds;
      ds = rdfSets()[name];
      if (!ds) throw new Error(`RDF 데이터셋 '${name}'이 없습니다.`);
    }
    if (!ds) { const g = new Graph(); g.prefixes = { ...DEFAULT_PREFIXES }; return { graph: g, prefixes: g.prefixes, services: {}, ds: null }; }
    if (!cache.has(ds)) {
      const { graph, prefixes } = graphFromTurtle(ds.turtle, { prefixes: ds.basePrefixes });
      graph.prefixes = Object.assign({}, DEFAULT_PREFIXES, prefixes);
      const services = {};
      for (const [iri, ref] of Object.entries(ds.services || {})) services[iri] = build(ref).graph;
      cache.set(ds, { graph, services });
    }
    const c = cache.get(ds);
    return { graph: c.graph, prefixes: c.graph.prefixes, services: c.services, ds };
  }

  const FORM = { select: 'SELECT', ask: 'ASK', construct: 'CONSTRUCT' };
  function bnodeBlind(k) { return k.replace(/_:[^\s]+/g, '_:'); }
  // Exact check that some bijection between the blank nodes maps graph a onto graph b
  // (called only after the blank-node-blind triple multisets already agree).
  function bnodeIsomorphic(a, b) {
    const bn = (g) => [...new Set(g.triples.flatMap((t) => [t.s, t.o]).filter((x) => x.t === 'bnode').map((x) => x.v))];
    const A = bn(a), B = bn(b);
    if (A.length !== B.length) return false;
    if (!A.length) return true;
    if (A.length > 12) return true; // too large to search; accept the blind comparison
    const sig = (g, v) => g.triples.filter((t) => (t.s.t === 'bnode' && t.s.v === v) || (t.o.t === 'bnode' && t.o.v === v))
      .map((t) => (t.s.t === 'bnode' && t.s.v === v ? 'S' : '-') + (t.o.t === 'bnode' && t.o.v === v ? 'O' : '-') + bnodeBlind(tripleKey(t))).sort().join('\n');
    const sa = new Map(A.map((v) => [v, sig(a, v)])), sb = new Map(B.map((v) => [v, sig(b, v)]));
    const keysB = new Set(b.triples.map(tripleKey));
    const map = new Map(), used = new Set();
    const ren = (x) => (x.t === 'bnode' ? BN(map.get(x.v)) : x);
    const check = () => a.triples.every((t) => keysB.has(tripleKey({ s: ren(t.s), p: t.p, o: ren(t.o) })));
    const go = (i) => {
      if (i === A.length) return check();
      for (const w of B) {
        if (used.has(w) || sa.get(A[i]) !== sb.get(w)) continue;
        map.set(A[i], w); used.add(w);
        if (go(i + 1)) return true;
        map.delete(A[i]); used.delete(w);
      }
      return false;
    };
    return go(0);
  }
  function compareGraphs(a, b, prefixes) {
    const ka = a.triples.map((t) => bnodeBlind(tripleKey(t))).sort();
    const kb = b.triples.map((t) => bnodeBlind(tripleKey(t))).sort();
    const count = (arr) => arr.reduce((m, k) => m.set(k, (m.get(k) || 0) + 1), new Map());
    const ca = count(ka), cb = count(kb);
    const missing = [], extra = [];
    for (const [k, n] of cb) if ((ca.get(k) || 0) < n) missing.push(k);
    for (const [k, n] of ca) if ((cb.get(k) || 0) < n) extra.push(k);
    if (!missing.length && !extra.length) {
      return bnodeIsomorphic(a, b) ? { ok: true }
        : { ok: false, why: '트리플의 모양은 맞지만 블랭크 노드가 연결된 방식이 다릅니다. 같은 이름 없는 자원을 가리켜야 하는 곳에서 서로 다른 블랭크 노드를 쓰지 않았는지(또는 그 반대인지) 확인하세요.' };
    }
    const show = (keys, g) => {
      const t = g.triples.find((x) => bnodeBlind(tripleKey(x)) === keys[0]);
      return t ? `${fmt(t.s, prefixes)} ${fmt(t.p, prefixes)} ${fmt(t.o, prefixes)}` : keys[0];
    };
    const bits = [];
    if (missing.length) bits.push(`있어야 할 트리플 ${missing.length}개가 없습니다. 예: ${show(missing, b)}`);
    if (extra.length) bits.push(`기대하지 않은 트리플 ${extra.length}개가 있습니다. 예: ${show(extra, a)}`);
    return { ok: false, why: bits.join(' / '), missing: missing.length, extra: extra.length };
  }
  function compareResults(a, b, ordered) {
    if (a.kind !== b.kind) return { ok: false, why: `질의 형태가 다릅니다. 기대: ${FORM[b.kind]}, 내 질의: ${FORM[a.kind]}.` };
    if (a.kind === 'ask') return a.value === b.value ? { ok: true } : { ok: false, why: `ASK 결과가 다릅니다. 기대: ${b.value}, 내 결과: ${a.value}.` };
    if (a.kind === 'construct') return compareGraphs(a.graph, b.graph, b.graph.prefixes);
    if (a.columns.length !== b.columns.length) return { ok: false, why: `결과 열 개수가 다릅니다. 기대: ${b.columns.length}개, 내 결과: ${a.columns.length}개.` };
    let rowsA = a.rows;
    const sameNames = a.columns.slice().sort().join() === b.columns.slice().sort().join();
    if (sameNames) rowsA = a.rows.map((r) => b.columns.map((c) => r[a.columns.indexOf(c)]));
    if (rowsA.length !== b.rows.length) return { ok: false, why: `결과 행 개수가 다릅니다. 기대: ${b.rows.length}행, 내 결과: ${rowsA.length}행.${rowsA.length > b.rows.length ? ' 중복 행이 있다면 DISTINCT를 생각해 보세요.' : ''}` };
    const ka = rowsA.map((r) => r.map((x) => bnodeBlind(tkey(x))).join('\u0001'));
    const kb = b.rows.map((r) => r.map((x) => bnodeBlind(tkey(x))).join('\u0001'));
    const sa = ka.slice().sort(), sb = kb.slice().sort();
    const sameSet = sa.every((x, i) => x === sb[i]);
    if (!sameSet) return { ok: false, why: '값이 다른 행이 있습니다. 결과로 돌려주는 것이 IRI인지 리터럴(이름·숫자)인지, 조건이 맞는지 확인하세요.' };
    if (ordered && !ka.every((x, i) => x === kb[i])) return { ok: false, why: '값은 맞지만 순서가 다릅니다. ORDER BY를 확인하세요.' };
    return { ok: true };
  }
  function errorText(src, err) {
    if (!(err instanceof RdfError)) return '내부 오류: ' + err.message;
    if (!err.pos) return err.message;
    const pos = Math.min(err.pos, src.length);
    const before = src.slice(0, pos);
    const line = before.split('\n').length, col = pos - before.lastIndexOf('\n');
    return `${line}행 ${col}열: ${err.message}`;
  }

  /* ================================================================ */
  /* Rendering                                                         */
  /* ================================================================ */
  const SVGNS = 'http://www.w3.org/2000/svg';
  const s = (tag, attrs = {}, ...kids) => {
    const el = document.createElementNS(SVGNS, tag);
    for (const [k, v] of Object.entries(attrs)) if (v != null) el.setAttribute(k, v);
    for (const kid of kids) if (kid != null) el.append(kid.nodeType ? kid : document.createTextNode(kid));
    return el;
  };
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

  function shortLabel(x, prefixes, max = 18) {
    let t = x.t === 'lit' ? (x.dt === XSD + 'string' || x.lang ? '"' + x.v + '"' : x.v) : fmt(x, prefixes);
    if (t.startsWith(':')) t = t.slice(1);
    return t.length > max ? t.slice(0, max - 1) + '…' : t;
  }

  // Build a drawable model: nodes (resources, blank nodes, literal boxes) and edges (triples).
  function drawModel(graph, opts) {
    const { prefixes, hideLiterals, hideTypes, added } = opts;
    const nodes = new Map(), edges = [];
    const typeOf = new Map();
    const all = graph.triples.map((t, i) => ({ t, i, added: false })).concat((added || []).map((t, i) => ({ t, i: 'a' + i, added: true })));
    for (const { t } of all) if (t.p.t === 'iri' && t.p.v === RDF + 'type' && !typeOf.has(tkey(t.s))) typeOf.set(tkey(t.s), t.o);
    const node = (x) => {
      const k = tkey(x);
      if (!nodes.has(k)) nodes.set(k, { k, term: x, kind: x.t, lits: [] });
      return nodes.get(k);
    };
    for (const e of all) {
      const { t } = e;
      const sN = node(t.s);
      if (hideTypes && t.p.v === RDF + 'type' && !e.added) continue;
      if (opts.hidePreds && opts.hidePreds.has(t.p.v) && !e.added) { sN.lits.push(t); continue; }
      if (t.o.t === 'lit') {
        if (hideLiterals && !e.added) { sN.lits.push(t); continue; }
        const lk = 'L' + e.i;
        nodes.set(lk, { k: lk, term: t.o, kind: 'lit', owner: sN.k, lits: [] });
        edges.push({ a: sN.k, b: lk, t, i: e.i, added: e.added });
      } else {
        const oN = node(t.o);
        edges.push({ a: sN.k, b: oN.k, t, i: e.i, added: e.added });
      }
    }
    return { nodes, edges, typeOf };
  }

  function nodeSize(n, prefixes) {
    const lab = shortLabel(n.term, prefixes);
    const w = Math.max(n.kind === 'lit' ? 30 : 44, lab.length * 6.1 + 18);
    return { lab, w, h: n.kind === 'lit' ? 22 : 28 };
  }

  function layout(model, fixed, W, H, prefixes) {
    const pos = new Map();
    const ids = [...model.nodes.keys()];
    const free = [];
    let k = 0;
    for (const id of ids) {
      if (fixed.has(id)) { pos.set(id, { ...fixed.get(id), fixed: true }); continue; }
      const a = (k++ * 2.39996) % (2 * Math.PI), r = 50 + 12 * k;
      pos.set(id, { x: W / 2 + r * Math.cos(a), y: H / 2 + r * Math.sin(a) });
      free.push(id);
    }
    if (!free.length) return pos;
    const nb = new Map(ids.map((id) => [id, []]));
    for (const e of model.edges) { nb.get(e.a).push(e.b); nb.get(e.b).push(e.a); }
    for (const id of free) {
      const near = nb.get(id).filter((x) => pos.get(x).fixed);
      if (near.length) {
        const p = pos.get(id);
        const j = (id.length * 37) % 360 * Math.PI / 180;
        p.x = near.reduce((a, x) => a + pos.get(x).x, 0) / near.length + 70 * Math.cos(j);
        p.y = near.reduce((a, x) => a + pos.get(x).y, 0) / near.length + 50 * Math.sin(j);
      }
    }
    const size = new Map(ids.map((id) => [id, nodeSize(model.nodes.get(id), prefixes)]));
    const kk = Math.sqrt((W * H) / Math.max(ids.length, 1)) * 0.8;
    let temp = W / 8;
    for (let it = 0; it < 300; it++) {
      const disp = new Map(ids.map((id) => [id, { x: 0, y: 0 }]));
      for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
        const a = pos.get(ids[i]), b = pos.get(ids[j]);
        let dx = a.x - b.x, dy = (a.y - b.y) * 1.6; const d = Math.hypot(dx, dy) || 0.01;
        const pad = (size.get(ids[i]).w + size.get(ids[j]).w) / 4;
        const f = (kk * kk) / d + (d < pad + 20 ? (pad + 20 - d) * 4 : 0);
        dx /= d; dy /= d;
        disp.get(ids[i]).x += dx * f; disp.get(ids[i]).y += dy * f;
        disp.get(ids[j]).x -= dx * f; disp.get(ids[j]).y -= dy * f;
      }
      for (const e of model.edges) {
        if (e.a === e.b) continue;
        const a = pos.get(e.a), b = pos.get(e.b);
        let dx = a.x - b.x, dy = a.y - b.y; const d = Math.hypot(dx, dy) || 0.01;
        const f = (d * d) / kk * (model.nodes.get(e.b).kind === 'lit' ? 1.6 : 1);
        dx /= d; dy /= d;
        disp.get(e.a).x -= dx * f; disp.get(e.a).y -= dy * f;
        disp.get(e.b).x += dx * f; disp.get(e.b).y += dy * f;
      }
      for (const id of free) {
        const p = pos.get(id), dp = disp.get(id);
        dp.x += (W / 2 - p.x) * 0.02 * kk / 10; dp.y += (H / 2 - p.y) * 0.02 * kk / 10;
        const d = Math.hypot(dp.x, dp.y) || 0.01;
        p.x += (dp.x / d) * Math.min(d, temp); p.y += (dp.y / d) * Math.min(d, temp);
      }
      temp *= 0.985;
    }
    return pos;
  }

  function typeColors(model, order = []) {
    const seen = order.slice();
    for (const t of model.typeOf.values()) { const k = tkey(t); if (!seen.includes(k)) seen.push(k); }
    const m = new Map();
    seen.forEach((k, i) => m.set(k, i < 8 ? `var(--series-${i + 1})` : 'var(--text-2)'));
    return m;
  }

  let markerSeq = 0;
  // opts: { prefixes, pos: Map(key→{x,y}) | null, fixedQ: {qname: [x,y]}, highlight: Set(idx), added: [triples], addedLabel, hideLiterals, hideTypes, w, h, typeOrder, srcColors }
  function renderGraph(host, graph, opts = {}) {
    const prefixes = opts.prefixes || graph.prefixes || {};
    const mid = 'rdf' + (++markerSeq);
    host.innerHTML = '';
    const expandQ = (q) => { const m = /^([^:]*):(.*)$/.exec(q); return m && prefixes[m[1]] != null ? prefixes[m[1]] + m[2] : q; };
    const hidePreds = opts.hidePredicates ? new Set(opts.hidePredicates.map(expandQ)) : null;
    const model = drawModel(graph, { prefixes, hideLiterals: opts.hideLiterals, hideTypes: opts.hideTypes, added: opts.added, hidePreds });
    if (!model.nodes.size) { host.append(h('div', { class: 'cy-empty' }, '그래프가 비어 있습니다.')); return null; }
    const fixed = new Map();
    const resolveQ = (q) => {
      if (q.startsWith('_:')) return q;
      const m = /^([^:]*):(.*)$/.exec(q);
      if (m && prefixes[m[1]] != null) return '<' + prefixes[m[1]] + m[2] + '>';
      return '<' + q + '>';
    };
    for (const [q, xy] of Object.entries(opts.fixedQ || {})) fixed.set(resolveQ(q), { x: xy[0], y: xy[1] });
    if (opts.keep) for (const [k, p] of opts.keep) if (!fixed.has(k) && model.nodes.has(k)) fixed.set(k, p);
    const W = opts.w || 640, H = opts.h || 380;
    const pos = layout(model, fixed, W, H, prefixes);
    if (opts.keep) for (const [k, p] of pos) if (!opts.keep.has(k) && !k.startsWith('L')) opts.keep.set(k, { x: p.x, y: p.y });
    const colors = typeColors(model, (opts.typeOrder || []).map(resolveQ));
    const sizes = new Map([...model.nodes.keys()].map((k) => [k, nodeSize(model.nodes.get(k), prefixes)]));
    const xs = [], ys = [];
    for (const [k, p] of pos) { const z = sizes.get(k); xs.push(p.x - z.w / 2, p.x + z.w / 2); ys.push(p.y - z.h / 2, p.y + z.h / 2); }
    const minX = Math.min(...xs) - 16, maxX = Math.max(...xs) + 16, minY = Math.min(...ys) - 22, maxY = Math.max(...ys) + 14;
    const VW = maxX - minX, VH = maxY - minY;
    const svg = s('svg', { viewBox: `${minX} ${minY} ${VW} ${VH}`, width: VW, height: VH, role: 'img', 'aria-label': 'RDF 그래프' });
    const defs = s('defs');
    for (const [id, col] of [[mid + '-n', 'var(--text-2)'], [mid + '-h', 'var(--accent)'], [mid + '-a', 'var(--good)']]) {
      const m = s('marker', { id, viewBox: '0 0 10 10', refX: '9', refY: '5', markerUnits: 'userSpaceOnUse', markerWidth: '9', markerHeight: '9', orient: 'auto-start-reverse' });
      m.append(s('path', { d: 'M0,0 L10,5 L0,10 z', style: `fill:${col}` }));
      defs.append(m);
    }
    svg.append(defs);
    const hl = opts.highlight && opts.highlight.size ? opts.highlight : null;
    const hlNodes = new Set();
    if (hl) for (const e of model.edges) if (hl.has(e.i)) { hlNodes.add(e.a); hlNodes.add(e.b); }
    if (opts.added) for (const e of model.edges) if (e.added) { hlNodes.add(e.a); hlNodes.add(e.b); }
    const anyHl = hl || (opts.added && opts.added.length);
    // clip a ray from the node centre to the node's box border
    const border = (k, dx, dy) => {
      const p = pos.get(k), z = sizes.get(k);
      const hw = z.w / 2 + 2, hh = z.h / 2 + 2;
      const tx = dx ? hw / Math.abs(dx) : Infinity, ty = dy ? hh / Math.abs(dy) : Infinity;
      const t = Math.min(tx, ty);
      return { x: p.x + dx * t, y: p.y + dy * t };
    };
    const pairs = new Map();
    for (const e of model.edges) {
      const k = [e.a, e.b].sort().join('|');
      if (!pairs.has(k)) pairs.set(k, []);
      pairs.get(k).push(e);
    }
    const edgeLayer = s('g'), labelLayer = s('g'), nodeLayer = s('g');
    for (const list of pairs.values()) list.forEach((e, i) => {
      const on = hl ? hl.has(e.i) : false;
      const dim = anyHl && !on && !e.added;
      const col = e.added ? 'var(--good)' : on ? 'var(--accent)' : opts.srcColors && e.t.src != null ? opts.srcColors[e.t.src] : 'var(--text-2)';
      const A = pos.get(e.a), B = pos.get(e.b);
      const style = `stroke:${col};stroke-width:${on || e.added ? 2.2 : 1.3};opacity:${dim ? 0.2 : 1};fill:none${e.added ? ';stroke-dasharray:5 3' : ''}`;
      let d, lx, ly;
      if (e.a === e.b) {
        const z = sizes.get(e.a);
        d = `M${A.x - 10},${A.y - z.h / 2} C${A.x - 34},${A.y - 60} ${A.x + 34},${A.y - 60} ${A.x + 10},${A.y - z.h / 2 - 2}`;
        lx = A.x; ly = A.y - 52;
      } else {
        const [lo, hi] = [e.a, e.b].sort().map((x) => pos.get(x));
        const px = -(hi.y - lo.y), py = hi.x - lo.x, pl = Math.hypot(px, py) || 1;
        const off = (i - (list.length - 1) / 2) * 26;
        const cx = (A.x + B.x) / 2 + (px / pl) * off, cy = (A.y + B.y) / 2 + (py / pl) * off;
        const S = border(e.a, cx - A.x, cy - A.y), E = border(e.b, cx - B.x, cy - B.y);
        d = `M${S.x},${S.y} Q${cx},${cy} ${E.x},${E.y}`;
        lx = 0.25 * S.x + 0.5 * cx + 0.25 * E.x; ly = 0.25 * S.y + 0.5 * cy + 0.25 * E.y;
      }
      const path = s('path', { d, style, 'marker-end': `url(#${mid}-${e.added ? 'a' : on ? 'h' : 'n'})` });
      path.append(s('title', {}, `${fmt(e.t.s, prefixes)} ${fmt(e.t.p, prefixes)} ${fmt(e.t.o, prefixes)} .${e.added ? '  ' + (opts.addedLabel || '(CONSTRUCT로 새로 만든 트리플)') : ''}`));
      edgeLayer.append(path);
      labelLayer.append(s('text', { x: lx, y: ly, 'text-anchor': 'middle', 'dominant-baseline': 'middle', 'font-size': 9, 'font-weight': 600,
        style: `fill:${e.added ? 'var(--good)' : on ? 'var(--accent)' : 'var(--text-2)'};opacity:${dim ? 0.3 : 1};paint-order:stroke;stroke:var(--surface);stroke-width:3.5px;pointer-events:none` },
      shortLabel(e.t.p.v === RDF + 'type' ? IRI(RDF + 'type') : e.t.p, prefixes, 22)));
    });
    for (const [k, n] of model.nodes) {
      const p = pos.get(k), z = sizes.get(k);
      const on = hlNodes.has(k), dim = anyHl && !on;
      const ty = model.typeOf.get(k);
      const col = n.kind === 'lit' ? 'var(--border)' : ty ? colors.get(tkey(ty)) : 'var(--text-2)';
      const g = s('g', { style: `opacity:${dim ? 0.28 : 1};cursor:${opts.onClick ? 'pointer' : 'default'}` });
      const fill = on ? 'var(--accent-soft)' : n.kind === 'lit' ? 'var(--surface-2)' : 'var(--surface)';
      if (n.kind === 'lit') g.append(s('rect', { x: p.x - z.w / 2, y: p.y - z.h / 2, width: z.w, height: z.h, rx: 3, style: `fill:${fill};stroke:${on ? 'var(--accent)' : 'var(--text-2)'};stroke-width:1` }));
      else g.append(s('rect', { x: p.x - z.w / 2, y: p.y - z.h / 2, width: z.w, height: z.h, rx: z.h / 2,
        style: `fill:${fill};stroke:${on ? 'var(--accent)' : col};stroke-width:${on ? 2.6 : 2}${n.kind === 'bnode' ? ';stroke-dasharray:4 3' : ''}` }));
      g.append(s('text', { x: p.x, y: p.y + 1, 'text-anchor': 'middle', 'dominant-baseline': 'middle', 'font-size': n.kind === 'lit' ? 9 : 9.5, 'font-weight': n.kind === 'lit' ? 500 : 700,
        style: `fill:var(--text);pointer-events:none${n.kind === 'lit' ? ';font-family:var(--mono)' : ''}` }, z.lab));
      const tip = [fmt(n.term, prefixes)];
      if (n.kind === 'bnode') tip.push('(블랭크 노드: 전역 이름이 없는 자원)');
      for (const t of n.lits) tip.push(`  ${fmt(t.p, prefixes)} ${fmt(t.o, prefixes)}`);
      g.append(s('title', {}, tip.join('\n')));
      if (opts.onClick && n.kind !== 'lit') g.addEventListener('click', () => opts.onClick(n));
      nodeLayer.append(g);
    }
    svg.append(edgeLayer, labelLayer, nodeLayer);
    const legend = h('div', { class: 'viz-legend cy-legend' });
    const present = new Set([...model.typeOf.values()].map(tkey));
    for (const [tk, c] of colors) if (present.has(tk)) {
      const term = tk.startsWith('<') ? IRI(tk.slice(1, -1)) : BN(tk.slice(2));
      legend.append(h('span', { style: `--c:${c}` }, 'a ' + fmt(term, prefixes)));
    }
    if (opts.hideLiterals) legend.append(h('span', { class: 'small', style: '--c:transparent' }, '리터럴 값은 노드에 마우스를 올리면 보입니다'));
    host.append(legend, h('div', { class: 'cy-svg' }, svg));
    return pos;
  }

  function termCell(x, prefixes) {
    if (!x) return h('td', { class: 'muted' }, '(바인딩 없음)');
    return h('td', { class: x.t === 'lit' ? 'rdf-lit' : x.t === 'bnode' ? 'rdf-bnode' : '' }, fmt(x, prefixes));
  }
  function resultView(res, prefixes) {
    if (res.kind === 'ask') {
      return h('div', { class: 'rdf-ask ' + (res.value ? 'yes' : 'no') }, h('span', { class: 'tag ' + (res.value ? 'good' : 'bad') }, res.value ? 'true' : 'false'),
        ' ', res.value ? '패턴과 맞는 것이 하나 이상 있습니다.' : '패턴과 맞는 것이 하나도 없습니다.');
    }
    if (res.kind === 'construct') {
      const t = h('table', { class: 'cy-table' });
      t.append(h('tr', {}, h('th', {}, '주어'), h('th', {}, '술어'), h('th', {}, '목적어')));
      if (!res.graph.size) t.append(h('tr', {}, h('td', { colspan: 3, class: 'muted' }, '(만들어진 트리플 없음)')));
      for (const x of res.graph.triples.slice(0, 200)) t.append(h('tr', {}, termCell(x.s, prefixes), termCell(x.p, prefixes), termCell(x.o, prefixes)));
      return h('div', { class: 'cy-table-wrap' }, t);
    }
    const t = h('table', { class: 'cy-table' });
    t.append(h('tr', {}, ...res.columns.map((c) => h('th', {}, '?' + c))));
    if (!res.rows.length) t.append(h('tr', {}, h('td', { colspan: Math.max(res.columns.length, 1), class: 'muted' }, '(결과 없음)')));
    for (const r of res.rows.slice(0, 200)) t.append(h('tr', {}, ...r.map((x) => termCell(x, prefixes))));
    const wrap = h('div', { class: 'cy-table-wrap' }, t);
    if (res.rows.length > 200) wrap.append(h('div', { class: 'small' }, `… 처음 200행만 표시 (전체 ${res.rows.length}행)`));
    return wrap;
  }

  function codeArea(value, label) {
    const ta = h('textarea', { class: 'cy-code', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', 'aria-label': label });
    ta.value = value;
    const fit = () => { ta.rows = Math.max(3, ta.value.split('\n').length + 1); };
    ta.addEventListener('input', fit);
    ta.addEventListener('keydown', (e) => {
      if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); const s0 = ta.selectionStart; ta.setRangeText('  ', s0, ta.selectionEnd, 'end'); fit(); ta.dispatchEvent(new Event('input')); }
    });
    fit();
    ta.fit = fit;
    return ta;
  }
  function prefixNote(prefixes) {
    const extra = Object.entries(prefixes).filter(([p]) => !(p in DEFAULT_PREFIXES));
    return h('details', { class: 'small rdf-prefixes' }, h('summary', {}, '미리 선언된 접두사'),
      h('div', {}, '이 실습 환경은 아래 접두사를 미리 선언해 두므로 PREFIX 줄 없이 쓸 수 있습니다. 실제 SPARQL 질의에서는 PREFIX 선언이 필요합니다(자주 쓰는 접두사를 미리 선언해 두는 엔드포인트도 있습니다).'),
      h('pre', {}, h('code', {}, [...extra, ...Object.entries(DEFAULT_PREFIXES)].map(([p, ns]) => `PREFIX ${p}: <${ns}>`).join('\n'))));
  }

  /* ================================================================ */
  /* SPARQL playground                                                 */
  /* ================================================================ */
  function Playground(opts) {
    const { query: initial = '', examples = [], showGraph = true, runLabel = '▶ 실행', note, showTrace = false } = opts;
    let ds = opts.dataset;
    const el = h('div', { class: 'cy-pg rdf-pg' });
    const ta = codeArea(initial, 'SPARQL 질의');
    ta.addEventListener('input', () => el.dispatchEvent(new Event('edit')));
    ta.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); api.run(); } });
    const msg = h('div', { class: 'cy-msg' });
    const warn = h('div', { class: 'rdf-warn' });
    const traceHost = h('div');
    const resultHost = h('div');
    const graphHost = h('div', { class: 'cy-graph' });
    const runBtn = h('button', { class: 'primary', type: 'button', onclick: () => api.run() }, runLabel);
    const resetBtn = h('button', { type: 'button', onclick: () => { api.query = initial; el.dispatchEvent(new Event('edit')); api.run(); } }, '처음 질의로');
    el.append(ta, h('div', { class: 'btn-row' }, runBtn, resetBtn, h('span', { class: 'small', style: 'align-self:center' }, 'Ctrl/⌘ + Enter로 실행')));
    if (examples.length) el.append(h('div', { class: 'btn-row cy-examples' }, h('span', { class: 'small', style: 'align-self:center' }, '예시:'),
      ...examples.map((x) => h('button', { type: 'button', onclick: () => { api.query = x.query; el.dispatchEvent(new Event('edit')); api.run(); } }, x.label))));
    const prefixHost = h('div');
    el.append(prefixHost);
    if (note) el.append(h('div', { class: 'small', html: note }));
    el.append(msg, warn, traceHost, resultHost);
    if (showGraph) el.append(graphHost);
    const keep = new Map();
    const getB = () => build(ds);
    const draw = (res) => {
      if (!showGraph) return;
      const b = getB();
      const d = b.ds || {};
      renderGraph(graphHost, b.graph, { prefixes: b.prefixes, fixedQ: d.pos, keep, w: d.w, h: d.h, hideLiterals: d.hideLiterals, hideTypes: d.hideTypes, hidePredicates: d.hidePredicates, typeOrder: d.typeOrder,
        highlight: res && res.trace, added: res && res.kind === 'construct' ? res.graph.triples.filter((t) => !b.graph.has(t)) : null });
    };
    const api = {
      el,
      textarea: ta,
      get query() { return ta.value; },
      set query(v) { ta.value = v; ta.fit(); },
      setReadOnly(v) { ta.readOnly = v; },
      setDataset(d) {
        ds = d; keep.clear(); prefixHost.innerHTML = '';
        const b = getB();
        const row = h('div', { class: 'rdf-meta' }, prefixNote(b.prefixes));
        if (b.ds && b.ds.turtle) row.append(h('details', { class: 'small rdf-prefixes' }, h('summary', {}, `데이터 보기 (Turtle, 트리플 ${b.graph.size}개)`), h('pre', { class: 'rdf-nt' }, h('code', {}, b.ds.turtle.trim()))));
        prefixHost.append(row);
        draw(null);
      },
      execute(src = ta.value, dsOverride) {
        const b = build(dsOverride === undefined ? ds : dsOverride);
        return query(b.graph, src, { services: b.services, traceBGP: showTrace });
      },
      run() {
        msg.className = 'cy-msg'; warn.innerHTML = ''; resultHost.innerHTML = ''; traceHost.innerHTML = '';
        let res;
        try { res = api.execute(); } catch (err) {
          msg.className = 'cy-msg bad'; msg.textContent = errorText(ta.value, err);
          draw(null);
          el.dispatchEvent(new CustomEvent('ran', { detail: { error: err } }));
          return null;
        }
        const b = getB();
        const prefixes = res.prefixes;
        msg.className = 'cy-msg good';
        if (res.kind === 'select') msg.textContent = `${res.rows.length}행`;
        else if (res.kind === 'ask') msg.textContent = 'ASK 결과';
        else {
          const fresh = res.graph.triples.filter((t) => !b.graph.has(t)).length;
          msg.textContent = `CONSTRUCT: 트리플 ${res.graph.size}개를 만들었습니다` + (res.graph.size ? ` (그중 원래 데이터에 없던 것 ${fresh}개는 그래프에 초록 점선으로 표시)` : '') + '.';
        }
        for (const w of res.warnings) warn.append(h('div', { class: 'feedback show bad rdf-warning' }, h('strong', {}, '주의'), h('div', {}, w)));
        if (showTrace && res.bgpTrace && res.bgpTrace.length) {
          const t = h('table', { class: 'cy-table rdf-trace' }, h('tr', {}, h('th', {}, '순서'), h('th', {}, '트리플 패턴'), h('th', {}, '이 단계까지 남은 중간 결과')));
          res.bgpTrace.forEach((x, k) => t.append(h('tr', {}, h('td', {}, String(k + 1)), h('td', {}, [x.tp.s, x.tp.p, x.tp.o].map((y) => (y.t === 'path' ? '(경로)' : fmt(y, prefixes))).join(' ')), h('td', {}, `${x.n}개`))));
          const total = res.bgpTrace.reduce((a, x) => a + x.n, 0);
          traceHost.append(h('div', { class: 'small' }, `첫 번째 패턴 묶음의 단계별 중간 결과 (합계 ${total}개 — 엔진이 기억해야 했던 양)`), t);
        }
        resultHost.append(resultView(res, prefixes));
        draw(res);
        el.dispatchEvent(new CustomEvent('ran', { detail: { res } }));
        return res;
      },
      showBase() { draw(null); },
    };
    api.setDataset(ds);
    return api;
  }

  /* ================================================================ */
  /* Turtle editor (live parse → triples table / N-Triples / graph)    */
  /* ================================================================ */
  function TurtleEditor(opts) {
    const { text = '', views = ['graph', 'table', 'nt'], view: initialView, pos, w, hgt, note, prefixes: inherited } = opts;
    const el = h('div', { class: 'cy-pg rdf-pg' });
    const ta = codeArea(text, 'Turtle');
    const msg = h('div', { class: 'cy-msg' });
    const out = h('div');
    const LABEL = { graph: '그래프', table: '트리플 표', nt: 'N-Triples', turtle: '정리된 Turtle' };
    let view = initialView || views[0];
    const tabs = h('div', { class: 'btn-row rdf-tabs' }, ...views.map((v) => h('button', { type: 'button', 'data-v': v, onclick: () => { view = v; render(); } }, LABEL[v])));
    const resetBtn = h('button', { type: 'button', onclick: () => { api.text = text; render(); el.dispatchEvent(new Event('edit')); } }, '처음 상태로');
    el.append(ta, h('div', { class: 'btn-row' }, resetBtn, h('span', { class: 'small', style: 'align-self:center' }, '입력하면 바로 해석합니다')));
    if (note) el.append(h('div', { class: 'small', html: note }));
    el.append(msg);
    if (views.length > 1) el.append(tabs);
    el.append(out);
    const keep = new Map();
    let last = null, timer = null;
    function parse() {
      const r = graphFromTurtle(ta.value, { prefixes: inherited });
      r.graph.prefixes = Object.assign({}, DEFAULT_PREFIXES, r.prefixes);
      return r;
    }
    function render() {
      tabs.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.v === view));
      out.innerHTML = '';
      try { last = parse(); } catch (err) {
        last = null;
        msg.className = 'cy-msg bad'; msg.textContent = errorText(ta.value, err);
        el.dispatchEvent(new CustomEvent('parsed', { detail: { error: err } }));
        return;
      }
      const { graph, parsed } = last;
      msg.className = 'cy-msg good';
      msg.textContent = `트리플 ${graph.size}개` + (parsed > graph.size ? ` (중복 ${parsed - graph.size}개는 합쳐짐: 그래프는 트리플의 집합)` : '');
      const P = graph.prefixes;
      if (view === 'graph') {
        const host = h('div', { class: 'cy-graph' });
        out.append(host);
        renderGraph(host, graph, { prefixes: P, fixedQ: pos, keep, w, h: hgt });
      } else if (view === 'table') {
        const t = h('table', { class: 'cy-table' }, h('tr', {}, h('th', {}, '#'), h('th', {}, '주어'), h('th', {}, '술어'), h('th', {}, '목적어')));
        graph.triples.forEach((x, k) => t.append(h('tr', {}, h('td', { class: 'muted' }, String(k + 1)), termCell(x.s, P), termCell(x.p, P), termCell(x.o, P))));
        out.append(h('div', { class: 'cy-table-wrap' }, t));
      } else if (view === 'nt') {
        out.append(h('pre', { class: 'rdf-nt' }, h('code', {}, toNTriples(graph) || '(트리플 없음)')));
      } else {
        out.append(h('pre', { class: 'rdf-nt' }, h('code', {}, toTurtle(graph, P) || '(트리플 없음)')));
      }
      el.dispatchEvent(new CustomEvent('parsed', { detail: last }));
    }
    ta.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(render, 220); el.dispatchEvent(new Event('edit')); });
    const api = {
      el, textarea: ta,
      get text() { return ta.value; },
      set text(v) { ta.value = v; ta.fit(); },
      setReadOnly(v) { ta.readOnly = v; },
      parse, render,
      get result() { return last; },
    };
    render();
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

  // { type:'sparql', q, dataset, starter, solution, ordered, hint, explain }
  function SparqlQuestion(def, { mode = 'check', onSolved, id } = {}) {
    const root = h('div');
    root.append(h('div', { class: 'q-text', html: def.q }));
    const saved = mode === 'check' ? loadCode(id) : null;
    const pg = Playground({ dataset: def.dataset || null, query: saved ?? def.starter ?? '' });
    root.append(pg.el);
    const fb = feedbackBox();
    const actions = h('div', { class: 'q-actions' });
    let fails = 0;
    pg.el.addEventListener('edit', () => { if (mode === 'check') saveCode(id, pg.query); root.dispatchEvent(new Event('answer')); });
    function grade() {
      let mine;
      try { mine = pg.execute(); } catch (err) { return { ok: false, why: errorText(pg.query, err) }; }
      const ref = pg.execute(def.solution);
      const c = compareResults(mine, ref, !!def.ordered);
      if (!c.ok && mine.warnings.length) c.why += ' (위의 주의 메시지도 확인하세요.)';
      return c;
    }
    if (mode === 'check') {
      const gradeBtn = h('button', { class: 'primary', type: 'button' }, '채점하기');
      const showBtn = h('button', { type: 'button', style: 'display:none' }, '모범 답안 보기');
      gradeBtn.addEventListener('click', () => {
        pg.run();
        const g = grade();
        if (g.ok) { fb.set(true, '정답입니다.', (def.explain || '') + solutionHtml(def.solution)); showBtn.style.display = 'none'; onSolved && onSolved(); }
        else {
          fails++;
          fb.set(false, '아직 기대한 결과와 다릅니다.', esc(g.why) + (def.hint ? `<div style="margin-top:6px"><b>힌트</b> ${def.hint}</div>` : ''));
          if (fails >= 2) showBtn.style.display = '';
        }
      });
      showBtn.addEventListener('click', () => fb.set(false, '모범 답안', solutionHtml(def.solution) + '<div class="small">답안을 직접 입력해 실행해 보고, 자신의 질의와 무엇이 다른지 비교한 뒤 다시 채점하세요.</div>'));
      actions.append(gradeBtn, showBtn);
    }
    root.append(actions, fb);
    requestAnimationFrame(() => { if (pg.query.trim()) pg.run(); });
    return {
      el: root,
      answered: () => !!pg.query.trim() && pg.query.trim() !== (def.starter || '').trim(),
      score: () => (grade().ok ? 1 : 0),
      lockAndReveal() {
        pg.setReadOnly(true); pg.run();
        const g = grade();
        fb.set(g.ok, g.ok ? '정답' : '오답', (g.ok ? '' : esc(g.why) + '<br>') + (def.explain || '') + solutionHtml(def.solution));
        return g.ok ? 1 : 0;
      },
      solvedRestore() {
        fb.set(true, '이미 해결한 과제입니다.', (def.explain || '') + solutionHtml(def.solution));
        actions.innerHTML = '';
        actions.append(h('button', { type: 'button', onclick: () => root.dispatchEvent(new Event('reset')) }, '다시 풀기'));
      },
    };
  }

  // Expected values in tests are written as Turtle terms: ':Joe', '"Hamlet"', '1601', '"1955"^^xsd:gYear'.
  function parseTermStr(str, prefixes) {
    if (str === null) return null;
    if (typeof str === 'number') return LIT(String(str), Number.isInteger(str) ? XSD + 'integer' : XSD + 'decimal');
    if (typeof str === 'boolean') return bool(str);
    const p = new SparqlParser(String(str), prefixes);
    const t = p.peek();
    let term;
    if (t.k === 'iri') { p.next(); term = IRI(t.v); } else if (t.k === 'pname') { p.next(); term = p.pname(t); } else if (t.k === 'bnode') { p.next(); term = BN(t.v); } else term = p.literal();
    if (!term) throw new Error('잘못된 기대값: ' + str);
    return term;
  }
  function runTest(graph, querySrc, t, services, prefixes) {
    const res = query(graph, querySrc, { services, prefixes });
    const P = res.prefixes;
    if (typeof t.expect === 'boolean') {
      if (res.kind !== 'ask') return { ok: false, why: 'ASK 질의가 아닙니다.', res };
      return { ok: res.value === t.expect, why: res.value === t.expect ? '' : `기대: ${t.expect}, 실제: ${res.value}`, res };
    }
    if (typeof t.expect === 'string') {
      const exp = graphFromTurtle(t.expect, { prefixes: P }).graph;
      if (res.kind !== 'construct') return { ok: false, why: 'CONSTRUCT 질의가 아닙니다.', res };
      const c = compareGraphs(res.graph, exp, P);
      return { ok: c.ok, why: c.why, res };
    }
    const exp = { kind: 'select', columns: res.columns || [], rows: t.expect.map((r) => r.map((x) => parseTermStr(x, P))) };
    if (res.kind !== 'select') return { ok: false, why: 'SELECT 질의가 아닙니다.', res };
    if (t.expect.length && res.columns.length !== t.expect[0].length) return { ok: false, why: `열 개수가 다릅니다 (기대 ${t.expect[0].length}, 실제 ${res.columns.length}).`, res };
    const c = compareResults(res, exp, !!t.ordered);
    return { ok: c.ok, why: c.why, res };
  }
  const showExpect = (t) => (typeof t.expect === 'boolean' ? String(t.expect) : typeof t.expect === 'string' ? (t.expect.trim() || '(트리플 없음)') :
    t.expect.length ? t.expect.map((r) => '[' + r.map(String).join(', ') + ']').join(' ') : '(결과 없음)');
  const showActual = (r) => {
    if (!r.res) return '';
    const P = r.res.prefixes;
    if (r.res.kind === 'ask') return String(r.res.value);
    if (r.res.kind === 'construct') return r.res.graph.size ? toTurtle(r.res.graph, P, { header: false }) : '(트리플 없음)';
    return r.res.rows.length ? r.res.rows.map((row) => '[' + row.map((x) => (x ? fmt(x, P) : '–')).join(', ') + ']').join(' ') : '(결과 없음)';
  };

  // { type:'sparql-tests', q, mode:'data'|'query', dataset?, starter, solution, tests:[{name, query?, data?, dataset?, expect, ordered}], explain }
  //   data:  the learner writes Turtle; each test runs its SPARQL `query` against the learner's graph.
  //   query: the learner writes SPARQL; each test runs it against its own `data` (Turtle) or `dataset`.
  function SparqlTests(def, { mode = 'check', onSolved, id } = {}) {
    const root = h('div');
    root.append(h('div', { class: 'q-text', html: def.q }));
    const saved = mode === 'check' ? loadCode(id) : null;
    let ed;
    if (def.mode === 'data') {
      ed = TurtleEditor({ text: saved ?? def.starter ?? '', views: ['graph', 'table'], note: '작성한 Turtle로 그래프를 만든 뒤, 아래 테스트 질의들을 그 그래프에 실행합니다.' });
    } else {
      // Without a named dataset, let ▶ run against the first test's data so its prefixes resolve and the learner sees real results.
      const firstData = !def.dataset && (def.tests || []).find((t) => t.data);
      const pgData = def.dataset || (firstData ? { turtle: firstData.data } : null);
      const note = def.dataset ? '▶ 실행은 위 데이터셋에 질의합니다. 테스트는 각자 정해진 데이터에 같은 질의를 실행합니다.'
        : firstData ? `▶ 실행은 첫 번째 테스트(${esc(firstData.name)})의 데이터에 질의합니다. 테스트는 각자 정해진 데이터에 같은 질의를 실행합니다.`
        : '테스트마다 서로 다른 작은 데이터에 같은 질의를 실행합니다.';
      ed = Playground({ dataset: pgData, query: saved ?? def.starter ?? '', note });
    }
    const getSrc = () => (def.mode === 'data' ? ed.text : ed.query);
    root.append(ed.el);
    ed.el.addEventListener('edit', () => { if (mode === 'check') saveCode(id, getSrc()); root.dispatchEvent(new Event('answer')); });
    const testsBox = h('div', { class: 'cy-tests' });
    const fb = feedbackBox();
    function testGraph(t) {
      if (t.data) { const r = graphFromTurtle(t.data); r.graph.prefixes = Object.assign({}, DEFAULT_PREFIXES, r.prefixes); return { graph: r.graph, services: {} }; }
      const b = build(t.dataset || def.dataset || null);
      return { graph: b.graph, services: b.services };
    }
    function runTests() {
      const results = [];
      let g = null, err = null;
      if (def.mode === 'data') { try { g = ed.parse().graph; } catch (e) { err = errorText(ed.text, e); } }
      for (const t of def.tests) {
        if (err) { results.push({ t, ok: false, why: 'Turtle 해석 오류: ' + err }); continue; }
        try {
          if (def.mode === 'data') results.push({ t, ...runTest(g, t.query, t, {}, g.prefixes) });
          else { const tg = testGraph(t); results.push({ t, ...runTest(tg.graph, ed.query, t, tg.services) }); }
        } catch (e) { results.push({ t, ok: false, why: errorText(def.mode === 'data' ? t.query : ed.query, e) }); }
      }
      return results;
    }
    const testBody = (t) => h('div', { class: 'small' },
      def.mode === 'data' ? h('pre', {}, h('code', {}, t.query)) : null,
      def.mode !== 'data' && t.data ? h('div', {}, '테스트 데이터:', h('pre', {}, h('code', {}, t.data.trim()))) : null,
      def.mode !== 'data' && t.dataset ? h('div', {}, '데이터셋: ', h('code', {}, t.dataset)) : null,
      h('div', {}, '기대 결과: ', typeof t.expect === 'string' ? h('pre', {}, h('code', {}, showExpect(t))) : h('code', {}, showExpect(t))));
    function renderTests(results) {
      testsBox.innerHTML = '';
      const pass = results.filter((r) => r.ok).length;
      testsBox.append(h('div', { class: 'cy-tests-head' }, `테스트 ${pass} / ${results.length} 통과`));
      for (const r of results) {
        const body = testBody(r.t);
        if (r.res) body.append(h('div', {}, '실제 결과: ', r.res.kind === 'construct' ? h('pre', {}, h('code', {}, showActual(r))) : h('code', {}, showActual(r))));
        if (r.res && r.res.warnings && r.res.warnings.length) body.append(h('div', { style: 'color:var(--warn)' }, '주의: ' + r.res.warnings.join(' ')));
        if (!r.ok && r.why) body.append(h('div', { style: 'color:var(--bad)' }, r.why));
        testsBox.append(h('details', { class: 'cy-test ' + (r.ok ? 'pass' : 'fail'), open: !r.ok || null }, h('summary', {}, (r.ok ? '✓ ' : '✗ ') + r.t.name), body));
      }
      return pass === results.length;
    }
    testsBox.append(h('div', { class: 'cy-tests-head' }, `테스트 ${def.tests.length}개`),
      ...def.tests.map((t) => h('details', { class: 'cy-test' }, h('summary', {}, '○ ' + t.name), testBody(t))));
    const actions = h('div', { class: 'q-actions' });
    const sol = () => (def.solution ? solutionHtml(def.solution, '모범 답안 예시') : '');
    let fails = 0;
    if (mode === 'check') {
      const btn = h('button', { class: 'primary', type: 'button' }, '테스트 실행');
      const showBtn = h('button', { type: 'button', style: 'display:none', onclick: () => fb.set(false, '모범 답안 예시', sol()) }, '모범 답안 보기');
      btn.addEventListener('click', () => {
        if (def.mode !== 'data') ed.run(); else ed.render();
        const ok = renderTests(runTests());
        if (ok) { fb.set(true, '모든 테스트를 통과했습니다.', (def.explain || '') + sol()); onSolved && onSolved(); }
        else { fails++; fb.set(false, '실패한 테스트가 있습니다.', '빨간 테스트를 펼쳐 기대 결과와 실제 결과를 비교하세요.' + (def.hint ? `<div style="margin-top:6px"><b>힌트</b> ${def.hint}</div>` : '')); if (fails >= 2 && def.solution) showBtn.style.display = ''; }
      });
      actions.append(btn, showBtn);
    }
    root.append(testsBox, actions, fb);
    if (def.mode !== 'data') requestAnimationFrame(() => { if (ed.query.trim()) ed.run(); });
    return {
      el: root,
      answered: () => !!getSrc().trim() && getSrc().trim() !== (def.starter || '').trim(),
      score: () => (runTests().every((r) => r.ok) ? 1 : 0),
      lockAndReveal() {
        ed.setReadOnly(true);
        if (def.mode !== 'data') ed.run();
        const ok = renderTests(runTests());
        fb.set(ok, ok ? '정답' : '오답', (def.explain || '') + sol());
        return ok ? 1 : 0;
      },
      solvedRestore() {
        fb.set(true, '이미 해결한 과제입니다.', (def.explain || '') + sol());
        actions.innerHTML = '';
        actions.append(h('button', { type: 'button', onclick: () => root.dispatchEvent(new Event('reset')) }, '다시 풀기'));
      },
    };
  }

  // { type:'turtle', q, starter, solution, require:[{re, flags, msg}], explain, hint }
  function TurtleQuestion(def, { mode = 'check', onSolved, id } = {}) {
    const root = h('div');
    root.append(h('div', { class: 'q-text', html: def.q }));
    const saved = mode === 'check' ? loadCode(id) : null;
    const ed = TurtleEditor({ text: saved ?? def.starter ?? '', views: def.views || ['table', 'graph', 'nt'] });
    root.append(ed.el);
    ed.el.addEventListener('edit', () => { if (mode === 'check') saveCode(id, ed.text); root.dispatchEvent(new Event('answer')); });
    const fb = feedbackBox();
    const actions = h('div', { class: 'q-actions' });
    function grade() {
      let mine;
      try { mine = ed.parse().graph; } catch (err) { return { ok: false, why: 'Turtle 해석 오류: ' + errorText(ed.text, err) }; }
      const ref = graphFromTurtle(def.solution).graph;
      const c = compareGraphs(mine, ref, mine.prefixes);
      if (!c.ok) return c;
      const code = ed.text.replace(/#[^\n>]*$/gm, '');
      for (const r of def.require || []) if (!new RegExp(r.re, r.flags || '').test(code)) return { ok: false, why: '트리플은 모두 맞습니다. 다만 ' + r.msg, html: true };
      return { ok: true };
    }
    let fails = 0;
    if (mode === 'check') {
      const btn = h('button', { class: 'primary', type: 'button' }, '채점하기');
      const showBtn = h('button', { type: 'button', style: 'display:none', onclick: () => fb.set(false, '모범 답안', solutionHtml(def.solution)) }, '모범 답안 보기');
      btn.addEventListener('click', () => {
        ed.render();
        const g = grade();
        if (g.ok) { fb.set(true, '정답입니다.', (def.explain || '') + solutionHtml(def.solution)); onSolved && onSolved(); }
        else { fails++; fb.set(false, '아직 기대한 그래프와 다릅니다.', (g.html ? g.why : esc(g.why)) + (def.hint ? `<div style="margin-top:6px"><b>힌트</b> ${def.hint}</div>` : '')); if (fails >= 2) showBtn.style.display = ''; }
      });
      actions.append(btn, showBtn);
    }
    root.append(actions, fb);
    return {
      el: root,
      answered: () => !!ed.text.trim() && ed.text.trim() !== (def.starter || '').trim(),
      score: () => (grade().ok ? 1 : 0),
      lockAndReveal() {
        ed.setReadOnly(true); ed.render();
        const g = grade();
        fb.set(g.ok, g.ok ? '정답' : '오답', (g.ok ? '' : (g.html ? g.why : esc(g.why)) + '<br>') + (def.explain || '') + solutionHtml(def.solution));
        return g.ok ? 1 : 0;
      },
      solvedRestore() {
        fb.set(true, '이미 해결한 과제입니다.', (def.explain || '') + solutionHtml(def.solution));
        actions.innerHTML = '';
        actions.append(h('button', { type: 'button', onclick: () => root.dispatchEvent(new Event('reset')) }, '다시 풀기'));
      },
    };
  }

  window.COURSE_QUESTION_TYPES = Object.assign(window.COURSE_QUESTION_TYPES || {}, {
    sparql: SparqlQuestion,
    'sparql-tests': SparqlTests,
    turtle: TurtleQuestion,
  });

  window.Rdf = {
    RDF, RDFS, XSD, OWL, DEFAULT_PREFIXES, RdfError, IRI, BN, LIT, tkey, tripleKey,
    lex, parseTurtle, graphFromTurtle, Graph, merge, parseSparql, query, build, fmt, compactIri, toTurtle, toNTriples,
    compareResults, compareGraphs, errorText, runTest, parseTermStr, renderGraph, resultView, Playground, TurtleEditor,
  };
})();
