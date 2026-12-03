# AGENTS.md — University of Self-Study

이 저장소는 혼자 공부하기 위한 **코스 카탈로그**다. 코스마다 참고 자료(교재)에서 실라버스를 뽑고, 모듈마다 브라우저에서 바로 돌아가는 **정적 HTML 인터랙티브 코스**를 만든다. 저장소 전체를 GitHub Pages로 공개하며, 루트 `index.html`이 카탈로그, 각 코스의 `course/index.html`이 그 코스의 시작 페이지다.

이 문서는 모든 코스에 공통인 작성 가이드다. 코스마다 있는 `<course-slug>/AGENTS.md`는 그 코스의 교재, 전용 엔진, 주의 사항만 담는다. 둘이 충돌하면 코스 쪽이 우선한다.

## 목표

**학습자가 그 코스만 끝까지 하면 실라버스의 모든 학습 목표(LO)를 달성한다.** 교재는 코스를 만드는 재료일 뿐, 학습자는 교재를 보지 않는다. 그래서 다음이 성립해야 한다.

- 코스는 **독립적(standalone)**이다. 교재·원문·쪽수를 언급하지 않고, "더 알고 싶으면 책을 보라"로 빈틈을 메우지 않는다.
- 모든 LO는 레슨에서 가르치고, 확인 문제로 연습하고, 최종 평가로 측정한다.
- 모든 Keyword는 본문에서 정의되고 정리 레슨의 용어표에 들어간다.

## 저장소 구조

```
index.html               코스 카탈로그. COURSES 배열에 코스를 등록한다
.nojekyll                GitHub Pages가 Jekyll 처리 없이 파일을 그대로 서빙하게 한다
Makefile                 make new-course, make serve
scripts/serve.py         캐시를 끈 로컬 미리보기 서버
templates/               새 코스 뼈대 (make new-course가 복사한다)
  AGENTS.md              코스 전용 AGENTS.md 틀
  SYLLABUS.md            실라버스 틀
  course/                index.html(허브), assets/course.{js,css}(공통 엔진 원본), module-1/(모듈 뼈대)
<course-slug>/
  AGENTS.md              이 코스만의 규칙
  SYLLABUS.md            모듈, Reading, Learning objectives, Keywords (코스의 기준 문서)
  textbooks/             참고 자료 원본. .gitignore 대상이므로 커밋·공개되지 않는다
  course/
    index.html           모듈 목록(허브). MODULES 배열에 모듈을 등록한다
    assets/              공통 엔진 사본 + 이 코스 전용 엔진
    module-N/            index.html(레슨 본문), data.js(문항), demos.js(실습)
```

## 코스 만드는 절차

