/* Module 1 — checks and final quiz. See AGENTS.md (repo root) "문항 데이터". */
window.MODULE_DATA = {
  checks: {
    'c1-first-idea': {
      type: 'single',
      q: 'TODO: 레슨 1의 핵심을 확인하는 질문',
      options: ['TODO 오답 (흔한 오해 A)', 'TODO 정답', 'TODO 오답 (흔한 오해 B)'],
      answer: 1,
      fb: ['TODO: 이 선택지가 왜 틀렸는지', null, 'TODO: 이 선택지가 왜 틀렸는지'],
      explain: 'TODO: 정답의 근거',
    },
  },
  quiz: {
    intro: '<p>모듈 전체 내용을 학습 목표별로 평가합니다. 모든 문항에 답한 뒤 한 번에 제출하세요. 제출하면 문항마다 해설이 나타납니다.</p><p class="small">복수 선택 문항은 모두 맞아야 정답, 분류 문항은 맞힌 항목 비율만큼 부분 점수를 받습니다. 통과 기준: 전체 80% 이상 + 각 학습 목표 75% 이상.</p>',
    passScore: 0.8,
    loPassScore: 0.75,
    passMessage: '<strong>통과했습니다.</strong> TODO: 다음 모듈 예고.',
    failMessage: '<strong>아직 통과 기준에 이르지 못했습니다.</strong> 아래에서 보강이 필요한 학습 목표와 복습할 레슨을 확인하고, 문항별 해설을 읽은 뒤 다시 응시하세요.',
    objectives: {
      LO1: { short: 'LO1 · TODO', text: 'TODO: LO1 한 줄 요약', review: 'first-idea' },
    },
    questions: [
      /* ---- LO1 (LO당 4–5문항) ---- */
      {
        lo: 'LO1', type: 'single',
        q: 'TODO: 새 상황에 개념을 적용하는 시나리오 문항',
        options: ['TODO 정답', 'TODO 오답', 'TODO 오답', 'TODO 오답'],
        answer: 0,
        explain: 'TODO: 정답의 근거',
      },
    ],
  },
};
