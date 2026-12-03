/* Course engine (University of Self-Study) — the original lives in templates/course/assets/course.js
 *
 * A module page provides:
 *   <body data-course="<storage prefix>" data-module="m1">     (localStorage keys: <prefix>:m1:…)
 *   <section class="lesson" id="..." data-title="..."> ... </section>   (one per lesson)
 *   <div class="check" data-check="id"></div>                            (formative check, data in MODULE_DATA.checks)
 *   <div id="final-quiz"></div>                                          (final evaluation, data in MODULE_DATA.quiz)
 *   window.MODULE_DATA = { checks: {...}, quiz: {...} }                 (loaded before this script)
 *
 * Question shapes (shared by checks and quiz):
 *   { type: 'single', q, options: [..], answer: i, fb?: [..per option], explain }
 *   { type: 'multi',  q, options: [..], answer: [i, j], explain }
 *   { type: 'match',  q, categories: [..], items: [{ t, a: catIndex }], explain }
 * Quiz questions additionally carry `lo: 'LO1'`.
 * Extra types can be registered on window.COURSE_QUESTION_TYPES[type] = (def, { mode, onSolved, id }) =>
 *   ({ el, score(), answered(), lockAndReveal(), solvedRestore() })   — see assets/cypher.js.
 */
(function () {
  'use strict';

  const MODULE = document.body.dataset.module;
  const DATA = window.MODULE_DATA || { checks: {}, quiz: null };
  const COURSE = document.body.dataset.course;
  if (!COURSE) console.error("course.js: <body data-course> is missing; progress keys will collide with other courses");
  const KEY = (k) => `${COURSE}:${MODULE}:${k}`;

  const store = {
    get(k, d) { try { const v = localStorage.getItem(KEY(k)); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(KEY(k), JSON.stringify(v)); } catch { /* private mode */ } },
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

  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };

  /* ------------------------------------------------------------------ */
  /* Question widget                                                     */
  /* ------------------------------------------------------------------ */
  // mode: 'check' → immediate feedback, retry until correct.
  // mode: 'quiz'  → collects a response; grade() is called externally.
  function Question(def, { mode = 'check', shuffleOptions = false, onSolved, id } = {}) {
    // Extension types (e.g. 'cypher') are registered by asset scripts loaded before this file.
    const ext = window.COURSE_QUESTION_TYPES && window.COURSE_QUESTION_TYPES[def.type];
    if (ext) return ext(def, { mode, onSolved, id });
    const root = h('div');
    root.append(h('div', { class: 'q-text', html: def.q }));
    const feedback = h('div', { class: 'feedback' });
    let state; // single: index|null, multi: Set, match: array
    let locked = false;
    const actions = h('div', { class: 'q-actions' });

    if (def.type === 'single' || def.type === 'multi') {
      const order = shuffleOptions ? shuffle(def.options.map((_, i) => i)) : def.options.map((_, i) => i);
      state = def.type === 'single' ? null : new Set();
      const list = h('div', { class: 'opts' });
      const btns = {};
      order.forEach((i, pos) => {
        const b = h('button', { class: 'opt' + (def.type === 'multi' ? ' multi' : ''), type: 'button' },
          h('span', { class: 'mark' }, def.type === 'multi' ? '' : String.fromCharCode(65 + pos)),
          h('span', { html: def.options[i] }));
        b.addEventListener('click', () => {
          if (locked) return;
          if (def.type === 'single') {
            state = i;
            Object.values(btns).forEach((x) => x.classList.remove('selected', 'wrong'));
            b.classList.add('selected');
            if (mode === 'check') gradeCheck();
          } else {
            state.has(i) ? state.delete(i) : state.add(i);
            b.classList.toggle('selected');
            b.querySelector('.mark').textContent = state.has(i) ? '✓' : '';
            feedback.classList.remove('show');
            list.querySelectorAll('.opt').forEach((x) => x.classList.remove('wrong', 'missed', 'correct'));
          }
          root.dispatchEvent(new Event('answer'));
        });
        btns[i] = b;
        list.append(b);
      });
      root.append(list);
      root._btns = btns;
      if (def.type === 'multi' && mode === 'check') {
        actions.append(h('button', { class: 'primary', type: 'button', onclick: gradeCheck }, '확인'));
      }
    } else if (def.type === 'match') {
      state = def.items.map(() => null);
      const order = shuffleOptions ? shuffle(def.items.map((_, i) => i)) : def.items.map((_, i) => i);
      const rows = h('div');
      root._rows = {};
      order.forEach((i) => {
        const seg = h('div', { class: 'seg' });
        const row = h('div', { class: 'match-row' }, h('div', { class: 'item', html: def.items[i].t }), seg);
        def.categories.forEach((c, ci) => {
          const b = h('button', { type: 'button', html: c });
          b.addEventListener('click', () => {
            if (locked) return;
            state[i] = ci;
            seg.querySelectorAll('button').forEach((x) => x.classList.remove('on'));
            b.classList.add('on');
            row.classList.remove('correct', 'wrong');
            row.querySelector('.fix')?.remove();
            feedback.classList.remove('show');
            root.dispatchEvent(new Event('answer'));
          });
          seg.append(b);
        });
        root._rows[i] = row;
        rows.append(row);
      });
      root.append(rows);
      if (mode === 'check') actions.append(h('button', { class: 'primary', type: 'button', onclick: gradeCheck }, '확인'));
    }

    if (actions.childNodes.length) root.append(actions);
    root.append(feedback);

    function score() {
      if (def.type === 'single') return state === def.answer ? 1 : 0;
      if (def.type === 'multi') {
        const ans = new Set(def.answer);
        return ans.size === state.size && [...ans].every((x) => state.has(x)) ? 1 : 0;
      }
      const right = def.items.filter((it, i) => state[i] === it.a).length;
      return right / def.items.length;
    }
    function answered() {
      if (def.type === 'single') return state != null;
      if (def.type === 'multi') return state.size > 0;
      return state.every((x) => x != null);
    }
    function showMarks(reveal) {
      if (def.type === 'single') {
        const b = root._btns[state];
        if (b) b.classList.add(state === def.answer ? 'correct' : 'wrong');
        if (reveal) root._btns[def.answer].classList.add('correct');
      } else if (def.type === 'multi') {
        const ans = new Set(def.answer);
        for (const [i, b] of Object.entries(root._btns)) {
          const k = +i;
          if (state.has(k)) b.classList.add(ans.has(k) ? 'correct' : 'wrong');
          else if (ans.has(k) && reveal) b.classList.add('missed');
        }
      } else {
        def.items.forEach((it, i) => {
          const row = root._rows[i];
          const ok = state[i] === it.a;
          row.classList.add(ok ? 'correct' : 'wrong');
          if (!ok && reveal) row.querySelector('.item').append(h('span', { class: 'fix', html: '정답: ' + def.categories[it.a] }));
        });
      }
    }
    function setFeedback(ok, extra) {
      feedback.className = 'feedback show ' + (ok ? 'good' : 'bad');
      feedback.innerHTML = '';
      feedback.append(h('strong', {}, ok ? '정답입니다.' : (extra?.title || '다시 생각해 보세요.')));
      if (extra?.html) feedback.append(h('div', { html: extra.html }));
    }
    function gradeCheck() {
      if (!answered()) { setFeedback(false, { title: '아직 다 고르지 않았습니다.' }); return; }
      const s = score();
      if (s === 1) {
        locked = true;
        showMarks(false);
        setFeedback(true, { html: def.explain });
        onSolved && onSolved();
      } else {
        showMarks(false);
        let html = '';
        if (def.type === 'single' && def.fb && def.fb[state]) html = def.fb[state];
        else if (def.type === 'match') html = `${def.items.length}개 중 ${Math.round(s * def.items.length)}개가 맞았습니다. 빨간 항목을 다시 골라 보세요.`;
        else if (def.type === 'multi') html = '빨간 선택지는 틀렸고, 빠진 정답이 있을 수도 있습니다. 선택을 바꾼 뒤 다시 확인하세요.';
        setFeedback(false, { html });
      }
    }
    function lockAndReveal() {
      locked = true;
      showMarks(true);
      const s = score();
      setFeedback(s === 1, { title: s === 0 ? '오답' : '부분 정답', html: def.explain });
      return s;
    }
    function solvedRestore() {
      // Show a solved check as solved without re-answering.
      locked = true;
      feedback.className = 'feedback show good';
      feedback.innerHTML = '';
      feedback.append(h('strong', {}, '이미 해결한 문제입니다.'), h('div', { html: def.explain }));
      const reset = h('button', { type: 'button', onclick: () => root.dispatchEvent(new Event('reset')) }, '다시 풀기');
      actions.innerHTML = '';
      actions.append(reset);
      if (!actions.parentNode) root.insertBefore(actions, feedback);
    }

    return { el: root, score, answered, lockAndReveal, solvedRestore };
  }

  /* ------------------------------------------------------------------ */
  /* Lessons, navigation, progress                                       */
  /* ------------------------------------------------------------------ */
  const lessons = [...document.querySelectorAll('section.lesson')];
  const visited = new Set(store.get('visited', []));
  const solved = new Set(store.get('solved', []));
  const showHooks = {};

  function lessonComplete(sec) {
    if (sec.id === 'quiz') return !!store.get('quizBest', null)?.passed;
    const checks = [...sec.querySelectorAll('.check[data-check]')].map((c) => c.dataset.check);
    if (!visited.has(sec.id)) return false;
    return checks.every((c) => solved.has(c));
  }

  const toc = document.getElementById('toc');
  const progressBar = document.getElementById('progress-bar');
  const progressLabel = document.getElementById('progress-label');

  function renderToc(activeId) {
    if (!toc) return;
    toc.innerHTML = '';
    lessons.forEach((sec, i) => {
      const done = lessonComplete(sec);
      const a = h('a', { href: '#' + sec.id, class: sec.id === activeId ? 'active' : '' },
        h('span', { class: 'dot' }, done ? '✓' : String(i)),
        h('span', {}, sec.dataset.title));
      toc.append(h('li', { class: done ? 'done' : '' }, a));
    });
    const n = lessons.filter(lessonComplete).length;
    if (progressBar) progressBar.style.width = (100 * n / lessons.length) + '%';
    if (progressLabel) progressLabel.textContent = `${n} / ${lessons.length} 완료`;
    store.set('progress', { done: n, total: lessons.length });
  }

  function show(id) {
    const sec = lessons.find((s) => s.id === id) || lessons[0];
    lessons.forEach((s) => s.classList.toggle('active', s === sec));
    visited.add(sec.id);
    store.set('visited', [...visited]);
    store.set('last', sec.id);
    renderToc(sec.id);
    window.scrollTo({ top: 0 });
    document.querySelector('.sidebar')?.classList.remove('open');
    (showHooks[sec.id] || []).forEach((fn) => fn(sec));
  }

  lessons.forEach((sec, i) => {
    const pager = h('div', { class: 'pager' });
    const prev = lessons[i - 1], next = lessons[i + 1];
    pager.append(prev
      ? h('button', { type: 'button', onclick: () => (location.hash = prev.id) }, '← ' + prev.dataset.title)
      : h('span'));
    if (next) {
      const btn = h('button', { class: 'primary', type: 'button', onclick: () => (location.hash = next.id) }, next.dataset.title + ' →');
      pager.append(btn);
      const hint = h('div', { class: 'small', style: 'text-align:right;margin-top:6px' });
      const update = () => {
        const left = [...sec.querySelectorAll('.check[data-check]')].filter((c) => !solved.has(c.dataset.check)).length;
        hint.textContent = left ? `이 레슨의 확인 문제 ${left}개가 남았습니다. 풀고 넘어가는 것을 권합니다.` : '';
      };
      sec.addEventListener('progress', update);
      update();
      const wrap = h('div', {}, pager, hint);
      sec.append(wrap);
    } else {
      sec.append(pager);
    }
  });

  /* formative checks */
  document.querySelectorAll('.check[data-check]').forEach((box) => {
    const id = box.dataset.check;
    const def = DATA.checks[id];
    if (!def) { box.textContent = `[missing check: ${id}]`; return; }
    const mount = () => {
      box.innerHTML = '';
      box.dataset.type = def.type;
      box.classList.toggle('solved', solved.has(id));
      const q = Question(def, {
        mode: 'check',
        id,
        onSolved: () => {
          solved.add(id);
          store.set('solved', [...solved]);
          box.classList.add('solved');
          box.closest('section.lesson')?.dispatchEvent(new Event('progress'));
          renderToc(document.querySelector('section.lesson.active')?.id);
        },
      });
      q.el.addEventListener('reset', () => { solved.delete(id); store.set('solved', [...solved]); mount(); renderToc(document.querySelector('section.lesson.active')?.id); });
      box.append(q.el);
      if (solved.has(id)) q.solvedRestore();
    };
    mount();
  });

  /* ------------------------------------------------------------------ */
  /* Final quiz                                                          */
  /* ------------------------------------------------------------------ */
  function renderQuiz(mountEl, quiz) {
    mountEl.innerHTML = '';
    const best = store.get('quizBest', null);
    const head = h('div', { class: 'quiz-head' },
      h('div', { html: quiz.intro }),
      best ? h('p', { class: 'small' }, `지금까지 최고 점수: ${Math.round(best.pct * 100)}% (${best.passed ? '통과' : '미통과'})`) : null);
    mountEl.append(head);

    const qs = quiz.questions.map((def, i) => {
      const q = Question(def, { mode: 'quiz', shuffleOptions: true });
      const card = h('div', { class: 'q-card' },
        h('div', { class: 'q-num' }, h('span', {}, `문항 ${i + 1} / ${quiz.questions.length}`), h('span', {}, quiz.objectives[def.lo].short)),
        q.el);
      mountEl.append(card);
      return { def, q, card };
    });

    const status = h('span', { class: 'small' });
    const submit = h('button', { class: 'primary', type: 'button' }, '제출하고 채점하기');
    const updateStatus = () => {
      const n = qs.filter((x) => x.q.answered()).length;
      status.textContent = `${n} / ${qs.length} 문항 응답`;
    };
    qs.forEach((x) => x.q.el.addEventListener('answer', updateStatus));
    updateStatus();
    const resultBox = h('div');
    mountEl.append(h('div', { class: 'q-actions', style: 'align-items:center' }, submit, status), resultBox);

    submit.addEventListener('click', () => {
      const missing = qs.filter((x) => !x.q.answered()).length;
      if (missing && !confirm(`${missing}개 문항에 답하지 않았습니다. 그래도 제출할까요?`)) return;
      submit.disabled = true;
      const byLo = {};
      let total = 0;
      qs.forEach(({ def, q, card }) => {
        const s = q.lockAndReveal();
        card.classList.add(s === 1 ? 'graded-good' : s === 0 ? 'graded-bad' : 'graded-part');
        total += s;
        (byLo[def.lo] ||= { got: 0, n: 0 });
        byLo[def.lo].got += s;
        byLo[def.lo].n += 1;
      });
      const pct = total / qs.length;
      const loPct = Object.fromEntries(Object.entries(byLo).map(([k, v]) => [k, v.got / v.n]));
      const passed = pct >= quiz.passScore && Object.values(loPct).every((p) => p >= quiz.loPassScore);
      const prev = store.get('quizBest', null);
      if (!prev || pct > prev.pct || (passed && !prev.passed)) store.set('quizBest', { pct, passed, loPct, at: Date.now() });

      const bars = h('div', { class: 'lo-bars' });
      Object.entries(quiz.objectives).forEach(([lo, o]) => {
        const p = loPct[lo] ?? 0;
        const ok = p >= quiz.loPassScore;
        bars.append(h('div', { class: 'lo-bar' },
          h('div', {}, h('strong', {}, lo + ' '), o.text, ' ', h('span', { class: 'tag ' + (ok ? 'good' : 'warn') }, ok ? '달성' : '보강 필요'),
            !ok && o.review ? h('div', { class: 'small' }, '복습: ', h('a', { href: '#' + o.review }, document.getElementById(o.review)?.dataset.title || o.review)) : null),
          h('div', { class: 'pct' }, Math.round(p * 100) + '%'),
          h('div', { class: 'track' }, h('div', { style: `width:${p * 100}%;background:var(${ok ? '--good' : '--warn'})` }))));
      });

      resultBox.innerHTML = '';
      resultBox.append(h('div', { class: 'result ' + (passed ? 'pass' : 'fail') },
        h('div', { class: 'score' }, Math.round(pct * 100) + '%'),
        h('p', { html: passed ? quiz.passMessage : quiz.failMessage }),
        h('p', { class: 'small' }, `통과 기준: 전체 ${Math.round(quiz.passScore * 100)}% 이상, 그리고 모든 학습 목표에서 ${Math.round(quiz.loPassScore * 100)}% 이상. 문항별 해설은 위 각 문항 아래에 있습니다.`),
        bars,
        h('div', { class: 'q-actions' }, h('button', { type: 'button', onclick: () => { renderQuiz(mountEl, quiz); window.scrollTo({ top: mountEl.offsetTop - 20 }); } }, '다시 응시하기 (선택지 순서가 섞입니다)'))));
      resultBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
      renderToc('quiz');
    });
  }

  const quizMount = document.getElementById('final-quiz');
  if (quizMount && DATA.quiz) renderQuiz(quizMount, DATA.quiz);

  /* mobile menu */
  document.querySelector('.menu-btn')?.addEventListener('click', () => document.querySelector('.sidebar').classList.toggle('open'));

  /* public API for module demos */
  window.Course = {
    h, store,
    onShow(id, fn) { (showHooks[id] ||= []).push(fn); },
  };

  window.addEventListener('hashchange', () => show(location.hash.slice(1)));
  // Defer first show so demo scripts loaded after this file can register onShow hooks.
  window.addEventListener('DOMContentLoaded', () => show(location.hash.slice(1) || store.get('last', lessons[0]?.id)));
})();
