/* Mini Cypher — a small, in-browser Cypher interpreter for learning.
 *
 * Supported (read):  MATCH, OPTIONAL MATCH, WHERE, WITH, RETURN, DISTINCT, AS, ORDER BY, SKIP, LIMIT,
 *                    node/relationship patterns with labels, properties, direction, type alternation (A|B),
 *                    variable-length paths (*, *2, *1..3, *..4), path variables (p = ...),
 *                    shortestPath / allShortestPaths, parameters ($name),
 *                    expressions (= <> < > <= >= AND OR XOR NOT IS [NOT] NULL IN STARTS WITH ENDS WITH CONTAINS + - * / %),
 *                    label predicates (n:Label), lists, maps,
 *                    aggregates count/collect/sum/avg/min/max (with DISTINCT), and common scalar functions.
 * Supported (write): CREATE.  Multiple statements separated by ';'.
 * Not supported:     MERGE, SET, DELETE, REMOVE, UNWIND, UNION, CALL, FOREACH, CASE, pattern predicates in WHERE.
 *
 * Public API (window.Cypher):
 *   Cypher.Graph, Cypher.build(dataset) → { graph, idents }, Cypher.run(graph, src, params) → result,
 *   Cypher.parse(src), Cypher.format(value), Cypher.compare(a, b, ordered), Cypher.renderGraph(...),
 *   Cypher.Playground(opts).
 * Also registers question types 'cypher' and 'cypher-tests' in window.COURSE_QUESTION_TYPES.
 */
