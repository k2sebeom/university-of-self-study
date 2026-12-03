/* Module 1 — interactive demos. One IIFE per demo; see AGENTS.md (repo root) "실습 데모". */
(function () {
  'use strict';
  const { h } = window.Course;
  const $ = (id) => document.getElementById(id);

  /* demo-example: TODO replace with a demo the learner manipulates to observe the idea */
  (function () {
    const root = $('demo-example');
    if (!root) return;
    let n = 0;
    const out = h('div', { class: 'out' });
    const render = () => { out.innerHTML = `버튼을 ${n}번 눌렀습니다. <span class="small">TODO: 무슨 일이 일어났고 왜 중요한지 설명합니다.</span>`; };
    root.append(
      h('div', { class: 'btn-row' },
        h('button', { class: 'primary', type: 'button', onclick: () => { n++; render(); } }, '한 단계 진행'),
        h('button', { type: 'button', onclick: () => { n = 0; render(); } }, '처음 상태로')),
      out);
    render();
  })();
})();
