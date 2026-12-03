# AGENTS.md — Advanced Ontology in Practice

이 코스에만 해당하는 규칙이다. 모든 코스에 공통인 작성 가이드(목표, 절차, 콘텐츠 원칙, HTML·문항·데모 규약, 검증)는 저장소 루트의 [`AGENTS.md`](../AGENTS.md)에 있고, 둘이 충돌하면 이 파일이 우선한다.

## 코스 정보

- localStorage 접두사(`data-course`): `aop`
- 언어: 한국어
- 모듈: 5개(`SYLLABUS.md`). 모두 공개됨

## 교재와 읽는 법

`textbooks/`는 커밋하지 않는다. 본문에서 교재를 언급하지 않는다.

| 태그 | 경로 | 읽는 법 |
|---|---|---|
| SW | `textbooks/semantic-web/` | PDF 쪽 = 책 쪽 + 10 → `pdftotext -f <p+10> -l <q+10> -layout textbooks/semantic-web/SemanticWeb_inRDFSandOWL.pdf /tmp/aop/mN/sw.txt` |
| GDB | `textbooks/graph-db/` | PDF 쪽 = 책 쪽 + 18 → `pdftotext -f <p+18> -l <q+18> -layout textbooks/graph-db/OReilly_Graph_Databases.pdf /tmp/aop/mN/gdb.txt` |
| VRDF | `textbooks/validating-rdf/` | 마크다운 변환본(`*.md`)을 직접 읽는다 |

SW 2판(2011)은 SHACL(2017) 이전 책이므로 SHACL은 VRDF와 W3C 권고를 기준으로 쓴다.

## 코스 전용 엔진 (`course/assets/`)

공통 엔진(`course.js`, `course.css`) 외에 이 코스만 쓰는 엔진이다. 모두 `window.COURSE_QUESTION_TYPES`에 문항 타입을 등록하므로 `course.js`보다 먼저 로드한다.

| 파일 | 내용 | 필요 조건 | 쓰는 모듈 |
|---|---|---|---|
| `cypher.js` | 학습용 Cypher 엔진 + 놀이터(`Cypher.Playground`) + Cypher 문항 타입 | — | 2~ |
| `sparql.js` | Turtle 해석기 + 트리플 저장소 + SPARQL 엔진 + 놀이터·Turtle 편집기 + SPARQL/Turtle 문항 타입 (`window.Rdf`) | — | 3~ |
| `infer.js` | RDFS/RDFS-Plus 전방 추론기(근거 추적) + 추론 놀이터 + 추론 문항 타입 | `sparql.js` | 4~ |
| `owl.js` | OWL 클래스 식 규칙(대부분 OWL 2 RL 규칙을 따름)을 `infer.js`에 `'owl'` 프로파일로 더함. 모순·만족 불가능 클래스·분류 | `sparql.js`, `infer.js` | 5 |
| `shacl.js` | SHACL Core 검증기 + 놀이터(`Shacl.Playground`) + `shacl` 문항 타입 (`window.Shacl`) | `sparql.js` (`infer.js`는 "검증 전 RDFS 추론" 스위치용) | 5 |

로드 순서: `data.js` → `cypher.js` / `sparql.js` → `infer.js` → `owl.js` → `shacl.js` → `course.js` → `demos.js`. 모듈이 쓰는 것만 넣는다.

스타일: 다섯 엔진의 스타일(놀이터, 결과 표, 테스트 목록, 추론 근거 트리, OWL·SHACL 보고서)은 모두 `ontology.css`에 있고, 모든 모듈 페이지가 `course.css` 다음에 로드한다. 공통 디자인 토큰만 쓴다.

### Cypher (`cypher.js`)

| type | 필드 | 채점 |
|---|---|---|
| `cypher` | `q`, `dataset`(이름), `starter`, `solution`, `ordered`, `params`, `hint`, `explain` | 학습자 질의의 결과가 `solution`의 결과와 같으면 정답. 순서는 `ordered: true`일 때만 비교 |
| `cypher-tests` | `q`, `mode: 'data'\|'query'`, `dataset`, `starter`, `solution`, `tests[{name, query?, params?, expect, ordered}]`, `explain` | 모든 테스트 통과. `data`는 학습자가 CREATE로 그래프를 만들고 `tests[].query`로 검사, `query`는 학습자 질의를 `tests[].params`마다 실행 |

데이터셋은 `MODULE_DATA.datasets[name] = { script(CREATE 문), pos: { 식별자: [x, y] }, labelOrder, w, h }` 형식으로 둔다. `pos`가 없는 노드는 자동으로 배치된다.

