# AGENTS.md

이 저장소는 `SYLLABUS.md`의 커리큘럼(Module 1–5)을 **정적 웹 기반 인터랙티브 코스**로 만드는 프로젝트다. 이 문서는 코스를 만들고 고칠 때 지켜야 할 컨벤션을 정리한다.

## 저장소 구조

```
SYLLABUS.md              모듈별 Reading, Learning objectives, Keywords (코스의 기준 문서)
textbooks/               교재 원본 (PDF/MD). .gitignore 대상. 커밋하지 않는다
course/
  index.html             모듈 목록. MODULES 배열에 모듈을 등록한다
  assets/course.css      공통 스타일 (라이트/다크)
  assets/course.js       공통 엔진: 목차, 진도, 확인 문제, 최종 평가
  assets/cypher.js       학습용 Cypher 엔진 + 놀이터(Playground) + Cypher 문항 타입 (Module 2~)
  assets/sparql.js       학습용 Turtle 해석기 + 트리플 저장소 + SPARQL 엔진 + 놀이터·Turtle 편집기 + SPARQL/Turtle 문항 타입 (Module 3~)
  assets/infer.js        학습용 RDFS/RDFS-Plus 전방 추론기(근거 추적) + 추론 놀이터 + 추론 문항 타입 (Module 4~, sparql.js 필요)
  module-N/
    index.html           레슨 본문
    data.js              확인 문제(checks)와 최종 평가(quiz) 데이터
    demos.js             이 모듈의 인터랙티브 실습
```

새 모듈은 `module-N/` 아래 파일 세 개만 만들고, 공통 엔진과 스타일을 재사용한다. 공통 동작을 바꿔야 하면 `assets/`를 고치고, 이미 만든 모듈이 깨지지 않는지 확인한다.

## 콘텐츠 원칙 (가장 중요)

1. **교과서 내용을 녹여내되, 출처 위치를 표시하지 않는다.** "SW 3장을 읽어라", "p.42 참고" 같은 문구는 쓰지 않는다. 책의 예시와 논리 흐름은 가져오되 우리 말로 다시 쓴다. 긴 원문을 그대로 옮기지 않는다.
2. **밑바닥부터 설명한다.** 사전 지식을 가정하지 않는다. 용어는 처음 나올 때 정의하고, "왜 필요한가"를 "어떻게 하는가"보다 먼저 설명한다.
3. **학습 목표를 확실히 달성하게 한다.** 모든 레슨과 문항은 `SYLLABUS.md`의 해당 모듈 Learning objectives(LO) 중 하나 이상에 연결되어야 한다. 모듈이 끝났을 때 각 LO를 자기 말로 설명하고 적용할 수 있어야 한다.
4. **Keywords를 빠짐없이 다룬다.** 각 키워드가 본문 어딘가에서 정의되고, 정리 레슨의 용어표에도 들어가야 한다.
5. **흔한 오해를 직접 짚는다.** 오해하기 쉬운 지점(예: domain/range는 제약이 아니라 추론 규칙)은 `pitfall` 콜아웃으로 분명히 다룬다.
6. **모듈끼리 연결한다.** 뒤 모듈에서 깊이 다룰 개념은 `ahead` 콜아웃으로 "Module N에서"라고 미리 알리고, 앞 모듈에서 본 예시를 다시 쓴다.
7. **사실이 정확해야 한다.** 단순화할 때는 단순화했다고 밝힌다. 수치와 표준명(W3C 권고 등)은 교재나 1차 출처로 확인한다.

## 언어와 문체

- 본문은 **한국어**로 쓴다. 기술 용어는 처음 나올 때 영어를 병기한다. 예: 열린 세계 가정(Open World Assumption, OWA)
- 문체는 평서형 존댓말(~입니다/~합니다)로 쓰고, 독자에게 하는 지시는 "~해 보세요"로 쓴다.
- 코드, 식별자, 속성 이름은 `<code>`로 감싼다.
- 포용적 언어를 쓴다(allowlist/denylist, primary/replica 등).
- 사람을 가리키는 대명사는 성별 중립적으로 쓴다.

## 모듈 구성