1. **뼈대 만들기.** `make new-course SLUG=<kebab-case> TITLE="<코스 제목>" PREFIX=<짧은 영문 접두사>`. `PREFIX`는 localStorage 키 접두사이며 코스끼리 겹치면 안 된다(카탈로그의 `COURSES`에서 확인).
2. **참고 자료 넣기.** `<slug>/textbooks/<book-slug>/`에 자료를 넣고 책마다 `TOC.md`를 만든다(아래 [textbooks/](#textbooks)).
3. **실라버스 쓰기.** 자료 목차를 읽고 `SYLLABUS.md`에 모듈과 LO를 정한다(아래 [SYLLABUS.md](#syllabusmd)).
4. **카탈로그와 허브 등록.** 루트 `index.html`의 `COURSES`에 코스를 넣고(`status: 'draft'`), 코스 허브의 `MODULES`에 모든 모듈을 `href` 없이 넣는다(카드가 "준비 중"으로 보인다).
5. **모듈 하나씩 만들기.** 모듈마다:
   1. `SYLLABUS.md`에서 Reading, LO, Keywords를 확인한다.
   2. 읽기 범위를 텍스트로 추출해 **전부 읽는다**. 추출 파일은 저장소 밖(`/tmp/<slug>/mN/`)에 둔다. 책별 추출 명령은 코스 `AGENTS.md`에 적는다.
   3. LO와 Keyword를 레슨에 배치하는 계획을 세운다. 모든 LO와 Keyword가 어느 레슨에서 다뤄지는지 대응이 있어야 한다.
   4. `module-N/index.html` → `data.js` → `demos.js` 순서로 쓴다. 뼈대는 `templates/course/module-1/`을 복사한다.
   5. 허브 `MODULES`의 해당 모듈에 `href`를 넣는다.
   6. [검증](#검증)한다.
6. 모든 모듈이 끝나면 카탈로그의 `status`를 `'live'`로 바꾼다.

## textbooks/

- 책 또는 자료 묶음 하나당 폴더 하나: `textbooks/<book-slug>/`. PDF, 마크다운 변환본, 웹 문서 사본 등 형식은 자유다.
- 폴더마다 `TOC.md`를 둔다: 제목, 판, 저자, 출판사·연도, 파일 링크, PDF 쪽수, 다루는 주제, **쪽 오프셋**(`PDF 쪽 = 책 쪽 + N`), 그리고 `절 제목 — p. X` 형식의 목차(장 제목에는 `· PDF Y`).
- 실라버스의 Reading은 **인쇄된 책 쪽수**로 쓴다.
- 저작권 자료이므로 절대 커밋하지 않는다. `.gitignore`의 `**/textbooks/`가 막아 주지만, `course/` 안으로 복사하거나 긴 원문을 붙여 넣지도 않는다.

## SYLLABUS.md

코스의 기준 문서다. 코스와 실라버스가 어긋나면 실라버스를 먼저 고치고 코스를 맞춘다. 형식은 `templates/SYLLABUS.md`를 따른다.

- 맨 위에 교재 목록: 짧은 인용 태그(`**[SW]**`), 서지 정보, `textbooks/` 링크, 쪽 오프셋. 교재가 다루지 않는 범위와 보충 자료도 적는다.
- 모듈은 보통 4–6개. 모듈마다:
  - **Reading**: 태그, 장·절, 쪽 범위, 필요하면 무엇에 집중할지
  - **Learning objectives**: 3–5개. 확인할 수 있는 동사로 끝낸다(설명한다, 구분한다, 작성한다, 예측한다, 고친다). "이해한다"만으로 끝나는 목표는 피한다
  - **Keywords**: 그 모듈에서 반드시 정의할 용어
- 뒤 모듈이 앞 모듈에 기대도록 순서를 정한다. 흔한 오해는 LO에 "(흔한 오해)"로 표시해 두면 레슨에서 `pitfall`로 다룬다.

## 콘텐츠 원칙 (가장 중요)

1. **교재 내용을 녹여내되, 출처를 표시하지 않는다.** "3장을 읽어라", "p.42 참고", "교재에 따르면" 같은 문구는 쓰지 않는다. 책의 예시와 논리 흐름은 가져오되 우리 말로 다시 쓴다. 긴 원문을 그대로 옮기지 않는다.
2. **밑바닥부터 설명한다.** 코스 앞 모듈 말고는 사전 지식을 가정하지 않는다. 용어는 처음 나올 때 정의하고, "왜 필요한가"를 "어떻게 하는가"보다 먼저 설명한다.
3. **학습 목표를 확실히 달성하게 한다.** 모든 레슨과 문항은 해당 모듈 LO 중 하나 이상에 연결된다. 모듈이 끝났을 때 각 LO를 자기 말로 설명하고 적용할 수 있어야 한다.
4. **Keywords를 빠짐없이 다룬다.** 각 키워드가 본문에서 정의되고, 정리 레슨의 용어표에도 들어간다.
5. **흔한 오해를 직접 짚는다.** 오해하기 쉬운 지점은 `pitfall` 콜아웃으로 분명히 다룬다.
6. **모듈끼리 연결한다.** 뒤 모듈에서 깊이 다룰 개념은 `ahead` 콜아웃으로 "Module N에서"라고 미리 알리고, 앞 모듈의 예시를 다시 쓴다.
7. **사실이 정확해야 한다.** 단순화할 때는 단순화했다고 밝힌다. 수치와 표준명(W3C 권고, RFC, 버전 등)은 교재나 1차 출처로 확인한다. 교재가 낡았으면 현재 표준을 기준으로 쓰고 차이를 밝힌다.
8. **직접 해 보게 한다.** 읽기만 하는 레슨은 없다. 개념마다 학습자가 조작해서 현상을 관찰하는 실습을 둔다.

## 언어와 문체

- 본문은 **한국어**로 쓴다(코스 `AGENTS.md`가 달리 정하지 않는 한). 기술 용어는 처음 나올 때 영어를 병기한다. 예: 열린 세계 가정(Open World Assumption, OWA)
- 문체는 평서형 존댓말(~입니다/~합니다)로 쓰고, 독자에게 하는 지시는 "~해 보세요"로 쓴다.
- 코드, 식별자, 속성 이름은 `<code>`로 감싼다.
- 포용적 언어를 쓴다(allowlist/denylist, primary/replica 등).
- 사람을 가리키는 대명사는 성별 중립적으로 쓴다.

## 모듈 구성

| 섹션 | `id` 예 | 내용 |
|---|---|---|
| 시작하며 | `intro` | 동기가 되는 질문, LO 목록(`ol.objectives`), 진행 방식, "먼저 생각해 보기" 질문 |
| 레슨 1…n | 의미 있는 slug | 개념 → 실습 → 확인 문제 |
| 정리 | `summary` | LO별 자기 점검(`details.callout`, 해당 레슨 링크 포함)과 키워드 용어표 |
| 최종 평가 | `quiz` | `<div id="final-quiz"></div>` |

각 레슨은 다음 원칙을 따른다.

- **도입 → 개념 → 실습 → 핵심 정리 → 확인 문제** 순서로 쓴다.
- 레슨 하나에 핵심 아이디어는 하나 또는 둘만 담는다. 길어지면 레슨을 나눈다.
- 레슨마다 확인 문제를 1–4개 둔다.

## HTML 규약 (`module-N/index.html`)

```html
<body data-course="<PREFIX>" data-module="mN">  <!-- localStorage 키: <PREFIX>:mN:… -->
<section class="lesson" id="slug" data-title="목차에 보일 제목">
  <div class="lesson-kicker">Lesson 1</div>
  <h2>제목</h2>
  <p class="lead">한두 문장 도입</p>
  ...
  <div class="demo" id="demo-xxx">
    <div class="demo-title">실습 제목</div>
    <p class="demo-hint">무엇을 해 보라는 안내</p>
  </div>                                        <!-- 내용은 demos.js가 채운다 -->
  <div class="check" data-check="c1-xxx"></div> <!-- 내용은 data.js의 checks에서 렌더링 -->
</section>
...
<script src="data.js"></script>
<script src="../assets/<코스 전용 엔진>.js"></script>  <!-- 있으면. course.js보다 먼저 -->
<script src="../assets/course.js"></script>
<script src="demos.js"></script>                <!-- 반드시 이 순서로 로드 -->
```

- `data-course`는 허브와 모든 모듈 페이지에서 같아야 한다. GitHub Pages에서는 모든 코스가 같은 origin을 쓰므로, 이 접두사가 없으면 코스끼리 진도가 섞인다.
- 레슨 이동 버튼(pager), 목차, 진도 표시는 엔진이 자동으로 만든다. 직접 만들지 않는다.
- 콜아웃 종류는 네 가지다: `callout key`(핵심), `callout think`(먼저 생각해 보기), `callout pitfall`(오해 주의), `callout ahead`(앞으로). 각각 `<span class="label">`로 시작한다.
- 레이아웃 유틸리티: `grid-2`, `pane`, `browser`, `tag`(`good`/`bad`/`warn`/`accent`), `triples`, `out`, `btn-row`, `switch`
- `file://`로 열어도 동작해야 하므로 `fetch`, ES 모듈, 외부 CDN, 빌드 도구는 쓰지 않는다.

## 문항 데이터 (`module-N/data.js`)

```js
window.MODULE_DATA = {
  checks: { 'c<레슨번호>-<slug>': Question, ... },
  quiz: {
    intro, passScore: 0.8, loPassScore: 0.75, passMessage, failMessage,
    objectives: { LO1: { short, text, review: '<복습할 레슨 id>' }, ... },
    questions: [ { lo: 'LO1', ...Question }, ... ],
  },
};
```

기본 문항 형식은 세 가지다. 문자열에는 HTML을 쓸 수 있다.

| type | 필드 | 채점 |
|---|---|---|
| `single` | `q`, `options[]`, `answer`(인덱스), `fb[]`(선택지별 오답 피드백, 선택), `explain` | 맞으면 1, 틀리면 0 |
| `multi` | `q`, `options[]`, `answer[]`, `explain` | 모두 맞아야 1 |
| `match` | `q`, `categories[]`, `items[{t, a}]`, `explain` | 맞힌 항목 비율만큼 부분 점수 |

**확장 문항 타입.** 코스 전용 엔진은 `window.COURSE_QUESTION_TYPES[type]`에 팩토리를 등록할 수 있고, 그 스크립트는 `course.js`보다 먼저 로드한다. 팩토리는 `(def, { mode, onSolved, id })`를 받아 `{ el, score(), answered(), lockAndReveal(), solvedRestore() }`를 돌려준다. 확장 타입은 확인 문제와 최종 평가 양쪽에 쓸 수 있다. 확장 타입의 필드와 채점 방식은 코스 `AGENTS.md`에 표로 적는다. 학습자 코드를 저장할 때는 `${document.body.dataset.course}:${document.body.dataset.module}:code:${id}` 키를 쓴다.

작성 규칙:

- **확인 문제(checks)**는 즉시 피드백을 주는 형성평가다. `single` 문항에는 오답마다 `fb`를 달아, 그 선택지가 *왜* 틀렸는지 알려 준다.
- **확인 문제는 선택지를 섞지 않는다.** 엔진은 최종 평가에서만 선택지를 섞는다. 그러니 확인 문제의 정답 위치를 직접 고르게 흩는다(한 모듈 안에서 한 위치에 몰리지 않게). 선택지를 옮길 때는 `fb`도 같은 순서로 옮긴다.
- **최종 평가**는 LO당 4–5문항을 둔다. 통과 기준은 전체 80% 이상이면서 모든 LO에서 75% 이상이다. 기준을 바꾸면 `intro` 문구도 함께 고친다.
- 최종 평가 문항은 확인 문제를 그대로 복사하지 않는다. 새 상황에 개념을 **적용**하는 시나리오 문항을 우선한다.
- 오답 선택지는 실제로 하기 쉬운 오해로 만든다. 말이 안 되는 보기는 넣지 않는다.
- 최종 평가는 선택지를 섞으므로 선택지 문구가 위치에 의존하면 안 된다("위의 모두" 금지).
- `explain`에는 정답의 근거를 쓴다. 단순히 정답을 다시 말하지 않는다.
- **"작성한다"가 들어간 학습 목표**(예: 질의를 작성한다)는 객관식만으로 평가하지 않는다. 실행·채점되는 실기 문항(확장 타입)을 확인 문제와 최종 평가에 모두 넣는다.
- 실기 문항은 `starter`가 이미 정답이면 안 된다. `solution`과 테스트는 검증 스크립트로 확인한다.

## 실습 데모 (`module-N/demos.js`)

- 데모마다 IIFE 하나로 만들고, 시작할 때 `const root = $('demo-xxx'); if (!root) return;`로 가드한다.
- DOM은 `window.Course.h(tag, attrs, ...children)`로 만든다. SVG는 파일 안의 `s()` 헬퍼(`createElementNS`)를 쓴다.
- 색상은 CSS 변수(`var(--accent)`, `--good`, `--bad`, `--series-1`, `--series-2` 등)만 쓰고 hex 값을 하드코딩하지 않는다. 이렇게 해야 다크 모드가 동작한다. SVG에서는 `style` 속성으로 지정한다(presentation 속성에서는 `var()`가 동작하지 않는다).
- 데모는 학습자가 **조작해서 현상을 직접 관찰**하게 만든다. 결과 영역(`.out`)에는 무슨 일이 일어났는지와 그것이 왜 중요한지를 함께 설명한다.
- 데모마다 초기화 수단(버튼이나 토글)을 둔다.
- 여러 모듈이 같은 종류의 실습(코드 놀이터, 시뮬레이터 등)을 쓰면 `course/assets/`의 코스 전용 엔진으로 뽑고, 데이터는 `data.js`에 둔다.
- SVG `<marker>` 같은 문서 전역 ID는 SVG마다 고유하게 만든다. `url(#id)`는 문서에서 처음 나오는 요소를 가리키는데, 그 요소가 숨겨진 레슨 안에 있으면 아무것도 그려지지 않는다.
- 숨겨진 레슨 안에서는 `scrollHeight` 같은 레이아웃 값이 0이다. 크기는 내용 기준으로 정하거나(예: textarea `rows` = 줄 수), 레슨이 보일 때(`Course.onShow`) 계산한다.
- 차트를 만들 때는 `dataviz` 스킬의 규칙을 따른다: 계열이 둘 이상이면 범례를 넣고, 값을 직접 표시하고, 툴팁(`title`)과 표 보기(`details`)를 함께 제공하고, 이중 축은 쓰지 않는다.

## 공통 엔진과 템플릿

- 공통 엔진의 **원본은 `templates/course/assets/course.{js,css}`**이고, 코스마다 `course/assets/`에 사본을 둔다. 그래서 코스 디렉터리 하나만으로도 `file://`나 어느 서버에서든 동작한다.
- 한 코스에서 공통 엔진을 고쳤고 그 개선이 코스에 특화되지 않았다면, 같은 변경을 `templates/course/assets/`에도 반영한다. 다른 코스의 사본은 그 코스를 손볼 때 맞춘다(한 변경으로 여러 코스를 한꺼번에 고치지 않는다).
- 코스 전용 엔진(예: 질의 언어 인터프리터, 시뮬레이터)은 그 코스의 `course/assets/`에만 둔다.
- 코스 범위 밖 파일은 건드리지 않는다. 다른 코스를 함께 고쳐야 하면 따로 변경한다.

## 카탈로그와 GitHub Pages

- 저장소 루트가 그대로 사이트 루트다(Settings → Pages → Deploy from a branch → `main` / `(root)`). 빌드 단계는 없다. `.nojekyll`은 지우지 않는다.
- 사이트는 `https://<user>.github.io/university-of-self-study/` 아래에 서빙되므로 **모든 링크는 상대 경로**로 쓴다. `/`로 시작하는 절대 경로는 깨진다.
- Pages는 경로의 대소문자를 구분한다. macOS 로컬에서는 대소문자가 달라도 열리므로, 파일 이름은 소문자 kebab-case로 통일한다.
- 루트 `index.html`의 `COURSES` 항목: `{ slug, prefix, title, desc, status: 'draft'|'live', modules }`. `slug`가 디렉터리 이름이고 카드는 `<slug>/course/index.html`로 이어진다. `modules`는 실라버스의 모듈 수다.
- 코스 허브 상단의 "← University of Self-Study" 링크(`../../index.html`)로 카탈로그에 돌아온다.
- `textbooks/`는 저장소에 없으므로 공개되지 않는다. `AGENTS.md`, `SYLLABUS.md`는 공개되지만 학습자용 페이지에서 링크하지 않는다.

## 검증

- 문법 검사: 바뀐 JS 파일마다 `node --check <파일>`
- 문항 데이터 검사(Node, 스크립트는 저장소 밖 `/tmp`에 둔다): `globalThis.window = globalThis` 후 `data.js`를 `require`하고 확인한다.
  - HTML의 모든 `data-check`가 `checks`에 있고, 쓰이지 않는 `checks`가 없다.
  - `single`/`multi`/`match`의 정답 인덱스가 범위 안이다.
  - 최종 평가가 LO마다 4–5문항이고, 모든 `objectives[].review`가 실제 레슨 `id`다.
  - 확인 문제의 `single` 정답 위치가 한쪽에 몰리지 않았다.
  - 확장 문항이 있으면 코스 `AGENTS.md`의 검증 항목대로 `solution`은 통과하고 `starter`는 실패하는지 확인한다.
- 브라우저 확인: 브라우저 자동화 도구는 `file://`를 막으므로 `make serve`(캐시를 끈 서버)로 저장소 루트를 연다(`http://127.0.0.1:8000/`).
  - 카탈로그 → 코스 허브 → 모듈로 이동하는 링크가 모두 동작한다.
  - 콘솔 오류가 없고, 모든 `.demo`와 `.check`, `#final-quiz`가 렌더링된다.
  - 모든 데모를 조작해 보고, 레이아웃이 넘치지 않는지 스크린샷으로 확인한다. 다크 모드도 확인한다.
  - 확인 문제를 오답 → 정답 순서로 풀어 피드백과 목차의 완료 표시가 바뀌는지 확인한다.
  - 실기 문항은 시작 코드로 한 번(실패), 모범 답안으로 한 번(통과) 채점해 본다.
  - 최종 평가를 일부러 몇 문항 틀리게 제출해 LO별 점수와 통과 판정이 맞는지 확인한다.
  - 공통 에셋(`course/assets/`)을 바꿨다면 그 코스의 이전 모듈 페이지도 열어 깨지지 않았는지 확인한다.
- 검증이 끝나면 테스트로 남긴 localStorage(그 코스 접두사의 키)를 지우고, 서버를 종료하고, `.playwright-mcp/` 같은 테스트 산출물을 삭제한다.

## Git

- `textbooks/`와 테스트 산출물은 커밋하지 않는다.
- 커밋과 푸시는 사용자가 요청할 때만 한다.
- 커밋 메시지는 Conventional Commits 형식(`feat(<course>/module-N): …`, `fix: …`)으로 쓴다.