Cypher 실습은 `Cypher.Playground({ dataset, query, examples })`로 만든다. 데이터셋을 바꾸려면 `data.js`의 `datasets`를 쓰고, 데모 전용 데이터만 `demos.js`에 둔다.

### RDF·SPARQL (`sparql.js`)

문항 타입 세 가지를 제공한다.

| type | 필드 | 채점 |
|---|---|---|
| `sparql` | `q`, `dataset`(RDF 데이터셋 이름), `starter`, `solution`, `ordered`, `hint`, `explain` | 결과가 `solution`과 같으면 정답. SELECT는 열 이름이 같으면 이름으로 맞춰 비교, ASK는 참/거짓, CONSTRUCT는 트리플 집합(블랭크 노드는 동형 비교) |
| `sparql-tests` | `q`, `mode: 'data'\|'query'`, `dataset`, `starter`, `solution`, `tests[{name, query?, data?, dataset?, expect, ordered}]`, `hint`, `explain` | 모든 테스트 통과. `data`는 학습자가 Turtle을 쓰고 `tests[].query`로 검사, `query`는 학습자 질의를 테스트마다 `data`(Turtle) 또는 `dataset`에 실행. `expect`는 SELECT면 행 배열(값은 `':Joe'`, `'"Hamlet"'`, `1601`처럼 Turtle 항 문자열이나 숫자), ASK면 `true`/`false`, CONSTRUCT면 기대 트리플의 Turtle 문자열 |
| `turtle` | `q`, `starter`, `solution`(Turtle), `require[{re, flags, msg}]`, `hint`, `explain` | 학습자 Turtle의 트리플 집합이 `solution`과 같고, 주석을 뺀 코드가 `require` 정규식을 모두 만족하면 정답 |

RDF 데이터셋은 `MODULE_DATA.rdf[name] = { turtle, pos: { 접두사이름: [x, y] }, w, h, hideLiterals, hideTypes, hidePredicates, typeOrder, services: { 엔드포인트IRI: 데이터셋이름 } }` 형식으로 둔다(Cypher 데이터셋과 이름 공간이 따로다). 놀이터는 데이터셋의 접두사와 `rdf: rdfs: xsd: owl:`을 미리 선언하므로, 본문에서 이 점을 학습자에게 알린다. `services`는 `SERVICE` 연합을 흉내 내는 모의 엔드포인트다.

### 추론 (`infer.js`)

`infer.js`는 `window.Rdf`에 추론기를 더한다. `Rdf.infer(graph, { profile: 'none'|'rdfs'|'rdfsplus', rules })`는 규칙(rdfs2·3·5·7·9·11과 inverseOf, Symmetric, Transitive, equivalentClass/Property, sameAs, Functional, InverseFunctional)을 고정점까지 적용하고, 추론된 트리플마다 근거(`why`)를 남긴다. RDFS-Plus는 교재의 부분 집합이며 W3C 표준 프로파일이 아니므로 본문에서 그렇게 밝힌다. 추론 실습은 `Rdf.InferencePlayground({ text, profile, profiles, ruleToggles, query, examples, pos, graphFilter, filter })`로 만든다. 문항 타입 두 가지를 더 제공한다.

| type | 필드 | 채점 |
|---|---|---|
| `infer-tests` | `q`, `data`, `starter`, `solution`, `profile`, `tests[{name, query, expect, ordered, data?}]`, `require`, `forbid`, `hint`, `explain` | 학습자 Turtle(보통 스키마)을 `data`(또는 `tests[].data`)와 병합해 추론한 뒤 테스트 질의가 모두 통과하면 정답. `forbid`/`require`는 주석을 뺀 코드에 대한 정규식 |
| `infer-predict` | `q`, `data`, `profile`, `rules?`, `only[접두사이름]`, `starter`, `hint`, `explain` | 학습자가 적은 트리플 집합이 추론기가 **새로** 만든 트리플(`only` 술어로 거름)과 같으면 정답. 이미 주장된 트리플을 적으면 오답 |

`infer-predict` 문항의 `explain`에 적은 트리플 개수는 검증 스크립트로 추론 결과와 대조한다.

### OWL (`owl.js`)

`Rdf.infer(g, { profile: 'owl' })` 또는 `Rdf.InferencePlayground({ profile: 'owl', … })`로 쓴다. `infer-tests`·`infer-predict` 문항도 `profile: 'owl'`을 받는다. 새 문항 타입은 없다.

