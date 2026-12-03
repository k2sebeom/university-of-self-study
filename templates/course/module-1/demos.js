/* Module 1 — interactive demos. One IIFE per demo; see AGENTS.md (repo root) "실습 데모".
 * Building blocks: Course.ui.{Stepper, Segmented, Switch, Range, Table, Graph, BarChart, CodeEditor, JsRunner, ...}
 * — markup and options are shown in templates/components.html. */
(function () {
  'use strict';
  const { h, ui } = window.Course;
  const $ = (id) => document.getElementById(id);

  /* demo-example: TODO replace with a demo the learner manipulates to observe the idea */
  (function () {
    const root = $('demo-example');
    if (!root) return;
    const out = h('div', { class: 'out' });
    const stepper = ui.Stepper({
      steps: ['TODO: 처음 상태', 'TODO: 한 단계 진행한 상태', 'TODO: 마지막 상태'],
      onStep: (i) => { out.innerHTML = `단계 ${i + 1}. <span class="small">TODO: 무슨 일이 일어났고 왜 중요한지 설명합니다.</span>`; },
    });
    root.append(stepper.el, out);
  })();
})();