(function () {
  'use strict';

  class CypherError extends Error {
    constructor(msg, pos) { super(msg); this.pos = pos; }
  }

  /* ================================================================ */
  /* Lexer                                                             */
  /* ================================================================ */
  const KEYWORDS = new Set(['MATCH', 'OPTIONAL', 'WHERE', 'RETURN', 'WITH', 'DISTINCT', 'AS', 'ORDER', 'BY', 'ASC',
    'ASCENDING', 'DESC', 'DESCENDING', 'LIMIT', 'SKIP', 'AND', 'OR', 'XOR', 'NOT', 'IS', 'NULL', 'TRUE', 'FALSE',
    'CREATE', 'IN', 'CONTAINS', 'STARTS', 'ENDS', 'MERGE', 'DELETE', 'DETACH', 'SET', 'REMOVE', 'UNWIND', 'UNION',
    'FOREACH', 'CALL', 'CASE', 'START']);
  const UNSUPPORTED = {
    MERGE: 'MERGE는 이 학습용 엔진에서 지원하지 않습니다. 실습에서는 CREATE를 쓰세요.',
    SET: 'SET은 이 학습용 엔진에서 지원하지 않습니다. 속성은 CREATE할 때 {key: value}로 지정하세요.',
    DELETE: 'DELETE는 이 학습용 엔진에서 지원하지 않습니다. (실행할 때마다 원래 데이터에서 다시 시작합니다.)',
    DETACH: 'DETACH DELETE는 이 학습용 엔진에서 지원하지 않습니다.',
    REMOVE: 'REMOVE는 이 학습용 엔진에서 지원하지 않습니다.',
    UNWIND: 'UNWIND는 이 학습용 엔진에서 지원하지 않습니다.',
    UNION: 'UNION은 이 학습용 엔진에서 지원하지 않습니다.',
    FOREACH: 'FOREACH는 이 학습용 엔진에서 지원하지 않습니다.',
    CALL: 'CALL은 이 학습용 엔진에서 지원하지 않습니다.',
    CASE: 'CASE 식은 이 학습용 엔진에서 지원하지 않습니다.',
    START: 'START는 오래전에 폐기된 문법입니다. MATCH에 시작점(앵커)을 지정하세요.',
  };

  function lex(src) {
    const toks = [];
    let i = 0;
    while (i < src.length) {
      const c = src[i];
      if (/\s/.test(c)) { i++; continue; }
      if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
      const s = i;
      if (/[A-Za-z_]/.test(c)) {
        while (i < src.length && /[A-Za-z0-9_]/.test(src[i])) i++;
        const w = src.slice(s, i), up = w.toUpperCase();
        toks.push(KEYWORDS.has(up) ? { t: 'kw', v: up, raw: w, s, e: i } : { t: 'id', v: w, s, e: i });
        continue;
      }
      if (c === '`') {
        i++;
        while (i < src.length && src[i] !== '`') i++;
        if (i >= src.length) throw new CypherError('닫히지 않은 백틱(`)이 있습니다.', s);
        i++;
        toks.push({ t: 'id', v: src.slice(s + 1, i - 1), s, e: i });
        continue;
      }
      if (/[0-9]/.test(c)) {
        while (/[0-9]/.test(src[i] || '')) i++;
        if (src[i] === '.' && /[0-9]/.test(src[i + 1] || '')) { i++; while (/[0-9]/.test(src[i] || '')) i++; }
        toks.push({ t: 'num', v: Number(src.slice(s, i)), s, e: i });
        continue;
      }
      if (c === "'" || c === '"') {
        i++;
        let out = '';
        while (i < src.length && src[i] !== c) {
          if (src[i] === '\\' && i + 1 < src.length) { const n = src[i + 1]; out += n === 'n' ? '\n' : n === 't' ? '\t' : n; i += 2; }
          else out += src[i++];
        }
        if (i >= src.length) throw new CypherError('닫히지 않은 문자열이 있습니다. 따옴표를 확인하세요.', s);
        i++;
        toks.push({ t: 'str', v: out, s, e: i });
        continue;
      }
      const two = src.slice(i, i + 2);
      if (['..', '<=', '>=', '<>', '!='].includes(two)) { toks.push({ t: 'p', v: two === '!=' ? '<>' : two, s, e: i + 2 }); i += 2; continue; }
      if ('()[]{}:,.|*-<>=+/%;$'.includes(c)) { toks.push({ t: 'p', v: c, s, e: i + 1 }); i++; continue; }
      throw new CypherError(`알 수 없는 문자 '${c}'가 있습니다.`, s);
    }
    toks.push({ t: 'eof', s: src.length, e: src.length });
    return toks;
  }

  /* ================================================================ */
  /* Parser                                                            */
  /* ================================================================ */
  const AGGS = new Set(['count', 'collect', 'sum', 'avg', 'min', 'max']);

  class Parser {
    constructor(src) { this.src = src; this.toks = lex(src); this.i = 0; }
    peek(k = 0) { return this.toks[this.i + k]; }
    next() { return this.toks[this.i++]; }
    isP(v, k = 0) { const t = this.peek(k); return t.t === 'p' && t.v === v; }
    isKw(v, k = 0) { const t = this.peek(k); return t.t === 'kw' && t.v === v; }
    err(msg, tok = this.peek()) { throw new CypherError(msg, tok.s); }
    desc(t) { return t.t === 'eof' ? '질의의 끝' : `'${this.src.slice(t.s, t.e)}'`; }
    expectP(v, what) { if (!this.isP(v)) this.err(`${what || `'${v}'`}가 필요한데 ${this.desc(this.peek())}이(가) 왔습니다.`); return this.next(); }
    expectKw(v) { if (!this.isKw(v)) this.err(`${v}가 필요한데 ${this.desc(this.peek())}이(가) 왔습니다.`); return this.next(); }
    name(what = '이름') {
      const t = this.peek();
      if (t.t === 'id') return this.next().v;
      if (t.t === 'kw') return this.next().raw;
      this.err(`${what}이 필요한데 ${this.desc(t)}이(가) 왔습니다.`);
    }

    script() {
      const stmts = [];
      while (this.peek().t !== 'eof') {
        if (this.isP(';')) { this.next(); continue; }
        stmts.push(this.statement());
        if (!this.isP(';') && this.peek().t !== 'eof') this.err(`${this.desc(this.peek())} 앞에서 문장이 끝나야 합니다. 절(MATCH, WHERE, RETURN …) 이름을 확인하세요.`);
      }
      if (!stmts.length) throw new CypherError('질의가 비어 있습니다.', 0);
      return stmts;
    }
    statement() {
      const clauses = [];
      for (;;) {
        const t = this.peek();
        if (t.t !== 'kw') break;
        if (UNSUPPORTED[t.v]) this.err(UNSUPPORTED[t.v]);
        if (t.v === 'MATCH' || (t.v === 'OPTIONAL' && this.isKw('MATCH', 1))) {
          const optional = t.v === 'OPTIONAL';
          this.next(); if (optional) this.next();
          const patterns = this.patternList();
          let where = null;
          if (this.isKw('WHERE')) { this.next(); where = this.expr(); }
          clauses.push({ type: 'match', optional, patterns, where });
        } else if (t.v === 'CREATE') {
          this.next();
          const n = this.peek();
          if (n.t === 'id' && /^(INDEX|CONSTRAINT)$/i.test(n.v)) this.err('인덱스와 제약(CREATE INDEX / CONSTRAINT)은 이 학습용 엔진에서 실행되지 않습니다. 개념만 익혀 두세요.');
          clauses.push({ type: 'create', patterns: this.patternList(true) });
        } else if (t.v === 'WITH' || t.v === 'RETURN') {
          this.next();
          const proj = this.projection(t.v === 'WITH');
          clauses.push({ type: t.v === 'WITH' ? 'with' : 'return', ...proj });
          if (t.v === 'RETURN') break;
        } else break;
      }
      if (!clauses.length) {
        const t = this.peek();
        this.err(t.t === 'eof' ? '질의가 비어 있습니다.' : `질의는 MATCH, CREATE, WITH, RETURN 중 하나로 시작해야 합니다. ${this.desc(t)}을(를) 확인하세요.`);
      }
      const last = clauses[clauses.length - 1];
      if (last.type !== 'return' && last.type !== 'create') {
        throw new CypherError('읽기 질의는 RETURN으로 끝나야 합니다.', this.peek().s);
      }
      return clauses;
    }
    patternList(forCreate = false) {
      const list = [this.pattern(forCreate)];
      while (this.isP(',')) { this.next(); list.push(this.pattern(forCreate)); }
      return list;
    }
    pattern(forCreate) {
      let pathVar = null, shortest = null;
      if (this.peek().t === 'id' && this.isP('=', 1)) { pathVar = this.next().v; this.next(); }
      const t = this.peek();
      if (t.t === 'id' && /^(shortestPath|allShortestPaths)$/i.test(t.v) && this.isP('(', 1)) {
        if (forCreate) this.err('CREATE에서는 shortestPath를 쓸 수 없습니다.');
        shortest = /^all/i.test(t.v) ? 'all' : 'one';
        this.next(); this.next();
        const inner = this.chain(forCreate);
        this.expectP(')');
        if (inner.rels.length !== 1) this.err('shortestPath 안에는 관계가 정확히 하나인 패턴이 필요합니다. 예: shortestPath((a)-[*..4]-(b))', t);
        return { pathVar, shortest, ...inner };
      }
      return { pathVar, shortest, ...this.chain(forCreate) };
    }
    chain(forCreate) {
      const nodes = [this.nodePat()], rels = [];
      while (this.isP('-') || this.isP('<')) { rels.push(this.relPat(forCreate)); nodes.push(this.nodePat()); }
      return { nodes, rels };
    }
    nodePat() {
      const open = this.peek();
      if (!this.isP('(')) this.err(`노드 패턴은 괄호 ( )로 써야 합니다. ${this.desc(open)} 대신 (변수:레이블)처럼 쓰세요.`);
      this.next();
      let v = null; const labels = []; let props = null;
      if (this.peek().t === 'id') v = this.next().v;
      while (this.isP(':')) { this.next(); labels.push(this.name('레이블 이름')); }
      if (this.isP('{')) props = this.mapLit();
      this.expectP(')', "노드 패턴을 닫는 ')'");
      return { v, labels, props, tok: open };
    }
    relPat(forCreate) {
      const start = this.peek();
      let left = false, right = false;
      if (this.isP('<')) { this.next(); left = true; }
      this.expectP('-', "관계 패턴의 '-'");
      const r = { v: null, types: [], min: 1, max: 1, varlen: false, props: null };
      if (this.isP('[')) {
        this.next();
        if (this.peek().t === 'id') r.v = this.next().v;
        if (this.isP(':')) {
          this.next(); r.types.push(this.name('관계 타입'));
          while (this.isP('|')) { this.next(); if (this.isP(':')) this.next(); r.types.push(this.name('관계 타입')); }
        }
        if (this.isP('*')) {
          this.next(); r.varlen = true; r.min = 1; r.max = Infinity;
          if (this.peek().t === 'num') { r.min = this.next().v; r.max = r.min; }
          if (this.isP('..')) { this.next(); r.max = Infinity; if (this.peek().t === 'num') r.max = this.next().v; }
        }
        if (this.isP('{')) r.props = this.mapLit();
        this.expectP(']', "관계 패턴을 닫는 ']'");
      }
      this.expectP('-', "관계 패턴의 두 번째 '-'");
      if (this.isP('>')) { this.next(); right = true; }
      if (left && right) this.err('관계는 한 방향만 가질 수 있습니다. <-…-> 대신 한쪽 화살표만 쓰거나 화살표를 빼세요.', start);
      r.dir = right ? 'out' : left ? 'in' : 'both';
      r.tok = start;
      if (forCreate) {
        if (r.types.length !== 1) this.err('CREATE하는 관계에는 타입이 정확히 하나 있어야 합니다. 예: -[:KNOWS]->', start);
        if (r.dir === 'both') this.err('CREATE하는 관계에는 방향이 있어야 합니다. -> 또는 <- 를 쓰세요.', start);
        if (r.varlen) this.err('CREATE에서는 가변 길이(*)를 쓸 수 없습니다.', start);
      }
      if (r.min > r.max) this.err('가변 길이의 최솟값이 최댓값보다 큽니다.', start);
      return r;
    }
    mapLit() {
      this.expectP('{');
      const entries = [];
      if (!this.isP('}')) {
        do {
          if (this.isP(',')) this.next();
          const k = this.name('속성 이름');
          this.expectP(':', "속성 이름 뒤의 ':'");
          entries.push([k, this.expr()]);
        } while (this.isP(','));
      }
      this.expectP('}', "속성 맵을 닫는 '}'");
      return entries;
    }
    projection(isWith) {
      let distinct = false;
      if (this.isKw('DISTINCT')) { this.next(); distinct = true; }
      const items = [];
      let star = false;
      if (this.isP('*')) { this.next(); star = true; }
      else {
        do {
          if (this.isP(',')) this.next();
          const startTok = this.peek();
          const e = this.expr();
          const endTok = this.toks[this.i - 1];
          let alias = null;
          if (this.isKw('AS')) { this.next(); alias = this.name('별칭'); }
          if (isWith && !alias && e.k !== 'var') this.err(`WITH에서 식을 넘길 때는 AS로 이름을 붙여야 합니다. 예: WITH ${this.src.slice(startTok.s, endTok.e)} AS 이름`, startTok);
          items.push({ e, name: alias || (e.k === 'var' ? e.name : this.src.slice(startTok.s, endTok.e)) });
        } while (this.isP(','));
      }
      const order = [];
      if (this.isKw('ORDER')) {
        this.next(); this.expectKw('BY');
        do {
          if (this.isP(',')) this.next();
          const oStart = this.peek();
          const e = this.expr();
          e.text = this.src.slice(oStart.s, this.toks[this.i - 1].e);
          let desc = false;
          if (this.isKw('DESC') || this.isKw('DESCENDING')) { this.next(); desc = true; }
          else if (this.isKw('ASC') || this.isKw('ASCENDING')) this.next();
          order.push({ e, desc });
        } while (this.isP(','));
      }
      let skip = null, limit = null, where = null;
      if (this.isKw('SKIP')) { this.next(); skip = this.expr(); }
      if (this.isKw('LIMIT')) { this.next(); limit = this.expr(); }
      if (isWith && this.isKw('WHERE')) { this.next(); where = this.expr(); }
      return { distinct, items, star, order, skip, limit, where };
    }

    /* ---- expressions ---- */
    expr() { return this.or(); }
    or() { let l = this.xor(); while (this.isKw('OR')) { this.next(); l = { k: 'or', l, r: this.xor() }; } return l; }
    xor() { let l = this.and(); while (this.isKw('XOR')) { this.next(); l = { k: 'xor', l, r: this.and() }; } return l; }
    and() { let l = this.not(); while (this.isKw('AND')) { this.next(); l = { k: 'and', l, r: this.not() }; } return l; }
    not() { if (this.isKw('NOT')) { this.next(); return { k: 'not', e: this.not() }; } return this.cmp(); }
    cmp() {
      let l = this.add();
      for (;;) {
        const t = this.peek();
        if (t.t === 'p' && ['=', '<>', '<', '>', '<=', '>='].includes(t.v)) { this.next(); l = { k: 'bin', op: t.v, l, r: this.add() }; }
        else if (this.isKw('IS')) {
          this.next(); let neg = false;
          if (this.isKw('NOT')) { this.next(); neg = true; }
          this.expectKw('NULL'); l = { k: 'isnull', e: l, neg };
        } else if (this.isKw('IN')) { this.next(); l = { k: 'bin', op: 'IN', l, r: this.add() }; }
        else if (this.isKw('STARTS')) { this.next(); this.expectKw('WITH'); l = { k: 'bin', op: 'STARTS', l, r: this.add() }; }
        else if (this.isKw('ENDS')) { this.next(); this.expectKw('WITH'); l = { k: 'bin', op: 'ENDS', l, r: this.add() }; }
        else if (this.isKw('CONTAINS')) { this.next(); l = { k: 'bin', op: 'CONTAINS', l, r: this.add() }; }
        else return l;
      }
    }
    add() {
      let l = this.mul();
      while (this.isP('+') || this.isP('-')) { const op = this.next().v; l = { k: 'bin', op, l, r: this.mul() }; }
      return l;
    }
    mul() {
      let l = this.unary();
      while (this.isP('*') || this.isP('/') || this.isP('%')) { const op = this.next().v; l = { k: 'bin', op, l, r: this.unary() }; }
      return l;
    }
    unary() { if (this.isP('-')) { this.next(); return { k: 'neg', e: this.unary() }; } return this.postfix(); }
    postfix() {
      let e = this.primary();
      for (;;) {
        if (this.isP('.')) { this.next(); e = { k: 'prop', obj: e, key: this.name('속성 이름') }; }
        else if (this.isP('[')) { this.next(); const index = this.expr(); this.expectP(']'); e = { k: 'idx', obj: e, index }; }
        else if (this.isP(':') && e.k === 'var') {
          const labels = [];
          while (this.isP(':')) { this.next(); labels.push(this.name('레이블 이름')); }
          e = { k: 'haslabel', e, labels };
        } else return e;
      }
    }
    primary() {
      const t = this.peek();
      if (t.t === 'num') { this.next(); return { k: 'lit', v: t.v }; }
      if (t.t === 'str') { this.next(); return { k: 'lit', v: t.v }; }
      if (t.t === 'kw' && (t.v === 'TRUE' || t.v === 'FALSE')) { this.next(); return { k: 'lit', v: t.v === 'TRUE' }; }
      if (t.t === 'kw' && t.v === 'NULL') { this.next(); return { k: 'lit', v: null }; }
      if (t.t === 'kw' && UNSUPPORTED[t.v]) this.err(UNSUPPORTED[t.v]);
      if (this.isP('$')) { this.next(); return { k: 'param', name: this.name('매개변수 이름'), tok: t }; }
      if (this.isP('[')) {
        this.next(); const items = [];
        if (!this.isP(']')) { do { if (this.isP(',')) this.next(); items.push(this.expr()); } while (this.isP(',')); }
        this.expectP(']'); return { k: 'list', items };
      }
      if (this.isP('{')) return { k: 'map', entries: this.mapLit() };
      if (this.isP('(')) {
        this.next(); const e = this.expr();
        // "(a)-[:R]->(b)" or "(a)<-..." used as an expression = pattern predicate (unsupported)
        const patternNext = this.isP(')') && ((this.isP('-', 1) && (this.isP('[', 2) || this.isP('-', 2))) || (this.isP('<', 1) && this.isP('-', 2)));
        if (patternNext || (e.k === 'haslabel' && this.isP(')') && this.isP('-', 1))) {
          this.err('WHERE 안의 패턴 조건((a)-->(b) 같은 형태)은 이 학습용 엔진에서 지원하지 않습니다. 패턴은 MATCH에 쓰세요.');
        }
        this.expectP(')'); return e;
      }
      if (t.t === 'id') {
        this.next();
        if (this.isP('(')) {
          this.next();
          const name = t.v.toLowerCase();
          let distinct = false, star = false; const args = [];
          if (this.isKw('DISTINCT')) { this.next(); distinct = true; }
          if (this.isP('*')) { this.next(); star = true; }
          else if (!this.isP(')')) { do { if (this.isP(',')) this.next(); args.push(this.expr()); } while (this.isP(',')); }
          this.expectP(')', `함수 ${t.v}(…)를 닫는 ')'`);
          if (star && name !== 'count') this.err('*는 count(*)에서만 쓸 수 있습니다.', t);
          return { k: 'call', name, raw: t.v, args, distinct, star, tok: t };
        }
        return { k: 'var', name: t.v, tok: t };
      }
      this.err(`식이 필요한데 ${this.desc(t)}이(가) 왔습니다.`);
    }
  }

  const parse = (src) => new Parser(src).script();

  /* ================================================================ */
  /* Graph                                                             */
  /* ================================================================ */
  class Graph {
    constructor() { this.nodes = new Map(); this.rels = new Map(); this.out = new Map(); this.in = new Map(); this.seq = 0; }
    addNode(labels, props) {
      const n = { kind: 'node', id: this.seq++, labels: [...new Set(labels)], props: { ...props } };
      this.nodes.set(n.id, n); this.out.set(n.id, []); this.in.set(n.id, []);
      return n;
    }
    addRel(type, s, e, props) {
      const r = { kind: 'rel', id: this.seq++, type, start: s.id, end: e.id, props: { ...props } };
      this.rels.set(r.id, r); this.out.get(s.id).push(r.id); this.in.get(e.id).push(r.id);
      return r;
    }
    clone() {
      const g = new Graph();
      g.seq = this.seq;
      for (const [id, n] of this.nodes) { g.nodes.set(id, { ...n, labels: n.labels.slice(), props: { ...n.props } }); g.out.set(id, this.out.get(id).slice()); g.in.set(id, this.in.get(id).slice()); }
      for (const [id, r] of this.rels) g.rels.set(id, { ...r, props: { ...r.props } });
      return g;
    }
  }

  /* ================================================================ */
  /* Values                                                            */
  /* ================================================================ */
  const isNode = (v) => v && v.kind === 'node';
  const isRel = (v) => v && v.kind === 'rel';
  const isPath = (v) => v && v.kind === 'path';
  const isMap = (v) => v && typeof v === 'object' && !Array.isArray(v) && !v.kind;

  function key(v) {
    if (v == null) return 'null';
    if (isNode(v)) return 'N' + v.id;
    if (isRel(v)) return 'R' + v.id;
    if (isPath(v)) return 'P' + v.nodes.map((n) => n.id).join(',') + '|' + v.rels.map((r) => r.id).join(',');
    if (Array.isArray(v)) return '[' + v.map(key).join(',') + ']';
    if (isMap(v)) return '{' + Object.keys(v).sort().map((k) => k + ':' + key(v[k])).join(',') + '}';
    return typeof v + ':' + String(v);
  }
  function equals(a, b) {
    if (a == null || b == null) return null;
    if (typeof a === 'number' && typeof b === 'number') return a === b;
    return key(a) === key(b);
  }
  const TYPE_RANK = (v) => v == null ? 9 : typeof v === 'boolean' ? 3 : typeof v === 'number' ? 2 : typeof v === 'string' ? 1 : 5;
  function orderCmp(a, b) {
    const ra = TYPE_RANK(a), rb = TYPE_RANK(b);
    if (ra !== rb) return ra - rb;
    if (a == null) return 0;
    if (typeof a === 'number' || typeof a === 'boolean') return a < b ? -1 : a > b ? 1 : 0;
    if (typeof a === 'string') return a < b ? -1 : a > b ? 1 : 0;
    const ka = key(a), kb = key(b);
    return ka < kb ? -1 : ka > kb ? 1 : 0;
  }
  function caption(n) {
    const p = n.props;
    for (const k of ['name', 'title', 'username', 'lastname', 'value', 'id', 'date']) if (p[k] != null) return String(p[k]);
    const first = Object.values(p)[0];
    return first != null ? String(first) : (n.labels[0] || '');
  }
  function format(v, depth = 0) {
    if (v == null) return 'null';
    if (typeof v === 'string') return depth ? JSON.stringify(v) : JSON.stringify(v);
    if (typeof v === 'number') return Number.isInteger(v) ? String(v) : String(Math.round(v * 1000) / 1000);
    if (typeof v === 'boolean') return String(v);
    if (Array.isArray(v)) return '[' + v.map((x) => format(x, depth + 1)).join(', ') + ']';
    const props = (p) => { const ks = Object.keys(p); return ks.length ? ' {' + ks.map((k) => `${k}: ${format(p[k], depth + 1)}`).join(', ') + '}' : ''; };
    if (isNode(v)) return `(${v.labels.map((l) => ':' + l).join('')}${props(v.props)})`;
    if (isRel(v)) return `[:${v.type}${props(v.props)}]`;
    if (isPath(v)) {
      let s = `(${caption(v.nodes[0])})`;
      v.rels.forEach((r, i) => {
        const a = v.nodes[i], b = v.nodes[i + 1];
        s += r.start === a.id ? `-[:${r.type}]->(${caption(b)})` : `<-[:${r.type}]-(${caption(b)})`;
      });
      return s;
    }
    if (isMap(v)) return '{' + Object.keys(v).map((k) => `${k}: ${format(v[k], depth + 1)}`).join(', ') + '}';
    return String(v);
  }

  /* ================================================================ */
  /* Evaluator                                                         */
  /* ================================================================ */
  const truthy = (v) => v === true;
  function containsAgg(e) {
    if (!e || typeof e !== 'object') return false;
    if (e.k === 'call' && AGGS.has(e.name)) return true;
    for (const v of Object.values(e)) {
      if (Array.isArray(v)) { if (v.some((x) => Array.isArray(x) ? x.some(containsAgg) : containsAgg(x))) return true; }
      else if (v && typeof v === 'object' && v.k && containsAgg(v)) return true;
    }
    return false;
  }

  class Exec {
    constructor(graph, src, params) { this.g = graph; this.src = src; this.params = params || {}; this.steps = 0; this.stats = { nodes: 0, rels: 0 }; }
    tick() { if (++this.steps > 400000) throw new CypherError('질의가 너무 많은 경로를 탐색합니다. 가변 길이(*)에 최댓값을 주거나 시작 노드를 더 구체적으로 지정하세요.', 0); }

    eval(e, b) {
      switch (e.k) {
        case 'lit': return e.v;
        case 'param':
          if (!(e.name in this.params)) throw new CypherError(`매개변수 $${e.name}에 값이 주어지지 않았습니다.`, e.tok.s);
          return this.params[e.name];
        case 'var':
          if (!(e.name in b)) throw new CypherError(`변수 '${e.name}'가 정의되지 않았습니다. MATCH 패턴에서 이름을 붙였는지, WITH 뒤라면 WITH에 포함했는지 확인하세요.`, e.tok.s);
          return b[e.name];
        case 'prop': {
          const o = this.eval(e.obj, b);
          if (o == null) return null;
          if (isNode(o) || isRel(o)) return o.props[e.key] ?? null;
          if (isMap(o)) return o[e.key] ?? null;
          throw new CypherError(`'${format(o)}'에서는 속성 .${e.key}를 읽을 수 없습니다.`, 0);
        }
        case 'idx': {
          const o = this.eval(e.obj, b), i = this.eval(e.index, b);
          if (o == null || i == null) return null;
          if (Array.isArray(o)) { const j = i < 0 ? o.length + i : i; return o[j] ?? null; }
          if (isMap(o)) return o[i] ?? null;
          if (isNode(o) || isRel(o)) return o.props[i] ?? null;
          return null;
        }
        case 'list': return e.items.map((x) => this.eval(x, b));
        case 'map': return Object.fromEntries(e.entries.map(([k, x]) => [k, this.eval(x, b)]));
        case 'haslabel': { const n = this.eval(e.e, b); if (n == null) return null; return isNode(n) && e.labels.every((l) => n.labels.includes(l)); }
        case 'not': { const v = this.eval(e.e, b); return v == null ? null : !truthy(v); }
        case 'and': {
          const l = this.eval(e.l, b); if (l === false) return false;
          const r = this.eval(e.r, b); if (r === false) return false;
          return l == null || r == null ? null : true;
        }
        case 'or': {
          const l = this.eval(e.l, b); if (l === true) return true;
          const r = this.eval(e.r, b); if (r === true) return true;
          return l == null || r == null ? null : false;
        }
        case 'xor': { const l = this.eval(e.l, b), r = this.eval(e.r, b); return l == null || r == null ? null : l !== r; }
        case 'isnull': { const v = this.eval(e.e, b); return e.neg ? v != null : v == null; }
        case 'neg': { const v = this.eval(e.e, b); return v == null ? null : -v; }
        case 'bin': return this.bin(e.op, this.eval(e.l, b), this.eval(e.r, b));
        case 'call': return this.call(e, b);
      }
      throw new CypherError('알 수 없는 식입니다.', 0);
    }
    bin(op, l, r) {
      if (op === 'IN') { if (r == null) return null; if (!Array.isArray(r)) throw new CypherError('IN 오른쪽에는 리스트가 와야 합니다. 예: x IN [1, 2, 3]', 0); return l == null ? null : r.some((x) => equals(l, x) === true); }
      if (l == null || r == null) return null;
      switch (op) {
        case '=': return equals(l, r);
        case '<>': { const q = equals(l, r); return q == null ? null : !q; }
        case '<': case '>': case '<=': case '>=': {
          if (typeof l !== typeof r || !['number', 'string'].includes(typeof l)) return null;
          return op === '<' ? l < r : op === '>' ? l > r : op === '<=' ? l <= r : l >= r;
        }
        case 'STARTS': return typeof l === 'string' && typeof r === 'string' ? l.startsWith(r) : null;
        case 'ENDS': return typeof l === 'string' && typeof r === 'string' ? l.endsWith(r) : null;
        case 'CONTAINS': return typeof l === 'string' && typeof r === 'string' ? l.includes(r) : null;
        case '+':
          if (Array.isArray(l) || Array.isArray(r)) return [].concat(l, r);
          if (typeof l === 'string' || typeof r === 'string') return String(l) + String(r);
          return l + r;
        case '-': return l - r;
        case '*': return l * r;
        case '/': return Number.isInteger(l) && Number.isInteger(r) ? Math.trunc(l / r) : l / r;
        case '%': return l % r;
      }
      return null;
    }
    call(e, b) {
      if (AGGS.has(e.name)) throw new CypherError(`집계 함수 ${e.raw}()는 RETURN이나 WITH 안에서만 쓸 수 있습니다.`, e.tok.s);
      const a = e.args.map((x) => this.eval(x, b));
      const need = (n) => { if (a.length !== n) throw new CypherError(`${e.raw}()에는 인자가 ${n}개 필요합니다.`, e.tok.s); };
      switch (e.name) {
        case 'length': need(1); if (a[0] == null) return null; if (isPath(a[0])) return a[0].rels.length; return a[0].length;
        case 'size': need(1); return a[0] == null ? null : a[0].length;
        case 'type': need(1); return a[0] == null ? null : a[0].type;
        case 'labels': need(1); return a[0] == null ? null : a[0].labels.slice();
        case 'id': case 'elementid': need(1); return a[0] == null ? null : a[0].id;
        case 'keys': need(1); return a[0] == null ? null : Object.keys(isNode(a[0]) || isRel(a[0]) ? a[0].props : a[0]);
        case 'properties': need(1); return a[0] == null ? null : { ...(a[0].props || a[0]) };
        case 'nodes': need(1); return a[0] == null ? null : a[0].nodes.slice();
        case 'relationships': need(1); return a[0] == null ? null : a[0].rels.slice();
        case 'startnode': need(1); return a[0] == null ? null : this.g.nodes.get(a[0].start);
        case 'endnode': need(1); return a[0] == null ? null : this.g.nodes.get(a[0].end);
        case 'head': need(1); return a[0] == null ? null : a[0][0] ?? null;
        case 'last': need(1); return a[0] == null ? null : a[0][a[0].length - 1] ?? null;
        case 'coalesce': return a.find((x) => x != null) ?? null;
        case 'toupper': need(1); return a[0] == null ? null : String(a[0]).toUpperCase();
        case 'tolower': need(1); return a[0] == null ? null : String(a[0]).toLowerCase();
        case 'tostring': need(1); return a[0] == null ? null : String(a[0]);
        case 'tointeger': need(1); return a[0] == null ? null : (Number.isNaN(parseInt(a[0], 10)) ? null : parseInt(a[0], 10));
        case 'abs': need(1); return a[0] == null ? null : Math.abs(a[0]);
        case 'round': return a[0] == null ? null : Math.round(a[0]);
        case 'exists': throw new CypherError('exists(n.prop)는 폐기되었습니다. n.prop IS NOT NULL을 쓰세요.', e.tok.s);
      }
      throw new CypherError(`알 수 없는 함수 ${e.raw}()입니다. 지원: count, collect, sum, avg, min, max, length, size, type, labels, id, nodes, relationships, coalesce, toUpper, toLower …`, e.tok.s);
    }
    evalAgg(e, rows) {
      if (e.k === 'call' && AGGS.has(e.name)) {
        if (e.args.some(containsAgg)) throw new CypherError('집계 함수 안에 다른 집계 함수를 넣을 수 없습니다.', e.tok.s);
        let vals;
        if (e.star) vals = rows.map(() => 1);
        else { if (e.args.length !== 1) throw new CypherError(`${e.raw}()에는 인자가 1개 필요합니다.`, e.tok.s); vals = rows.map((r) => this.eval(e.args[0], r.v)).filter((v) => v != null); }
        if (e.distinct) { const seen = new Set(); vals = vals.filter((v) => { const k = key(v); if (seen.has(k)) return false; seen.add(k); return true; }); }
        switch (e.name) {
          case 'count': return vals.length;
          case 'collect': return vals;
          case 'sum': return vals.reduce((s, v) => s + v, 0);
          case 'avg': return vals.length ? vals.reduce((s, v) => s + v, 0) / vals.length : null;
          case 'min': return vals.length ? vals.reduce((m, v) => (orderCmp(v, m) < 0 ? v : m)) : null;
          case 'max': return vals.length ? vals.reduce((m, v) => (orderCmp(v, m) > 0 ? v : m)) : null;
        }
      }
      if (!containsAgg(e)) return rows.length ? this.eval(e, rows[0].v) : null;
      // An expression mixing aggregates with other parts, e.g. count(x) * 2
      const sub = (x) => (x && typeof x === 'object' && x.k ? { k: 'lit', v: this.evalAgg(x, rows) } : x);
      const shallow = { ...e };
      for (const [k, v] of Object.entries(e)) {
        if (v && typeof v === 'object' && v.k) shallow[k] = sub(v);
        else if (Array.isArray(v) && v.every((x) => x && x.k)) shallow[k] = v.map(sub);
      }
      return this.eval(shallow, rows[0]?.v || {});
    }

    /* ---- pattern matching ---- */
    nodeOk(n, pat, b) {
      if (!pat.labels.every((l) => n.labels.includes(l))) return false;
      if (pat.props) for (const [k, x] of pat.props) { if (equals(n.props[k], this.eval(x, b)) !== true) return false; }
      return true;
    }
    relOk(r, pat, b) {
      if (pat.types.length && !pat.types.includes(r.type)) return false;
      if (pat.props) for (const [k, x] of pat.props) { if (equals(r.props[k], this.eval(x, b)) !== true) return false; }
      return true;
    }
    *neighbors(nodeId, dir) {
      if (dir !== 'in') for (const rid of this.g.out.get(nodeId)) { const r = this.g.rels.get(rid); yield [r, r.end]; }
      if (dir !== 'out') for (const rid of this.g.in.get(nodeId)) { const r = this.g.rels.get(rid); if (dir === 'both' && r.start === r.end) continue; yield [r, r.start]; }
    }
    *expand(cur, rp, b, used) {
      if (!rp.varlen) {
        for (const [r, other] of this.neighbors(cur.id, rp.dir)) {
          this.tick();
          if (used.has(r.id) || !this.relOk(r, rp, b)) continue;
          yield { rels: [r], nodes: [this.g.nodes.get(other)] };
        }
        return;
      }
      const max = Math.min(rp.max, 25);
      const rels = [], nodes = [];
      const self = this;
      function* dfs(n) {
        if (rels.length >= rp.min) yield { rels: rels.slice(), nodes: nodes.slice() };
        if (rels.length >= max) return;
        for (const [r, other] of self.neighbors(n.id, rp.dir)) {
          self.tick();
          if (used.has(r.id) || rels.includes(r) || !self.relOk(r, rp, b)) continue;
          const o = self.g.nodes.get(other);
          rels.push(r); nodes.push(o);
          yield* dfs(o);
          rels.pop(); nodes.pop();
        }
      }
      yield* dfs(cur);
    }
    *matchChain(pat, b, used) {
      const first = pat.nodes[0];
      let cands;
      if (first.v && first.v in b) {
        const x = b[first.v];
        if (x == null) return;
        if (!isNode(x)) throw new CypherError(`변수 '${first.v}'는 노드가 아닙니다.`, first.tok.s);
        cands = [x];
      } else cands = [...this.g.nodes.values()];
      for (const n of cands) {
        this.tick();
        if (!this.nodeOk(n, first, b)) continue;
        const b2 = { ...b }; if (first.v) b2[first.v] = n;
        yield* this.step(pat, 0, n, b2, used, [n], []);
      }
    }
    *step(pat, i, cur, b, used, pNodes, pRels) {
      if (i === pat.rels.length) { yield { b, pNodes, pRels }; return; }
      const rp = pat.rels[i], np = pat.nodes[i + 1];
      for (const seg of this.expand(cur, rp, b, used)) {
        const end = seg.nodes[seg.nodes.length - 1] || cur;
        if (np.v && np.v in b) { if (b[np.v] == null || b[np.v].id !== end.id) continue; }
        if (!this.nodeOk(end, np, b)) continue;
        const val = rp.varlen ? seg.rels : seg.rels[0];
        if (rp.v && rp.v in b) { if (key(b[rp.v]) !== key(val)) continue; }
        const b2 = { ...b };
        if (np.v) b2[np.v] = end;
        if (rp.v) b2[rp.v] = val;
        seg.rels.forEach((r) => used.add(r.id));
        yield* this.step(pat, i + 1, end, b2, used, pNodes.concat(seg.nodes), pRels.concat(seg.rels));
        seg.rels.forEach((r) => used.delete(r.id));
      }
    }
    *matchPattern(pat, b, used) {
      if (!pat.shortest) {
        for (const m of this.matchChain(pat, b, used)) {
          if (pat.pathVar) m.b = { ...m.b, [pat.pathVar]: { kind: 'path', nodes: m.pNodes, rels: m.pRels } };
          yield m;
        }
        return;
      }
      const all = [...this.matchChain(pat, b, used)];
      const groups = new Map();
      for (const m of all) {
        const k = m.pNodes[0].id + '>' + m.pNodes[m.pNodes.length - 1].id;
        const g = groups.get(k);
        if (!g || m.pRels.length < g[0].pRels.length) groups.set(k, [m]);
        else if (m.pRels.length === g[0].pRels.length && pat.shortest === 'all') g.push(m);
      }
      for (const g of groups.values()) for (const m of g) {
        if (pat.pathVar) m.b = { ...m.b, [pat.pathVar]: { kind: 'path', nodes: m.pNodes, rels: m.pRels } };
        yield m;
      }
    }
    *matchAll(patterns, idx, b, used, trace) {
      if (idx === patterns.length) { yield { b, trace }; return; }
      for (const m of this.matchPattern(patterns[idx], b, used)) {
        const t2 = trace.slice(); m.pNodes.forEach((n) => t2.push(n.id)); m.pRels.forEach((r) => t2.push(r.id));
        // Plain chains still hold their relationships in `used` while suspended at this yield;
        // shortestPath results do not. Only add (and later remove) what is not already held.
        const added = m.pRels.filter((r) => !used.has(r.id));
        added.forEach((r) => used.add(r.id));
        yield* this.matchAll(patterns, idx + 1, m.b, used, t2);
        added.forEach((r) => used.delete(r.id));
      }
    }
    patternVars(patterns) {
      const vs = new Set();
      for (const p of patterns) { if (p.pathVar) vs.add(p.pathVar); p.nodes.forEach((n) => n.v && vs.add(n.v)); p.rels.forEach((r) => r.v && vs.add(r.v)); }
      return vs;
    }

    /* ---- clauses ---- */
    match(c, rows) {
      const out = [];
      for (const row of rows) {
        let found = 0;
        for (const m of this.matchAll(c.patterns, 0, row.v, new Set(), [])) {
          if (c.where && !truthy(this.eval(c.where, m.b))) continue;
          found++;
          const tr = new Set(row.tr); m.trace.forEach((x) => tr.add(x));
          out.push({ v: m.b, tr });
        }
        if (!found && c.optional) {
          const v = { ...row.v };
          for (const name of this.patternVars(c.patterns)) if (!(name in v)) v[name] = null;
          out.push({ v, tr: new Set(row.tr) });
        }
      }
      return out;
    }
    create(c, rows) {
      for (const row of rows) {
        const b = row.v;
        for (const pat of c.patterns) {
          const nodeOf = (np) => {
            if (np.v && np.v in b) {
              if (np.labels.length || np.props) throw new CypherError(`'${np.v}'는 이미 있는 노드입니다. 같은 노드를 다시 가리킬 때는 (${np.v})처럼 이름만 쓰세요. 레이블이나 속성을 다시 적으면 새 노드를 만들려는 것으로 오해됩니다.`, np.tok.s);
              const x = b[np.v];
              if (!isNode(x)) throw new CypherError(`'${np.v}'는 노드가 아닙니다.`, np.tok.s);
              return x;
            }
            const props = {};
            if (np.props) for (const [k, x] of np.props) { const v = this.eval(x, b); if (v != null) props[k] = v; }
            const n = this.g.addNode(np.labels, props);
            this.stats.nodes++; row.tr.add(n.id);
            if (np.v) b[np.v] = n;
            return n;
          };
          let prev = nodeOf(pat.nodes[0]);
          const pNodes = [prev], pRels = [];
          pat.rels.forEach((rp, i) => {
            const nxt = nodeOf(pat.nodes[i + 1]);
            if (rp.v && rp.v in b) throw new CypherError(`관계 변수 '${rp.v}'가 이미 쓰였습니다.`, rp.tok.s);
            const props = {};
            if (rp.props) for (const [k, x] of rp.props) { const v = this.eval(x, b); if (v != null) props[k] = v; }
            const r = rp.dir === 'out' ? this.g.addRel(rp.types[0], prev, nxt, props) : this.g.addRel(rp.types[0], nxt, prev, props);
            this.stats.rels++; row.tr.add(r.id);
            if (rp.v) b[rp.v] = r;
            pRels.push(r); pNodes.push(nxt);
            prev = nxt;
          });
          if (pat.pathVar) b[pat.pathVar] = { kind: 'path', nodes: pNodes, rels: pRels };
        }
      }
      return rows;
    }
    project(c, rows) {
      let items = c.items;
      if (c.star) {
        const vars = rows.length ? Object.keys(rows[0].v).sort() : [];
        items = vars.map((n) => ({ e: { k: 'var', name: n, tok: { s: 0 } }, name: n }));
      }
      const names = items.map((it) => it.name);
      const dup = names.find((n, i) => names.indexOf(n) !== i);
      if (dup) throw new CypherError(`결과 열 이름 '${dup}'가 중복됩니다. AS로 다른 이름을 붙이세요.`, 0);
      const hasAgg = items.some((it) => containsAgg(it.e));
      let out;
      if (!hasAgg) {
        out = rows.map((r) => ({ v: Object.fromEntries(items.map((it) => [it.name, this.eval(it.e, r.v)])), tr: r.tr, src: r.v }));
      } else {
        const keyItems = items.filter((it) => !containsAgg(it.e));
        const groups = new Map();
        for (const r of rows) {
          const vals = keyItems.map((it) => this.eval(it.e, r.v));
          const k = vals.map(key).join('\u0001');
          if (!groups.has(k)) groups.set(k, { vals, rows: [] });
          groups.get(k).rows.push(r);
        }
        if (!groups.size && !keyItems.length) groups.set('', { vals: [], rows: [] });
        out = [];
        for (const g of groups.values()) {
          const v = {};
          let ki = 0;
          for (const it of items) v[it.name] = containsAgg(it.e) ? this.evalAgg(it.e, g.rows) : g.vals[ki++];
          const tr = new Set(); g.rows.forEach((r) => r.tr.forEach((x) => tr.add(x)));
          out.push({ v, tr, src: null });
        }
      }
      if (c.distinct) {
        const seen = new Map();
        for (const r of out) {
          const k = names.map((n) => key(r.v[n])).join('\u0001');
          if (seen.has(k)) r.tr.forEach((x) => seen.get(k).tr.add(x));
          else seen.set(k, { ...r, tr: new Set(r.tr) });
        }
        out = [...seen.values()];
      }
      if (c.order.length) {
        const scoped = out.map((r) => ({ r, scope: hasAgg || c.distinct || !r.src ? r.v : { ...r.src, ...r.v } }));
        for (const s of scoped) s.keys = c.order.map((o) => {
          // An ORDER BY expression written exactly like a projected column refers to that column.
          if (o.e.text && o.e.text in s.r.v) return s.r.v[o.e.text];
          if (containsAgg(o.e)) throw new CypherError('ORDER BY에는 집계 함수를 직접 쓸 수 없습니다. RETURN에서 AS로 이름을 붙인 뒤 그 이름으로 정렬하세요.', 0);
          return this.eval(o.e, s.scope);
        });
        scoped.sort((a, b) => {
          for (let i = 0; i < c.order.length; i++) {
            let d = orderCmp(a.keys[i], b.keys[i]);
            if (c.order[i].desc) d = a.keys[i] == null ? 1 : b.keys[i] == null ? -1 : -d;
            if (d) return d;
          }
          return 0;
        });
        out = scoped.map((s) => s.r);
      }
      const num = (e, what) => { const n = this.eval(e, {}); if (!Number.isInteger(n) || n < 0) throw new CypherError(`${what}에는 0 이상의 정수가 와야 합니다.`, 0); return n; };
      if (c.skip) out = out.slice(num(c.skip, 'SKIP'));
      if (c.limit) out = out.slice(0, num(c.limit, 'LIMIT'));
      out = out.map((r) => ({ v: r.v, tr: r.tr }));
      if (c.where) out = out.filter((r) => truthy(this.eval(c.where, r.v)));
      return { rows: out, columns: names };
    }
    statement(clauses) {
      let rows = [{ v: {}, tr: new Set() }];
      let result = null;
      for (const c of clauses) {
        if (c.type === 'match') rows = this.match(c, rows);
        else if (c.type === 'create') rows = this.create(c, rows);
        else if (c.type === 'with') rows = this.project(c, rows).rows;
        else if (c.type === 'return') {
          const p = this.project(c, rows);
          const tr = new Set(); p.rows.forEach((r) => r.tr.forEach((x) => tr.add(x)));
          result = { columns: p.columns, rows: p.rows.map((r) => p.columns.map((n) => r.v[n])), trace: tr };
        }
      }
      if (!result) { const tr = new Set(); rows.forEach((r) => r.tr.forEach((x) => tr.add(x))); result = { columns: [], rows: [], trace: tr, writeOnly: true }; }
      return result;
    }
  }

  function run(graph, src, params) {
    const stmts = parse(src);
    const ex = new Exec(graph, src, params);
    let res = null;
    for (const s of stmts) res = ex.statement(s);
    res.stats = ex.stats;
    res.statements = stmts.length;
    return res;
  }

  /* datasets: { script, pos: { ident: [x, y] }, labelOrder } */
  const buildCache = new WeakMap();
  function build(dataset) {
    if (!dataset) return { graph: new Graph(), idents: {} };
    if (!buildCache.has(dataset)) {
      const g = new Graph();
      const stmts = parse(dataset.script);
      const ex = new Exec(g, dataset.script, {});
      const idents = {};
      for (const s of stmts) {
        let rows = [{ v: {}, tr: new Set() }];
        for (const c of s) {
          if (c.type === 'create') rows = ex.create(c, rows);
          else if (c.type === 'match') rows = ex.match(c, rows);
          else if (c.type === 'with') rows = ex.project(c, rows).rows;
        }
        rows.forEach((r) => Object.entries(r.v).forEach(([k, v]) => { if (isNode(v)) idents[k] = v.id; }));
      }
      buildCache.set(dataset, { graph: g, idents });
    }
    const c = buildCache.get(dataset);
    return { graph: c.graph.clone(), idents: c.idents };
  }

  function compare(a, b, ordered) {
    if (a.columns.length !== b.columns.length) return { ok: false, why: `결과 열 개수가 다릅니다. 기대: ${b.columns.length}개, 내 결과: ${a.columns.length}개.` };
    if (a.rows.length !== b.rows.length) return { ok: false, why: `결과 행 개수가 다릅니다. 기대: ${b.rows.length}행, 내 결과: ${a.rows.length}행.` };
    const ka = a.rows.map((r) => r.map(key).join('\u0001'));
    const kb = b.rows.map((r) => r.map(key).join('\u0001'));
    if (!ordered) { ka.sort(); kb.sort(); }
    for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) {
      const sameSet = !ordered ? false : [...ka].sort().join('\n') === [...kb].sort().join('\n');
      return { ok: false, why: sameSet ? '값은 맞지만 순서가 다릅니다. ORDER BY를 확인하세요.' : '값이 다른 행이 있습니다. 반환하는 값(노드 전체인지 속성인지 등)과 조건을 확인하세요.' };
    }
    return { ok: true };
  }

  function errorText(src, err) {
    if (!(err instanceof CypherError)) return '내부 오류: ' + err.message;
    const pos = Math.min(err.pos || 0, src.length);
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

  function layout(graph, fixed, W = 640, H = 400) {
    const pos = new Map();
    const free = [];
    let k = 0;
    for (const n of graph.nodes.values()) {
      if (fixed.has(n.id)) pos.set(n.id, { ...fixed.get(n.id), fixed: true });
      else { const a = (k++ * 2.39996) % (2 * Math.PI), r = 60 + 14 * k; pos.set(n.id, { x: W / 2 + r * Math.cos(a), y: H / 2 + r * Math.sin(a) }); free.push(n.id); }
    }
    if (!free.length) return pos;
    // place free nodes near already-placed neighbours first
    for (const id of free) {
      const nb = [...graph.out.get(id), ...graph.in.get(id)].map((rid) => { const r = graph.rels.get(rid); return r.start === id ? r.end : r.start; }).filter((x) => pos.get(x)?.fixed);
      if (nb.length) { const p = pos.get(id); p.x = nb.reduce((a, x) => a + pos.get(x).x, 0) / nb.length + 40; p.y = nb.reduce((a, x) => a + pos.get(x).y, 0) / nb.length + 40; }
    }
    const ids = [...graph.nodes.keys()];
    const area = W * H, kk = Math.sqrt(area / Math.max(ids.length, 1)) * 0.75;
    let temp = W / 8;
    for (let it = 0; it < 300; it++) {
      const disp = new Map(ids.map((id) => [id, { x: 0, y: 0 }]));
      for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
        const a = pos.get(ids[i]), b = pos.get(ids[j]);
        let dx = a.x - b.x, dy = a.y - b.y; let d = Math.hypot(dx, dy) || 0.01;
        const f = (kk * kk) / d;
        dx /= d; dy /= d;
        disp.get(ids[i]).x += dx * f; disp.get(ids[i]).y += dy * f;
        disp.get(ids[j]).x -= dx * f; disp.get(ids[j]).y -= dy * f;
      }
      for (const r of graph.rels.values()) {
        if (r.start === r.end) continue;
        const a = pos.get(r.start), b = pos.get(r.end);
        let dx = a.x - b.x, dy = a.y - b.y; const d = Math.hypot(dx, dy) || 0.01;
        const f = (d * d) / kk;
        dx /= d; dy /= d;
        disp.get(r.start).x -= dx * f; disp.get(r.start).y -= dy * f;
        disp.get(r.end).x += dx * f; disp.get(r.end).y += dy * f;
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

  function labelColors(graph, order = []) {
    const seen = order.slice();
    for (const n of graph.nodes.values()) if (n.labels[0] && !seen.includes(n.labels[0])) seen.push(n.labels[0]);
    const m = new Map();
    seen.forEach((l, i) => m.set(l, i < 8 ? `var(--series-${i + 1})` : 'var(--text-2)'));
    return m;
  }

  let markerSeq = 0;
  function renderGraph(host, graph, { pos, highlight, colors, onClick, selected } = {}) {
    // Marker ids must be unique per SVG: url(#id) resolves to the first match in the document,
    // which may live inside a hidden lesson and then renders nothing.
    const mid = 'cy' + (++markerSeq);
    host.innerHTML = '';
    if (!graph.nodes.size) { host.append(h('div', { class: 'cy-empty' }, '그래프가 비어 있습니다.')); return; }
    const R = 22;
    const xs = [...pos.values()].map((p) => p.x), ys = [...pos.values()].map((p) => p.y);
    const minX = Math.min(...xs) - R - 34, maxX = Math.max(...xs) + R + 34, minY = Math.min(...ys) - R - 14, maxY = Math.max(...ys) + R + 26;
    const W = maxX - minX, H = maxY - minY;
    const svg = s('svg', { viewBox: `${minX} ${minY} ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': '그래프' });
    const defs = s('defs');
    for (const [id, col] of [[mid + '-n', 'var(--text-2)'], [mid + '-h', 'var(--accent)']]) {
      const m = s('marker', { id, viewBox: '0 0 10 10', refX: '9', refY: '5', markerUnits: 'userSpaceOnUse', markerWidth: '10', markerHeight: '10', orient: 'auto-start-reverse' });
      m.append(s('path', { d: 'M0,0 L10,5 L0,10 z', style: `fill:${col}` }));
      defs.append(m);
    }
    svg.append(defs);
    const hl = highlight && highlight.size ? highlight : null;
    const pairs = new Map();
    for (const r of graph.rels.values()) {
      const k = Math.min(r.start, r.end) + '-' + Math.max(r.start, r.end);
      if (!pairs.has(k)) pairs.set(k, []);
      pairs.get(k).push(r);
    }
    const edgeLayer = s('g'), labelLayer = s('g'), nodeLayer = s('g');
    for (const list of pairs.values()) list.forEach((r, i) => {
      const on = hl ? hl.has(r.id) : false;
      const dim = hl && !on;
      const A = pos.get(r.start), B = pos.get(r.end);
      const style = `stroke:${on ? 'var(--accent)' : 'var(--text-2)'};stroke-width:${on ? 2.4 : 1.3};opacity:${dim ? 0.22 : on ? 1 : 0.7};fill:none`;
      let d, lx, ly;
      if (r.start === r.end) {
        d = `M${A.x - 8},${A.y - R} C${A.x - 30},${A.y - 70} ${A.x + 30},${A.y - 70} ${A.x + 8},${A.y - R - 2}`;
        lx = A.x; ly = A.y - 58;
      } else {
        const lo = pos.get(Math.min(r.start, r.end)), hi = pos.get(Math.max(r.start, r.end));
        const px = -(hi.y - lo.y), py = hi.x - lo.x, pl = Math.hypot(px, py) || 1;
        const off = (i - (list.length - 1) / 2) * 30;
        const cx = (A.x + B.x) / 2 + (px / pl) * off, cy = (A.y + B.y) / 2 + (py / pl) * off;
        const ux1 = cx - A.x, uy1 = cy - A.y, l1 = Math.hypot(ux1, uy1) || 1;
        const ux2 = cx - B.x, uy2 = cy - B.y, l2 = Math.hypot(ux2, uy2) || 1;
        const sx = A.x + (ux1 / l1) * R, sy = A.y + (uy1 / l1) * R;
        const ex = B.x + (ux2 / l2) * (R + 2), ey = B.y + (uy2 / l2) * (R + 2);
        d = `M${sx},${sy} Q${cx},${cy} ${ex},${ey}`;
        lx = 0.25 * sx + 0.5 * cx + 0.25 * ex; ly = 0.25 * sy + 0.5 * cy + 0.25 * ey;
      }
      const path = s('path', { d, style, 'marker-end': `url(#${mid}-${on ? 'h' : 'n'})` });
      path.append(s('title', {}, `[:${r.type}${Object.keys(r.props).length ? ' ' + format(r.props) : ''}]`));
      edgeLayer.append(path);
      const propHint = Object.keys(r.props).length ? ' {…}' : '';
      labelLayer.append(s('text', { x: lx, y: ly, 'text-anchor': 'middle', 'dominant-baseline': 'middle', 'font-size': 9, 'font-weight': 600,
        style: `fill:${on ? 'var(--accent)' : 'var(--text-2)'};opacity:${dim ? 0.3 : 1};paint-order:stroke;stroke:var(--surface);stroke-width:3.5px;pointer-events:none` }, r.type + propHint));
    });
    for (const n of graph.nodes.values()) {
      const p = pos.get(n.id);
      const on = hl ? hl.has(n.id) : false, dim = hl && !on;
      const col = colors.get(n.labels[0]) || 'var(--text-2)';
      const isSel = selected === n.id;
      const g = s('g', { style: `cursor:${onClick ? 'pointer' : 'default'};opacity:${dim ? 0.28 : 1}` });
      g.append(s('circle', { cx: p.x, cy: p.y, r: R, style: `fill:${on || isSel ? 'var(--accent-soft)' : 'var(--surface)'};stroke:${isSel ? 'var(--accent)' : col};stroke-width:${on || isSel ? 3.2 : 2.4}` }));
      let cap = caption(n); if (cap.length > 9) cap = cap.slice(0, 8) + '…';
      g.append(s('text', { x: p.x, y: p.y + 1, 'text-anchor': 'middle', 'dominant-baseline': 'middle', 'font-size': 9.5, 'font-weight': 700, style: 'fill:var(--text);pointer-events:none' }, cap));
      g.append(s('text', { x: p.x, y: p.y + R + 10, 'text-anchor': 'middle', 'font-size': 8.5, style: `fill:${col};font-weight:600;pointer-events:none` }, n.labels.map((l) => ':' + l).join('')));
      g.append(s('title', {}, format(n)));
      if (onClick) g.addEventListener('click', () => onClick(n));
      nodeLayer.append(g);
    }
    svg.append(edgeLayer, labelLayer, nodeLayer);
    const wrap = h('div', { class: 'cy-svg' }, svg);
    const legend = h('div', { class: 'viz-legend cy-legend' });
    const present = new Set([...graph.nodes.values()].map((n) => n.labels[0]).filter(Boolean));
    for (const [l, c] of colors) if (present.has(l)) legend.append(h('span', { style: `--c:${c}` }, ':' + l));
    host.append(legend, wrap);
  }

  function resultTable(res) {
    if (res.writeOnly) return h('div', { class: 'small' }, '쓰기 문장만 실행했습니다 (RETURN 없음).');
    const t = h('table', { class: 'cy-table' });
    t.append(h('tr', {}, ...res.columns.map((c) => h('th', {}, c))));
    if (!res.rows.length) t.append(h('tr', {}, h('td', { colspan: Math.max(res.columns.length, 1), class: 'muted' }, '(결과 없음)')));
    for (const r of res.rows.slice(0, 200)) t.append(h('tr', {}, ...r.map((v) => h('td', {}, format(v)))));
    const wrap = h('div', { class: 'cy-table-wrap' }, t);
    if (res.rows.length > 200) wrap.append(h('div', { class: 'small' }, `… 처음 200행만 표시 (전체 ${res.rows.length}행)`));
    return wrap;
  }

  /* ================================================================ */
  /* Playground                                                        */
  /* ================================================================ */
  function Playground(opts) {
    const { dataset = null, query = '', examples = [], params = null, showGraph = true, readOnlyNote, runLabel = '▶ 실행' } = opts;
    const el = h('div', { class: 'cy-pg' });
    const ta = h('textarea', { class: 'cy-code', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', 'aria-label': 'Cypher 질의' });
    ta.value = query;
    // Size by line count: scrollHeight is 0 while the lesson section is hidden.
    const fit = () => { ta.rows = Math.max(3, ta.value.split('\n').length + 1); };
    ta.addEventListener('input', () => { fit(); el.dispatchEvent(new Event('edit')); });
    ta.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); api.run(); }
      else if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); const s0 = ta.selectionStart; ta.setRangeText('  ', s0, ta.selectionEnd, 'end'); fit(); }
    });
    const msg = h('div', { class: 'cy-msg' });
    const graphHost = h('div', { class: 'cy-graph' });
    const tableHost = h('div');
    const runBtn = h('button', { class: 'primary', type: 'button', onclick: () => api.run() }, runLabel);
    const resetBtn = h('button', { type: 'button', onclick: () => { ta.value = query; fit(); el.dispatchEvent(new Event('edit')); api.run(); } }, '처음 질의로');
    const row = h('div', { class: 'btn-row' }, runBtn, resetBtn, h('span', { class: 'small', style: 'align-self:center' }, 'Ctrl/⌘ + Enter로 실행'));
    const exRow = examples.length ? h('div', { class: 'btn-row cy-examples' }, h('span', { class: 'small', style: 'align-self:center' }, '예시:'),
      ...examples.map((x) => h('button', { type: 'button', onclick: () => { ta.value = x.query; fit(); el.dispatchEvent(new Event('edit')); api.run(); } }, x.label))) : null;
    el.append(ta, row);
    if (exRow) el.append(exRow);
    if (readOnlyNote !== false) el.append(h('div', { class: 'small' }, readOnlyNote || (dataset ? '실행할 때마다 원래 데이터에서 다시 시작합니다. CREATE로 만든 것은 이번 실행에만 보입니다.' : '빈 그래프에서 시작합니다. 실행할 때마다 처음부터 다시 만듭니다.')));
    el.append(msg, tableHost);
    if (showGraph) el.append(graphHost);

    let basePos = null, colors = null;
    function positions(graph, idents) {
      const fixed = new Map();
      if (dataset?.pos) for (const [ident, xy] of Object.entries(dataset.pos)) if (idents[ident] != null) fixed.set(idents[ident], { x: xy[0], y: xy[1] });
      if (basePos) for (const [id, p] of basePos) if (!fixed.has(id) && graph.nodes.has(id)) fixed.set(id, p);
      const p = layout(graph, fixed, dataset?.w || 640, dataset?.h || 400);
      if (!basePos) basePos = new Map([...p].map(([id, q]) => [id, { x: q.x, y: q.y }]));
      return p;
    }
    const api = {
      el,
      get query() { return ta.value; },
      set query(v) { ta.value = v; fit(); },
      textarea: ta,
      setReadOnly(v) { ta.readOnly = v; runBtn.disabled = false; },
      execute(src = ta.value, p = params) {
        const { graph, idents } = build(dataset);
        const res = run(graph, src, p || {});
        return { res, graph, idents };
      },
      show(graph, idents, highlight) {
        if (!showGraph) return;
        colors = colors || labelColors(graph, dataset?.labelOrder);
        const c2 = labelColors(graph, [...colors.keys()]);
        renderGraph(graphHost, graph, { pos: positions(graph, idents), highlight, colors: c2 });
      },
      run() {
        msg.className = 'cy-msg'; tableHost.innerHTML = '';
        let out;
        try { out = api.execute(); }
        catch (err) {
          msg.className = 'cy-msg bad'; msg.textContent = errorText(ta.value, err);
          const { graph, idents } = build(dataset); api.show(graph, idents, null);
          el.dispatchEvent(new CustomEvent('ran', { detail: { error: err } }));
          return null;
        }
        const { res, graph, idents } = out;
        const st = res.stats; const bits = [];
        if (st.nodes || st.rels) bits.push(`노드 ${st.nodes}개, 관계 ${st.rels}개를 만들었습니다.`);
        if (!res.writeOnly) bits.push(`${res.rows.length}행`);
        if (res.statements > 1) bits.push(`문장 ${res.statements}개 실행 (결과는 마지막 문장)`);
        msg.className = 'cy-msg good'; msg.textContent = bits.join(' · ');
        tableHost.append(resultTable(res));
        api.show(graph, idents, res.trace);
        el.dispatchEvent(new CustomEvent('ran', { detail: { res } }));
        return res;
      },
      showBase() { const { graph, idents } = build(dataset); api.show(graph, idents, null); },
    };
    fit();
    api.showBase();
    return api;
  }

  /* ================================================================ */
  /* Question types for the course engine                              */
  /* ================================================================ */
  const datasets = () => (window.MODULE_DATA && window.MODULE_DATA.datasets) || {};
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

  // { type:'cypher', q, dataset, starter, solution, ordered, params, hint, explain }
  function CypherQuestion(def, { mode = 'check', onSolved, id } = {}) {
    const root = h('div');
    root.append(h('div', { class: 'q-text', html: def.q }));
    const ds = def.dataset ? datasets()[def.dataset] : null;
    if (def.dataset && !ds) root.append(h('div', { class: 'feedback show bad' }, `데이터셋 '${def.dataset}'이 없습니다.`));
    const saved = mode === 'check' ? loadCode(id) : null;
    const pg = Playground({ dataset: ds, query: saved ?? def.starter ?? '', params: def.params, examples: [] });
    root.append(pg.el);
    const fb = feedbackBox();
    const actions = h('div', { class: 'q-actions' });
    let fails = 0, locked = false;
    pg.el.addEventListener('edit', () => { if (mode === 'check') saveCode(id, pg.query); root.dispatchEvent(new Event('answer')); });

    function grade() {
      let mine, ref;
      try { mine = pg.execute(); } catch (err) { return { ok: false, why: errorText(pg.query, err) }; }
      ref = pg.execute(def.solution, def.params);
      return compare(mine.res, ref.res, !!def.ordered);
    }
    const solutionHtml = () => `<div class="small" style="margin-top:6px">모범 답안:</div><pre><code>${esc(def.solution)}</code></pre>`;
    if (mode === 'check') {
      const gradeBtn = h('button', { class: 'primary', type: 'button' }, '채점하기');
      const showBtn = h('button', { type: 'button', style: 'display:none' }, '모범 답안 보기');
      gradeBtn.addEventListener('click', () => {
        pg.run();
        const g = grade();
        if (g.ok) {
          locked = true;
          fb.set(true, '정답입니다.', (def.explain || '') + solutionHtml());
          showBtn.style.display = 'none';
          onSolved && onSolved();
        } else {
          fails++;
          fb.set(false, '아직 기대한 결과와 다릅니다.', esc(g.why) + (def.hint && fails >= 1 ? `<div style="margin-top:6px"><b>힌트</b> ${def.hint}</div>` : ''));
          if (fails >= 2) showBtn.style.display = '';
        }
      });
      showBtn.addEventListener('click', () => fb.set(false, '모범 답안', solutionHtml() + '<div class="small">답안을 직접 입력해 실행해 보고, 자신의 질의와 무엇이 다른지 비교한 뒤 다시 채점하세요.</div>'));
      actions.append(gradeBtn, showBtn);
    }
    root.append(actions, fb);
    requestAnimationFrame(() => { if (pg.query.trim()) pg.run(); });
    return {
      el: root,
      answered: () => pg.query.trim() && pg.query.trim() !== (def.starter || '').trim(),
      score: () => (grade().ok ? 1 : 0),
      lockAndReveal() {
        locked = true; pg.setReadOnly(true); pg.run();
        const g = grade();
        fb.set(g.ok, g.ok ? '정답' : '오답', (g.ok ? '' : esc(g.why) + '<br>') + (def.explain || '') + solutionHtml());
        return g.ok ? 1 : 0;
      },
      solvedRestore() {
        locked = true;
        fb.set(true, '이미 해결한 과제입니다.', (def.explain || '') + solutionHtml());
        actions.innerHTML = '';
        actions.append(h('button', { type: 'button', onclick: () => root.dispatchEvent(new Event('reset')) }, '다시 풀기'));
      },
    };
  }

  // { type:'cypher-tests', q, mode:'data'|'query', dataset, starter, solution, tests:[{name, query?, params?, expect, ordered}], explain }
  function CypherTests(def, { mode = 'check', onSolved, id } = {}) {
    const root = h('div');
    root.append(h('div', { class: 'q-text', html: def.q }));
    const ds = def.dataset ? datasets()[def.dataset] : null;
    const saved = mode === 'check' ? loadCode(id) : null;
    const pg = Playground({ dataset: ds, query: saved ?? def.starter ?? '', params: def.tests[0]?.params,
      readOnlyNote: def.mode === 'data' ? '작성한 CREATE 문으로 그래프를 만든 뒤, 아래 테스트 질의들을 그 그래프에 실행합니다.' : '테스트마다 매개변수($…)를 바꿔 같은 질의를 실행합니다. ▶ 실행은 첫 번째 테스트의 매개변수를 씁니다.' });
    root.append(pg.el);
    const testsBox = h('div', { class: 'cy-tests' });
    const fb = feedbackBox();
    pg.el.addEventListener('edit', () => { if (mode === 'check') saveCode(id, pg.query); root.dispatchEvent(new Event('answer')); });

    function runTests() {
      const results = [];
      let built = null, buildErr = null;
      if (def.mode === 'data') {
        try { const b = build(ds); run(b.graph, pg.query, {}); built = b.graph; } catch (err) { buildErr = errorText(pg.query, err); }
      }
      for (const t of def.tests) {
        if (buildErr) { results.push({ t, ok: false, why: '그래프를 만드는 중 오류: ' + buildErr }); continue; }
        try {
          const g = def.mode === 'data' ? built.clone() : build(ds).graph;
          const res = run(g, def.mode === 'data' ? t.query : pg.query, t.params || {});
          const expected = { columns: res.columns.length ? res.columns : (t.expect[0] || []).map(() => ''), rows: t.expect };
          if (t.expect.length && res.columns.length !== t.expect[0].length) { results.push({ t, ok: false, why: `열 개수가 다릅니다 (기대 ${t.expect[0].length}, 실제 ${res.columns.length}).`, res }); continue; }
          const c = compare(res, expected, !!t.ordered);
          results.push({ t, ok: c.ok, why: c.why, res });
        } catch (err) { results.push({ t, ok: false, why: errorText(def.mode === 'data' ? t.query : pg.query, err) }); }
      }
      return results;
    }
    function renderTests(results) {
      testsBox.innerHTML = '';
      const pass = results.filter((r) => r.ok).length;
      testsBox.append(h('div', { class: 'cy-tests-head' }, `테스트 ${pass} / ${results.length} 통과`));
      for (const r of results) {
        const body = h('div', { class: 'small' });
        if (def.mode === 'data') body.append(h('pre', {}, h('code', {}, r.t.query)));
        if (r.t.params) body.append(h('div', {}, '매개변수: ', h('code', {}, JSON.stringify(r.t.params))));
        body.append(h('div', {}, '기대 결과: ', h('code', {}, r.t.expect.length ? r.t.expect.map((row) => '[' + row.map((v) => format(v)).join(', ') + ']').join(' ') : '(결과 없음)')));
        if (r.res) body.append(h('div', {}, '실제 결과: ', h('code', {}, r.res.rows.length ? r.res.rows.map((row) => '[' + row.map((v) => format(v)).join(', ') + ']').join(' ') : '(결과 없음)')));
        if (!r.ok && r.why) body.append(h('div', { style: 'color:var(--bad)' }, r.why));
        testsBox.append(h('details', { class: 'cy-test ' + (r.ok ? 'pass' : 'fail'), open: !r.ok || null },
          h('summary', {}, (r.ok ? '✓ ' : '✗ ') + r.t.name), body));
      }
      return pass === results.length;
    }
    // initial listing (not yet run)
    testsBox.append(h('div', { class: 'cy-tests-head' }, `테스트 ${def.tests.length}개`),
      ...def.tests.map((t) => h('details', { class: 'cy-test' }, h('summary', {}, '○ ' + t.name),
        h('div', { class: 'small' }, def.mode === 'data' ? h('pre', {}, h('code', {}, t.query)) : null,
          t.params ? h('div', {}, '매개변수: ', h('code', {}, JSON.stringify(t.params))) : null,
          h('div', {}, '기대 결과: ', h('code', {}, t.expect.length ? t.expect.map((row) => '[' + row.map((v) => format(v)).join(', ') + ']').join(' ') : '(결과 없음)'))))));
    const actions = h('div', { class: 'q-actions' });
    const solutionHtml = () => def.solution ? `<div class="small" style="margin-top:6px">모범 답안 예시:</div><pre><code>${esc(def.solution)}</code></pre>` : '';
    let fails = 0;
    if (mode === 'check') {
      const btn = h('button', { class: 'primary', type: 'button' }, '테스트 실행');
      const showBtn = h('button', { type: 'button', style: 'display:none', onclick: () => fb.set(false, '모범 답안 예시', solutionHtml()) }, '모범 답안 보기');
      btn.addEventListener('click', () => {
        pg.run();
        const ok = renderTests(runTests());
        if (ok) { fb.set(true, '모든 테스트를 통과했습니다.', (def.explain || '') + solutionHtml()); onSolved && onSolved(); }
        else { fails++; fb.set(false, '실패한 테스트가 있습니다.', '빨간 테스트를 펼쳐 기대 결과와 실제 결과를 비교하세요.'); if (fails >= 2 && def.solution) showBtn.style.display = ''; }
      });
      actions.append(btn, showBtn);
    }
    root.append(testsBox, actions, fb);
    requestAnimationFrame(() => { if (pg.query.trim()) pg.run(); });
    return {
      el: root,
      answered: () => pg.query.trim() && pg.query.trim() !== (def.starter || '').trim(),
      score: () => (runTests().every((r) => r.ok) ? 1 : 0),
      lockAndReveal() {
        pg.setReadOnly(true); pg.run();
        const ok = renderTests(runTests());
        fb.set(ok, ok ? '정답' : '오답', (def.explain || '') + solutionHtml());
        return ok ? 1 : 0;
      },
      solvedRestore() {
        fb.set(true, '이미 해결한 과제입니다.', (def.explain || '') + solutionHtml());
        actions.innerHTML = '';
        actions.append(h('button', { type: 'button', onclick: () => root.dispatchEvent(new Event('reset')) }, '다시 풀기'));
      },
    };
  }

  window.COURSE_QUESTION_TYPES = Object.assign(window.COURSE_QUESTION_TYPES || {}, {
    cypher: CypherQuestion,
    'cypher-tests': CypherTests,
  });

  window.Cypher = { Graph, CypherError, parse, run, build, format, compare, key, caption, errorText, layout, labelColors, renderGraph, resultTable, Playground };
})();