- 규칙: `someValuesFrom`, `allValuesFrom`, `hasValue`, `intersectionOf`, `unionOf`(멤버 → subClassOf만), `oneOf`, 최대·최소 카디널리티(한정 포함), `propertyChainAxiom`, `hasKey`
- 모순: `disjointWith`, `AllDisjointClasses`, `complementOf`, `owl:Nothing`, `differentFrom`/`AllDifferent`, 카디널리티 초과. 근거 트리플과 함께 `conflicts`로 보고한다
- 클래스 수준: 이름 있는 클래스마다 임시 개체를 넣어 규칙을 돌려(probe) 만족 불가능한 클래스(`rdfs:subClassOf owl:Nothing`)와 클래스 관계(분류)를 찾는다
- 공개 API: `Rdf.classExpr`, `Rdf.isStructural`, `Rdf.classReport`(놀이터의 `extra`로 넘김), `Rdf.owlSummary`, `Rdf.OWL_RULES`
- 단순화(본문에서 밝힌다): 경우 나누기 추론 없음(`unionOf`는 멤버 → 합집합 방향만), `complementOf` 소속은 추론하지 않음(OWA에서 없음은 "아님"의 증거가 아니다), 데이터타입은 IRI로만 비교. 완전한 OWL 2 DL 추론기가 아니다

### SHACL (`shacl.js`)

`Shacl.validate(dataGraph, shapesGraph, { inference: 'none'|'rdfs' })` → `{ conforms, results, focus, data, prefixes }`. 지원 범위는 SHACL Core(대상, 노드·속성 모양, 경로, Core 제약 요소, `closed`, `sh:message`/`severity`/`deactivated`)이고, SHACL-SPARQL·`owl:imports`·재귀 모양은 지원하지 않는다(순환은 통과로 처리). 실습은 `Shacl.Playground({ data, shapes, inference, inferenceToggle, examples, note, prefixes, readOnlyData, readOnlyShapes })`로 만든다.

| type | 필드 | 채점 |
|---|---|---|
| `shacl` | `q`, `mode: 'shapes'\|'data'`, `data`, `shapes`, `starter`, `solution`, `inference`, `tests[{name, data?, shapes?, inference?, conforms?, focus?[], clean?[], only?[], components?[], focusCount?}]`, `require`, `forbid`, `hint`, `explain` | 모든 테스트 통과. `shapes` 모드는 학습자가 모양을 쓰고 `tests[].data`(없으면 `data`)를 검증, `data` 모드는 학습자가 데이터를 쓰고 `shapes`로 검증. `focus`는 위반이 나와야 할 노드, `clean`은 위반이 없어야 할 노드, `only`는 위반이 이 노드들에서만, `components`는 나와야 할 제약 요소(`MinCount` 등), `focusCount`는 검사한 초점 노드 수 |

## 코스 전용 주의 사항

- RDFS-Plus는 교재가 정한 부분 집합이며 W3C 표준 프로파일이 아니다. 본문에서 그렇게 밝힌다.
- 놀이터는 데이터셋의 접두사와 `rdf: rdfs: xsd: owl:`(SHACL은 `sh:`도)을 미리 선언한다. 본문에서 학습자에게 알린다.
- domain/range는 제약이 아니라 추론 규칙이고, OWL은 열린 세계에서 추론하며 SHACL은 닫힌 세계에서 검사한다. 이 대비가 코스 전체를 관통하므로 관련 레슨마다 `pitfall`로 다시 짚는다.

## 검증 (공통 검증에 더해)

Node 검증 스크립트에서 `globalThis.window = globalThis` 후 필요한 엔진을 `require`한다.

- `cypher`: 모든 `solution`이 오류 없이 실행되고 `starter`는 정답이 아니다. `cypher-tests`는 `solution`으로 통과, `starter`로 실패.
- `sparql`·`turtle`: `starter`가 정답이 아니다(`Rdf.query`, `Rdf.compareGraphs`). `sparql-tests`는 `Rdf.runTest`로 `solution` 통과, `starter` 실패.
- `infer-tests`: `Rdf.runInferTests(def, solution)` 통과, `starter` 실패. `infer-predict`: `Rdf.gradePredict(def, starter)`가 오답이고, `explain`에 적은 트리플 개수가 `Rdf.predictTarget(def).target`과 같다.
- `shacl`: `Shacl.runShaclTests(def, solution)` 통과, `starter` 실패.
- 엔진 자체를 고쳤다면 교재 예제 질의·추론·검증 결과도 다시 대조한다.