모듈 하나는 보통 다음 순서로 구성한다.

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
<body data-module="mN">                       <!-- localStorage 키 접두사: aop:mN: -->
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
<script src="../assets/cypher.js"></script>     <!-- Cypher를 쓰는 모듈만. course.js보다 먼저 -->
<script src="../assets/sparql.js"></script>     <!-- RDF/SPARQL을 쓰는 모듈만. course.js보다 먼저 -->
<script src="../assets/infer.js"></script>      <!-- 추론을 쓰는 모듈만. sparql.js 다음, course.js보다 먼저 -->
<script src="../assets/course.js"></script>
<script src="demos.js"></script>                <!-- 반드시 이 순서로 로드 -->
```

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

문항 형식은 세 가지다. 문자열에는 HTML을 쓸 수 있다.

| type | 필드 | 채점 |
|---|---|---|
| `single` | `q`, `options[]`, `answer`(인덱스), `fb[]`(선택지별 오답 피드백, 선택), `explain` | 맞으면 1, 틀리면 0 |
| `multi` | `q`, `options[]`, `answer[]`, `explain` | 모두 맞아야 1 |
| `match` | `q`, `categories[]`, `items[{t, a}]`, `explain` | 맞힌 항목 비율만큼 부분 점수 |

확장 문항 타입은 에셋 스크립트가 `window.COURSE_QUESTION_TYPES[type]`에 등록한다. `course.js`보다 먼저 로드해야 한다. 팩토리는 `(def, { mode, onSolved, id })`를 받아 `{ el, score(), answered(), lockAndReveal(), solvedRestore() }`를 돌려준다. 확장 타입은 확인 문제와 최종 평가 양쪽에 쓸 수 있다. 현재 `cypher.js`가 두 가지를 제공한다.

| type | 필드 | 채점 |
|---|---|---|
| `cypher` | `q`, `dataset`(이름), `starter`, `solution`, `ordered`, `params`, `hint`, `explain` | 학습자 질의의 결과가 `solution`의 결과와 같으면 정답. 순서는 `ordered: true`일 때만 비교 |
| `cypher-tests` | `q`, `mode: 'data'\|'query'`, `dataset`, `starter`, `solution`, `tests[{name, query?, params?, expect, ordered}]`, `explain` | 모든 테스트 통과. `data`는 학습자가 CREATE로 그래프를 만들고 `tests[].query`로 검사, `query`는 학습자 질의를 `tests[].params`마다 실행 |

데이터셋은 `MODULE_DATA.datasets[name] = { script(CREATE 문), pos: { 식별자: [x, y] }, labelOrder, w, h }` 형식으로 둔다. `pos`가 없는 노드는 자동으로 배치된다.

`sparql.js`는 세 가지를 더 제공한다.

| type | 필드 | 채점 |
|---|---|---|
| `sparql` | `q`, `dataset`(RDF 데이터셋 이름), `starter`, `solution`, `ordered`, `hint`, `explain` | 결과가 `solution`과 같으면 정답. SELECT는 열 이름이 같으면 이름으로 맞춰 비교, ASK는 참/거짓, CONSTRUCT는 트리플 집합(블랭크 노드는 동형 비교) |
| `sparql-tests` | `q`, `mode: 'data'\|'query'`, `dataset`, `starter`, `solution`, `tests[{name, query?, data?, dataset?, expect, ordered}]`, `hint`, `explain` | 모든 테스트 통과. `data`는 학습자가 Turtle을 쓰고 `tests[].query`로 검사, `query`는 학습자 질의를 테스트마다 `data`(Turtle) 또는 `dataset`에 실행. `expect`는 SELECT면 행 배열(값은 `':Joe'`, `'"Hamlet"'`, `1601`처럼 Turtle 항 문자열이나 숫자), ASK면 `true`/`false`, CONSTRUCT면 기대 트리플의 Turtle 문자열 |
| `turtle` | `q`, `starter`, `solution`(Turtle), `require[{re, flags, msg}]`, `hint`, `explain` | 학습자 Turtle의 트리플 집합이 `solution`과 같고, 주석을 뺀 코드가 `require` 정규식을 모두 만족하면 정답 |

RDF 데이터셋은 `MODULE_DATA.rdf[name] = { turtle, pos: { 접두사이름: [x, y] }, w, h, hideLiterals, hideTypes, hidePredicates, typeOrder, services: { 엔드포인트IRI: 데이터셋이름 } }` 형식으로 둔다(Cypher 데이터셋과 이름 공간이 따로다). 놀이터는 데이터셋의 접두사와 `rdf: rdfs: xsd: owl:`을 미리 선언하므로, 본문에서 이 점을 학습자에게 알린다. `services`는 `SERVICE` 연합을 흉내 내는 모의 엔드포인트다.

`infer.js`는 `window.Rdf`에 추론기를 더한다. `Rdf.infer(graph, { profile: 'none'|'rdfs'|'rdfsplus', rules })`는 규칙(rdfs2·3·5·7·9·11과 inverseOf, Symmetric, Transitive, equivalentClass/Property, sameAs, Functional, InverseFunctional)을 고정점까지 적용하고, 추론된 트리플마다 근거(`why`)를 남긴다. RDFS-Plus는 교재의 부분 집합이며 W3C 표준 프로파일이 아니므로 본문에서 그렇게 밝힌다. 추론 실습은 `Rdf.InferencePlayground({ text, profile, profiles, ruleToggles, query, examples, pos, graphFilter, filter })`로 만든다. 문항 타입 두 가지를 더 제공한다.

| type | 필드 | 채점 |
|---|---|---|
| `infer-tests` | `q`, `data`, `starter`, `solution`, `profile`, `tests[{name, query, expect, ordered, data?}]`, `require`, `forbid`, `hint`, `explain` | 학습자 Turtle(보통 스키마)을 `data`(또는 `tests[].data`)와 병합해 추론한 뒤 테스트 질의가 모두 통과하면 정답. `forbid`/`require`는 주석을 뺀 코드에 대한 정규식 |
| `infer-predict` | `q`, `data`, `profile`, `rules?`, `only[접두사이름]`, `starter`, `hint`, `explain` | 학습자가 적은 트리플 집합이 추론기가 **새로** 만든 트리플(`only` 술어로 거름)과 같으면 정답. 이미 주장된 트리플을 적으면 오답 |

`infer-predict` 문항의 `explain`에 적은 트리플 개수는 검증 스크립트로 추론 결과와 대조한다.

작성 규칙:

- **확인 문제(checks)**는 즉시 피드백을 주는 형성평가다. `single` 문항에는 오답마다 `fb`를 달아, 그 선택지가 *왜* 틀렸는지 알려 준다.
- **최종 평가**는 LO당 4–5문항을 둔다. 통과 기준은 전체 80% 이상이면서 모든 LO에서 75% 이상이다. 기준을 바꾸면 `intro` 문구도 함께 고친다.
- 최종 평가 문항은 확인 문제를 그대로 복사하지 않는다. 새 상황에 개념을 **적용**하는 시나리오 문항을 우선한다.
- 오답 선택지는 실제로 하기 쉬운 오해로 만든다. 말이 안 되는 보기는 넣지 않는다.
- 선택지 순서는 엔진이 섞으므로, 선택지 문구가 위치에 의존하면 안 된다("위의 모두" 금지).
- `explain`에는 정답의 근거를 쓴다. 단순히 정답을 다시 말하지 않는다.
- **"작성한다"가 들어간 학습 목표**(예: 질의를 작성한다)는 객관식만으로 평가하지 않는다. 실행·채점되는 실기 문항(`cypher` 등)을 확인 문제와 최종 평가에 모두 넣는다.
- 실기 문항은 `starter`가 이미 정답이면 안 된다. `solution`과 테스트는 검증 스크립트로 확인한다(아래 검증 참고).
- `cypher-tests`의 `data` 모드에서는 테스트가 학습자에게 기대하는 레이블·관계 이름·속성을 문제 설명이나 테스트 질의로 분명히 드러낸다.

## 실습 데모 (`module-N/demos.js`)

- 데모마다 IIFE 하나로 만들고, 시작할 때 `const root = $('demo-xxx'); if (!root) return;`로 가드한다.
- DOM은 `window.Course.h(tag, attrs, ...children)`로 만든다. SVG는 파일 안의 `s()` 헬퍼를 쓴다.
- 색상은 CSS 변수(`var(--accent)`, `--good`, `--bad`, `--series-1`, `--series-2` 등)만 쓰고 hex 값을 하드코딩하지 않는다. 이렇게 해야 다크 모드가 동작한다. SVG에서는 `style` 속성으로 지정한다(presentation 속성에서는 `var()`가 동작하지 않는다).
- 데모는 학습자가 **조작해서 현상을 직접 관찰**하게 만든다. 결과 영역(`.out`)에는 무슨 일이 일어났는지와 그것이 왜 중요한지를 함께 설명한다.
- 데모마다 초기화 수단(버튼이나 토글)을 둔다.
- Cypher 실습은 `Cypher.Playground({ dataset, query, examples })`로 만든다. 데이터셋을 바꾸려면 `data.js`의 `datasets`를 쓰고, 데모 전용 데이터만 `demos.js`에 둔다.
- SVG `<marker>` 같은 문서 전역 ID는 SVG마다 고유하게 만든다. `url(#id)`는 문서에서 처음 나오는 요소를 가리키는데, 그 요소가 숨겨진 레슨 안에 있으면 아무것도 그려지지 않는다.
- 숨겨진 레슨 안에서는 `scrollHeight` 같은 레이아웃 값이 0이다. 크기는 내용 기준으로 정하거나(예: textarea `rows` = 줄 수), 레슨이 보일 때(`Course.onShow`) 계산한다.
- 차트를 만들 때는 `dataviz` 스킬의 규칙을 따른다: 계열이 둘 이상이면 범례를 넣고, 값을 직접 표시하고, 툴팁(`title`)과 표 보기(`details`)를 함께 제공하고, 이중 축은 쓰지 않는다.

## 새 모듈 만드는 절차

1. `SYLLABUS.md`에서 해당 모듈의 Reading, LO, Keywords를 확인한다.
2. 읽기 범위를 텍스트로 추출해 **전부 읽는다**. 추출 파일은 저장소 밖(`/tmp`)에 둔다.
   - SW: PDF 쪽 = 책 쪽 + 10 → `pdftotext -f <p+10> -l <q+10> -layout textbooks/semantic-web/SemanticWeb_inRDFSandOWL.pdf /tmp/mN/sw.txt`
   - GDB: PDF 쪽 = 책 쪽 + 18
   - VRDF: `textbooks/validating-rdf/*.md`를 직접 읽는다
3. LO와 키워드를 레슨에 배치하는 계획을 세운다. 모든 LO와 키워드가 어느 레슨에서 다뤄지는지 대응이 있어야 한다.
4. `index.html` → `data.js` → `demos.js` 순서로 작성한다.
5. `course/index.html`의 `MODULES` 배열에서 해당 모듈에 `href`를 추가한다.
6. 검증한다(아래).

## 검증

- 문법 검사: 바뀐 JS 파일마다 `node --check <파일>`
- Cypher·SPARQL 엔진이나 실기 문항을 바꿨다면 Node에서 검증 스크립트를 돌린다(`/tmp` 등 저장소 밖에 둔다): `globalThis.window = globalThis` 후 `cypher.js`와 `data.js`를 `require`하고, 모든 `cypher` 문항의 `solution`이 오류 없이 실행되는지, `starter`가 정답이 아닌지, 모든 `cypher-tests`·`sparql-tests`가 `solution`으로는 통과하고 `starter`로는 실패하는지, `sparql`·`turtle` 문항의 `starter`가 정답이 아닌지(SPARQL 쪽은 `cypher.js` 대신 `sparql.js`를 `require`하고 `Rdf.query`, `Rdf.runTest`, `Rdf.compareGraphs`를 쓴다), 추론 문항은 `infer.js`도 `require`해 `Rdf.runInferTests`(solution 통과, starter 실패)와 `Rdf.gradePredict`(starter 오답)로 확인한다, `match` 문항의 정답 인덱스가 범위 안인지 확인한다. 엔진 자체를 고쳤다면 교재 예제 질의의 결과도 다시 대조한다.
- 브라우저 확인: 브라우저 자동화 도구는 `file://`를 막으므로 로컬 서버로 연다. 기본 `http.server`는 브라우저가 스크립트를 캐시해 수정이 반영되지 않을 수 있으므로, `Cache-Control: no-store` 헤더를 붙이는 작은 서버(`SimpleHTTPRequestHandler.end_headers` 오버라이드)를 `/tmp`에 만들어 `course/`를 서빙한다.
  - 모든 데모를 조작해 보고, 레이아웃이 넘치지 않는지 스크린샷으로 확인한다. 다크 모드도 확인한다.
  - 확인 문제를 오답 → 정답 순서로 풀어 피드백과 목차의 완료 표시가 바뀌는지 확인한다.
  - 실기 문항은 시작 코드로 한 번(실패), 모범 답안으로 한 번(통과) 채점해 본다.
  - 최종 평가를 일부러 몇 문항 틀리게 제출해 LO별 점수와 통과 판정이 맞는지 확인한다.
  - 공통 에셋(`assets/`)을 바꿨다면 이전 모듈 페이지도 열어 깨지지 않았는지 확인한다.
- 검증이 끝나면 테스트로 남긴 localStorage(`aop:` 키)를 지우고, 서버를 종료하고, `.playwright-mcp/` 같은 테스트 산출물을 삭제한다.

## Git

- `textbooks/`와 테스트 산출물은 커밋하지 않는다.
- 커밋과 푸시는 사용자가 요청할 때만 한다.
