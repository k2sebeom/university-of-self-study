# Advanced Ontology in Practice — Syllabus

교재
- **[SW]** Allemang & Hendler, *Semantic Web for the Working Ontologist* (2nd ed.) — [`textbooks/semantic-web`](./textbooks/semantic-web/TOC.md) (PDF = 책 쪽수 + 10)
- **[GDB]** Robinson, Webber & Eifrem, *Graph Databases* (2nd ed.) — [`textbooks/graph-db`](./textbooks/graph-db/TOC.md) (PDF = 책 쪽수 + 18)
- **[VRDF]** Labra Gayo et al., *Validating RDF Data* (2018) — [`textbooks/validating-rdf`](./textbooks/validating-rdf/TOC.md) (무료 HTML판을 마크다운으로 변환, SHACL 보충용)

> SW 2판(2011)은 SHACL(2017) 이전에 나와서 SHACL을 다루지 않는다. Module 5의 SHACL 부분은 [VRDF]로 보충한다.

---

## Module 1 — Why Ontology? 연결된 데이터와 의미
**Reading**
- SW Ch.1 What is the Semantic Web? (p.1–11)
- SW Ch.2 Semantic modeling (p.13–25)
- GDB Ch.1 Introduction (p.1–10), Ch.2 Options for Storing Connected Data (p.11–24)
- SW Ch.16 Conclusions (p.335–338): 지금 훑어보고, 과정을 마칠 때 다시 읽는다

**Learning objectives**
- 관계형·NoSQL 모델로는 관계를 표현하기 어려운 이유를 설명한다
- 모델의 세 가지 역할(사람 간 소통, 설명·예측, 변이 조정)을 구분한다
- AAA(Anyone can say Anything about Any topic), Open World, Nonunique Naming 가정이 모델링에 주는 영향을 설명한다
- "그래프 DB"(LPG)와 "시맨틱 웹"(RDF/OWL)이 각각 어떤 문제를 풀려고 나왔는지 대비한다

**Keywords** connected data, semantic model, AAA slogan, Open World Assumption, Nonunique Naming Assumption, expressivity, smart vs. dumb web

---

## Module 2 — Labeled Property Graph & Cypher
**Reading**
- GDB Ch.3 Data Modeling with Graphs (p.25–64), 전체
- GDB Ch.4 중 Data Modeling (p.65–75), Testing (p.85–91)
- GDB Ch.5 중 Common Use Cases (p.105–111)

**Learning objectives**
- 노드, 관계, 레이블, 속성으로 도메인을 모델링한다
- Cypher의 `MATCH` / `WHERE` / `RETURN` / `WITH`로 패턴 질의를 작성한다
- 관계형 모델을 그래프 모델로 옮기고, 질의 기반 모델링(query-driven modeling)을 적용한다
- 사실을 노드로 표현하기, 세분화된 관계와 일반 관계 중 고르기 같은 LPG 모델링 패턴과 안티패턴을 구분한다

**Keywords** LPG, node / relationship / label / property, Cypher, pattern matching, ASCII-art pattern, query chaining, model facts as nodes, fine-grained relationships, whiteboard-friendly model

---

## Module 3 — RDF & SPARQL: 웹 규모의 데이터 모델
**Reading**
- SW Ch.3 RDF — The basis of the Semantic Web (p.27–49)
- SW Ch.4 Semantic Web application architecture (p.51–60)
- SW Ch.5 Querying the Semantic Web — SPARQL (p.61–97; 우선 Transitive queries까지, Advanced Features는 선택)

**Learning objectives**
- 트리플, URI, 네임스페이스, 블랭크 노드로 데이터를 표현하고 Turtle로 직렬화한다
- 여러 출처의 RDF 그래프를 병합할 때 URI가 식별자로서 하는 역할을 설명한다
- reification과 n-ary 관계 같은 고차 관계를 표현하고, LPG의 관계 속성과 비교한다
- SPARQL `SELECT` / `CONSTRUCT` / `ASK`를 쓰고, `CONSTRUCT`를 규칙으로 활용한다
- 같은 질의를 Cypher와 SPARQL로 각각 작성해 비교한다

**Keywords** triple, URI/IRI, namespace, qname/CURIE, Turtle, N-Triples, blank node, reification, graph merge, SPARQL, CONSTRUCT, property path, federation

---

## Module 4 — RDFS & Inference: 스키마가 데이터를 만든다
**Reading**
- SW Ch.6 RDF and inferencing (p.113–123)
- SW Ch.7 RDF schema (p.125–152)
- SW Ch.8 RDFS-Plus (p.153–185)
- SW Ch.10 SKOS (p.207–219), 선택

**Learning objectives**
- 명시된(asserted) 트리플과 추론된(inferred) 트리플을 구분하고, 추론이 의미를 정의한다는 관점을 이해한다
- `rdfs:subClassOf`, `subPropertyOf`, `domain`, `range`로 추론 결과를 예측한다
- RDFS의 `domain`/`range`가 제약(constraint)이 아니라 추론 규칙이라는 점을 설명한다 (흔한 오해)
- inverse, symmetric, transitive, `sameAs`, functional 속성으로 데이터 통합 문제를 푼다

**Keywords** inference, asserted vs. inferred triples, rdfs:subClassOf, rdfs:subPropertyOf, rdfs:domain, rdfs:range, term reconciliation, RDFS-Plus, owl:inverseOf, owl:TransitiveProperty, owl:sameAs, owl:FunctionalProperty, InverseFunctionalProperty, SKOS

---

## Module 5 — OWL, Validation(SHACL) & Modeling Practice
**Reading**
- SW Ch.11 Basic OWL (p.221–248)
- SW Ch.12 Counting and sets in OWL (p.249–278), 특히 Closing the world, Contradictions, Unsatisfiable Classes
- SW Ch.14 Good and bad modeling practices (p.307–323)
- SW Ch.15 Expert modeling in OWL (p.325–333)
- SW Ch.10 중 SKOS Integrity (p.216–217): 추론이 아니라 무결성을 검사하는 관점
- VRDF Ch.3 중 3.2 Understanding the RDF Validation Problem
- VRDF Ch.5 SHACL: 5.1–5.13 (Core), 5.17 SHACL and Inference Systems
- VRDF Ch.7 중 7.3 Schema vs. Constraints, 7.6 Shapes, Classes, and Inference (선택)

**Learning objectives**
- restriction(`someValuesFrom`, `allValuesFrom`, `hasValue`), cardinality, 집합 연산으로 클래스를 정의한다
- 추론기가 클래스 관계, 모순, 만족 불가능한 클래스를 찾아내는 과정을 설명한다
- OWL(Open World, 추론)과 SHACL(Closed World, 검증)이 각각 언제 필요한지 구분한다
- rampant classism, exclusivity, objectification 같은 모델링 안티패턴을 알아보고 고친다
- OWL 2 profile(EL/QL/RL)과 provable model / executable model이라는 두 모델링 철학을 비교한다

**Keywords** owl:Restriction, someValuesFrom, allValuesFrom, hasValue, cardinality, owl:oneOf, disjointWith, complementOf, unsatisfiable class, OWA vs. CWA, SHACL shape, sh:NodeShape, sh:property, sh:minCount, OWL 2 profiles, antipatterns, wishful naming
