/* Module 4 — demo texts, formative checks, practical tasks, final evaluation */
(function () {
  /* ---------------------------------------------------------------- */
  /* Turtle used by the demos (rdf: rdfs: owl: xsd: are pre-declared)  */
  /* ---------------------------------------------------------------- */
  const CATALOG = `@prefix shop: <http://example.org/shop#> .

# 스키마: 분류 계층
shop:Henleys rdfs:subClassOf shop:Shirts .
shop:Shirts  rdfs:subClassOf shop:MensWear .
shop:Blouses rdfs:subClassOf shop:WomensWear .
shop:Oxfords rdfs:subClassOf shop:Shirts .
shop:Tshirts rdfs:subClassOf shop:Shirts .

# 데이터: 상품
shop:ChamoisHenley a shop:Henleys .
shop:ClassicOxford a shop:Oxfords , shop:Shirts .
shop:BikerT        a shop:Tshirts , shop:MensWear .`;

  const EMPLOY = `@prefix : <http://example.org/firm#> .

# 스키마: 속성 계층
:freeLancesTo          rdfs:subPropertyOf :contractsTo .
:indirectlyContractsTo rdfs:subPropertyOf :contractsTo .
:isEmployedBy          rdfs:subPropertyOf :worksFor .
:contractsTo           rdfs:subPropertyOf :worksFor .

# 데이터
:Goldman :isEmployedBy          :TheFirm .
:Spence  :freeLancesTo          :TheFirm .
:Long    :indirectlyContractsTo :TheFirm .`;

  const SHIPS = `@prefix ship: <http://example.org/ship#> .

# 스키마
ship:DeployedVessel     rdfs:subClassOf ship:Vessel .
ship:InServiceVessel    rdfs:subClassOf ship:Vessel .
ship:OutOfServiceVessel rdfs:subClassOf ship:Vessel .
ship:DepartingVessel    rdfs:subClassOf ship:Vessel .
ship:maidenVoyage       rdfs:domain ship:DeployedVessel .
ship:nextDeparture      rdfs:domain ship:InServiceVessel , ship:DepartingVessel .
ship:decommissionedDate rdfs:domain ship:OutOfServiceVessel .
ship:destructionDate    rdfs:domain ship:OutOfServiceVessel .
ship:Captain            rdfs:subClassOf ship:Officer .
ship:hasCommander       rdfs:range ship:Captain .

# 데이터 (표의 각 행)
ship:Berengaria   ship:maidenVoyage "1913-06-16"^^xsd:date ; ship:decommissionedDate "1938"^^xsd:gYear ; ship:hasCommander ship:Johnson .
ship:QEII         ship:maidenVoyage "1969-05-02"^^xsd:date ; ship:nextDeparture "2010-03-04"^^xsd:date ; ship:hasCommander ship:Warwick .
ship:Titanic      ship:maidenVoyage "1912-04-10"^^xsd:date ; ship:destructionDate "1912-04-14"^^xsd:date ; ship:hasCommander ship:Smith .
ship:Constitution ship:maidenVoyage "1798-07-22"^^xsd:date ; ship:nextDeparture "2009-01-12"^^xsd:date ; ship:hasCommander ship:Preble .`;

  const TEACH_SCHEMA = `@prefix : <http://example.org/school#> .
:teaches   rdfs:domain :Professor ;
           rdfs:range  :Course .
:Professor rdfs:subClassOf :Faculty .`;

  const NEXTDEP_BASE = `@prefix ship:  <http://example.org/ship#> .
@prefix sales: <http://example.org/sales#> .
@prefix cal:   <http://example.org/calendar#> .
@prefix foaf:  <http://xmlns.com/foaf/0.1/> .

# 선박 모델
ship:nextDeparture rdfs:domain ship:DepartingVessel .
ship:QEII ship:nextDeparture "2010-03-04" .

# 영업 모델
sales:SalesPerson   rdfs:subClassOf foaf:Person .
sales:nextDeparture rdfs:domain sales:SalesPerson .
sales:Johannes sales:nextDeparture "2008-05-31" .

# 두 모델 잇기
`;

  const RECONCILE_BASE = `@prefix : <http://example.org/hr#> .

# 출처 A는 :Researcher, 출처 B는 :Analyst라는 말을 씁니다
:Wenger a :Researcher .
:Reilly a :Researcher .
:Kaneda a :Analyst .

# 두 용어의 관계
`;

  const LIBRARY = `@prefix : <http://example.org/lib#> .

# 도서관 1: 이용자 → 책
:Amit  :borrows :MobyDick .
:Marie :borrows :Orlando .

# 도서관 2의 색인: 책 → 이용자 (방향이 반대)
:LeavesOfGrass    :signedTo :Jim .
:WutheringHeights :signedTo :Yoshi .

# 통합 모델
:signedTo  owl:inverseOf      :signedOut .
:signedOut rdfs:subPropertyOf :hasPossession .
:borrows   rdfs:subPropertyOf :hasPossession .
# :possessedBy owl:inverseOf :hasPossession .`;

  const RECIPE = `@prefix : <http://example.org/recipe#> .

# 단계와 순서 (교재의 바닐라 아이스크림 조리법)
:dependsOn owl:inverseOf :enables .
:SliceBean    :enables :HeatCream .
:SeparateEggs :enables :AddSugar .
:AddSugar     :enables :BeatEggs .
:BeatEggs     :enables :GraduallyMix .
:HeatCream    :enables :GraduallyMix .
:GraduallyMix :enables :CookCustard .
:CookCustard  :enables :Chill .
:Chill        :enables :AddMilk .
:AddMilk      :enables :TurnInFreezer .

# 선행/후행 단계 전체: 부모-조상 패턴을 양방향에
:dependsOn       rdfs:subPropertyOf :hasPrerequisite .
:hasPrerequisite a owl:TransitiveProperty .
:enables         rdfs:subPropertyOf :prerequisiteFor .
:prerequisiteFor a owl:TransitiveProperty .

# 같은 조리법의 다른 단계: 전이한 뒤 합치기
:hasPrerequisite rdfs:subPropertyOf :otherStep .
:prerequisiteFor rdfs:subPropertyOf :otherStep .

# 같은 조리법의 단계: 합친 뒤 전이
:dependsOn    rdfs:subPropertyOf :neighborStep .
:enables      rdfs:subPropertyOf :neighborStep .
:neighborStep rdfs:subPropertyOf :inSameRecipe .
:inSameRecipe a owl:TransitiveProperty .`;

  const SHAKESPEARE = `@prefix lit: <http://example.org/lit#> .
@prefix spr: <http://example.org/parish#> .

# 문학사 데이터
lit:Shakespeare lit:wrote lit:AsYouLikeIt , lit:HenryV , lit:Hamlet , lit:Othello .

# 스트랫퍼드 교구 세례 기록
spr:Gulielmus spr:hasFather spr:JohannesShakspere .
spr:Susanna   spr:hasFather spr:WilliamShakspere .
spr:Hamnet    spr:hasFather spr:WilliamShakspere .
spr:Judeth    spr:hasFather spr:WilliamShakspere .

# 연구 결과: 같은 사람
spr:WilliamShakspere owl:sameAs lit:Shakespeare .
# spr:Gulielmus owl:sameAs lit:Shakespeare .`;

  const MFG = [['ZX-3', 'Sacramento'], ['ZX-3P', 'Sacramento'], ['ZX-3S', 'Sacramento'], ['B-1430', 'Elizabeth'], ['B-1430X', 'Elizabeth'],
    ['B-1431', 'Seoul'], ['DBB-12', 'Hong Kong'], ['SP-1234', 'Cleveland'], ['SPX-1234', 'Cleveland']];
  const PARTS = [['B-1430', 'Assembly Center'], ['B-1431', 'Assembly Center'], ['M13-P', 'Assembly Center'], ['ZX-3S', 'Assembly Center'], ['ZX-3', 'Factory'],
    ['TC-43', 'Factory'], ['B-1430X', 'Machine Shop'], ['SP-1234', 'Machine Shop'], ['1180-M', 'Machine Shop']];
  const pad = (s, n) => s + ' '.repeat(Math.max(1, n - s.length));
  const PRODUCTS = `@prefix mfg: <http://example.org/mfg#> .
@prefix p:   <http://example.org/parts#> .

# 생산 부서의 제품 표 (mfg:) — 모델 번호, 생산지
${MFG.map(([m, l], i) => `mfg:Product${i + 1} mfg:Product_ModelNo ${pad(`"${m}"`, 11)}; mfg:Product_Manufacture_Location "${l}" .`).join('\n')}

# 시설 부서의 제품 표 (p:) — 모델 번호, 필요한 시설
${PARTS.map(([m, f], i) => `p:Product${i + 1} p:Product_ModelNo ${pad(`"${m}"`, 10)}; p:Product_Facility "${f}" .`).join('\n')}

# 두 표 잇기: 아래 두 줄의 #을 하나씩 지워 보세요
# mfg:Product_ModelNo a owl:InverseFunctionalProperty .
# p:Product_ModelNo owl:equivalentProperty mfg:Product_ModelNo .`;

  const SKOS_AXIOMS = `# ── SKOS 표준이 정한 트리플 일부 ──
skos:prefLabel    rdfs:subPropertyOf rdfs:label .
skos:altLabel     rdfs:subPropertyOf rdfs:label .
skos:hiddenLabel  rdfs:subPropertyOf rdfs:label .
skos:narrower     owl:inverseOf      skos:broader .
skos:broader      rdfs:subPropertyOf skos:broaderTransitive .
skos:narrower     rdfs:subPropertyOf skos:narrowerTransitive .
skos:broaderTransitive owl:inverseOf skos:narrowerTransitive .
skos:broaderTransitive  a owl:TransitiveProperty .
skos:narrowerTransitive a owl:TransitiveProperty .
skos:related      a owl:SymmetricProperty .
skos:relatedMatch rdfs:subPropertyOf skos:related .
skos:broadMatch   rdfs:subPropertyOf skos:broader .
skos:exactMatch   rdfs:subPropertyOf skos:closeMatch .
skos:closeMatch   a owl:SymmetricProperty .
skos:topConceptOf rdfs:subPropertyOf skos:inScheme .
skos:topConceptOf owl:inverseOf      skos:hasTopConcept .`;

  const SKOS = `@prefix skos:    <http://www.w3.org/2004/02/skos/core#> .
@prefix agrovoc: <http://example.org/agrovoc/> .
@prefix nal:     <http://example.org/nal/> .

${SKOS_AXIOMS}

# ── AGROVOC (일부, URI는 예시) ──
agrovoc:scheme skos:hasTopConcept agrovoc:c_4397 .
agrovoc:c_4397 skos:prefLabel "Livestock"@en , "Bétail"@fr ; skos:altLabel "Farm animals"@en .
agrovoc:c_7030 skos:prefLabel "Sheep"@en , "Ovin"@fr ; skos:altLabel "Ovis aries"@en ;
    skos:inScheme agrovoc:scheme ;
    skos:broader  agrovoc:c_4397 ;
    skos:narrower agrovoc:c_2746 , agrovoc:c_6443 , agrovoc:c_4163 .
agrovoc:c_2746 skos:prefLabel "Ewes"@en , "Brebis"@fr .
agrovoc:c_6443 skos:prefLabel "Rams"@en , "Bélier"@fr ; skos:altLabel "Tups"@en .
agrovoc:c_4163 skos:prefLabel "Lambs"@en , "Agneau"@fr .

# ── 다른 어휘(NAL)와 잇기 ──
nal:38846 skos:prefLabel "sheep"@en ; skos:inScheme nal:scheme .
nal:51747 skos:prefLabel "mutton"@en ; skos:relatedMatch agrovoc:c_7030 .
nal:38846 skos:exactMatch agrovoc:c_7030 .`;

  /* ---------------------------------------------------------------- */
  /* Data used by practical tasks                                       */
  /* ---------------------------------------------------------------- */
  const FAMILY = `@prefix : <http://example.org/family#> .
:John     :hasFather   :Joe .
:Robert   :hasFather   :Joe .
:Maria    :hasMother   :Eunice .
:Joe      :hasDaughter :Eunice .
:Ted      :hasSon      :Patrick .
:Caroline :hasMother   :Jacqueline .`;

  window.MODULE_DATA = {
    texts: {
      catalog: CATALOG,
      catalogPos: {
        'shop:MensWear': [320, 40], 'shop:WomensWear': [560, 40], 'shop:Shirts': [320, 150], 'shop:Blouses': [560, 150],
        'shop:Tshirts': [130, 260], 'shop:Henleys': [320, 260], 'shop:Oxfords': [510, 260],
        'shop:BikerT': [130, 380], 'shop:ChamoisHenley': [320, 380], 'shop:ClassicOxford': [510, 380],
      },
      employ: EMPLOY,
      employPos: {
        ':worksFor': [320, 30], ':contractsTo': [200, 120], ':isEmployedBy': [460, 120], ':freeLancesTo': [90, 210], ':indirectlyContractsTo': [300, 210],
        ':Spence': [90, 330], ':Long': [300, 330], ':Goldman': [480, 330], ':TheFirm': [600, 230],
      },
      ships: SHIPS,
      shipsPos: {
        'ship:Vessel': [380, 30], 'ship:DeployedVessel': [120, 130], 'ship:InServiceVessel': [320, 130], 'ship:DepartingVessel': [500, 130], 'ship:OutOfServiceVessel': [680, 130],
        'ship:maidenVoyage': [80, 230], 'ship:nextDeparture': [400, 230], 'ship:decommissionedDate': [600, 230], 'ship:destructionDate': [760, 230],
        'ship:Berengaria': [90, 330], 'ship:QEII': [290, 330], 'ship:Titanic': [490, 330], 'ship:Constitution': [690, 330],
        'ship:Johnson': [90, 420], 'ship:Warwick': [290, 420], 'ship:Smith': [490, 420], 'ship:Preble': [690, 420],
        'ship:Captain': [860, 380], 'ship:Officer': [860, 280], 'ship:hasCommander': [860, 470],
      },
      teachSchema: TEACH_SCHEMA,
      teachScenarios: [
        { label: '조교가 강의한다', ttl: ':Kim a :Student ;\n     :teaches :Ontology101 .\n:Ontology101 a :Course .',
          explain: '검증기는 김이 <code>:Professor</code>로 선언되지 않았다며 데이터를 거부합니다. RDFS는 거꾸로 "<code>:teaches</code>의 주어이니 김은 교수(그리고 교원)"라고 결론 냅니다. 김은 이제 학생이자 교수입니다. RDFS에는 둘이 겹칠 수 없다고 말할 수단이 없으니 이것은 모순이 아닙니다. 이 결론이 의도와 다르다면 고칠 것은 데이터가 아니라 <em>모델</em>입니다(예: 조교도 가르친다면 domain을 더 넓은 클래스로).' },
        { label: '오타: 개를 가르친다', ttl: ':Lee a :Professor ;\n     :teaches :Rex .   # :Rex101(강좌)을 쓰려다 오타\n:Rex a :Dog .',
          explain: '검증기는 렉스가 <code>:Course</code>가 아니라며 오류를 냅니다. RDFS는 오류 없이 <code>:Rex a :Course</code>를 결론 냅니다. 잘못된 데이터는 "오류"가 아니라 "개이면서 강좌인 렉스"라는 <b>이상한 타입</b>으로만 드러납니다. 이런 실수를 잡으려면 검증(SHACL)이나, 개와 강좌가 겹치지 않는다는 OWL 선언이 필요합니다(Module 5).' },
        { label: '타입 없는 데이터', ttl: ':Park :teaches :Logic .',
          explain: '검증기는 타입이 하나도 없다며 두 건의 오류를 냅니다. RDFS에게 이것은 domain/range가 원래 하려던 일, 곧 <b>쓰임새로 타입을 발견</b>하는 상황입니다. 박은 교수이자 교원, 논리학은 강좌라는 결론이 나옵니다. 열린 세계에서 "적혀 있지 않다"는 "아니다"가 아닙니다.' },
      ],
      nextdepBase: NEXTDEP_BASE,
      nextdepPos: { 'ship:nextDeparture': [140, 40], 'sales:nextDeparture': [480, 40], 'ship:DepartingVessel': [140, 180], 'sales:SalesPerson': [480, 180], 'foaf:Person': [480, 300],
        'ship:QEII': [140, 300], 'sales:Johannes': [320, 300], 'cal:nextDeparture': [320, 40] },
      nextdepVariants: [
        { label: '서로 subPropertyOf (위험)', ttl: 'sales:nextDeparture rdfs:subPropertyOf ship:nextDeparture .\nship:nextDeparture  rdfs:subPropertyOf sales:nextDeparture .',
          explain: '두 속성을 같게 만들자 domain이 서로에게 번졌습니다. 요하네스는 출항하는 배가, QEII는 영업 사원을 거쳐 사람이 되었습니다.' },
        { label: '공통 상위 속성 cal:nextDeparture', ttl: 'ship:nextDeparture  rdfs:subPropertyOf cal:nextDeparture .\nsales:nextDeparture rdfs:subPropertyOf cal:nextDeparture .',
          explain: 'domain이 없는 제3의 속성으로 모았습니다. "달력" 질의는 두 날짜를 모두 돌려주지만, 타입은 각자 자기 모델의 것만 남습니다.' },
        { label: '연결 없음', ttl: '# (아무것도 잇지 않음)',
          explain: '두 모델이 따로 있습니다. 각자의 domain만 적용되고, 한 질의로 두 출발일을 함께 볼 수는 없습니다.' },
      ],
      reconcileBase: RECONCILE_BASE,
      reconcilePos: { ':Analyst': [140, 120], ':Researcher': [420, 120], ':Investigator': [280, 30], ':Kaneda': [140, 250], ':Wenger': [360, 250], ':Reilly': [480, 250] },
      reconcileVariants: [
        { label: '연결 없음', ttl: '# (아직 아무 관계도 선언하지 않음)', explain: '두 출처의 용어가 따로 있습니다. 분석가를 찾으면 가네다만, 연구자를 찾으면 벵어와 라일리만 나옵니다.' },
        { label: '포함: 연구자 ⊂ 분석가', ttl: ':Researcher rdfs:subClassOf :Analyst .', explain: '모든 연구자는 분석가입니다. 벵어와 라일리가 분석가로도 분류되지만, 가네다가 연구자가 되지는 않습니다.' },
        { label: '겹침: 공통 상위 :Investigator', ttl: ':Analyst    rdfs:subClassOf :Investigator .\n:Researcher rdfs:subClassOf :Investigator .', explain: '통합 응용을 위한 새 용어 <code>:Investigator</code>가 세 사람을 모두 담습니다. 분석가와 연구자 사이에는 아무 관계도 약속하지 않았습니다.' },
        { label: '같음: 서로 subClassOf', ttl: ':Analyst    rdfs:subClassOf :Researcher .\n:Researcher rdfs:subClassOf :Analyst .', explain: '두 클래스가 동등해져 세 사람 모두 두 클래스에 속합니다. Lesson 9의 <code>owl:equivalentClass</code>가 이것을 한 줄로 씁니다.' },
      ],
      library: LIBRARY,
      libraryPos: { ':Amit': [80, 60], ':Marie': [80, 160], ':MobyDick': [300, 60], ':Orlando': [300, 160], ':LeavesOfGrass': [300, 260], ':WutheringHeights': [300, 350],
        ':Jim': [80, 260], ':Yoshi': [80, 350], ':signedTo': [520, 60], ':signedOut': [520, 170], ':hasPossession': [600, 280], ':borrows': [520, 360], ':possessedBy': [660, 170] },
      recipe: RECIPE,
      recipePos: {
        ':SeparateEggs': [110, 40], ':AddSugar': [110, 120], ':BeatEggs': [110, 200], ':SliceBean': [370, 120], ':HeatCream': [370, 200],
        ':GraduallyMix': [240, 280], ':CookCustard': [240, 350], ':Chill': [240, 420], ':AddMilk': [240, 490], ':TurnInFreezer': [240, 560],
        ':enables': [580, 60], ':dependsOn': [780, 60], ':prerequisiteFor': [580, 170], ':hasPrerequisite': [780, 170], 'owl:TransitiveProperty': [680, 300],
        ':otherStep': [680, 230], ':neighborStep': [580, 400], ':inSameRecipe': [780, 420],
      },
      shakespeare: SHAKESPEARE,
      shakespearePos: {
        'lit:Shakespeare': [420, 180], 'spr:WilliamShakspere': [200, 180], 'lit:AsYouLikeIt': [600, 60], 'lit:HenryV': [650, 140], 'lit:Hamlet': [650, 220], 'lit:Othello': [600, 300],
        'spr:Susanna': [60, 80], 'spr:Hamnet': [60, 180], 'spr:Judeth': [60, 280], 'spr:Gulielmus': [260, 340], 'spr:JohannesShakspere': [60, 380],
      },
      products: PRODUCTS,
      productsPos: Object.assign({},
        Object.fromEntries(MFG.map((_, i) => [`mfg:Product${i + 1}`, [90, 30 + i * 52]])),
        Object.fromEntries(PARTS.map((_, i) => [`p:Product${i + 1}`, [430, 30 + i * 52]])),
        { 'mfg:Product_ModelNo': [260, 500], 'p:Product_ModelNo': [430, 520], 'owl:InverseFunctionalProperty': [120, 520] }),
      skos: SKOS,
    },

    /* RDF datasets for SPARQL tasks (no inference: plain store) */
    rdf: {
      catalogDeep: {
        turtle: '@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .\n' + CATALOG + `

# 한 단계 더 깊은 분류
shop:Raglan rdfs:subClassOf shop:Tshirts .
shop:Baseball a shop:Raglan .`,
        hideTypes: false,
      },
    },

    checks: {
      /* ---------------- Lesson 1 ---------------- */
      'c1-define': {
        type: 'single',
        q: '시맨틱 웹에서 말하는 <strong>추론(inferencing)</strong>에 가장 가까운 설명은?',
        options: [
          '데이터가 스키마에 맞는지 검사해 맞지 않는 트리플을 거부하는 일',
          '주어진 트리플로부터 관련된 새 트리플을 결정하고, 그것을 원래 주어진 것처럼 다루는 일',
          '자연어 문서를 읽고 그 내용을 트리플로 뽑아내는 일',
          '통계적으로 가장 그럴듯한 새 사실을 확률과 함께 제안하는 일',
        ],
        answer: 1,
        fb: [
          '검증은 추론과 다른 일입니다. RDFS 추론은 오히려 트리플을 <em>더합니다</em>. 이 차이는 Lesson 5에서 자세히 봅니다.',
          null,
          '그것은 정보 추출(변환기·스크래퍼)의 일입니다. 추론은 이미 트리플로 있는 정보에서 출발합니다.',
          '시맨틱 웹의 추론은 규칙에 따라 <em>확정적으로</em> 결론을 냅니다. 통계적 추정이 아닙니다.'],
        explain: '추론은 "이런 트리플이 있으면 이런 트리플을 더할 수 있다"는 규칙으로 새 트리플을 만들고, 그 결과를 주장된 트리플과 똑같이 다룹니다. 헨리넥 셔츠가 셔츠로도 검색되는 이유입니다.',
      },
      'c1-asserted': {
        type: 'single',
        q: '저장소에 <code>shop:ClassicOxford a shop:Oxfords</code>, <code>shop:ClassicOxford a shop:Shirts</code>, <code>shop:Oxfords rdfs:subClassOf shop:Shirts</code>가 모두 주장되어 있습니다. RDFS 추론기가 타입 전파 규칙으로 <code>shop:ClassicOxford a shop:Shirts</code>를 다시 결론 냈다면, 이 트리플은?',
        options: [
          '추론으로도 나왔으므로 이제 추론된 트리플로 바뀐다',
          '같은 트리플이 두 번 저장되어, 셔츠 질의에 클래식 옥스퍼드가 두 번 나온다',
          '주장된 것과 추론된 것이 충돌하므로 추론기가 경고를 낸다',
          '이미 주장되어 있으므로 여전히 주장된 트리플로 친다',
        ],
        answer: 3,
        fb: [
          '이미 주장된 트리플을 추론해도 주장된 것으로 칩니다. 다만 주장이 삭제되면 추론으로 여전히 성립하는 경우가 생깁니다(Lesson 2).',
          'RDF 그래프는 트리플의 <em>집합</em>입니다. 같은 트리플은 하나뿐입니다.',
          '같은 결론이 두 경로로 나온 것뿐이라 충돌이 아닙니다. 주장된 것과 추론된 것은 논리적으로 동등합니다.',
          null],
        explain: '추론기가 이미 있는 트리플을 다시 결론 내면, 그 트리플은 계속 주장된 것으로 칩니다. 그래서 Lesson 1의 데모에서도 이 트리플은 추론된 트리플 목록에 나오지 않았습니다.',
      },
      'p1-catalog': {
        type: 'infer-predict', profile: 'rdfs', only: ['rdf:type'],
        q: 'RDFS 추론기가 이 데이터에서 <strong>새로</strong> 만드는 <code>rdf:type</code> 트리플을 모두 적으세요. (하위 클래스 연쇄로 생기는 <code>rdfs:subClassOf</code> 트리플은 적지 않습니다.)',
        data: `@prefix shop: <http://example.org/shop#> .

shop:Raincoats rdfs:subClassOf shop:Outerwear .
shop:Outerwear rdfs:subClassOf shop:Clothing .

shop:Trench a shop:Raincoats .
shop:Parka  a shop:Outerwear , shop:Clothing .`,
        starter: '# 예: shop:Something a shop:SomeClass .\n',
        hint: '규칙을 한 번 적용해 나온 결론에 다시 적용해 보세요. 그리고 이미 주장된 트리플은 빼세요.',
        explain: '트렌치코트는 레인코트 → 외투 → 의류로 두 번 전파되어 새 타입 둘이 생깁니다. 파카의 <code>shop:Clothing</code>은 규칙으로도 나오지만 이미 주장되어 있으므로 새 트리플이 아닙니다.',
      },
      'c1-oop': {
        type: 'single',
        q: '객체 지향 언어에서는 <code>Henley</code>가 <code>Shirt</code>를 상속하면서 메서드를 재정의해, 헨리 객체가 셔츠와 전혀 다르게 동작하게 만들 수 있습니다. RDFS의 <code>shop:Henleys rdfs:subClassOf shop:Shirts</code>에 대해 맞는 설명은?',
        options: [
          '헨리넥에 더 구체적인 정보가 있으면 그것이 셔츠의 정보보다 우선한다',
          '헨리넥이 셔츠의 속성을 물려받는지는 추론기 구현마다 다르게 정한다',
          '헨리넥에 대해 무엇을 더 말하든, 모든 헨리넥은 여전히 셔츠의 원소이고 셔츠에 성립하는 것은 헨리넥에도 성립한다',
          '헨리넥이 다른 클래스의 하위 클래스이기도 하면 둘 중 하나를 골라야 한다',
        ],
        answer: 2,
        fb: [
          '재정의(override)에 해당하는 개념은 시맨틱 웹의 논리에 없습니다. 하위 클래스의 원소는 상위 클래스의 원소이기도 하다는 결론은 무엇으로도 취소되지 않습니다.',
          '뜻이 추론 규칙으로 정해져 있어서 구현마다 다르지 않습니다. 그것이 규칙으로 뜻을 정하는 이유입니다.',
          null,
          '다중 상속도 규칙을 두 번 적용하면 그만입니다. 고를 필요가 없습니다.'],
        explain: 'RDFS에서 <code>subClassOf</code>의 뜻은 타입 전파 규칙 하나이고, 이 결론을 취소하는 메커니즘은 없습니다. 그래서 출처가 달라도 같은 결론에 이릅니다.',
      },

      /* ---------------- Lesson 2 ---------------- */
      'c2-retract': {
        type: 'single',
        q: '캐시된 추론을 쓰는 저장소에 <code>:Henleys rdfs:subClassOf :Shirts</code>, <code>:Polos rdfs:subClassOf :Shirts</code>, <code>:Duo a :Henleys</code>, <code>:Duo a :Polos</code>가 있고, 추론된 <code>:Duo a :Shirts</code>가 저장되어 있습니다. <code>:Duo a :Henleys</code>를 삭제할 때 <code>:Duo a :Shirts</code>는?',
        options: [
          '남겨야 한다. <code>:Duo a :Polos</code>와 <code>:Polos rdfs:subClassOf :Shirts</code>로 여전히 추론되기 때문이다',
          '지워야 한다. 그 트리플을 추론할 때 쓴 근거가 삭제되었기 때문이다',
          '남겨야 한다. 한 번 추론된 트리플은 주장된 트리플이 되므로 지우면 안 된다',
          '지워야 한다. 캐시된 추론에서는 삭제가 일어나면 추론 결과를 모두 지운다',
        ],
        answer: 0,
        fb: [
          null,
          '근거 하나가 사라졌다고 결론을 지우면, 다른 근거로 여전히 성립하는 결론까지 잃습니다. 같은 트리플이 여러 경로로 추론될 수 있다는 점이 캐시된 추론의 변경 관리를 어렵게 만듭니다.',
          '추론된 트리플은 주장된 트리플이 되지 않습니다. 근거가 모두 사라지면 지워야 맞습니다.',
          '전부 지우고 다시 계산하는 것도 한 방법이지만, 그렇게 하면 결국 <code>:Duo a :Shirts</code>가 다시 추론되어 남습니다. 질문은 이 트리플이 계속 성립하느냐입니다.'],
        explain: '<code>:Duo a :Shirts</code>는 두 경로(헨리넥, 폴로)로 추론됩니다. 한 경로가 사라져도 다른 경로가 남아 있으므로 결론은 여전히 참입니다. 캐시된 추론은 삭제 때마다 이런 확인을 해야 하고, 그때그때 추론은 이 문제를 겪지 않습니다.',
      },
      'c2-choose': {
        type: 'match',
        q: '각 상황에 더 잘 맞는 방식을 고르세요.',
        categories: ['캐시된 추론', '그때그때 추론'],
        items: [
          { t: '데이터는 밤에 한 번 일괄 갱신되고, 낮에는 응답이 빨라야 하는 질의가 아주 많이 들어온다', a: 0 },
          { t: '센서 데이터가 초마다 추가·삭제되고, 질의는 가끔 들어온다', a: 1 },
          { t: '추론하면 트리플이 수십 배로 불어나 저장 공간이 부족하다', a: 1 },
          { t: '같은 추론 결과를 수많은 질의가 반복해서 쓴다', a: 0 },
        ],
        explain: '캐시된 추론은 미리 계산해 두므로 질의가 빠르지만 저장 공간과 변경 관리 비용이 듭니다. 데이터가 자주 바뀌거나 공간이 부족하면 질의 때 계산하는 편이 낫습니다. 반대로 데이터는 잘 안 바뀌고 같은 결과를 자주 쓰면 저장해 두는 편이 낫습니다.',
      },
      't2-rewrite': {
        type: 'sparql', dataset: 'catalogDeep',
        q: '이 저장소에는 추론기가 <strong>없습니다</strong>. 그래도 남성복(<code>shop:MensWear</code>) 상품을 <strong>모두</strong> 찾도록 질의를 다시 쓰세요. 분류 계층은 몇 단계든 깊어질 수 있고(래글런 → 티셔츠 → 셔츠 → 남성복), 결과에 같은 상품이 두 번 나오면 안 됩니다. 결과 열은 <code>?item</code> 하나입니다.',
        starter: 'SELECT ?item WHERE {\n  ?item a shop:MensWear .\n}',
        solution: 'SELECT DISTINCT ?item WHERE {\n  ?class rdfs:subClassOf* shop:MensWear .\n  ?item a ?class .\n}',
        hint: '"<code>shop:MensWear</code> 자신이거나 그 하위 클래스(몇 단계든)"는 프로퍼티 경로 <code>rdfs:subClassOf*</code>로 씁니다. 상품이 여러 클래스로 잡히면 DISTINCT가 필요합니다.',
        explain: '<code>*</code>는 길이 0도 포함하므로 <code>shop:MensWear</code>로 직접 분류된 바이커 티셔츠도 나옵니다. 이 질의가 맞다는 근거는 모델입니다. 모든 하위 클래스의 원소는 상위 클래스의 원소라는 RDFS의 뜻이 이 질의의 결과를 정당화합니다. 추론기를 쓰든 이렇게 질의를 다시 쓰든, 같은 명세를 구현한 것입니다.',
      },
      'c2-spec': {
        type: 'single',
        q: '팀 A는 RDFS 추론기를 쓰고, 팀 B는 추론기 없이 <code>subClassOf*</code> 질의를 쓰며, 팀 C는 Java로 분류 트리를 직접 탐색합니다. "추론은 명세다"라는 관점에서 맞는 말은?',
        options: [
          '추론 규칙을 실제로 실행하는 팀 A만 RDFS 모델을 따른다고 할 수 있다',
          '명세는 구현 방식까지 정하므로, 셋 중 하나만 올바른 구현이다',
          '세 팀 모두 같은 RDFS 모델로 결과를 정당화한다면, 구현 방식이 달라도 서로 일관된 답을 내야 한다',
          '추론기를 쓰지 않는 팀 B와 C에게 RDFS 모델은 쓸모가 없다',
        ],
        answer: 2,
        fb: [
          '추론 규칙은 무엇을 해야 하는지 알려 주는 명세일 뿐, 반드시 추론기로 실행해야 하는 것은 아닙니다.',
          '명세는 프로그램이 <em>무엇을</em> 해야 하는지 정하지 <em>어떻게</em> 할지는 정하지 않습니다.',
          null,
          '추론기를 쓰지 않아도 모델은 "이 질의·프로그램의 결과가 맞는가"를 판정하는 기준이 됩니다.'],
        explain: '모델은 질의나 프로그램이 맞는지 판정하는 명세이고, RDFS처럼 자동 추론이 가능한 언어로 쓰였다면 실행 가능한 명세이기도 합니다. 구현은 자유지만, 같은 모델에 비추어 정당화하면 결과가 일관됩니다.',
      },

      /* ---------------- Lesson 3 ---------------- */
      'c3-schema': {
        type: 'single',
        q: 'XML Schema나 관계형 데이터베이스 스키마와 비교할 때 RDFS 스키마만의 특징은?',
        options: [
          '스키마에 맞지 않는 데이터를 자동으로 찾아 거부한다',
          '스키마가 데이터와 똑같은 RDF 트리플로 쓰여서, 스키마에 대해서도 누구나 말할 수 있고 웹에 흩어 둘 수 있다',
          '스키마를 데이터와 다른 전용 문법으로 써서 데이터와 섞이지 않는다',
          '클래스마다 쓸 수 있는 속성 목록을 정해, 목록에 없는 속성은 쓸 수 없게 한다',
        ],
        answer: 1,
        fb: [
          '데이터를 거부하는 것은 XML Schema 같은 검증 언어의 역할입니다. RDFS는 거부하지 않고 추론합니다(Lesson 5).',
          null,
          '정반대입니다. RDFS는 처음부터 RDF로 정의되어, 스키마도 데이터와 같은 트리플입니다.',
          'AAA 때문에 RDF의 속성은 어떤 자원에든 쓸 수 있습니다. RDFS는 속성을 클래스에 묶지 않습니다.'],
        explain: 'RDFS의 모든 스키마 정보는 트리플입니다. 새 문법을 더한 것이 아니라 몇몇 자원에 표준의 뜻을 정해 둔 것이고, 그 뜻은 추론 규칙입니다. 스키마가 트리플이므로 스키마에도 AAA가 적용됩니다.',
      },
      'p3-family': {
        type: 'infer-predict', profile: 'rdfs', only: [':hasSibling', ':isRelatedTo'],
        q: 'RDFS 추론기가 새로 만드는 <code>:hasSibling</code>과 <code>:isRelatedTo</code> 트리플을 모두 적으세요.',
        data: `@prefix : <http://example.org/family#> .

:hasBrother rdfs:subPropertyOf :hasSibling .
:hasSibling rdfs:subPropertyOf :isRelatedTo .

:Ted    :hasBrother :John .
:Eunice :hasSibling :Ted .`,
        starter: '# 예: :A :hasSibling :B .\n',
        hint: '술어를 상위 속성으로 바꾸는 규칙만 있습니다. 주어와 목적어의 자리는 그대로입니다. 형제자매는 대칭이라고 어디에도 적혀 있지 않습니다.',
        explain: '테드–존 트리플에서 <code>:hasSibling</code>이, 그 결과에서 다시 <code>:isRelatedTo</code>가 나옵니다. 유니스–테드는 바로 <code>:isRelatedTo</code>가 됩니다. <code>:John :hasSibling :Ted</code>는 나오지 않습니다. 대칭은 RDFS-Plus의 <code>owl:SymmetricProperty</code>가 있어야 표현됩니다(Lesson 7).',
      },
      'c3-count': {
        type: 'single',
        q: 'Lesson 3의 회사 예에 한 줄을 더합니다: <code>:Kim :freeLancesTo :TheFirm .</code> 추론으로 김에 대해 새로 생기는 트리플은 몇 개일까요? (스키마는 그대로)',
        options: ['1개 (<code>:worksFor</code>)', '0개', '2개 (<code>:contractsTo</code>, <code>:worksFor</code>)', '3개 (<code>:contractsTo</code>, <code>:isEmployedBy</code>, <code>:worksFor</code>)'],
        answer: 2,
        fb: [
          '<code>:freeLancesTo</code>의 바로 위는 <code>:contractsTo</code>입니다. 중간 단계도 결론으로 남습니다.',
          '하위 속성으로 적힌 트리플이 있으면 규칙이 바로 적용됩니다.',
          null,
          '<code>:isEmployedBy</code>는 <code>:worksFor</code>의 다른 하위 속성일 뿐, 프리랜서와는 관계없습니다. 규칙은 위로만 올라갑니다.'],
        explain: '<code>:Kim :contractsTo :TheFirm</code>이 먼저 나오고, 그 추론된 트리플에서 <code>:Kim :worksFor :TheFirm</code>이 나옵니다. 속성 계층에서 위쪽(더 일반적인) 속성으로만 전파되고, 형제 속성(<code>:isEmployedBy</code>)으로는 가지 않습니다.',
      },

      /* ---------------- Lesson 4 ---------------- */
      'p4-maiden': {
        type: 'infer-predict', profile: 'rdfs', only: ['rdf:type'],
        q: 'RDFS 추론기가 새로 만드는 <code>rdf:type</code> 트리플을 모두 적으세요.',
        data: `@prefix : <http://example.org/people#> .

:MarriedWoman  rdfs:subClassOf :Woman .
:Woman         rdfs:subClassOf :Person .
:hasMaidenName rdfs:domain     :MarriedWoman .
:hasSpouse     rdfs:range      :Person .

:Karen :hasMaidenName "Stephens" ;
       :hasSpouse     :Tom .`,
        starter: '# 예: :X a :SomeClass .\n',
        hint: 'domain은 주어에, range는 목적어에 타입을 줍니다. 그다음 subClassOf로 위로 올라가세요. 리터럴은 주어가 될 수 없습니다.',
        explain: '캐런은 domain으로 기혼 여성이 되고, 타입 전파로 여성과 사람이 됩니다. 톰은 range로 사람이 될 뿐 여성이 되지는 않습니다. <code>:hasSpouse</code>에는 domain이 없으므로 이 속성으로 캐런에게 생기는 타입은 없습니다. 문자열 "Stephens"에는 타입을 붙이지 않습니다.',
      },
      'c4-depart': {
        type: 'single',
        q: 'Lesson 4의 선박 모델에서 <code>ship:nextDeparture rdfs:domain ship:DepartingVessel</code>을 선언했습니다. 새 배 <code>ship:Aurora</code>에 대해 <code>ship:maidenVoyage</code>만 적혀 있고 <code>ship:nextDeparture</code>는 없다면?',
        options: [
          '오로라에 다음 출항일이 없으므로 RDFS가 오류를 낸다',
          '오로라는 DepartingVessel이 아니라고 추론된다',
          'DepartingVessel은 Vessel의 하위 클래스이므로 오로라도 DepartingVessel이 된다',
          '오로라는 DeployedVessel로 분류되지만 DepartingVessel로는 분류되지 않아, 관광 일정 시스템의 입력에서 빠진다',
        ],
        answer: 3,
        fb: [
          'RDFS는 값이 없다고 오류를 내지 않습니다. domain은 속성이 <em>쓰였을 때</em>만 동작합니다.',
          'RDFS에는 "원소가 아니다"를 결론 내는 규칙이 없습니다. 아무 결론도 나지 않을 뿐입니다. 이 때문에 걸러내기가 동작합니다. DepartingVessel 클래스에 오로라가 없으니까요.',
          '타입 전파는 아래에서 위로만(하위 → 상위) 갑니다. 배라고 해서 출항 예정인 배가 되지는 않습니다.',
          null],
        explain: 'domain은 그 속성이 쓰인 대상만 분류합니다. 그래서 <code>ship:DepartingVessel</code>은 "다음 출항일이 정의된 배"를 걸러 내는 클래스가 됩니다. 값이 없는 배는 오류가 아니라 그냥 결론이 나지 않습니다.',
      },
      'c4-oop': {
        type: 'single',
        q: '<code>:hasMaidenName rdfs:domain :MarriedWoman</code>과 <code>:MarriedWoman rdfs:subClassOf :Woman</code>이 있습니다. 객체 지향에 익숙한 동료가 "그럼 <code>:Woman</code>인 대상에는 <code>:hasMaidenName</code>을 쓸 수 없겠네요"라고 말합니다. 바른 답은?',
        options: [
          '맞습니다. domain은 그 속성을 쓸 수 있는 클래스를 정하고, 상위 클래스에는 적용되지 않습니다',
          '아니요. 속성은 어떤 클래스에도 묶여 있지 않아 어디에든 쓸 수 있고, 쓰면 그 대상이 기혼 여성이라고 추론될 뿐입니다',
          '아니요. 상위 클래스의 속성은 하위 클래스가 물려받으므로 여성은 결혼 전 성을 쓸 수 있습니다',
          '맞습니다. 쓰면 추론기가 오류를 냅니다',
        ],
        answer: 1,
        fb: [
          'domain은 "쓸 수 있는 곳"을 정하지 않습니다. 시맨틱 웹에서 "속성이 클래스에 정의되어 있다"는 말은 언제나 부정확합니다.',
          null,
          '결론은 맞지만 이유가 틀렸습니다. 상속으로 "허락"하는 것이 아니라, 원래 어떤 대상에든 쓸 수 있고 쓰면 추론이 일어나는 것입니다. 방향도 반대입니다. 여기서 domain은 기혼 여성에 있습니다.',
          'RDFS는 오류를 내지 않습니다.'],
        explain: 'AAA 때문에 어떤 속성이든 어떤 자원에든 쓸 수 있습니다. domain 선언은 그 사용을 막지도 허락하지도 않고, 쓰였을 때 주어가 어떤 클래스인지 결론 내게 할 뿐입니다. 여성인 대상에 결혼 전 성을 쓰면, 그 대상은 기혼 여성으로 분류됩니다.',
      },

      /* ---------------- Lesson 5 ---------------- */
      'c5-error': {
        type: 'single',
        q: '스키마에 <code>:prescribes rdfs:domain :Doctor</code>가 있습니다. 데이터에 <code>:Hana a :Nurse . :Hana :prescribes :Aspirin .</code>이 들어오면 RDFS 추론기는 무엇을 하나요?',
        options: [
          '오류 없이 <code>:Hana a :Doctor</code>를 추론한다. 하나는 간호사이자 의사가 된다',
          '<code>:Hana</code>가 의사가 아니므로 트리플을 거부한다',
          '하나가 간호사와 의사 중 무엇인지 모순으로 보고한다',
          '간호사가 이미 선언되어 있으므로 domain 규칙을 적용하지 않는다',
        ],
        answer: 0,
        fb: [
          null,
          'RDFS의 domain은 제약이 아니라 추론 규칙입니다. 어떤 입력도 무효라고 하지 않습니다.',
          'RDFS에는 간호사와 의사가 겹칠 수 없다고 말할 수단이 없으므로 모순도 없습니다. 그런 선언은 OWL의 <code>owl:disjointWith</code>로 합니다(Module 5).',
          '규칙은 다른 타입이 있든 없든 언제나 적용됩니다.'],
        explain: 'RDFS는 쓰임새에 맞도록 타입을 결론 냅니다. 이 결론이 의도와 다르다면(간호사도 처방할 수 있다면) 고칠 것은 모델입니다. 데이터가 기대한 모양인지 검사하려면 SHACL 같은 검증 도구가 필요합니다.',
      },
      'p5-teach': {
        type: 'infer-predict', profile: 'rdfs', only: ['rdf:type'],
        q: 'domain/range를 제약으로 읽는 검증기라면 거부했을 데이터입니다. RDFS 추론기가 이 데이터에서 새로 만드는 <code>rdf:type</code> 트리플을 모두 적으세요.',
        data: `@prefix : <http://example.org/school#> .

:teaches   rdfs:domain :Professor ;
           rdfs:range  :Course .
:Professor rdfs:subClassOf :Faculty .
:Course    rdfs:subClassOf :Offering .

:Rex a :Dog .
:Kim a :Student ;
     :teaches :Rex .`,
        starter: '',
        hint: '오류는 없습니다. <code>:teaches</code> 트리플 하나에서 주어와 목적어 각각의 타입이 나오고, 그다음 subClassOf로 올라갑니다.',
        explain: '김은 교수와 교원, 개 렉스는 강좌와 개설 과목이 됩니다. RDFS는 학생이 교수일 수 없다거나 개가 강좌일 수 없다고 말할 수 없으므로, 이 결론들은 모순이 아니라 "이상한 타입"으로 남습니다. 잘못된 데이터가 이렇게 드러난다는 것을 알아 두세요.',
      },
      'c5-multi': {
        type: 'single',
        q: '<code>:hasISBN rdfs:domain :Book</code>과 <code>:hasISBN rdfs:domain :Product</code>가 둘 다 선언되어 있습니다. <code>:x :hasISBN "978-89-1234-567-8"</code>이 있으면?',
        options: [
          '<code>:x</code>는 <code>:Book</code>이거나 <code>:Product</code>인데, 어느 쪽인지는 모른다 (합집합)',
          '두 domain이 충돌하므로 나중에 선언된 <code>:Product</code>만 적용된다',
          '<code>:x</code>는 <code>:Book</code>이면서 <code>:Product</code>이다 (두 클래스의 교집합)',
          '<code>:x</code>가 이미 둘 중 하나로 선언되어 있어야 다른 하나가 추론된다',
        ],
        answer: 2,
        fb: [
          '"둘 중 어디에든 쓸 수 있다"는 객체 지향식 읽기입니다. RDFS의 domain 규칙은 선언마다 따로 적용되므로 둘 다 결론 납니다.',
          '선언 순서는 아무 의미가 없습니다. 그래프는 트리플의 집합입니다.',
          null,
          'domain 규칙은 기존 타입과 상관없이 적용됩니다.'],
        explain: '각 domain 선언에 규칙이 따로 적용되어 두 타입이 모두 생깁니다. 그래서 여러 domain은 사실상 교집합을 뜻합니다. 별도의 결정이 아니라 규칙의 단순한 결과입니다.',
      },
      'c5-merge': {
        type: 'single',
        q: '병원 시스템의 <code>hosp:admittedOn</code>(domain <code>hosp:Patient</code>)과 호텔 시스템의 <code>hotel:checkInDate</code>(domain <code>hotel:Guest</code>)를 한 대시보드의 "들어온 날" 열에 함께 보여 주고 싶습니다. 가장 안전한 모델링은?',
        options: [
          '두 속성을 서로 <code>rdfs:subPropertyOf</code>로 묶어 같은 속성으로 만든다',
          '<code>hotel:checkInDate rdfs:subPropertyOf hosp:admittedOn</code> 한 줄만 둔다',
          '새 속성 <code>dash:arrivalDate</code>를 만들고 domain을 <code>hosp:Patient</code>와 <code>hotel:Guest</code>로 둘 다 선언한다',
          'domain이 없는 새 속성 <code>dash:arrivalDate</code>를 만들고 두 속성을 모두 그 하위 속성으로 둔다',
        ],
        answer: 3,
        fb: [
          '서로 묶으면 domain이 번져 모든 호텔 손님이 환자가 되고 모든 환자가 손님이 됩니다. QEII가 사람이 된 것과 같은 실수입니다.',
          '한 방향만 묶어도 모든 호텔 손님이 <code>hosp:Patient</code>로 추론됩니다.',
          'domain이 둘이면 교집합입니다. 대시보드에 나오는 모든 대상이 환자이자 손님이 됩니다.',
          null],
        explain: '공동 표시가 목적이라면 domain이 없는 공통 상위 속성으로 모으면 됩니다. 대시보드는 두 날짜를 모두 받고, 어느 쪽 대상의 타입에도 영향이 없습니다. 모델 연결의 뜻은 추론을 따라가 보면 알 수 있습니다.',
      },

      /* ---------------- Lesson 6 ---------------- */
      'c6-surgeon': {
        type: 'single',
        q: '<code>:Surgeon rdfs:subClassOf :Staff , :Physician</code>이 있습니다. 데이터에 <code>:Kildare a :Staff , :Physician</code>만 있다면 RDFS 추론기는 킬데어에 대해 무엇을 결론 낼까요?',
        options: [
          '<code>:Kildare a :Surgeon</code>',
          '아무 새 타입도 결론 내지 않는다',
          '킬데어가 외과의인지 판단할 수 없다는 경고를 낸다',
          '<code>:Kildare a :Surgeon</code>이 아니라고 결론 낸다',
        ],
        answer: 1,
        fb: [
          '공통 하위 클래스 패턴은 외과의 → 직원이자 의사 방향만 지원합니다. 직원이자 의사인 정신과 의사도 있으니, 반대 방향 결론은 맞지도 않습니다.',
          null,
          'RDFS 추론기는 경고를 내지 않습니다. 적용할 규칙이 없을 뿐입니다.',
          'RDFS에는 "원소가 아니다"를 결론 내는 규칙이 없습니다.'],
        explain: 'RDFS는 C ⊆ A ∩ B만 표현합니다. A이고 B이면 C라는 반대 방향(A ∩ B ⊆ C)은 OWL의 클래스 정의가 필요합니다(Module 5).',
      },
      'c6-pattern': {
        type: 'match',
        q: '각 통합 요구 사항에 맞는 RDFS 패턴을 고르세요.',
        categories: ['하위 클래스 하나', '공통 상위 클래스', '서로 하위 클래스', '속성 옮기기'],
        items: [
          { t: '조사 결과 출처 B의 "수의사"는 모두 출처 A의 "의료인"이다', a: 0 },
          { t: '"분석가"와 "연구자"는 겹치지만 어느 쪽도 다른 쪽에 포함되지 않는다. 통합 검색에서는 둘을 함께 찾고 싶다', a: 1 },
          { t: '두 출처의 "Car"와 "Automobile"은 같은 것의 두 이름이다', a: 2 },
          { t: '옛 시스템의 <code>:writer</code>를 고치지 않고 표준 <code>dc:creator</code>로도 보이게 하고 싶다', a: 3 },
          { t: '시설 목록의 "민간 시설"과 공역 목록의 "비행 금지 구역"을 모두 "공격 금지 대상"으로 모은다', a: 1 },
        ],
        explain: '포함 관계면 subClassOf 한 줄, 겹치기만 하면 두 출처 어디에도 없던 통합용 상위 클래스, 완전히 같으면 서로 subClassOf(또는 <code>owl:equivalentClass</code>), 속성 하나를 다른 속성으로 보이게 하려면 <code>rdfs:subPropertyOf</code> 한 줄입니다.',
      },
      't6-label': {
        type: 'infer-tests', profile: 'rdfs',
        q: '범용 화면 표시 도구는 어떤 자원이든 <code>rdfs:label</code>만 찾아 보여 줍니다. 가져온 데이터에는 사람 이름이 <code>:personName</code>, 영화 제목이 <code>:movieTitle</code>로 들어 있습니다. 표시 도구를 고치지 않고 이름과 제목이 모두 <code>rdfs:label</code>로 보이도록 <strong>스키마 트리플</strong>을 쓰세요. 개별 사람·영화에 대한 트리플을 직접 쓰면 안 됩니다.',
        data: `@prefix : <http://example.org/movies#> .

:Person1 :personName "James Dean" .
:Person2 :personName "Elizabeth Taylor" .
:Movie1  :movieTitle "Rebel Without a Cause" .
:Movie2  :movieTitle "Giant" .`,
        starter: '@prefix : <http://example.org/movies#> .\n\n# 여기에 스키마 트리플을 쓰세요\n',
        solution: '@prefix : <http://example.org/movies#> .\n\n:personName rdfs:subPropertyOf rdfs:label .\n:movieTitle rdfs:subPropertyOf rdfs:label .',
        forbid: [{ re: 'rdfs:label\\s+"', msg: '레이블 값을 직접 적지 말고, 속성 사이의 관계(스키마)로 해결하세요.' }],
        tests: [
          { name: '사람 이름이 레이블로 보인다', query: 'ASK { :Person1 rdfs:label "James Dean" }', expect: true },
          { name: '영화 제목이 레이블로 보인다', query: 'ASK { :Movie2 rdfs:label "Giant" }', expect: true },
          { name: '나중에 들어온 데이터에도 적용된다', data: '@prefix : <http://example.org/movies#> .\n:Person9 :personName "Rock Hudson" .\n:Movie9 :movieTitle "East of Eden" .',
            query: 'SELECT ?x ?l WHERE { ?x rdfs:label ?l } ORDER BY ?l', expect: [[':Movie9', '"East of Eden"'], [':Person9', '"Rock Hudson"']], ordered: true },
          { name: '이름이 제목으로 둔갑하지 않는다', query: 'ASK { :Person1 :movieTitle ?t }', expect: false },
        ],
        hint: '"이 속성으로 이어진 쌍은 <code>rdfs:label</code>로도 이어진다"를 속성마다 한 줄씩.',
        explain: '속성 합집합과 속성 옮기기의 조합입니다. 표시 도구는 사람과 영화의 차이를 몰라도 되고, 데이터가 늘어도 스키마는 그대로입니다. 마지막 테스트는 두 속성을 서로 하위 속성으로 묶는 실수를 잡습니다.',
      },
      't6-library': {
        type: 'infer-tests', profile: 'rdfs',
        q: '두 도서관이 대출을 각각 <code>lib1:borrows</code>와 <code>lib2:checkedOut</code>으로 기록합니다. 두 속성이 정확히 같은 뜻인지는 확신하지 못하지만, 통합 응용은 둘 다 <code>:hasPossession</code>("가지고 있다")으로 보고 싶습니다. <strong>두 속성을 서로 같게 만들지 않고</strong> 이를 이루는 스키마를 쓰세요.',
        data: `@prefix :     <http://example.org/union#> .
@prefix lib1: <http://example.org/lib1#> .
@prefix lib2: <http://example.org/lib2#> .

lib1:Amit  lib1:borrows    lib1:MobyDick .
lib2:Marie lib2:checkedOut lib2:Orlando .`,
        starter: '@prefix :     <http://example.org/union#> .\n@prefix lib1: <http://example.org/lib1#> .\n@prefix lib2: <http://example.org/lib2#> .\n\n',
        solution: '@prefix :     <http://example.org/union#> .\n@prefix lib1: <http://example.org/lib1#> .\n@prefix lib2: <http://example.org/lib2#> .\n\nlib1:borrows    rdfs:subPropertyOf :hasPossession .\nlib2:checkedOut rdfs:subPropertyOf :hasPossession .',
        tests: [
          { name: '도서관 1의 대출이 모인다', query: 'ASK { lib1:Amit :hasPossession lib1:MobyDick }', expect: true },
          { name: '도서관 2의 대출이 모인다', query: 'ASK { lib2:Marie :hasPossession lib2:Orlando }', expect: true },
          { name: '두 속성은 서로 같아지지 않는다 (1)', query: 'ASK { lib2:Marie lib1:borrows ?b }', expect: false },
          { name: '두 속성은 서로 같아지지 않는다 (2)', query: 'ASK { lib1:Amit lib2:checkedOut ?b }', expect: false },
        ],
        hint: '공통 상위 속성 패턴입니다. 두 속성 각각이 <code>:hasPossession</code>의 하위 속성입니다.',
        explain: '속성 합집합 패턴은 두 출처를 하나의 핸들로 모으면서도 두 속성 사이의 직접 관계는 약속하지 않습니다. 정말 같은 뜻이라고 확신한다면 서로를 하위 속성으로(또는 <code>owl:equivalentProperty</code>로) 둘 수 있지만, 그만큼 강한 말입니다.',
      },

      /* ---------------- Lesson 7 ---------------- */
      'c7-why': {
        type: 'single',
        q: '질의를 거꾸로 쓰면(<code>?play lit:setIn geo:Scotland</code>) 역관계 없이도 같은 답을 얻습니다. 그런데도 <code>owl:inverseOf</code>가 모델링에서 쓸모 있는 가장 큰 이유는?',
        options: [
          '역관계를 선언하면 질의가 더 빨리 실행되기 때문',
          'SPARQL에는 트리플 패턴의 주어와 목적어를 바꿔 쓰는 방법이 없기 때문',
          '<code>rdfs:subPropertyOf</code> 같은 다른 구문과 맞물려, 방향이 다른 출처의 데이터를 한 속성으로 모으는 등 질의 한 번으로는 안 되는 통합을 모델에 담을 수 있기 때문',
          '역관계가 없으면 RDF 그래프에서 화살표를 거꾸로 따라갈 수 없기 때문',
        ],
        answer: 2,
        fb: [
          '성능은 구현의 문제이고, 역관계의 존재 이유가 아닙니다.',
          'SPARQL에서는 패턴의 변수 자리를 바꾸거나 <code>^</code> 경로를 써서 얼마든지 거꾸로 물을 수 있습니다.',
          null,
          '그래프 질의는 어느 방향으로든 패턴을 맞출 수 있습니다. 문제는 질의가 아니라 <em>모델</em>에 지식을 담는 것입니다.'],
        explain: '역관계 자체는 질의로도 흉내 낼 수 있지만, 다른 구문과 조합될 때 진가가 나옵니다. <code>:isSonOf owl:inverseOf :hasSon</code> + <code>:isSonOf rdfs:subPropertyOf :hasParent</code>처럼, 질의 여러 개에 흩어질 변환 지식이 모델 하나에 모입니다.',
      },
      't7-family': {
        type: 'infer-tests', profile: 'rdfsplus',
        q: '여러 출처에서 모은 가족 데이터에 부모–자녀 관계가 네 가지로 섞여 있습니다. <code>:hasFather</code>, <code>:hasMother</code>는 자녀→부모, <code>:hasSon</code>, <code>:hasDaughter</code>는 부모→자녀입니다. 추론으로 모든 관계가 <code>?child :hasParent ?parent</code>로도 나오게 하는 <strong>스키마</strong>를 쓰세요. Module 3에서는 UNION 네 개짜리 CONSTRUCT 질의로 했던 일입니다.',
        data: FAMILY,
        starter: '@prefix : <http://example.org/family#> .\n\n:hasFather rdfs:subPropertyOf :hasParent .\n',
        solution: '@prefix : <http://example.org/family#> .\n\n:hasFather rdfs:subPropertyOf :hasParent .\n:hasMother rdfs:subPropertyOf :hasParent .\n\n:isSonOf owl:inverseOf :hasSon .\n:isSonOf rdfs:subPropertyOf :hasParent .\n:isDaughterOf owl:inverseOf :hasDaughter .\n:isDaughterOf rdfs:subPropertyOf :hasParent .',
        tests: [
          { name: '어머니도 부모', query: 'SELECT ?p WHERE { :Maria :hasParent ?p }', expect: [[':Eunice']] },
          { name: '방향이 반대인 아들', query: 'ASK { :Patrick :hasParent :Ted }', expect: true },
          { name: '방향이 반대인 딸', query: 'ASK { :Eunice :hasParent :Joe }', expect: true },
          { name: '부모가 자녀의 자녀가 되지 않는다', query: 'ASK { :Ted :hasParent :Patrick }', expect: false },
          { name: '부모 관계는 모두 6개', query: 'SELECT (COUNT(*) AS ?n) WHERE { ?c :hasParent ?p }', expect: [[6]] },
          { name: '새 가족에도 적용된다', data: '@prefix : <http://example.org/family#> .\n:A :hasSon :B .\n:C :hasDaughter :D .\n:E :hasMother :F .',
            query: 'SELECT ?c ?p WHERE { ?c :hasParent ?p } ORDER BY ?c', expect: [[':B', ':A'], [':D', ':C'], [':E', ':F']], ordered: true },
        ],
        hint: '방향이 같은 것은 subPropertyOf 한 줄. 방향이 반대인 것은 방향을 맞춘 역관계(예: <code>:isSonOf</code>)를 만들어 그것을 <code>:hasParent</code>의 하위 속성으로 두세요. 거꾸로 <code>:hasParent</code>의 역관계 <code>:hasChild</code>를 만들고 아들·딸을 그 하위 속성으로 두는 방법도 됩니다.',
        explain: '역관계와 하위 속성의 조합으로, 질의 안에 숨어 있던 변환 지식이 모델에 들어갔습니다. <code>:hasSon rdfs:subPropertyOf :hasParent</code>라고 쓰면 방향이 반대라 테드가 패트릭의 자녀가 되어 버립니다. 넷째 테스트가 그 실수를 잡습니다.',
      },
      'c7-sym': {
        type: 'single',
        q: '<code>:sibling rdf:type owl:SymmetricProperty</code>와 <code>:sibling owl:inverseOf :sibling</code>의 관계로 맞는 것은?',
        options: [
          '추론 결과가 같다. 대칭 속성은 자기 자신이 역인 속성이고, OWL은 이 흔한 경우에 이름을 붙여 클래스로 둔 것이다',
          '대칭 속성은 전이도 함께 뜻하므로 <code>owl:SymmetricProperty</code> 쪽이 더 많은 것을 추론한다',
          '<code>owl:inverseOf</code>는 서로 다른 두 속성 사이에만 쓸 수 있으므로 둘째 문장은 잘못이다',
          '대칭은 속성 사이의 관계이므로 <code>owl:SymmetricProperty</code>도 <code>owl:inverseOf</code>처럼 속성으로 쓴다',
        ],
        answer: 0,
        fb: [
          null,
          '대칭과 전이는 별개의 성질입니다. 형제자매는 대칭이지만, 셋이 서로 형제자매일 때 "A–B, B–A이니 A–A"처럼 전이를 섞으면 자기 자신이 형제자매가 됩니다.',
          '교재의 셰익스피어 결혼 예처럼 <code>bio:married owl:inverseOf bio:married</code>는 올바른 문장입니다.',
          '대칭은 속성 <em>하나의</em> 성질이므로 클래스로 표현하고 <code>rdf:type</code>으로 원소임을 말합니다.'],
        explain: '대칭 속성 = 자기 자신의 역. 규칙도 <code>?x ?p ?y → ?y ?p ?x</code>로 같습니다. 이런 경우가 흔해서 OWL은 <code>owl:SymmetricProperty</code>라는 클래스를 따로 두었습니다.',
      },
      'c7-superclass': {
        type: 'single',
        q: '레거시 데이터가 <code>:Food my:hasSubtype :BakedGood</code>처럼 상위 클래스를 주어로 분류를 적었습니다. 이 데이터를 고치지 않고 RDFS의 타입 전파가 동작하게 하는 가장 좋은 방법은?',
        options: [
          '<code>my:hasSubtype rdfs:subPropertyOf rdfs:subClassOf .</code>를 선언한다',
          '<code>rdfs:superClassOf owl:inverseOf rdfs:subClassOf .</code>를 선언하고 데이터를 <code>rdfs:superClassOf</code>로 바꾼다',
          '표준 어휘인 <code>rdfs:subClassOf</code>에 대해서는 아무것도 말할 수 없으므로 데이터를 직접 고쳐야 한다',
          '<code>my:hasSubtype owl:inverseOf rdfs:subClassOf .</code>를 선언한다',
        ],
        answer: 3,
        fb: [
          '하위 속성으로 두면 방향이 그대로라 <code>:Food rdfs:subClassOf :BakedGood</code>가 되어 버립니다. 음식이 빵의 하위 클래스가 됩니다.',
          '동작은 하지만 표준(<code>rdfs:</code>)의 네임스페이스에 새 이름을 만들면 표준의 일부라는 오해를 줍니다. 데이터를 바꿀 필요도 없습니다.',
          'AAA 덕분에 표준 어휘에 대해서도 말할 수 있습니다. 표준 어휘를 내 속성의 역으로 선언하는 것은 문제없습니다.',
          null],
        explain: '역관계 선언 한 줄로 <code>:BakedGood rdfs:subClassOf :Food</code>가 추론되고, 이어서 타입 전파까지 일어납니다. 언어로 언어를 넓히는 예이며, 새 이름은 내 네임스페이스에 둡니다.',
      },

      /* ---------------- Lesson 8 ---------------- */
      'c8-count': {
        type: 'single',
        q: '<code>:partOf a owl:TransitiveProperty</code>이고, <code>:A :partOf :B . :B :partOf :C . :C :partOf :D .</code>가 있습니다. 새로 추론되는 <code>:partOf</code> 트리플은 몇 개일까요?',
        options: ['1개', '2개', '3개', '6개'],
        answer: 2,
        fb: [
          '규칙은 연쇄의 모든 두 단계에 적용됩니다.',
          'A–C, B–D만 세면 2개이지만, 그 결과에 규칙을 다시 적용하면 A–D도 나옵니다.',
          null,
          '6개는 주장된 3개까지 센 것입니다. 질문은 <em>새로</em> 추론되는 트리플입니다.'],
        explain: '첫 라운드에 A–C, B–D가, 둘째 라운드에 A–D가 나옵니다. 길이 n인 사슬이면 모든 앞–뒤 쌍이 이어지므로, 노드 4개짜리 사슬에서는 쌍 6개 중 주장된 3개를 뺀 3개가 새로 생깁니다.',
      },
      'p8-ancestor': {
        type: 'infer-predict', profile: 'rdfsplus', only: [':hasAncestor', ':hasParent'],
        q: 'RDFS-Plus 추론기가 새로 만드는 <code>:hasAncestor</code>와 <code>:hasParent</code> 트리플을 모두 적으세요.',
        data: `@prefix : <http://example.org/royal#> .

:hasParent   rdfs:subPropertyOf :hasAncestor .
:hasAncestor a owl:TransitiveProperty .

:Alexia          :hasParent :WillemAlexander .
:WillemAlexander :hasParent :Beatrix .
:Beatrix         :hasParent :Wilhelmina .`,
        starter: '',
        hint: '먼저 부모 관계 세 개가 조상 관계가 됩니다. 그다음 전이 규칙은 <code>:hasAncestor</code>에만 적용됩니다. <code>:hasParent</code>는 전이적이지 않습니다.',
        explain: '조상 관계는 사슬의 모든 앞–뒤 쌍(6개)으로 이어집니다. <code>:hasParent</code>는 주장된 그대로이므로 새로 생기는 부모 트리플은 없습니다. 부모의 부모는 부모가 아니니까요.',
      },
      'c8-self': {
        type: 'single',
        q: '조리법 예에서 <code>:GraduallyMix :inSameRecipe :GraduallyMix</code>는 추론되지만 <code>:GraduallyMix :otherStep :GraduallyMix</code>는 추론되지 않습니다. 이유는?',
        options: [
          '<code>otherStep</code>에는 자기 자신을 빼는 FILTER가 있기 때문',
          '<code>inSameRecipe</code>만 대칭 속성으로 선언되어 있기 때문',
          '<code>inSameRecipe</code>는 위·아래 방향을 섞은 뒤 전이를 적용해 "갔다가 돌아오는" 연쇄가 생기지만, <code>otherStep</code>은 각 방향의 전이를 따로 계산해 합치기만 하기 때문',
          '추론기가 <code>otherStep</code>을 아직 끝까지 계산하지 못했기 때문',
        ],
        answer: 2,
        fb: [
          '스키마에는 FILTER 같은 것이 없습니다. 차이는 순전히 구조(전이를 어디에 거느냐)에서 나옵니다.',
          '어느 쪽도 대칭으로 선언되지 않았습니다. <code>neighborStep</code>이 양방향(<code>dependsOn</code>, <code>enables</code>)을 모두 담아서 대칭처럼 보일 뿐입니다.',
          null,
          '추론기는 새 트리플이 나오지 않을 때까지 반복합니다.'],
        explain: '<code>inSameRecipe</code>에서는 GraduallyMix → (enables) CookCustard → (dependsOn) GraduallyMix가 같은 전이 속성의 연쇄로 이어져 자기 자신에 도달합니다. <code>otherStep</code>의 두 하위 속성은 각각 한 방향으로만 전이하므로 되돌아올 수 없고, <code>otherStep</code> 자체는 전이적이지 않습니다. 같은 이유로 "모퉁이 돌기"(달걀 젓기–크림 데우기)도 <code>inSameRecipe</code>만 됩니다.',
      },
      't8-partof': {
        type: 'infer-tests', profile: 'rdfsplus',
        q: '<code>:partOf</code>는 <strong>직접적인</strong> 부분 관계여서 전이적이면 안 됩니다(믹 재거의 엄지는 롤링 스톤스의 직접적인 부분이 아닙니다). 대신 몇 단계든 부분인 관계를 묻고 싶은 응용을 위해 <code>:partOfAny</code>를 만들고 싶습니다. 두 관점을 모두 지원하는 스키마를 쓰세요.',
        data: `@prefix : <http://example.org/parts#> .

:Piston :partOf :Engine .
:Engine :partOf :Car .`,
        starter: '@prefix : <http://example.org/parts#> .\n\n:partOf a owl:TransitiveProperty .\n',
        solution: '@prefix : <http://example.org/parts#> .\n\n:partOf    rdfs:subPropertyOf :partOfAny .\n:partOfAny a owl:TransitiveProperty .',
        tests: [
          { name: '피스톤은 (몇 단계든) 자동차의 부분', query: 'ASK { :Piston :partOfAny :Car }', expect: true },
          { name: '직접 부분도 partOfAny', query: 'ASK { :Piston :partOfAny :Engine }', expect: true },
          { name: 'partOf는 주장된 그대로 (전이하지 않음)', query: 'ASK { :Piston :partOf :Car }', expect: false },
          { name: '긴 사슬', data: '@prefix : <http://example.org/parts#> .\n:A :partOf :B .\n:B :partOf :C .\n:C :partOf :D .', query: 'SELECT ?x WHERE { :A :partOfAny ?x } ORDER BY ?x', expect: [[':B'], [':C'], [':D']], ordered: true },
        ],
        hint: '부모–조상 패턴입니다. 전이적이지 않은 속성을 전이적인 상위 속성 아래에 두세요.',
        explain: '<code>:partOf</code>는 직접 관계로 남고, 전이적인 상위 속성 <code>:partOfAny</code>가 연쇄를 모읍니다. 응용은 필요한 관점의 속성으로 질의하면 됩니다. 시작 코드처럼 <code>:partOf</code> 자체를 전이적으로 만들면 직접 관계를 잃습니다.',
      },

      /* ---------------- Lesson 9 ---------------- */
      'c9-label': {
        type: 'single',
        q: '<code>a:Client owl:equivalentClass b:Customer</code>를 선언했습니다. <code>a:Client rdfs:label "고객(A사)"</code>, <code>b:Customer rdfs:label "Customer (B Inc.)"</code>이 있다면, 추론 후 맞는 것은?',
        options: [
          '두 클래스가 같아지므로 레이블도 서로 공유한다',
          '두 클래스의 원소는 같아지지만, 각 클래스는 자기 레이블만 가진다',
          '두 클래스가 같아지므로 둘 중 한 레이블만 남는다',
          '<code>a:Client owl:sameAs b:Customer</code>가 추론되어 모든 정보가 공유된다',
        ],
        answer: 1,
        fb: [
          '<code>owl:equivalentClass</code>는 원소가 같다는 뜻일 뿐입니다. 클래스에 대한 다른 진술은 옮겨 가지 않습니다.',
          null,
          '레이블이 사라지는 추론 규칙은 없습니다. 추론은 트리플을 더하기만 합니다.',
          '동등 클래스와 같은 개체(<code>owl:sameAs</code>)는 다릅니다. equivalentClass로부터 sameAs는 추론되지 않습니다.'],
        explain: '동등 클래스는 양방향 subClassOf와 같은 효과, 곧 원소에 관한 추론만 일으킵니다. 그래서 각 응용은 클래스를 원래 이름으로 표시하면서 원소만 함께 쓰게 됩니다.',
      },
      'p9-sameas': {
        type: 'infer-predict', profile: 'rdfsplus',
        q: 'RDFS-Plus 추론기가 새로 만드는 트리플을 <strong>모두</strong> 적으세요.',
        data: `@prefix :   <http://example.org/geo#> .
@prefix db: <http://example.org/db#> .

:Seoul :population 9400000 .
db:city42 db:country db:Korea .
:Kim :livesIn :Seoul .

:Seoul owl:sameAs db:city42 .`,
        starter: '',
        hint: 'sameAs는 대칭입니다. 그리고 한쪽이 나오는 트리플마다, 그 자리를 다른 쪽으로 바꾼 트리플이 생깁니다(주어 자리, 목적어 자리 모두).',
        explain: '대칭으로 <code>db:city42 owl:sameAs :Seoul</code>이 생기고, 주어 자리 바꿔 쓰기로 인구와 국가가 서로에게 옮겨 가며, 목적어 자리 바꿔 쓰기로 김이 <code>db:city42</code>에도 산다는 트리플이 생깁니다. 모두 4개입니다. (실제 OWL 추론기는 <code>:Seoul owl:sameAs :Seoul</code> 같은 자기 자신과의 같음도 만들지만, 이 추론기는 생략합니다.)',
      },
      'c9-strong': {
        type: 'single',
        q: '두 음악 데이터베이스를 합치면서 이름이 같은 두 아티스트 <code>a:Nirvana</code>(1990년대 미국 밴드)와 <code>b:Nirvana</code>(1960년대 영국 밴드)를 <code>owl:sameAs</code>로 이었습니다. 무슨 일이 생길까요?',
        options: [
          '이름이 같은 것은 사실이므로 아무 문제가 없다',
          '추론기가 결성 연도가 달라 모순이라고 알려 주고 sameAs를 무시한다',
          '이름(레이블)만 공유되고 나머지 정보는 각자 유지된다',
          '한쪽의 모든 진술이 다른 쪽으로 옮겨 가, 두 밴드의 결성 연도·멤버·앨범이 모두 한 밴드의 것처럼 섞인다',
        ],
        answer: 3,
        fb: [
          '<code>owl:sameAs</code>는 "이름이 같다"가 아니라 "같은 하나의 대상"이라는 뜻입니다.',
          'RDFS-Plus 추론기는 sameAs를 무시하지 않습니다. 결성 연도가 함수형 속성이라면 OWL에서 모순이 되겠지만, 이는 오히려 잘못된 sameAs를 찾아내는 단서입니다(Module 5).',
          '그런 부분적인 같음은 sameAs의 뜻이 아닙니다. 약한 연결이 필요하면 다른 속성을 써야 합니다.',
          null],
        explain: 'sameAs의 바꿔 쓰기 규칙은 모든 트리플에 적용됩니다. 잘못된 sameAs 하나가 두 대상에 연결된 모든 데이터를 섞어 버리므로, 같다는 근거가 확실할 때만 써야 합니다.',
      },
      't9-equiv': {
        type: 'infer-tests', profile: 'rdfsplus',
        q: '두 인사 시스템이 같은 개념을 다른 이름으로 씁니다. 시스템 1은 직원을 <code>hr1:Employee</code>, 급여를 <code>hr1:salary</code>로, 시스템 2는 <code>hr2:StaffMember</code>와 <code>hr2:pay</code>로 적습니다. 둘은 완전히 같은 개념입니다. <code>owl:equivalentClass</code>와 <code>owl:equivalentProperty</code>로, 어느 시스템의 어휘로 질의해도 양쪽 데이터가 모두 나오게 하세요.',
        data: `@prefix hr1: <http://example.org/hr1#> .
@prefix hr2: <http://example.org/hr2#> .

hr1:Kim a hr1:Employee ; hr1:salary 5200 .
hr2:Lee a hr2:StaffMember ; hr2:pay 4800 .`,
        starter: '@prefix hr1: <http://example.org/hr1#> .\n@prefix hr2: <http://example.org/hr2#> .\n\n',
        solution: '@prefix hr1: <http://example.org/hr1#> .\n@prefix hr2: <http://example.org/hr2#> .\n\nhr1:Employee owl:equivalentClass hr2:StaffMember .\nhr1:salary owl:equivalentProperty hr2:pay .',
        require: [{ re: 'owl:equivalentClass', msg: '클래스의 같음은 <code>owl:equivalentClass</code>로 쓰세요.' }, { re: 'owl:equivalentProperty', msg: '속성의 같음은 <code>owl:equivalentProperty</code>로 쓰세요.' }],
        tests: [
          { name: '시스템 1의 어휘로 직원 모두', query: 'SELECT ?e WHERE { ?e a hr1:Employee } ORDER BY ?e', expect: [['hr1:Kim'], ['hr2:Lee']], ordered: true },
          { name: '시스템 2의 어휘로 직원 모두', query: 'SELECT ?e WHERE { ?e a hr2:StaffMember } ORDER BY ?e', expect: [['hr1:Kim'], ['hr2:Lee']], ordered: true },
          { name: '시스템 1의 어휘로 급여', query: 'SELECT ?e ?s WHERE { ?e hr1:salary ?s } ORDER BY ?e', expect: [['hr1:Kim', 5200], ['hr2:Lee', 4800]], ordered: true },
          { name: '시스템 2의 어휘로 급여', query: 'ASK { hr1:Kim hr2:pay 5200 }', expect: true },
        ],
        hint: '각 선언은 한 줄입니다. 방향은 상관없습니다. 두 구문 모두 양방향으로 동작합니다.',
        explain: '동등 선언은 양방향 subClassOf/subPropertyOf와 같은 효과를 한 줄로 냅니다. 이 경우에는 직원 개개인을 sameAs로 이을 필요가 없습니다. 같은 것은 개체가 아니라 어휘이기 때문입니다.',
      },

      /* ---------------- Lesson 10 ---------------- */
      'c10-kind': {
        type: 'match',
        q: '각 속성은 어떤 종류로 선언하는 것이 맞을까요? (대상은 사람 또는 물건)',
        categories: ['함수형만', '역함수형만', '둘 다 (일대일)', '어느 것도 아님'],
        items: [
          { t: '<code>:birthPlace</code> (태어난 곳)', a: 0 },
          { t: '<code>:passportNumber</code> (한 사람이 동시에 유효한 여권 하나만 가진다고 할 때)', a: 2 },
          { t: '<code>:authorOfDiary</code>의 역인 <code>:hasDiary</code> (사람 → 일기장)', a: 1 },
          { t: '<code>:fullName</code>', a: 3 },
          { t: '<code>:likes</code>', a: 3 },
        ],
        explain: '출생지는 한 사람에 하나지만 여러 사람이 공유합니다(함수형만). 여권 번호는 사람과 번호가 서로 하나씩입니다(일대일). 일기장은 여러 권일 수 있지만 각 일기장의 주인은 한 사람입니다(역함수형만). 이름은 동명이인이 있고 한 사람이 여러 이름을 쓸 수도 있어 어느 쪽도 아닙니다. 좋아하는 것은 당연히 여럿입니다.',
      },
      'c10-noerror': {
        type: 'single',
        q: '<code>:employeeNo a owl:InverseFunctionalProperty</code>입니다. 인사 데이터에 <code>:emp17 :employeeNo "A-0042"</code>와 <code>:worker9 :employeeNo "A-0042"</code>가 있으면 RDFS-Plus 추론기는?',
        options: [
          '<code>:emp17 owl:sameAs :worker9</code>를 추론해, 두 URI의 정보를 한 사람의 것으로 합친다',
          '같은 사원 번호가 두 번 나왔으므로 키 중복 오류를 낸다',
          '두 URI가 다르므로 서로 다른 사람이라고 결론 내고, 하나를 무시한다',
          '사원 번호가 리터럴이므로 아무것도 추론하지 않는다',
        ],
        answer: 0,
        fb: [
          null,
          '관계형 데이터베이스라면 그렇겠지만, 역함수형 속성은 제약이 아니라 같음을 결론 내는 규칙입니다.',
          '비고유 이름 가정 때문에 URI가 다르다는 것만으로는 다른 대상이라고 할 수 없습니다.',
          '역함수형 속성의 <em>값</em>은 리터럴이어도 됩니다. 같아지는 것은 두 <em>주어</em>입니다.'],
        explain: '역함수형 속성은 키처럼 값이 주인을 정합니다. 값을 공유한 두 주어는 같은 대상이라고 추론되고, sameAs 바꿔 쓰기로 정보가 합쳐집니다. 두 사원이 정말 다른 사람이라면 데이터 오류이고, 이를 오류로 잡으려면 OWL의 "서로 다르다" 선언이나 검증이 필요합니다(Module 5).',
      },
      't10-customers': {
        type: 'infer-tests', profile: 'rdfsplus',
        q: '두 쇼핑몰의 고객 데이터를 합칩니다. A몰은 이메일을 <code>a:email</code>, B몰은 <code>b:mail</code>로 적고, 고객 URI는 서로 다릅니다. 이메일 주소가 같으면 같은 고객입니다. <code>owl:sameAs</code>를 직접 쓰지 말고, <strong>같은 고객이 추론되도록</strong> 스키마를 쓰세요. 그러면 A몰의 주문과 B몰의 적립금을 한 질의로 볼 수 있습니다.',
        data: `@prefix a: <http://example.org/mallA#> .
@prefix b: <http://example.org/mallB#> .

a:c1 a:email "kim@example.com" ; a:placed a:order501 .
a:c2 a:email "lee@example.com" ; a:placed a:order502 .
b:u77 b:mail "kim@example.com" ; b:points 1200 .
b:u78 b:mail "park@example.com" ; b:points 300 .`,
        starter: '@prefix a: <http://example.org/mallA#> .\n@prefix b: <http://example.org/mallB#> .\n\n',
        solution: '@prefix a: <http://example.org/mallA#> .\n@prefix b: <http://example.org/mallB#> .\n\na:email a owl:InverseFunctionalProperty .\nb:mail owl:equivalentProperty a:email .',
        forbid: [{ re: 'owl:sameAs', msg: '<code>owl:sameAs</code>를 직접 쓰지 말고, 데이터에서 계산되게 하세요.' }],
        tests: [
          { name: '같은 이메일 → 같은 고객', query: 'ASK { a:c1 owl:sameAs b:u77 }', expect: true },
          { name: 'A몰 주문과 B몰 적립금을 한 질의로', query: 'SELECT DISTINCT ?order ?points WHERE { ?c a:placed ?order ; b:points ?points }', expect: [['a:order501', 1200]] },
          { name: '이메일이 다르면 합치지 않는다', query: 'ASK { a:c2 owl:sameAs ?x . FILTER (?x != a:c2) }', expect: false },
          { name: '새 고객에도 적용된다', data: '@prefix a: <http://example.org/mallA#> .\n@prefix b: <http://example.org/mallB#> .\na:x a:email "z@example.com" .\nb:y b:mail "z@example.com" .', query: 'ASK { b:y owl:sameAs a:x }', expect: true },
        ],
        hint: '이메일은 값이 주인을 정하는 속성입니다. 그리고 두 몰의 이메일 속성이 같은 속성이라는 것도 말해야 합니다.',
        explain: '역함수형 선언과 동등 속성 선언 두 줄이면, 이메일이 같은 고객끼리 sameAs가 추론되고 바꿔 쓰기로 주문과 적립금이 한 고객에게 모입니다. 교재의 두 제품 표 예와 같은 구조입니다. <code>b:mail</code>을 따로 역함수형으로 선언해도, 두 속성이 같다는 선언이 없으면 몰 사이를 잇지 못합니다.',
      },
      'c10-literal': {
        type: 'single',
        q: '<code>:birthDate a owl:FunctionalProperty</code>인데, 두 출처를 병합하자 <code>:Han :birthDate "1990-03-01"^^xsd:date</code>와 <code>:Han :birthDate "1990-01-03"^^xsd:date</code>가 생겼습니다. 바른 설명은?',
        options: [
          '두 날짜 리터럴이 <code>owl:sameAs</code>로 이어져, 어느 날짜로 질의해도 한이 나온다',
          '함수형 속성이므로 나중에 들어온 값이 앞의 값을 덮어쓴다',
          '두 날짜가 같다고 결론 낼 수는 없다. 서로 다른 데이터 값이 같을 수는 없으므로, OWL에서는 이것이 모순이고 어느 출처가 틀렸는지 찾아야 한다',
          '함수형 속성은 값의 개수를 제한하는 제약이므로 병합이 거부된다',
        ],
        answer: 2,
        fb: [
          'IRI나 블랭크 노드라면 sameAs가 추론되지만, 두 날짜는 분명히 다른 값입니다. 같다고 결론 낼 수 없습니다.',
          '추론은 트리플을 더하기만 합니다. 덮어쓰는 규칙은 없습니다.',
          null,
          'RDFS-Plus의 함수형 속성은 병합을 거부하지 않습니다. 결론이 모순이 될 뿐입니다.'],
        explain: '함수형 속성의 두 값이 자원이면 "같은 것"이라고 결론 내지만, 서로 다른 리터럴이면 그럴 수 없으니 모순입니다. 이 모듈의 추론기는 이를 "충돌"로 알려 주고, Module 5에서 OWL 추론기가 모순을 다루는 방법을 배웁니다.',
      },

      /* ---------------- Lesson 11 ---------------- */
      'c11-direction': {
        type: 'single',
        q: 'SKOS로 <code>:Poodle skos:broader :Dog .</code>라고 썼습니다. 맞게 읽은 것은?',
        options: [
          '푸들이 개보다 넓은 개념이다',
          '푸들의 상위 개념(더 넓은 개념)은 개다',
          '모든 푸들은 개 클래스의 원소다 (<code>:Poodle rdfs:subClassOf :Dog</code>와 같다)',
          '푸들과 개는 관련어(RT)다',
        ],
        answer: 1,
        fb: [
          '흔히 하는 반대 읽기입니다. <code>skos:broader</code>는 "has broader", 곧 주어가 목적어를 상위 개념으로 <em>가진다</em>는 뜻입니다.',
          null,
          'SKOS의 broader에는 타입 전파 같은 추론 규칙이 없습니다. 개념 사이의 계층이지 클래스와 원소의 관계가 아닙니다.',
          '관련어는 <code>skos:related</code>입니다. broader는 계층 관계입니다.'],
        explain: '<code>:A skos:broader :B</code> = "A의 상위어는 B". 방향은 추론 규칙이 아니라 표준의 주석으로만 정해지므로 헷갈리기 쉽습니다. 추론으로 뜻을 정하는 <code>rdfs:subClassOf</code>와 대비되는 점입니다.',
      },
      'p11-broader': {
        type: 'infer-predict', profile: 'rdfsplus', only: ['skos:broaderTransitive'],
        q: 'SKOS 표준의 선언 일부와 작은 어휘가 있습니다. RDFS-Plus 추론기가 새로 만드는 <code>skos:broaderTransitive</code> 트리플을 모두 적으세요.',
        data: `@prefix skos: <http://www.w3.org/2004/02/skos/core#> .
@prefix :     <http://example.org/vocab#> .

# SKOS 표준의 선언 (일부)
skos:narrower owl:inverseOf skos:broader .
skos:broader  rdfs:subPropertyOf skos:broaderTransitive .
skos:broaderTransitive a owl:TransitiveProperty .

# 어휘
:Ewes      skos:broader  :Sheep .
:Sheep     skos:broader  :Livestock .
:Livestock skos:narrower :Poultry .`,
        starter: '',
        hint: '<code>skos:narrower</code>로 적힌 것도 역관계로 <code>skos:broader</code>가 됩니다. 그다음 broader는 모두 broaderTransitive가 되고, 거기에 전이가 적용됩니다.',
        explain: 'broader 세 개(가금류–가축은 narrower의 역관계로)가 broaderTransitive가 되고, 전이로 암양–가축이 더해져 4개입니다. <code>skos:broader</code> 자체는 전이적이지 않으므로 암양–가축의 broader는 생기지 않습니다. Lesson 7·8의 패턴이 표준 안에서 맞물리는 모습입니다.',
      },
      'c11-exact': {
        type: 'single',
        q: '국립농업도서관(NAL)의 "sheep"과 AGROVOC의 "Sheep"을 이을 때 <code>owl:sameAs</code> 대신 <code>skos:exactMatch</code>를 쓰는 가장 중요한 이유는?',
        options: [
          'sameAs는 클래스에만 쓸 수 있고 SKOS 개념에는 쓸 수 없기 때문',
          'sameAs를 쓰면 모든 진술이 공유되어 NAL 개념이 AGROVOC의 개념 체계에도 속하게 되는데, 개념 체계는 서로 다른 기관의 관리 범위를 나타내므로 섞이면 안 되기 때문',
          'exactMatch가 sameAs보다 더 많은 것을 추론하기 때문',
          'SKOS 개념 사이에는 어떤 OWL 어휘도 쓸 수 없기 때문',
        ],
        answer: 1,
        fb: [
          'sameAs는 개체(자원) 사이에 쓰고, SKOS 개념도 자원입니다. 쓸 수는 있지만 결과가 부적절합니다.',
          null,
          '반대입니다. exactMatch는 closeMatch로 이어지는 정도의 약한 추론 의미만 갖습니다.',
          'SKOS 자체가 OWL 어휘(<code>owl:inverseOf</code>, <code>owl:TransitiveProperty</code> 등)로 정의되어 있습니다.'],
        explain: 'exactMatch는 "검색에서 서로 대신 써도 된다"는 약한 약속입니다. sameAs는 모든 진술을 공유시키므로 개념 체계(<code>skos:inScheme</code>)까지 뒤섞습니다. Lesson 11의 데모에서 직접 바꿔 볼 수 있습니다.',
      },
      't11-integrity': {
        type: 'sparql-tests', mode: 'query',
        q: 'SKOS 무결성 조건 하나: "<code>skos:related</code>로 이어진 두 개념 중 한쪽이 다른 쪽의 (몇 단계든) 상위어여서는 안 된다." 위반이 하나라도 있으면 <code>true</code>를 돌려주는 <code>ASK</code> 질의를 쓰세요. 이 데이터에는 추론기가 <strong>없으므로</strong>, <code>skos:related</code>는 한 방향으로만 적혀 있을 수 있고 <code>skos:broaderTransitive</code>도 적혀 있지 않습니다.',
        starter: 'ASK {\n  ?a skos:related ?b .\n  ?a skos:broader ?b .\n}',
        solution: 'ASK {\n  ?a (skos:related|^skos:related) ?b .\n  ?a skos:broader+ ?b .\n}',
        tests: [
          { name: '두 단계 위의 개념이 관련어 (위반)', data: '@prefix skos: <http://www.w3.org/2004/02/skos/core#> .\n@prefix : <http://example.org/v#> .\n:Lambs skos:broader :Sheep .\n:Sheep skos:broader :Livestock .\n:Lambs skos:related :Livestock .', expect: true },
          { name: '형제 개념끼리 관련어 (정상)', data: '@prefix skos: <http://www.w3.org/2004/02/skos/core#> .\n@prefix : <http://example.org/v#> .\n:Ewes skos:broader :Sheep .\n:Rams skos:broader :Sheep .\n:Ewes skos:related :Rams .', expect: false },
          { name: '관련어가 반대 방향으로만 적힘 (위반)', data: '@prefix skos: <http://www.w3.org/2004/02/skos/core#> .\n@prefix : <http://example.org/v#> .\n:Ewes skos:broader :Sheep .\n:Sheep skos:related :Ewes .', expect: true },
          { name: '관련어도 계층도 없음 (정상)', data: '@prefix skos: <http://www.w3.org/2004/02/skos/core#> .\n@prefix : <http://example.org/v#> .\n:Ewes skos:broader :Sheep .', expect: false },
        ],
        hint: '"몇 단계든"은 <code>skos:broader+</code>, "어느 방향으로 적혔든 관련어"는 <code>(skos:related|^skos:related)</code>로 쓸 수 있습니다.',
        explain: '추론기가 있다면 <code>skos:related</code>의 대칭과 <code>skos:broaderTransitive</code>가 추론되어 질의가 간단해지지만, 없으니 프로퍼티 경로로 같은 일을 했습니다(Lesson 2의 "질의 다시 쓰기"). 이렇게 무결성 조건은 새 트리플을 만드는 대신 위반을 <em>검사</em>합니다. Module 5의 SHACL이 이런 검사를 표준 방식으로 씁니다.',
      },
    },

    quiz: {
      intro: '<p>모듈 전체를 학습 목표별로 평가합니다. 추론 예측·추론 과제 문항은 직접 작성하는 실기 문항입니다. 실습 상자처럼 바로 해석되지만, 채점은 제출할 때 한 번에 이루어집니다.</p><p class="small">복수 선택은 모두 맞아야 정답, 분류는 맞힌 비율만큼 부분 점수, 실기 문항은 트리플 집합이나 테스트가 모두 맞아야 정답입니다. 통과 기준: 전체 80% 이상 + 각 학습 목표 75% 이상.</p>',
      passScore: 0.8,
      loPassScore: 0.75,
      passMessage: '<strong>통과했습니다.</strong> 네 가지 학습 목표를 모두 달성했습니다. Module 5에서는 OWL로 클래스를 조건으로 정의하고, 추론기가 모순을 찾아내는 방법, 그리고 추론(열린 세계)과 검증(닫힌 세계, SHACL)을 구분해 쓰는 방법을 배웁니다.',
      failMessage: '<strong>아직 통과 기준에 이르지 못했습니다.</strong> 보강이 필요한 학습 목표와 복습할 레슨을 확인하고, 문항별 해설을 읽은 뒤 다시 응시하세요. 실습 상자에서 규칙을 하나씩 켜고 끄며 결과를 확인해 보면 도움이 됩니다.',
      objectives: {
        LO1: { short: 'LO1 · 주장과 추론', text: '명시된 트리플과 추론된 트리플을 구분하고, 추론이 의미를 정의한다는 관점을 이해', review: 'inference' },
        LO2: { short: 'LO2 · RDFS 추론 예측', text: 'subClassOf, subPropertyOf, domain, range로 추론 결과를 예측', review: 'domain-range' },
        LO3: { short: 'LO3 · 제약이 아니다', text: 'domain/range가 제약이 아니라 추론 규칙임을 설명', review: 'not-constraints' },
        LO4: { short: 'LO4 · RDFS-Plus 통합', text: 'inverse, symmetric, transitive, sameAs, functional 속성으로 데이터 통합 문제 해결', review: 'functional' },
      },
      questions: [
        /* ---- LO1 ---- */
        {
          lo: 'LO1', type: 'single',
          q: '동료가 "<code>ex:Poodle rdfs:subClassOf ex:Dog</code>라는 트리플은 정확히 무슨 뜻인가요?"라고 묻습니다. 시맨틱 웹의 관점에서 가장 정확한 답은?',
          options: [
            '<code>?x a ex:Poodle</code>인 트리플이 있으면 <code>?x a ex:Dog</code>를 더할 수 있다는 추론 규칙이 그 뜻의 전부다',
            '푸들 클래스가 개 클래스의 메서드와 필드를 물려받는다는 뜻이다',
            '시소러스처럼 "개"로 검색하면 "푸들"도 보여 주자는 관례일 뿐 형식적인 뜻은 없다',
            '푸들 데이터는 반드시 개의 모든 속성 값을 가져야 한다는 제약이다',
          ],
          answer: 0,
          explain: 'RDFS는 어휘의 뜻을 추론 규칙으로 정합니다. <code>subClassOf</code>의 뜻은 타입 전파 규칙 하나입니다. 객체 지향의 상속(동작)이나 시소러스의 관례(비형식)와 달리 형식적이고, 제약도 아닙니다.',
        },
        {
          lo: 'LO1', type: 'multi',
          q: '주장된 트리플과 추론된 트리플에 대해 <strong>맞는 것을 모두</strong> 고르세요.',
          options: [
            '추론된 트리플도 다음 추론의 근거가 된다',
            '추론기는 주장된 트리플과 추론된 트리플에서 똑같은 결론을 끌어낸다',
            '이미 주장된 트리플이 추론으로 다시 나오면 그 트리플은 추론된 것으로 바뀐다',
            '여러 출처를 병합해 만든 저장소에서는, 병합으로 들어온 트리플이 모두 주장된 트리플이다',
            '추론된 트리플은 확실하지 않으므로 질의 결과에서 따로 표시해야 한다',
          ],
          answer: [0, 1, 3],
          explain: '둘 사이에는 논리적 차이가 없어서 추론된 트리플도 근거가 되고 같은 결론을 냅니다. 이미 주장된 트리플은 다시 추론되어도 주장된 것으로 칩니다. 병합된 트리플은 모두 주장된 것입니다. 추론된 결론은 규칙에 따라 확정적이며, 표시는 도구의 선택일 뿐 필수가 아닙니다.',
        },
        {
          lo: 'LO1', type: 'infer-predict', profile: 'rdfs', only: ['rdf:type'],
          q: '이 데이터에서 RDFS 추론기가 <strong>새로</strong> 만드는 <code>rdf:type</code> 트리플을 모두 적으세요. 이미 주장된 것은 적지 않습니다.',
          data: `@prefix : <http://example.org/zoo#> .

:Penguin rdfs:subClassOf :Bird .
:Bird    rdfs:subClassOf :Animal .
:Parrot  rdfs:subClassOf :Bird .

:Pingu a :Penguin , :Animal .
:Polly a :Parrot .
:Tweety a :Bird .`,
          starter: '',
          explain: '핑구는 새가 새로 생기고(동물은 이미 주장됨), 폴리는 새와 동물, 트위티는 동물이 생깁니다. 모두 4개입니다. 주장된 트리플은 추론으로 다시 나와도 "새" 트리플이 아닙니다.',
        },
        {
          lo: 'LO1', type: 'match',
          q: '각 설명은 어떤 방식에 해당할까요?',
          categories: ['캐시된 추론', '그때그때 추론', '질의 다시 쓰기'],
          items: [
            { t: '추론한 트리플을 저장소에 넣어 두므로, 원래 트리플이 삭제되면 무엇을 함께 지울지 따져야 한다', a: 0 },
            { t: '추론 결과를 저장하지 않고 질의가 올 때마다 필요한 추론을 한다', a: 1 },
            { t: '추론기 없이 <code>rdfs:subClassOf*</code> 같은 경로를 넣은 질의로 같은 답을 얻는다', a: 2 },
            { t: '질의는 빠르지만 저장소의 트리플 수가 크게 불어날 수 있다', a: 0 },
          ],
          explain: '캐시된 추론은 저장(빠른 질의, 공간과 변경 관리 비용), 그때그때 추론은 질의 시 계산, 질의 다시 쓰기는 명시적 추론 없이 질의가 직접 표현하는 변형입니다. 셋 다 같은 모델을 명세로 삼습니다.',
        },
        {
          lo: 'LO1', type: 'single',
          q: '두 회사가 같은 RDFS 상품 분류 모델을 씁니다. A사는 범용 추론기를, B사는 SQL로 분류 트리를 탐색하는 프로그램을 씁니다. 두 시스템의 "셔츠" 검색 결과가 다를 때, 어느 쪽이 맞는지 판단하는 근거는?',
          options: [
            '공유하는 RDFS 모델: 모델의 추론 규칙이 무엇이 셔츠인지 정하는 실행 가능한 명세다',
            '추론기를 쓰는 A사가 언제나 맞다',
            '더 많은 결과를 낸 쪽이 맞다',
            '구현 방식이 다르므로 판단할 수 없다',
          ],
          answer: 0,
          explain: '모델은 질의나 프로그램이 맞는지 판정하는 명세입니다. 자동 추론이 가능한 언어로 쓰였으므로 실행해서 확인할 수도 있습니다. 구현 방식은 자유지만, 같은 모델로 정당화한 결과는 일관되어야 합니다.',
        },
        /* ---- LO2 ---- */
        {
          lo: 'LO2', type: 'infer-predict', profile: 'rdfs', only: ['rdf:type', ':supervises', ':knows'],
          q: 'RDFS 추론기가 새로 만드는 <code>rdf:type</code>, <code>:supervises</code>, <code>:knows</code> 트리플을 모두 적으세요.',
          data: `@prefix : <http://example.org/lab#> .

:advises    rdfs:subPropertyOf :supervises .
:supervises rdfs:subPropertyOf :knows .
:supervises rdfs:domain :Faculty ;
            rdfs:range  :Student .
:Faculty    rdfs:subClassOf :Staff .

:Park :advises :Jun .
:Jun  :knows   :Mina .`,
          starter: '',
          explain: '<code>:Park :advises :Jun</code>에서 <code>:supervises</code>, 다시 <code>:knows</code>가 나옵니다. 추론된 <code>:supervises</code> 트리플에 domain·range가 적용되어 박은 교원·직원, 준은 학생이 됩니다. 준–미나의 <code>:knows</code>에는 domain/range가 없으므로 아무 타입도 생기지 않습니다. 모두 5개입니다.',
        },
        {
          lo: 'LO2', type: 'infer-predict', profile: 'rdfs', only: ['rdf:type'],
          q: 'RDFS 추론기가 새로 만드는 <code>rdf:type</code> 트리플을 모두 적으세요.',
          data: `@prefix : <http://example.org/store#> .

:Laptop   rdfs:subClassOf :Computer .
:Computer rdfs:subClassOf :Product .
:soldBy   rdfs:domain :Product ;
          rdfs:range  :Seller .
:price    rdfs:domain :Product .

:X1 a :Laptop ;
    :soldBy :Mart .
:Gift :price 30000 .`,
          starter: '',
          explain: 'X1은 노트북에서 컴퓨터·상품으로 올라가고(상품은 <code>:soldBy</code>의 domain으로도 나옴), 마트는 range로 판매자가 됩니다. 선물은 <code>:price</code>의 domain으로 상품이 됩니다. domain은 아래로 내려가지 않으므로 선물이 노트북이나 컴퓨터가 되지는 않습니다. 모두 4개입니다.',
        },
        {
          lo: 'LO2', type: 'single',
          q: '<code>:Amphibious rdfs:subClassOf :Car , :Boat</code>이고 <code>:Duck1 a :Amphibious</code>입니다. 다른 출처가 <code>:Car rdfs:subClassOf :LandVehicle</code>과 <code>:Boat rdfs:subClassOf :WaterVehicle</code>을 말했습니다. <code>:Duck1</code>에 대해 추론되는 것은?',
          options: [
            '<code>:Car</code>, <code>:Boat</code>, <code>:LandVehicle</code>, <code>:WaterVehicle</code> 네 타입 모두',
            '<code>:Car</code>와 <code>:Boat</code> 중 먼저 선언된 쪽과 그 상위 클래스만',
            '다중 상속이 모호하므로 <code>:Car</code>와 <code>:Boat</code>만, 상위 클래스는 추론하지 않는다',
            '두 계층이 서로 다른 출처에서 왔으므로 같은 출처의 결론만',
          ],
          answer: 0,
          explain: '다중 상속도 타입 전파 규칙을 각각 적용하면 그만이고, 추론된 타입에서 다시 위로 올라갑니다. 출처가 달라도 병합된 트리플은 모두 같은 규칙의 근거가 됩니다.',
        },
        {
          lo: 'LO2', type: 'single',
          q: '병원 모델이 <code>:lodgedIn rdfs:subPropertyOf :billedFor , :assignedTo</code>를 선언했습니다. 데이터에 <code>:Marcus :billedFor :Room101 . :Marcus :assignedTo :Room101 .</code>만 있다면?',
          options: [
            '<code>:Marcus :lodgedIn :Room101</code>은 추론되지 않는다',
            '<code>:Marcus :lodgedIn :Room101</code>이 추론된다',
            '<code>:billedFor</code>와 <code>:assignedTo</code>가 같은 속성이 된다',
            '마커스가 두 방에 있다는 모순이 보고된다',
          ],
          answer: 0,
          explain: '공통 하위 속성 패턴(속성 교집합)은 하위 → 상위 방향만 지원합니다. 청구되고 근무표에 오른다고 해서 입원했다고 결론 낼 수는 없습니다. RDFS는 교집합을 한 방향으로만 흉내 냅니다.',
        },
        {
          lo: 'LO2', type: 'match',
          q: '스키마: <code>:hasPet rdfs:domain :Person ; rdfs:range :Animal</code>, <code>:Dog rdfs:subClassOf :Animal</code>. 데이터: <code>:Ana :hasPet :Bo</code>, <code>:Bo a :Dog</code>, <code>:Cy a :Animal</code>. 각 트리플은 RDFS 추론 후 성립할까요?',
          categories: ['성립 (주장 또는 추론)', '성립하지 않음'],
          items: [
            { t: '<code>:Ana a :Person</code>', a: 0 },
            { t: '<code>:Bo a :Animal</code>', a: 0 },
            { t: '<code>:Cy a :Dog</code>', a: 1 },
            { t: '<code>:Bo a :Person</code>', a: 1 },
            { t: '<code>:Dog rdfs:subClassOf :Animal</code>', a: 0 },
          ],
          explain: '아나는 domain으로 사람, 보는 range(그리고 개 → 동물 타입 전파)로 동물입니다. 동물이라고 개가 되지는 않습니다(전파는 위로만). 보는 목적어이므로 domain 규칙의 대상이 아닙니다. subClassOf 트리플은 주장되어 있습니다.',
        },
        /* ---- LO3 ---- */
        {
          lo: 'LO3', type: 'single',
          q: '팀원이 "<code>:hasEngine rdfs:domain :Vehicle</code>을 선언해 두었으니, 실수로 <code>:Kim :hasEngine :V8</code>처럼 사람에게 엔진을 달면 시스템이 막아 줄 거예요"라고 말합니다. 바른 설명은?',
          options: [
            '막지 않는다. RDFS는 <code>:Kim a :Vehicle</code>을 추론할 뿐이고, 실수는 "탈것인 김"이라는 이상한 타입으로만 드러난다',
            '막는다. domain이 다른 타입의 주어를 거부한다',
            '김이 이미 사람으로 선언되어 있다면 막고, 아니면 추론한다',
            '추론기는 김이 사람이자 탈것이라는 모순을 보고한다',
          ],
          answer: 0,
          explain: 'domain은 제약이 아니라 추론 규칙입니다. RDFS에는 사람과 탈것이 겹칠 수 없다고 말할 수단이 없으므로 모순도 없습니다. 이런 실수를 잡으려면 SHACL 검증이나 OWL의 서로소 선언이 필요합니다(Module 5).',
        },
        {
          lo: 'LO3', type: 'infer-predict', profile: 'rdfs', only: ['rdf:type'],
          q: 'domain/range를 제약으로 읽는 검증기는 이 데이터를 거부할 것입니다. RDFS 추론기가 새로 만드는 <code>rdf:type</code> 트리플을 모두 적으세요.',
          data: `@prefix : <http://example.org/clinic#> .

:treats rdfs:domain :Doctor , :Licensed ;
        rdfs:range  :Patient .
:Doctor rdfs:subClassOf :Staff .

:Robot7 a :Machine ;
        :treats :Ana .
:Ana a :Visitor .`,
          starter: '',
          explain: '로봇7은 두 domain 모두(의사이자 면허 소지자, 그리고 직원)로, 아나는 range로 환자가 됩니다. 오류는 하나도 없습니다. domain이 둘이면 교집합이라는 점, 그리고 기계·방문객이라는 기존 타입과 상관없이 결론이 난다는 점이 핵심입니다. 모두 4개입니다.',
        },
        {
          lo: 'LO3', type: 'single',
          q: '<code>:fuelType rdfs:range :Fuel</code>과 <code>:fuelType rdfs:range :Liquid</code>가 함께 선언되어 있습니다. <code>:Car1 :fuelType :Hydrogen</code>이 있을 때 맞는 것은?',
          options: [
            '<code>:Hydrogen</code>은 <code>:Fuel</code>이면서 <code>:Liquid</code>로 추론된다. 수소 기체가 액체로 분류되는 것이 의도와 다르다면 고칠 것은 모델이다',
            '<code>:Hydrogen</code>은 <code>:Fuel</code>이거나 <code>:Liquid</code>로 추론되고, 어느 쪽인지는 데이터가 더 있어야 안다',
            '수소는 액체가 아니므로 추론기가 트리플을 거부한다',
            '두 range가 충돌하므로 둘 다 무시된다',
          ],
          answer: 0,
          explain: 'range 선언마다 규칙이 따로 적용되어 교집합이 됩니다. RDFS는 거부하거나 무시하지 않습니다. 결론이 이상하면 데이터가 아니라 스키마 선언을 다시 봐야 합니다.',
        },
        {
          lo: 'LO3', type: 'single',
          q: '도서관 모델의 <code>lib:dueDate</code>(domain <code>lib:Loan</code>)와 프로젝트 관리 모델의 <code>pm:dueDate</code>(domain <code>pm:Task</code>)를 서로 <code>rdfs:subPropertyOf</code>로 묶었습니다. 결과로 맞는 것은?',
          options: [
            '모든 대출이 작업으로, 모든 작업이 대출로 추론된다. 공통 화면이 목적이었다면 domain 없는 공통 상위 속성을 썼어야 한다',
            'domain은 제약이므로 두 속성이 서로의 domain을 위반해 병합이 거부된다',
            '두 속성의 domain은 각자 자기 모델 안에서만 적용된다',
            '두 domain의 합집합이 되어, 마감일이 있는 것은 대출이거나 작업이다',
          ],
          answer: 0,
          explain: '하위 속성으로 술어가 바뀐 트리플에 다른 쪽 domain이 적용되어 타입이 서로 번집니다(QEII가 사람이 된 예). domain은 제약이 아니므로 거부되지 않고, 모델의 경계도 없으며, 여러 domain은 교집합입니다.',
        },
        {
          lo: 'LO3', type: 'multi',
          q: 'RDFS의 domain/range가 "제약이 아니라 추론 규칙"이라는 말과 <strong>맞는 것을 모두</strong> 고르세요.',
          options: [
            'RDFS 스키마는 어떤 입력도 무효라고 선언하지 않는다',
            'RDFS에는 어떤 대상이 어떤 클래스의 원소가 아니라고 말할 방법이 없어서 모순이 생기지 않는다',
            '타입이 적혀 있지 않은 데이터에서 쓰임새로 타입을 발견하는 데 쓸 수 있다',
            'domain을 선언하면 그 클래스가 아닌 대상에는 그 속성을 쓸 수 없다',
            '데이터가 기대한 모양인지 검사하려면 SHACL 같은 별도의 검증 수단이 필요하다',
          ],
          answer: [0, 1, 2, 4],
          explain: 'RDFS는 거부하지 않고 결론 내며, 부정을 말할 수 없으니 모순도 없습니다. 그래서 domain/range는 지식 발견 도구입니다. 속성은 어디에든 쓸 수 있고, 검사는 SHACL(또는 OWL의 모순 탐지)의 몫입니다.',
        },
        /* ---- LO4 ---- */
        {
          lo: 'LO4', type: 'infer-tests', profile: 'rdfsplus',
          q: '두 출처의 "지도 관계"를 통합합니다. 출처 A는 교수→학생으로 <code>:advises</code>, 출처 B는 학생→교수로 <code>:advisedBy</code>를 씁니다. 출처 C는 학생→교수로 <code>:hasMentor</code>를 쓰는데, 멘토는 지도 교수보다 넓은 개념입니다. 모든 지도 관계가 <code>?student :hasMentor ?prof</code>로도 나오고, 지도 관계가 양쪽 방향(<code>:advises</code>, <code>:advisedBy</code>)으로 모두 보이게 하는 스키마를 쓰세요.',
          data: `@prefix : <http://example.org/uni#> .

:ProfLee :advises :Jin .
:Mia :advisedBy :ProfKang .
:Leo :hasMentor :DrPark .`,
          starter: '@prefix : <http://example.org/uni#> .\n\n',
          solution: '@prefix : <http://example.org/uni#> .\n\n:advises owl:inverseOf :advisedBy .\n:advisedBy rdfs:subPropertyOf :hasMentor .',
          tests: [
            { name: 'A의 지도 관계가 멘토로', query: 'ASK { :Jin :hasMentor :ProfLee }', expect: true },
            { name: 'B의 지도 관계가 멘토로', query: 'ASK { :Mia :hasMentor :ProfKang }', expect: true },
            { name: '양방향: advisedBy', query: 'ASK { :Jin :advisedBy :ProfLee }', expect: true },
            { name: '양방향: advises', query: 'ASK { :ProfKang :advises :Mia }', expect: true },
            { name: '멘토가 곧 지도 교수는 아니다', query: 'ASK { :Leo :advisedBy :DrPark }', expect: false },
          ],
          explain: '역관계로 두 방향을 잇고, 방향이 같은 쪽(<code>:advisedBy</code>)을 넓은 개념 <code>:hasMentor</code>의 하위 속성으로 둡니다. <code>:hasMentor</code>를 <code>:advisedBy</code>의 하위 속성으로 거꾸로 두면 모든 멘토가 지도 교수가 되어 마지막 테스트에 걸립니다.',
        },
        {
          lo: 'LO4', type: 'infer-tests', profile: 'rdfsplus',
          q: '두 병원의 환자 기록을 합칩니다. 병원 A는 <code>a:nationalId</code>, 병원 B는 <code>b:residentNo</code>로 같은 주민 번호를 적습니다. <code>owl:sameAs</code>를 직접 쓰지 말고, 번호가 같은 환자가 같은 사람으로 추론되어 A의 알레르기 정보와 B의 처방 기록을 한 질의로 볼 수 있게 하세요.',
          data: `@prefix a: <http://example.org/hospA#> .
@prefix b: <http://example.org/hospB#> .

a:p1 a:nationalId "900101-1234567" ; a:allergy "penicillin" .
b:r9 b:residentNo "900101-1234567" ; b:prescribed "amoxicillin" .
b:r5 b:residentNo "851212-2345678" ; b:prescribed "ibuprofen" .`,
          starter: '@prefix a: <http://example.org/hospA#> .\n@prefix b: <http://example.org/hospB#> .\n\n',
          solution: '@prefix a: <http://example.org/hospA#> .\n@prefix b: <http://example.org/hospB#> .\n\na:nationalId a owl:InverseFunctionalProperty .\nb:residentNo owl:equivalentProperty a:nationalId .',
          forbid: [{ re: 'owl:sameAs', msg: '<code>owl:sameAs</code>를 직접 쓰지 말고, 데이터에서 계산되게 하세요.' }],
          tests: [
            { name: '알레르기와 처방을 한 질의로', query: 'SELECT DISTINCT ?allergy ?drug WHERE { ?p a:allergy ?allergy ; b:prescribed ?drug }', expect: [['"penicillin"', '"amoxicillin"']] },
            { name: '번호가 다른 환자는 합치지 않는다', query: 'ASK { b:r5 owl:sameAs ?x . FILTER (?x != b:r5) }', expect: false },
            { name: '새 환자에도 적용된다', data: '@prefix a: <http://example.org/hospA#> .\n@prefix b: <http://example.org/hospB#> .\na:q a:nationalId "1" .\nb:s b:residentNo "1" .', query: 'ASK { a:q owl:sameAs b:s }', expect: true },
          ],
          explain: '주민 번호는 값이 사람을 정하는 역함수형 속성이고, 두 병원의 속성이 같다는 것은 동등 속성으로 말합니다. 그러면 sameAs가 계산되고 바꿔 쓰기로 정보가 모입니다. 데이터베이스라면 키 중복 오류였을 상황에서, RDFS-Plus는 같음을 추론합니다.',
        },
        {
          lo: 'LO4', type: 'single',
          q: '조직도에서 <code>:reportsTo</code>(바로 위 상사)를 기록합니다. "직속 상사"와 "몇 단계든 위의 상사"를 모두 질의할 수 있게 하는 가장 좋은 모델은?',
          options: [
            '<code>:reportsTo rdfs:subPropertyOf :hasSuperior . :hasSuperior a owl:TransitiveProperty .</code>',
            '<code>:reportsTo a owl:TransitiveProperty .</code>',
            '<code>:reportsTo a owl:SymmetricProperty .</code>',
            '<code>:hasSuperior rdfs:subPropertyOf :reportsTo . :reportsTo a owl:TransitiveProperty .</code>',
          ],
          answer: 0,
          explain: '전이적이지 않은 속성을 전이적인 상위 속성 아래에 두는 부모–조상 패턴입니다. <code>:reportsTo</code> 자체를 전이적으로 만들면 직속 상사 정보를 잃고, 대칭은 틀린 성질이며, 넷째는 방향이 거꾸로입니다.',
        },
        {
          lo: 'LO4', type: 'match',
          q: '각 통합 문제에 가장 알맞은 RDFS-Plus 구문을 고르세요.',
          categories: ['owl:inverseOf', 'owl:SymmetricProperty', 'owl:TransitiveProperty', 'owl:InverseFunctionalProperty', 'owl:FunctionalProperty'],
          items: [
            { t: '한 출처는 <code>:employs</code>(회사→사람), 다른 출처는 <code>:worksAt</code>(사람→회사)를 쓴다', a: 0 },
            { t: '<code>:adjacentTo</code>(국경을 맞댄 나라)를 한 방향으로만 적은 데이터에서 반대 방향도 얻고 싶다', a: 1 },
            { t: '도시 → 도 → 나라로 이어지는 <code>:locatedIn</code>을 몇 단계든 묻고 싶다', a: 2 },
            { t: '두 출처의 도서에 같은 ISBN이 있으면 같은 책으로 보고 싶다', a: 3 },
            { t: '한 사람의 생물학적 아버지가 두 URI로 적혀 있으면 같은 사람으로 보고 싶다', a: 4 },
          ],
          explain: '방향이 반대인 두 속성은 역관계, 한 속성이 양방향이면 대칭, 연쇄는 전이, 값이 주인을 정하면(ISBN) 역함수형, 대상마다 값이 하나면(아버지) 함수형입니다.',
        },
        {
          lo: 'LO4', type: 'single',
          q: '두 시소러스의 "자동차" 개념을 잇습니다. 검색 시스템에서 서로 대신 써도 되지만, 각 개념은 원래 기관의 개념 체계에 남아야 합니다. 알맞은 선택은?',
          options: [
            '<code>skos:exactMatch</code>: 검색에서의 상호 대체만 약속하고 개념 체계를 섞지 않는다',
            '<code>owl:sameAs</code>: 가장 강하게 같다고 말하는 것이 검색에 유리하다',
            '<code>owl:equivalentClass</code>: 개념은 클래스이므로 동등 클래스로 잇는다',
            '<code>skos:broader</code>: 어느 쪽이 더 넓은지 정해 계층으로 잇는다',
          ],
          answer: 0,
          explain: 'sameAs는 모든 진술을 공유시켜 <code>skos:inScheme</code>까지 섞습니다. SKOS 개념은 클래스가 아니고, broader는 같음이 아니라 계층입니다. 어휘 사이의 같음은 약한 매핑 속성 <code>skos:exactMatch</code>(그리고 그 상위의 <code>closeMatch</code>)로 표현합니다.',
        },
        {
          lo: 'LO4', type: 'single',
          q: '고객 데이터 통합에서 <code>:fullName</code>을 <code>owl:InverseFunctionalProperty</code>로 선언했습니다. 무엇이 문제일까요?',
          options: [
            '동명이인이 같은 사람으로 추론되어, sameAs 바꿔 쓰기로 서로 다른 고객의 주소·주문이 뒤섞인다',
            '이름은 리터럴이므로 역함수형 속성이 될 수 없다',
            '한 사람이 이름을 둘 가지면 추론기가 오류를 낸다',
            '아무 문제 없다. 이름은 사람을 식별하는 가장 흔한 수단이다',
          ],
          answer: 0,
          explain: '역함수형 속성은 값을 공유한 주어를 같다고 결론 냅니다. 이름은 공유되는 경우가 흔하므로 식별자로 부적절합니다. 값이 리터럴인 것은 문제가 아니고(이메일, 번호도 리터럴), 한 사람이 값을 여럿 갖는 것은 함수형 속성과 관련된 문제입니다.',
        },
      ],
    },
  };
})();
