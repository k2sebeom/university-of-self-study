/* Module 3 — datasets, formative checks, practical tasks, final evaluation */
(function () {
  /* ---------------------------------------------------------------- */
  /* Movie facts: one source of truth for the RDF and the LPG dataset  */
  /* ---------------------------------------------------------------- */
  // [id, name, kind, born, died, encyclopedia id]
  const PEOPLE = [
    ['JamesDean', 'James Dean', 'Actor', '1931-02-08', '1955-09-30', 'James_Dean'],
    ['ElizabethTaylor', 'Elizabeth Taylor', 'Actor', '1932-02-27', '2011-03-23', 'Elizabeth_Taylor'],
    ['RockHudson', 'Rock Hudson', 'Actor', '1925-11-17', '1985-10-02', 'Rock_Hudson'],
    ['CarrollBaker', 'Carroll Baker', 'Actor', '1931-05-28', null, null],
    ['SalMineo', 'Sal Mineo', 'Actor', '1939-01-10', '1976-02-12', 'Sal_Mineo'],
    ['DennisHopper', 'Dennis Hopper', 'Actor', '1936-05-17', '2010-05-29', null],
    ['JulieHarris', 'Julie Harris', 'Actor', '1925-12-02', '2013-08-24', null],
    ['RaymondMassey', 'Raymond Massey', 'Actor', '1896-08-30', '1983-07-29', null],
    ['NatalieWood', 'Natalie Wood', 'Actor', '1938-07-20', '1981-11-29', 'Natalie_Wood'],
    ['JohnWayne', 'John Wayne', 'Actor', '1907-05-26', '1979-06-11', 'John_Wayne'],
    ['GeorgeStevens', 'George Stevens', 'Director', null, null, null],
    ['EliaKazan', 'Elia Kazan', 'Director', null, null, null],
    ['NicholasRay', 'Nicholas Ray', 'Director', null, null, null],
    ['JohnFord', 'John Ford', 'Director', null, null, null],
  ];
  // [id, title, year, director, cast]
  const MOVIES = [
    ['Giant', 'Giant', 1956, 'GeorgeStevens', ['JamesDean', 'ElizabethTaylor', 'RockHudson', 'CarrollBaker', 'SalMineo', 'DennisHopper']],
    ['EastOfEden', 'East of Eden', 1955, 'EliaKazan', ['JamesDean', 'JulieHarris', 'RaymondMassey']],
    ['RebelWithoutACause', 'Rebel Without a Cause', 1955, 'NicholasRay', ['JamesDean', 'NatalieWood', 'SalMineo', 'DennisHopper']],
    ['TheSearchers', 'The Searchers', 1956, 'JohnFord', ['JohnWayne', 'NatalieWood']],
    ['CheyenneAutumn', 'Cheyenne Autumn', 1964, 'JohnFord', ['CarrollBaker']],
    ['TheHurricane', 'The Hurricane', 1937, 'JohnFord', ['RaymondMassey']],
  ];
  const POS = {
    JamesDean: [250, 260], Giant: [470, 120], EastOfEden: [470, 260], RebelWithoutACause: [470, 400],
    GeorgeStevens: [250, 40], EliaKazan: [70, 260], NicholasRay: [250, 480],
    ElizabethTaylor: [330, 150], RockHudson: [470, 10], CarrollBaker: [680, 60], SalMineo: [650, 300], DennisHopper: [640, 200],
    JulieHarris: [330, 330], RaymondMassey: [700, 400], NatalieWood: [560, 500],
    TheSearchers: [800, 500], CheyenneAutumn: [880, 60], TheHurricane: [880, 330], JohnFord: [1000, 200], JohnWayne: [980, 480],
  };

  const movieTurtle = (() => {
    const L = ['@prefix : <http://example.org/movies#> .', '@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .',
      '@prefix xsd: <http://www.w3.org/2001/XMLSchema#> .', '@prefix skos: <http://www.w3.org/2004/02/skos/core#> .',
      '@prefix enc: <http://example.org/encyclopedia/> .', ''];
    for (const [id, title, year, dir] of MOVIES) {
      L.push(`:${id} a :Movie ;\n    rdfs:label "${title}" ;\n    :year ${year} ;\n    :directedBy :${dir} .`);
    }
    L.push('');
    for (const [id, name, kind, born, died, enc] of PEOPLE) {
      const parts = [`:${id} a :${kind}`, `rdfs:label "${name}"`];
      if (born) parts.push(`:bornOn "${born}"^^xsd:date`);
      if (died) parts.push(`:diedOn "${died}"^^xsd:date`);
      const films = MOVIES.filter((m) => m[4].includes(id)).map((m) => ':' + m[0]);
      if (films.length) parts.push(`:playedIn ${films.join(', ')}`);
      if (enc) parts.push(`skos:exactMatch enc:${enc}`);
      L.push(parts.join(' ;\n    ') + ' .');
    }
    return L.join('\n');
  })();

  const movieCypher = (() => {
    const L = [];
    for (const [id, name, kind, born, died] of PEOPLE) {
      const props = [`name:'${name}'`];
      if (born) props.push(`born:'${born}'`);
      if (died) props.push(`died:'${died}'`);
      L.push(`(${id}:${kind} {${props.join(', ')}})`);
    }
    for (const [id, title, year, dir, cast] of MOVIES) {
      L.push(`(${id}:Movie {title:'${title}', year:${year}})`, `(${id})-[:DIRECTED_BY]->(${dir})`);
      for (const a of cast) L.push(`(${a})-[:PLAYED_IN]->(${id})`);
    }
    return 'CREATE ' + L.join(',\n  ');
  })();

  const ENCYCLOPEDIA = `@prefix enc: <http://example.org/encyclopedia/> .
@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .

enc:James_Dean a enc:Person ; rdfs:label "James Dean" ; enc:birthName "James Byron Dean" .
enc:Elizabeth_Taylor a enc:Person ; rdfs:label "Elizabeth Taylor" ; enc:birthName "Elizabeth Rosemond Taylor" .
enc:Rock_Hudson a enc:Person ; rdfs:label "Rock Hudson" ; enc:birthName "Roy Harold Scherer Jr." .
enc:Sal_Mineo a enc:Person ; rdfs:label "Sal Mineo" ; enc:birthName "Salvatore Mineo Jr." .
enc:Natalie_Wood a enc:Person ; rdfs:label "Natalie Wood" ; enc:birthName "Natalia Nikolaevna Zakharenko" .
enc:John_Wayne a enc:Person ; rdfs:label "John Wayne" ; enc:birthName "Marion Robert Morrison" .

enc:Giant_film a enc:Film ; rdfs:label "Giant" ; enc:basedOn enc:Giant_novel .
enc:Giant_novel a enc:Novel ; rdfs:label "Giant" ; enc:author "Edna Ferber" .
enc:EastOfEden_film a enc:Film ; rdfs:label "East of Eden" ; enc:basedOn enc:EastOfEden_novel .
enc:EastOfEden_novel a enc:Novel ; rdfs:label "East of Eden" ; enc:author "John Steinbeck" .
enc:Rebel_film a enc:Film ; rdfs:label "Rebel Without a Cause" .`;

  const FAMILY = `@prefix : <http://example.org/family#> .

:Caroline :hasFather :John .
:John     :hasFather :Joe .
:Eunice   :hasFather :Joe .
:Maria    :hasMother :Eunice ;
          :hasFather :Sargent .
:Joe      :hasSon    :Robert , :Ted .
:Ted      :hasSon    :Patrick ;
          :hasBrother :John ;
          :hasSister :Eunice .

:Joe a :Man . :John a :Man . :Ted a :Man . :Robert a :Man . :Patrick a :Man . :Sargent a :Man .
:Eunice a :Woman . :Maria a :Woman . :Caroline a :Woman .`;

  const PLACES = `@prefix geo: <http://example.org/geo#> .

geo:Stratford     geo:isIn   geo:Warwickshire .
geo:Warwickshire  geo:isIn   geo:England .
geo:London        geo:isIn   geo:England .
geo:Edinburgh     geo:isIn   geo:Scotland .
geo:England       geo:partOf geo:UK .
geo:Scotland      geo:partOf geo:UK .
geo:Wales         geo:partOf geo:UK .
geo:NorthernIreland geo:partOf geo:UK .`;

  const FAMPOS = {
    ':Joe': [300, 40], ':John': [150, 150], ':Eunice': [330, 160], ':Robert': [470, 150], ':Ted': [600, 130],
    ':Caroline': [80, 280], ':Maria': [300, 290], ':Sargent': [480, 290], ':Patrick': [640, 280],
  };

  window.MODULE_DATA = {
    /* datasets for assets/sparql.js */
    rdf: {
      movies: {
        turtle: movieTurtle, w: 800, h: 500, hideLiterals: true, hideTypes: true, hidePredicates: ['skos:exactMatch'], typeOrder: [':Actor', ':Movie', ':Director'],
        pos: Object.fromEntries(Object.entries(POS).map(([k, [x, y]]) => [':' + k, [Math.round(x * 0.78), Math.round(y * 0.9)]])),
        services: { 'http://example.org/encyclopedia/sparql': 'encyclopedia' },
      },
      encyclopedia: { turtle: ENCYCLOPEDIA, hideLiterals: true },
      family: { turtle: FAMILY, pos: FAMPOS, w: 700, h: 320, hideTypes: true, typeOrder: [':Man', ':Woman'] },
      familyPlaces: {
        turtle: FAMILY + '\n\n' + PLACES, w: 760, h: 520, hideTypes: true, typeOrder: [':Man', ':Woman'],
        pos: Object.assign({}, FAMPOS, {
          'geo:UK': [380, 360], 'geo:England': [230, 420], 'geo:Scotland': [380, 480], 'geo:Wales': [520, 450], 'geo:NorthernIreland': [600, 380],
          'geo:Warwickshire': [90, 380], 'geo:Stratford': [60, 480], 'geo:London': [220, 510], 'geo:Edinburgh': [500, 520],
        }),
      },
      customers: {
        turtle: `@prefix : <http://example.org/biz#> .

:ACME  :totalBusiness 5253.00 .
:PRIME :totalBusiness 12453.00 .
:ABC   :totalBusiness 1545.00 .`,
      },
      linked: {
        turtle: `@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .
@prefix foaf: <http://xmlns.com/foaf/0.1/> .
@prefix skos: <http://www.w3.org/2004/02/skos/core#> .
@prefix mdb: <http://example.org/mdb#> .
@prefix film: <http://example.org/film/> .
@prefix actor: <http://example.org/actor/> .
@prefix director: <http://example.org/director/> .
@prefix id: <http://example.org/id/> .

film:f1 a mdb:Film ; rdfs:label "Unforgiven" ;
    mdb:actor actor:a101 , actor:a102 ; mdb:director director:d7 .
film:f2 a mdb:Film ; rdfs:label "Reds" ;
    mdb:actor actor:a103 , actor:a104 ; mdb:director director:d9 .

actor:a101 a mdb:Actor ; mdb:actorName "Clint Eastwood" ; foaf:page id:p55 .
actor:a102 a mdb:Actor ; mdb:actorName "Gene Hackman" ; foaf:page id:p56 .
actor:a103 a mdb:Actor ; mdb:actorName "Warren Beatty" ; foaf:page id:p57 .
actor:a104 a mdb:Actor ; mdb:actorName "Diane Keaton" ; foaf:page id:p58 .
director:d7 a mdb:Director ; mdb:directorName "Clint Eastwood" ; foaf:page id:p55 .
director:d9 a mdb:Director ; mdb:directorName "Warren Beatty" ; foaf:page id:p57 .`,
        w: 760, h: 360, hideLiterals: true,
      },
      provenance: {
        turtle: `@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#> .
@prefix lit: <http://example.org/lit#> .
@prefix src: <http://example.org/sources#> .
@prefix q: <http://example.org/statements#> .

q:s1 a rdf:Statement ; rdf:subject lit:Shakespeare ; rdf:predicate lit:wrote ; rdf:object lit:Hamlet .
q:s2 a rdf:Statement ; rdf:subject lit:Shakespeare ; rdf:predicate lit:wrote ; rdf:object lit:Macbeth .
q:s3 a rdf:Statement ; rdf:subject lit:Marlowe ; rdf:predicate lit:wrote ; rdf:object lit:Hamlet .

src:EncyclopediaA src:says q:s1 , q:s2 ; src:trust 0.9 .
src:BlogB         src:says q:s3 ; src:trust 0.2 .

lit:Shakespeare lit:wrote lit:KingLear .`,
        w: 760, h: 380, hideTypes: true,
        pos: { 'q:s1': [300, 120], 'q:s2': [300, 260], 'q:s3': [520, 200], 'src:EncyclopediaA': [80, 190], 'src:BlogB': [720, 200],
          'lit:Shakespeare': [180, 360], 'lit:Hamlet': [440, 360], 'lit:Macbeth': [300, 420], 'lit:Marlowe': [640, 360], 'lit:KingLear': [60, 420] },
      },
    },

    /* datasets for assets/cypher.js */
    datasets: {
      moviesLPG: { script: movieCypher, w: 1000, h: 520, pos: POS, labelOrder: ['Actor', 'Movie', 'Director'] },
    },

    checks: {
      /* ---------------- Lesson 1 ---------------- */
      'c1-parts': {
        type: 'match',
        q: '트리플 <code>mfg:Product1 mfg:Product_ModelNo "ZX-3"</code>을 원래의 표와 대응시켜 보세요. 각 부분은 표의 무엇에서 왔을까요?',
        categories: ['행', '열', '셀의 값'],
        items: [
          { t: '<code>mfg:Product1</code> (주어)', a: 0 },
          { t: '<code>mfg:Product_ModelNo</code> (술어)', a: 1 },
          { t: '<code>"ZX-3"</code> (목적어)', a: 2 },
          { t: '<code>mfg:Product1 rdf:type mfg:Product</code>의 <code>mfg:Product</code>', a: 0 },
        ],
        explain: '주어는 행의 전역 식별자, 술어는 열의 전역 식별자, 목적어는 셀의 값입니다. <code>rdf:type</code> 트리플은 셀이 아니라 "이 행은 Product 표의 행이다"라는 해석에서 나오므로 행마다 하나씩 생깁니다. 그래서 행에 속합니다(목적어 <code>mfg:Product</code>는 표 이름에서 온 클래스입니다).',
      },
      'c1-count': {
        type: 'single',
        q: '행 4개, 열 5개(기본 키 열 포함)인 <code>Employee</code> 표를 레슨의 규칙대로 RDF로 옮기면 트리플은 모두 몇 개일까요?',
        options: [
          '20개',
          '9개',
          '24개',
          '25개',
        ],
        answer: 2,
        fb: [
          '셀마다 트리플 하나라서 4 × 5 = 20개까지는 맞습니다. 그런데 표 이름을 타입으로 살리는 트리플이 행마다 하나씩 더 있습니다.',
          '행과 열의 개수를 더한 값입니다. 트리플은 셀 하나마다 생기므로 곱해야 합니다.',
          null,
          '열 5개에 타입 트리플 1개를 더해 행마다 6개로 셈한 것 같습니다. 그러면 4 × 6 = 24입니다. 25는 어떤 규칙에서도 나오지 않습니다.',
        ],
        explain: '셀 트리플 4 × 5 = 20개, 그리고 행마다 <code>rdf:type ex:Employee</code> 1개씩 4개, 합계 24개입니다. 행 <em>n</em>개, 열 <em>c</em>개면 <em>n</em>(<em>c</em> + 1)개입니다.',
      },
      'c1-literal': {
        type: 'single',
        q: '다음 중 RDF 트리플로 <strong>쓸 수 없는</strong> 것은 무엇일까요?',
        options: [
          '<code>"Hamlet"  lit:writtenBy  lit:Shakespeare</code>',
          '<code>lit:Hamlet  lit:title  "Hamlet"</code>',
          '<code>lit:Playwright  rdf:type  bus:Profession</code>',
          '<code>lit:wrote  rdf:type  rdf:Property</code>',
        ],
        answer: 0,
        fb: [
          null,
          '주어와 술어가 자원이고 목적어가 리터럴입니다. 리터럴은 목적어 자리에 올 수 있습니다.',
          '타입에도 타입이 있을 수 있습니다. 클래스 <code>lit:Playwright</code>도 자원이므로 주어가 될 수 있습니다.',
          '속성도 자원이라서 주어가 될 수 있습니다. 바로 이 트리플이 "lit:wrote는 속성이다"라고 말하는 표준 방법입니다.',
        ],
        explain: '리터럴은 주어가 될 수 없습니다. 리터럴에서 나가는 화살표가 없다는 뜻입니다. 희곡에 대해 말하려면 <code>lit:Hamlet</code> 같은 자원을 주어로 두고, 제목 문자열은 그 자원의 목적어로 답니다.',
      },

      /* ---------------- Lesson 2 ---------------- */
      'c2-same': {
        type: 'match',
        q: '문서 A는 <code>@prefix lit: &lt;http://example.org/lit#&gt;</code>, 문서 B는 <code>@prefix s: &lt;http://example.org/lit#&gt;</code>, 문서 C는 <code>@prefix lit: &lt;http://other.example/lit#&gt;</code>를 선언했습니다. 병합하면 각 쌍은 한 노드가 될까요?',
        categories: ['같은 노드', '다른 노드'],
        items: [
          { t: 'A의 <code>lit:Shakespeare</code>와 B의 <code>s:Shakespeare</code>', a: 0 },
          { t: 'A의 <code>lit:Shakespeare</code>와 C의 <code>lit:Shakespeare</code>', a: 1 },
          { t: 'A의 <code>lit:Shakespeare</code>와 <code>&lt;http://example.org/lit#Shakespeare&gt;</code>', a: 0 },
          { t: 'A의 <code>lit:Shakespeare</code>와 A의 <code>lit:shakespeare</code>', a: 1 },
        ],
        explain: '접두사는 문서 안의 약칭일 뿐이고, 판단 기준은 풀어 쓴 전체 URI입니다. A와 B는 접두사 글자가 달라도 같은 URI로 풀립니다. A와 C는 접두사 글자가 같아도 다른 URI입니다. URI는 대소문자를 구별하므로 <code>Shakespeare</code>와 <code>shakespeare</code>는 다른 이름입니다.',
      },
      'c2-expand': {
        type: 'single',
        q: '<code>@prefix geo: &lt;http://example.org/geo#&gt; .</code>가 선언된 문서에서 <code>geo:NorthernIreland</code>의 전체 IRI는 무엇일까요?',
        options: [
          '<code>http://example.org/geo/NorthernIreland</code>',
          '<code>geo:http://example.org/NorthernIreland</code>',
          '<code>http://example.org/geo#Northern Ireland</code>',
          '<code>http://example.org/geo#NorthernIreland</code>',
        ],
        answer: 3,
        fb: [
          '접두사는 선언된 문자열을 <em>그대로</em> 이어 붙입니다. 선언에 있는 <code>#</code>를 <code>/</code>로 바꾸지 않습니다.',
          '접두사 이름을 풀면 접두사 부분이 URI로 바뀝니다. 접두사가 결과에 남지 않습니다.',
          '이름 안의 공백은 원래 없습니다. 여러 단어는 CamelCase로 붙여 쓰고, URI에는 공백을 넣지 않습니다.',
          null,
        ],
        explain: '접두사 이름 = 접두사에 연결된 URI 문자열 + 콜론 뒤 지역 이름. 그대로 이어 붙이므로 네임스페이스 URI가 <code>#</code>나 <code>/</code>로 끝나도록 선언합니다.',
      },
      'c2-url': {
        type: 'single',
        q: '어떤 팀이 자원 이름으로 <code>http://data.example.com/product/42</code>를 쓰는데, 그 주소로 접속하면 아무것도 나오지 않습니다. 맞는 말은?',
        options: [
          '역참조되지 않는 URI는 RDF에서 쓸 수 없으므로 고쳐야 한다.',
          '그래도 전역 식별자(URI)로서 병합과 질의에 문제없이 쓸 수 있다. 다만 역참조할 수 있으면 웹 통합에 더 유리하다.',
          '접속이 안 되므로 이 자원은 블랭크 노드로 취급된다.',
          'URL이 아니므로 다른 데이터와 병합할 때 같은 URI끼리도 합쳐지지 않는다.',
        ],
        answer: 1,
        fb: [
          'RDF는 URI가 역참조되기를 요구하지 않습니다. 모델링 관점에서는 이름 짓기가 핵심입니다.',
          null,
          '블랭크 노드는 URI가 <em>없는</em> 자원입니다. 이 자원에는 URI가 있습니다.',
          '병합은 URI 문자열이 같은지만 봅니다. 역참조 가능 여부와 상관없습니다.',
        ],
        explain: 'URI는 이름 짓기가 목적이고, URL은 그중 역참조할 수 있는 것입니다. 모델링과 병합에는 차이가 없지만, 역참조되어 설명을 돌려주면 다른 사람이 그 이름을 이해하고 재사용하기 쉬워집니다.',
      },

      /* ---------------- Lesson 3 ---------------- */
      'c3-count': {
        type: 'single',
        q: '다음 Turtle은 트리플 몇 개를 나타낼까요?<pre><code>lit:Hamlet a lit:Play ;\n    lit:title "Hamlet"@en , "햄릿"@ko ;\n    lit:setIn geo:Denmark .\nlit:Macbeth a lit:Play .</code></pre>',
        options: [
          '4개',
          '3개',
          '5개',
          '6개',
        ],
        answer: 2,
        fb: [
          '<code>,</code>로 이은 목적어 두 개는 트리플 두 개입니다. 제목이 두 언어라서 <code>lit:title</code> 트리플이 둘입니다.',
          '<code>;</code>와 <code>,</code>로 줄여 썼을 뿐, 술어–목적어 쌍마다 트리플이 하나씩입니다.',
          null,
          '<code>lit:Hamlet</code>이 세 번 나온다고 따로 세지 마세요. <code>;</code>로 이어진 부분은 주어를 공유할 뿐 트리플을 더 만들지 않습니다.',
        ],
        explain: '햄릿에 대해 <code>a</code> 1 + <code>lit:title</code> 2(<code>,</code>) + <code>lit:setIn</code> 1 = 4개, 맥베스 1개, 합계 5개입니다. 언어 태그가 다른 두 리터럴은 서로 다른 값입니다.',
      },
      't3-compact': {
        type: 'turtle',
        q: '아래 Turtle은 트리플을 한 줄에 하나씩 적었습니다. <strong>같은 트리플</strong>을 유지하면서 <code>;</code>, <code>,</code>, <code>a</code>를 써서 간결하게 다시 써 보세요. <code>rdf:type</code>이라는 글자는 남기지 마세요.',
        starter: `@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#> .
@prefix lit: <http://example.org/lit#> .
@prefix b:   <http://example.org/bio#> .
@prefix geo: <http://example.org/geo#> .

lit:Shakespeare rdf:type lit:Playwright .
lit:Shakespeare b:hasChild b:Susanna .
lit:Shakespeare b:hasChild b:Judith .
lit:Shakespeare b:hasChild b:Hamnet .
lit:Shakespeare b:livedIn geo:Stratford .
lit:Hamlet rdf:type lit:Play .
lit:Hamlet lit:setIn geo:Denmark .`,
        solution: `@prefix lit: <http://example.org/lit#> .
@prefix b:   <http://example.org/bio#> .
@prefix geo: <http://example.org/geo#> .

lit:Shakespeare a lit:Playwright ;
    b:hasChild b:Susanna , b:Judith , b:Hamnet ;
    b:livedIn geo:Stratford .

lit:Hamlet a lit:Play ;
    lit:setIn geo:Denmark .`,
        require: [
          { re: '^(?![\\s\\S]*rdf:type)', msg: '<code>rdf:type</code> 대신 약칭 <code>a</code>를 쓰세요.' },
          { re: ';', msg: '같은 주어의 트리플은 <code>;</code>로 이어 쓰세요.' },
          { re: ',', msg: '같은 주어·술어의 목적어 여러 개는 <code>,</code>로 이어 쓰세요.' },
        ],
        hint: '<code>lit:Shakespeare</code>로 시작하는 문장 하나, <code>lit:Hamlet</code>으로 시작하는 문장 하나면 됩니다. 문장마다 마지막에만 <code>.</code>을 찍습니다.',
        explain: '트리플은 일곱 개 그대로이고 글만 짧아졌습니다. <code>;</code>는 주어를, <code>,</code>는 주어와 술어를 공유합니다. <code>rdf:type</code>을 쓰지 않으면 <code>rdf:</code> 접두사 선언도 필요 없습니다.',
      },
      't3-products': {
        type: 'sparql-tests', mode: 'data',
        q: '아래 표의 두 행을 레슨의 변환 규칙대로 Turtle로 적어 보세요. (이번에는 ID 열은 생략하고 세 열만 옮깁니다.)<table><tr><th>ID</th><th>ModelNo</th><th>Division</th><th>Available</th></tr><tr><td>1</td><td>ZX-3</td><td>Manufacturing support</td><td>23</td></tr><tr><td>2</td><td>ZX-3P</td><td>Manufacturing support</td><td>4</td></tr></table>행은 <code>mfg:Product1</code>, <code>mfg:Product2</code>, 속성은 <code>mfg:Product_ModelNo</code>, <code>mfg:Product_Division</code>, <code>mfg:Product_Available</code>, 타입은 <code>mfg:Product</code>로 합니다. 재고(Available)는 숫자로 쓰세요.',
        starter: `@prefix mfg: <http://example.org/mfg#> .

mfg:Product1 a mfg:Product ;
    mfg:Product_ModelNo "ZX-3" .
`,
        solution: `@prefix mfg: <http://example.org/mfg#> .

mfg:Product1 a mfg:Product ;
    mfg:Product_ModelNo "ZX-3" ;
    mfg:Product_Division "Manufacturing support" ;
    mfg:Product_Available 23 .

mfg:Product2 a mfg:Product ;
    mfg:Product_ModelNo "ZX-3P" ;
    mfg:Product_Division "Manufacturing support" ;
    mfg:Product_Available 4 .`,
        tests: [
          { name: '두 행 모두 mfg:Product 타입이다', query: 'SELECT ?p WHERE { ?p a mfg:Product }', expect: [['mfg:Product1'], ['mfg:Product2']] },
          { name: '모델 번호가 문자열로 들어 있다', query: 'SELECT ?p ?m WHERE { ?p mfg:Product_ModelNo ?m }', expect: [['mfg:Product1', '"ZX-3"'], ['mfg:Product2', '"ZX-3P"']] },
          { name: '두 행이 같은 부서 값을 공유한다', query: 'SELECT ?p WHERE { ?p mfg:Product_Division "Manufacturing support" }', expect: [['mfg:Product1'], ['mfg:Product2']] },
          { name: '재고는 숫자라서 크기 비교가 된다 (재고 10 초과)', query: 'SELECT ?p WHERE { ?p mfg:Product_Available ?n . FILTER (?n > 10) }', expect: [['mfg:Product1']] },
          { name: '트리플은 2 × (3 + 1) = 8개', query: 'SELECT (COUNT(*) AS ?n) WHERE { ?s ?p ?o }', expect: [[8]] },
        ],
        hint: '재고를 <code>"23"</code>처럼 따옴표로 쓰면 문자열이 되어 숫자 비교 테스트를 통과하지 못합니다.',
        explain: '행마다 타입 1 + 셀 3 = 트리플 4개입니다. 두 행이 같은 문자열 <code>"Manufacturing support"</code>를 쓰므로 그 값으로 두 행을 함께 찾을 수 있습니다. 재고는 숫자 리터럴이어야 크기 비교와 합계가 됩니다.',
      },
      'c3-roundtrip': {
        type: 'single',
        q: '동료가 Turtle 파일 하나를 RDF 저장소에 넣었다가 다시 Turtle로 내보냈더니 줄 순서가 바뀌고 <code>;</code>로 묶인 모양도 달라졌습니다. 어떻게 판단해야 할까요?',
        options: [
          '저장소가 데이터를 손상시켰다. 왕복하면 글자 하나하나까지 같아야 한다.',
          '트리플 순서가 바뀌었으므로 의미가 달라졌다.',
          'Turtle은 왕복을 지원하지 않으므로 N-Triples로만 저장해야 한다.',
          '정상이다. 같은 트리플 집합을 적는 글은 여러 가지이고, 담긴 트리플이 같으면 같은 데이터다.',
        ],
        answer: 3,
        fb: [
          '보장되는 것은 "트리플 → 글 → 트리플"의 왕복입니다. "글 → 트리플 → 글"은 다른 글이 나올 수 있습니다.',
          'RDF 그래프는 트리플의 <em>집합</em>이므로 순서가 의미에 영향을 주지 않습니다.',
          'Turtle도 파서와 직렬화기로 트리플 집합을 온전히 왕복시킵니다. 같은 글자가 나오지 않을 뿐입니다.',
          null,
        ],
        explain: '직렬화는 트리플 집합을 적는 여러 방법 중 하나를 고르는 일입니다. 비교는 글자가 아니라 트리플 집합으로 해야 합니다. 이 코스의 Turtle 과제가 글자 대신 트리플을 비교해 채점하는 것도 같은 이유입니다.',
      },

      /* ---------------- Lesson 4 ---------------- */
      'c4-exists': {
        type: 'single',
        q: '<code>ex:Painting7 ex:paintedBy [ a ex:Person ; ex:livedIn geo:Florence ] .</code>가 말하는 것으로 가장 정확한 것은?',
        options: [
          '피렌체에 산 <em>어떤</em> 사람이 존재하고, 그 사람이 그림 7을 그렸다.',
          '그림 7을 그린 사람은 알 수 없으므로 아무것도 주장하지 않는다.',
          '피렌체에 산 모든 사람이 그림 7을 그렸다.',
          '그림 7을 그린 사람의 이름은 빈 문자열이다.',
        ],
        answer: 0,
        fb: [
          null,
          '정체를 모를 뿐, "그런 사람이 존재한다"와 그 사람에 대한 두 사실은 분명히 주장합니다.',
          '블랭크 노드는 "어떤 하나가 존재한다"이지 "모두"가 아닙니다.',
          '블랭크 노드는 이름이 빈 것이 아니라 전역 이름(URI)이 없는 자원입니다. 이름 속성에 대해서는 아무 말도 하지 않습니다.',
        ],
        explain: '블랭크 노드는 논리적으로 존재 양화("…인 무언가가 있다")로 읽습니다. 트리플 세 개(그린 사람, 그 사람의 타입, 사는 곳)가 모두 주장됩니다.',
      },
      'c4-list': {
        type: 'single',
        q: '<code>ex:Race1 ex:finishers ( ex:Kim ex:Lee ex:Park ) .</code>는 트리플 몇 개가 될까요?',
        options: [
          '3개',
          '7개',
          '4개',
          '6개',
        ],
        answer: 1,
        fb: [
          '<code>,</code>로 쓴 목적어라면 3개입니다. 목록 <code>( )</code>은 순서를 담기 위해 칸마다 <code>rdf:first</code>와 <code>rdf:rest</code>를 만듭니다.',
          null,
          '칸마다 트리플이 하나가 아니라 둘(<code>rdf:first</code>, <code>rdf:rest</code>)입니다.',
          '칸 세 개 × 2 = 6개에, 경주에서 목록의 첫 칸으로 가는 트리플 하나가 더 있습니다.',
        ],
        explain: '<code>ex:Race1 ex:finishers _:a</code> 1개 + 칸마다 <code>rdf:first</code>/<code>rdf:rest</code> 2개 × 3 = 7개입니다. 마지막 칸의 <code>rdf:rest</code>는 <code>rdf:nil</code>입니다. 순서가 중요한 결승 순위에는 목록이 맞고, 순서가 없다면 <code>,</code>로 충분합니다.',
      },
      't4-bnode': {
        type: 'turtle',
        q: '"이름이 알려지지 않은, 잉글랜드에 살았던 <strong>한 사람</strong>에게 소네트 18과 소네트 20을 바쳤다"를 Turtle로 적어 보세요. 그 사람은 <strong>블랭크 노드 하나</strong>로, 타입은 <code>bio:Person</code>, 사는 곳은 <code>bio:livedIn geo:England</code>, 바친 관계는 <code>lit:addressedTo</code>로 표현합니다.',
        starter: `@prefix lit: <http://example.org/lit#> .
@prefix bio: <http://example.org/bio#> .
@prefix geo: <http://example.org/geo#> .

`,
        solution: `@prefix lit: <http://example.org/lit#> .
@prefix bio: <http://example.org/bio#> .
@prefix geo: <http://example.org/geo#> .

_:youth a bio:Person ;
    bio:livedIn geo:England .
lit:Sonnet18 lit:addressedTo _:youth .
lit:Sonnet20 lit:addressedTo _:youth .`,
        hint: '두 소네트가 <em>같은</em> 이름 없는 사람을 가리켜야 합니다. <code>[ … ]</code>를 두 번 쓰면 블랭크 노드가 둘(서로 다른 두 사람)이 됩니다. 두 곳에서 가리키려면 <code>_:youth</code> 같은 레이블을 쓰세요.',
        explain: '레이블 붙은 블랭크 노드 <code>_:youth</code>는 문서 안에서 여러 번 가리킬 수 있습니다. <code>[ … ]</code>는 나올 때마다 새 블랭크 노드를 만들므로, 한 번만 가리킬 때 씁니다. 다른 문서에서도 이 사람을 가리켜야 한다면 블랭크 노드 대신 URI를 줘야 합니다.',
      },
      'c4-merge': {
        type: 'single',
        q: '문서 1: <code>_:b1 ex:name "Ann" . ex:club ex:member _:b1 .</code><br>문서 2: <code>_:b1 ex:name "Ann" . ex:club ex:member _:b1 .</code><br>두 문서를 병합하면 <code>ex:club</code>의 회원(<code>ex:member</code>의 목적어)은 몇 개의 노드일까요?',
        options: [
          '1개',
          '0개',
          '알 수 없다(저장소마다 다르다)',
          '2개',
        ],
        answer: 3,
        fb: [
          '레이블 <code>_:b1</code>은 각 문서 안에서만 의미가 있습니다. 글자가 같아도 다른 블랭크 노드입니다. 이름이 같은 "Ann"이라는 것도 같은 사람이라는 근거가 되지 않습니다.',
          '두 문서 모두 회원 트리플을 주장하므로 회원은 있습니다.',
          '블랭크 노드를 병합할 때 따로 두는 것은 RDF 표준이 정한 동작입니다.',
          null,
        ],
        explain: '블랭크 노드는 병합할 때 서로 다른 노드로 남습니다(저장소가 레이블을 바꿔 구별합니다). 두 출처가 같은 대상을 가리키게 하려면 URI가 필요합니다. 이름 문자열이 같다는 것만으로 합치지 않는 것도 RDF의 비고유 이름 가정에 맞습니다.',
      },

      /* ---------------- Lesson 5 ---------------- */
      'c5-merge': {
        type: 'multi',
        q: '두 RDF 그래프를 병합하는 것에 대한 설명으로 옳은 것을 <strong>모두</strong> 고르세요.',
        options: [
          '결과는 두 그래프의 트리플을 모두 모은 집합이다.',
          'URI가 같은 노드는 하나의 노드가 된다.',
          '병합하기 전에 두 출처의 "열(속성)" 목록과 순서를 맞춰야 한다.',
          'rdfs:label이 같은 두 노드는 자동으로 하나로 합쳐진다.',
          '두 그래프에 똑같은 트리플이 있으면 결과에는 한 번만 있다.',
        ],
        answer: [0, 1, 4],
        explain: '병합은 트리플 집합의 합집합이므로 같은 트리플은 한 번만 남고, 같은 URI는 한 노드가 됩니다. 표처럼 열을 맞출 필요가 없다는 것이 RDF 병합의 장점입니다. 이름(label)이 같다는 것은 같은 대상이라는 근거가 아니므로 자동으로 합치지 않습니다.',
      },
      'c5-identity': {
        type: 'match',
        q: '병합하면 각 상황은 어떻게 될까요?',
        categories: ['올바르게 하나로 합쳐짐', '잘못 하나로 합쳐짐', '합쳐져야 하는데 따로 남음'],
        items: [
          { t: '두 출처가 모두 <code>http://example.org/lit#Shakespeare</code>로 셰익스피어를 가리킨다.', a: 0 },
          { t: '두 출처가 URI 대신 문자열 "Shakespeare"를 식별자로 쓰는데, 한쪽은 역사 인물이고 다른 쪽은 영화 등장인물이다.', a: 1 },
          { t: '한 출처는 <code>lit:Shakespeare</code>, 다른 출처는 <code>bio:WilliamShakespeare</code>로 같은 사람을 가리킨다.', a: 2 },
          { t: '두 출처가 같은 사람을 각자 블랭크 노드로 적었다.', a: 2 },
        ],
        explain: 'URI가 같으면 합쳐지고 다르면 따로 남습니다. 문자열을 식별자로 쓰면 다른 대상이 잘못 합쳐집니다. 서로 다른 URI나 블랭크 노드는 같은 대상이어도 합쳐지지 않으므로, 같음을 따로 선언해야 합니다(Module 4의 <code>owl:sameAs</code>).',
      },
      'c5-arch': {
        type: 'match',
        q: '각 작업은 시맨틱 웹 애플리케이션의 어느 부품이 맡을까요?',
        categories: ['파서/직렬화기', '변환기', 'RDF 저장소', '질의 엔진'],
        items: [
          { t: 'Turtle 파일을 읽어 트리플로 만든다.', a: 0 },
          { t: '사내 관계형 데이터베이스의 표를 트리플로 바꾼다.', a: 1 },
          { t: '세 출처의 트리플을 한 그래프로 합쳐 보관한다.', a: 2 },
          { t: 'SPARQL 질의를 받아 결과를 돌려준다.', a: 3 },
          { t: 'HTML 페이지에 RDFa로 심어 둔 정보를 뽑아낸다.', a: 1 },
          { t: '저장소의 트리플을 JSON-LD 파일로 내보낸다.', a: 0 },
        ],
        explain: '파서/직렬화기는 RDF 형식의 글과 트리플 사이를, 변환기는 RDF가 아닌 데이터(표, 웹 페이지)와 트리플 사이를 잇습니다. 병합은 저장소의 기본 기능이고, 질의 엔진은 SPARQL로 저장소에 접근합니다. 질의 엔진을 웹 서비스로 열면 SPARQL 엔드포인트입니다.',
      },
      'c5-federate': {
        type: 'single',
        q: '사내 앱이 매일 밤 갱신되는 세 부서의 데이터를 함께 조회합니다. 앞으로 부서가 더 늘어날 예정이고, 앱의 질의는 데이터가 어느 부서에서 왔는지 신경 쓰고 싶지 않습니다. 가장 알맞은 방식은?',
        options: [
          '앱의 모든 질의에 부서마다 SERVICE 블록을 넣는다.',
          '부서마다 따로 질의한 뒤 앱 코드에서 표를 이어 붙인다.',
          '매일 밤 세 출처를 트리플로 바꿔 한 저장소에 병합하고, 앱은 그 연합 그래프에만 질의한다.',
          '세 부서가 같은 표 구조를 쓰도록 먼저 맞춘다.',
        ],
        answer: 2,
        fb: [
          'SERVICE는 미리 합치기 어려운(너무 크거나 원격에만 있는) 데이터에 알맞습니다. 여기서는 질의가 출처를 알아야 하고, 부서가 늘 때마다 질의를 고쳐야 합니다.',
          '앱이 연합을 직접 떠맡게 됩니다. 병합을 저장소에 맡기면 이 일이 필요 없습니다.',
          null,
          'RDF 병합은 표 구조를 맞출 필요가 없다는 것이 장점입니다.',
        ],
        explain: '먼저 병합하는 방식은 연합의 관심사(어디서 어떻게 가져오나)와 앱의 관심사(무엇을 묻나)를 분리합니다. 출처를 늘려도 질의는 그대로입니다. 데이터가 원격 엔드포인트에만 있거나 너무 커서 복사하기 어렵다면 SERVICE가 낫습니다.',
      },

      /* ---------------- Lesson 6 ---------------- */
      'c6-asserted': {
        type: 'single',
        q: '어떤 데이터에 다음 트리플만 있습니다.<pre><code>q:n1 a rdf:Statement ;\n    rdf:subject lit:Marlowe ; rdf:predicate lit:wrote ; rdf:object lit:Hamlet .\nsrc:BlogB src:says q:n1 .</code></pre><code>ASK { lit:Marlowe lit:wrote lit:Hamlet }</code>의 결과는?',
        options: [
          'false',
          'true',
          '오류',
          '데이터를 믿는지에 따라 저장소가 정한다',
        ],
        answer: 0,
        fb: [
          null,
          'reification 트리플은 "그런 문장이 있고, 블로그 B가 그렇게 말한다"를 적었을 뿐입니다. <code>lit:Marlowe lit:wrote lit:Hamlet</code> 트리플 자체는 없습니다.',
          '문법적으로 올바른 ASK 질의입니다. 맞는 트리플이 없어서 false일 뿐입니다.',
          '저장소는 데이터에 있는 트리플만 봅니다. 믿을지 말지는 애플리케이션이 정하고, 믿기로 했다면 그 트리플을 따로 추가해야 합니다.',
        ],
        explain: 'reification은 원래 트리플을 주장하지 않습니다. 출처를 믿지 않는 애플리케이션이 그 주장을 사실처럼 다루지 않게 하려는 설계입니다.',
      },
      'c6-choose': {
        type: 'match',
        q: '각 정보를 담기에 가장 알맞은 표현은?',
        categories: ['LPG 관계 속성', 'n-ary 자원', 'reification'],
        items: [
          { t: '그래프 DB에서 두 사용자의 친구 관계가 맺어진 날짜', a: 0 },
          { t: '수술 한 건에 관여한 의사 여러 명, 환자, 병원, 날짜', a: 1 },
          { t: '"이 진단 기록은 병원 B의 시스템이 보고했고 신뢰도는 0.7이다"', a: 2 },
          { t: '도로 구간 사이의 이동 시간 가중치', a: 0 },
          { t: '배우·배역·영화·연도를 묶은 배역(casting) 정보', a: 1 },
        ],
        explain: '연결 하나의 성질(날짜, 가중치)은 LPG 관계 속성이 가장 간결합니다. 여러 참여자가 얽힌 사건은 사건 자체를 자원(노드)으로 만드는 n-ary가 맞습니다. 정보의 출처·신뢰도처럼 <em>문장</em>에 대한 말은 reification이 맞습니다.',
      },
      't6-nary': {
        type: 'sparql-tests', mode: 'data',
        q: '"케네스 브래너는 1996년 영화 〈햄릿〉에서 햄릿 역을 맡았다"를 n-ary 패턴으로 적어 보세요. 배역(casting)을 자원 하나로 만들어 타입 <code>:Casting</code>을 주고, <code>:actor :KennethBranagh</code>, <code>:role :HamletCharacter</code>, <code>:film :Hamlet1996</code>을 답니다. 영화에는 <code>:year 1996</code>(정수)을 답니다. 배역 자원은 IRI여도, 블랭크 노드여도 됩니다.',
        starter: `@prefix : <http://example.org/film#> .

# 이 트리플에는 '어느 영화에서'를 달 자리가 없습니다.
:KennethBranagh :playedRole :HamletCharacter .
`,
        solution: `@prefix : <http://example.org/film#> .

:BranaghAsHamlet a :Casting ;
    :actor :KennethBranagh ;
    :role  :HamletCharacter ;
    :film  :Hamlet1996 .
:Hamlet1996 :year 1996 .`,
        tests: [
          { name: '배역 자원이 :Casting 타입이다', query: 'ASK { ?c a :Casting }', expect: true },
          { name: '배우·배역·영화가 같은 배역 자원에 모여 있다', query: 'ASK { ?c a :Casting ; :actor :KennethBranagh ; :role :HamletCharacter ; :film :Hamlet1996 }', expect: true },
          { name: '영화 연도는 정수 1996이다', query: 'ASK { :Hamlet1996 :year 1996 }', expect: true },
          { name: '"어느 영화에서 누가 햄릿을 맡았나"에 답할 수 있다', query: 'SELECT ?actor ?film WHERE { ?c :role :HamletCharacter ; :actor ?actor ; :film ?film }', expect: [[':KennethBranagh', ':Hamlet1996']] },
        ],
        explain: '배역이라는 사건이 자원이 되었으므로 배우, 배역, 영화를 한 곳에 묶고, 나중에 "출연료", "크레딧 순서" 같은 정보도 더 달 수 있습니다. LPG라면 <code>(branagh)-[:PLAYED {role:\'Hamlet\'}]-&gt;(film)</code>처럼 관계 속성으로 쓸 수도 있지만, 배역(Hamlet이라는 등장인물)을 다른 데이터와 잇고 싶다면 LPG에서도 배역을 노드로 만듭니다.',
      },
      't6-sources': {
        type: 'turtle',
        q: '<code>lit:Hamlet</code>의 저자를 두고 출처 둘이 엇갈립니다. <strong>백과사전 A</strong>(<code>src:EncyclopediaA</code>)는 셰익스피어가 햄릿을 썼다고 말하고, <strong>블로그 B</strong>(<code>src:BlogB</code>)는 말로(<code>lit:Marlowe</code>)가 햄릿을 썼다고 말합니다. 우리는 아직 어느 쪽도 확인하지 않았으므로 <em>누가 무엇을 말했는지만</em> 기록하려 합니다. 시작 코드는 두 주장을 사실처럼 적어 버렸습니다. 첫 주장은 문장 자원 <code>q:s1</code>, 둘째 주장은 <code>q:s2</code>로 reification하고, 각 출처가 <code>src:says</code>로 자기 문장을 가리키게 고쳐 보세요.',
        starter: `@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#> .
@prefix lit: <http://example.org/lit#> .
@prefix src: <http://example.org/sources#> .
@prefix q:   <http://example.org/statements#> .

# 이렇게 적으면 두 주장을 모두 사실로 받아들인 셈이고,
# 누가 그렇게 말했는지도 사라집니다.
lit:Shakespeare lit:wrote lit:Hamlet .
lit:Marlowe     lit:wrote lit:Hamlet .
`,
        solution: `@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#> .
@prefix lit: <http://example.org/lit#> .
@prefix src: <http://example.org/sources#> .
@prefix q:   <http://example.org/statements#> .

q:s1 a rdf:Statement ;
    rdf:subject   lit:Shakespeare ;
    rdf:predicate lit:wrote ;
    rdf:object    lit:Hamlet .
q:s2 a rdf:Statement ;
    rdf:subject   lit:Marlowe ;
    rdf:predicate lit:wrote ;
    rdf:object    lit:Hamlet .

src:EncyclopediaA src:says q:s1 .
src:BlogB         src:says q:s2 .`,
        hint: '문장 하나는 <code>q:s1 a rdf:Statement ; rdf:subject … ; rdf:predicate … ; rdf:object … .</code>의 네 트리플로 묘사합니다. 출처는 <code>src:EncyclopediaA src:says q:s1 .</code>처럼 그 문장 자원을 가리킵니다. 그리고 우리는 어느 주장도 확인하지 않았으니, 시작 코드의 두 트리플은 남겨 두면 안 됩니다.',
        explain: '주장 하나가 문장 자원 하나(트리플 4개)가 되고, 출처는 그 자원을 <code>src:says</code>로 가리킵니다. 원래 트리플 <code>lit:Shakespeare lit:wrote lit:Hamlet</code>은 그래프 어디에도 없습니다. reification은 문장을 <em>묘사</em>할 뿐 <em>주장</em>하지 않기 때문입니다. 덕분에 서로 모순되는 두 주장도 나란히 기록할 수 있고, 나중에 백과사전 A만 믿기로 하면 그때 원래 트리플을 따로 적으면 됩니다. 출처가 자원이므로 <code>src:EncyclopediaA src:trust 0.9</code>처럼 출처에 대한 정보도 더 달 수 있습니다. 이렇게 기록한 주장을 출처별로 꺼내는 질의는 SPARQL을 배운 뒤 최종 평가에서 다룹니다.',
      },

      /* ---------------- Lesson 7 ---------------- */
      't7-directors': {
        type: 'sparql', dataset: 'movies',
        q: '제임스 딘이 출연한 영화들의 <strong>감독</strong>(IRI)을 구하세요.',
        starter: `SELECT ?movie WHERE {
  :JamesDean :playedIn ?movie .
}`,
        solution: `SELECT ?director WHERE {
  :JamesDean :playedIn ?movie .
  ?movie :directedBy ?director .
}`,
        hint: '영화에서 감독으로 가는 트리플 패턴을 하나 더하고, 그 패턴의 목적어를 SELECT하세요. 두 패턴은 같은 변수 <code>?movie</code>로 이어집니다.',
        explain: '두 트리플 패턴이 <code>?movie</code>에서 이어지는(join) 사슬입니다. 영화는 감독에 이르는 수단이었으므로 SELECT에서 뺐습니다.',
      },
      'c7-varname': {
        type: 'single',
        q: '<code>SELECT ?actress WHERE { :JamesDean :playedIn ?m . ?actress :playedIn ?m . }</code>의 결과에 대한 설명으로 맞는 것은?',
        options: [
          '변수 이름이 <code>?actress</code>이므로 여성 배우만 나온다.',
          '제임스 딘 자신을 포함해, 그와 같은 작품에 출연한 모든 사람(성별과 무관)이 나온다.',
          '<code>?actress</code>가 <code>:Actor</code> 타입인지 확인하므로 배우만 나온다.',
          '<code>?m</code>이 SELECT에 없으므로 오류가 난다.',
        ],
        answer: 1,
        fb: [
          '변수 이름에는 의미가 없습니다. <code>?q1</code>이라고 쓴 것과 같습니다.',
          null,
          '패턴에 <code>?actress a :Actor</code> 같은 트리플이 없으므로 타입은 확인하지 않습니다.',
          'SELECT하지 않는 변수를 패턴에 쓰는 것은 아주 흔하고 올바른 일입니다.',
        ],
        explain: '변수의 의미는 패턴의 트리플이 정합니다. 여성 배우를 원하면 그 사실을 말하는 트리플(데이터에 있다면)을 넣어야 하고, 제임스 딘을 빼려면 FILTER가 필요합니다. 제임스 딘 자신도 <code>?actress :playedIn ?m</code>에 맞는다는 점은 Lesson 11에서 Cypher와 비교할 때 다시 나옵니다.',
      },
      't7-ford': {
        type: 'sparql', dataset: 'movies',
        q: '레슨의 "이런 것 더 찾아 줘" 방식으로 질의를 완성하세요. <strong>제임스 딘과 같은 영화에 출연했고, 존 포드 감독의 영화에도 출연한 사람</strong>을 구합니다.',
        starter: `SELECT ?person WHERE {
  :JamesDean :playedIn ?m1 .
  ?person    :playedIn ?m1 .
}`,
        solution: `SELECT ?person WHERE {
  :JamesDean :playedIn ?m1 .
  ?person    :playedIn ?m1 .
  ?person    :playedIn ?m2 .
  ?m2        :directedBy :JohnFord .
}`,
        hint: '나탈리 우드의 예에서 "<code>?person</code>이 출연한 또 다른 영화 <code>?m2</code>", "<code>?m2</code>를 존 포드가 감독했다" 두 트리플이 빠져 있습니다.',
        explain: '나탈리 우드(〈수색자〉) 말고도 캐럴 베이커(〈샤이엔〉), 레이먼드 매시(〈허리케인〉)가 나옵니다. 예에 넣은 트리플들에서 나탈리 우드와 닮았기 때문입니다. 제임스 딘 자신은 존 포드 영화에 출연하지 않아서 자연스럽게 빠집니다.',
      },
      't7-props': {
        type: 'sparql', dataset: 'movies',
        q: '데이터를 처음 본다고 생각하고, <strong>영화(<code>:Movie</code>)를 기술하는 데 쓰인 속성</strong>을 중복 없이 구하세요.',
        starter: `SELECT ?p WHERE {
  ?m a :Movie .
  ?m ?p ?o .
}`,
        solution: `SELECT DISTINCT ?p WHERE {
  ?m a :Movie .
  ?m ?p ?o .
}`,
        hint: '시작 질의를 실행하면 같은 속성이 영화마다 반복됩니다. 중복 행을 없애는 키워드가 있습니다.',
        explain: '술어 자리의 변수로 "어떤 속성이 쓰였나"를 물었습니다. 영화 여섯 편 × 속성 넷 = 24행이 <code>DISTINCT</code>로 4행이 됩니다. 스키마를 몰라도 데이터에서 스키마를 알아낼 수 있다는 것이 RDF가 "스스로를 기술한다"는 말의 뜻입니다.',
      },

      /* ---------------- Lesson 8 ---------------- */
      'c8-unbound': {
        type: 'single',
        q: '<code>SELECT ?movie WHERE { ?movie a :Movie . FILTER (?year &lt; 1950) }</code>을 영화 데이터에 실행하면?',
        options: [
          '1950년 이전 영화 〈허리케인〉이 나온다.',
          '모든 영화가 나온다. 값이 없는 변수의 조건은 무시된다.',
          '결과가 없다. <code>?year</code>가 패턴에 나오지 않아 값이 없고, 값 없는 비교는 실패한다.',
          '<code>?year</code>가 정의되지 않았다는 문법 오류가 난다.',
        ],
        answer: 2,
        fb: [
          '변수 이름이 <code>?year</code>라고 해서 <code>:year</code> 속성과 연결되지 않습니다. <code>?movie :year ?year</code> 패턴이 있어야 합니다.',
          'SPARQL에서 값 없는 변수의 비교는 오류로 평가되고, FILTER에서 오류는 거짓처럼 그 행을 버립니다.',
          null,
          '문법적으로는 올바른 질의입니다. 그래서 더 찾기 어려운 실수입니다(이 실습 환경은 주의 메시지를 띄워 줍니다).',
        ],
        explain: 'FILTER에서 쓰는 변수는 먼저 그래프 패턴이 값을 정해 줘야 합니다. <code>?movie :year ?year .</code>를 더하면 〈허리케인〉(1937)이 나옵니다.',
      },
      't8-born': {
        type: 'sparql', dataset: 'movies',
        q: '<strong>1935년 1월 1일 이후(그날 포함)</strong>에 태어난 배우(<code>:Actor</code>)의 <strong>이름</strong>(<code>rdfs:label</code>)을 구하세요. 시작 질의는 결과가 없습니다. 주의 메시지를 읽고 고쳐 보세요.',
        starter: `SELECT ?name WHERE {
  ?a a :Actor ;
     :bornOn ?b ;
     rdfs:label ?name .
  FILTER (?b >= "1935-01-01")
}`,
        solution: `SELECT ?name WHERE {
  ?a a :Actor ;
     :bornOn ?b ;
     rdfs:label ?name .
  FILTER (?b >= "1935-01-01"^^xsd:date)
}`,
        hint: '데이터의 생일은 <code>"…"^^xsd:date</code>입니다. 비교할 값에도 같은 데이터 타입을 붙여야 합니다.',
        explain: '타입 없는 <code>"1935-01-01"</code>은 문자열이라 날짜와 비교할 수 없고, 그 비교는 오류가 되어 모든 행이 버려졌습니다. <code>^^xsd:date</code>를 붙이면 데니스 호퍼(1936), 나탈리 우드(1938), 살 미네오(1939)가 나옵니다.',
      },
      't8-optional': {
        type: 'sparql', dataset: 'movies',
        q: '〈자이언트〉(<code>:Giant</code>)의 출연자 <strong>모두</strong>의 이름과, 데이터에 있으면 사망일을 구하세요. 결과 열은 <code>?name ?death</code> 두 개입니다. 사망일 데이터가 없는 출연자도 빠지면 안 됩니다.',
        starter: `SELECT ?name ?death WHERE {
  ?a :playedIn :Giant ;
     rdfs:label ?name ;
     :diedOn ?death .
}`,
        solution: `SELECT ?name ?death WHERE {
  ?a :playedIn :Giant ;
     rdfs:label ?name .
  OPTIONAL { ?a :diedOn ?death . }
}`,
        hint: '사망일 패턴을 <code>OPTIONAL { … }</code> 안으로 옮기세요.',
        explain: '시작 질의는 5행, 정답은 6행입니다. 캐럴 베이커는 데이터에 <code>:diedOn</code> 트리플이 없어서 시작 질의에서 사라졌고, OPTIONAL을 쓰면 <code>?death</code>가 바인딩 없음인 채로 남습니다. 바인딩 없음은 "사망하지 않았다"가 아니라 "이 데이터는 모른다"입니다.',
      },
      't8-notexists': {
        type: 'sparql', dataset: 'movies',
        q: '배우(<code>:Actor</code>) 가운데 <strong>데이터에 사망일(<code>:diedOn</code>) 트리플이 없는</strong> 사람(IRI)을 구하세요.',
        starter: `SELECT ?a WHERE {
  ?a a :Actor .
}`,
        solution: `SELECT ?a WHERE {
  ?a a :Actor .
  FILTER NOT EXISTS { ?a :diedOn ?any . }
}`,
        hint: '<code>FILTER NOT EXISTS { … }</code>는 괄호 안 패턴이 맞지 않는 행만 남깁니다. <code>MINUS { … }</code>로도 풀 수 있습니다.',
        explain: '결과는 <code>:CarrollBaker</code> 하나입니다. 이것을 "살아 있는 배우"로 읽으면 안 됩니다. 닫힌 세계 가정 아래에서만 그렇게 읽을 수 있고, 열린 웹에서는 "이 데이터셋이 사망일을 말하지 않는 배우"일 뿐입니다.',
      },
      't8-count': {
        type: 'sparql', dataset: 'movies',
        q: '<strong>감독마다 연출한 영화 수</strong>를 구하세요. 결과 열은 감독 IRI <code>?director</code>와 영화 수 <code>?n</code>입니다.',
        starter: `SELECT ?director ?movie WHERE {
  ?movie :directedBy ?director .
}`,
        solution: `SELECT ?director (COUNT(?movie) AS ?n) WHERE {
  ?movie :directedBy ?director .
}
GROUP BY ?director`,
        hint: 'SELECT에 <code>(COUNT(?movie) AS ?n)</code>을 쓰고, 패턴 뒤에 <code>GROUP BY ?director</code>를 붙이세요. GROUP BY 없이 실행하면 어떤 오류가 나는지도 확인해 보세요.',
        explain: '존 포드 3편, 나머지 감독은 1편씩입니다. 집계와 함께 그대로 SELECT하는 변수는 GROUP BY에 있어야 합니다. 많은 순으로 보고 싶다면 <code>ORDER BY DESC(?n)</code>을 붙이세요.',
      },
      'c8-closed': {
        type: 'single',
        q: '쇼핑몰이 <code>SELECT ?c WHERE { ?c a :Customer . FILTER NOT EXISTS { ?c :hasComplaint ?x } }</code>로 "불만이 없는 고객"을 뽑아 감사 쿠폰을 보내려 합니다. 데이터는 여러 협력사가 보내 준 것을 병합한 그래프입니다. 가장 적절한 지적은?',
        options: [
          'FILTER NOT EXISTS는 SPARQL 1.1에 없으므로 쓸 수 없다.',
          'NOT EXISTS 대신 OPTIONAL을 쓰면 열린 세계에서도 정확해진다.',
          '고객이 <code>:Customer</code>로 선언되어 있으므로 결과는 항상 정확하다.',
          '이 질의는 "불만이 없는 고객"이 아니라 "이 그래프에 불만 기록이 없는 고객"을 찾는다. 데이터가 완전하다는 보장이 있을 때만 원래 의도대로 쓸 수 있다.',
        ],
        answer: 3,
        fb: [
          'FILTER NOT EXISTS와 MINUS는 SPARQL 1.1의 표준 기능입니다.',
          'OPTIONAL도 "데이터에 있는지"만 볼 수 있습니다. 데이터 밖의 사실은 어떤 질의도 알 수 없습니다.',
          '타입 선언은 "누가 고객인가"를 정할 뿐, 불만 데이터가 완전한지와는 상관없습니다.',
          null,
        ],
        explain: '부정 질의는 닫힌 세계를 가정할 때만 "아니다"로 읽힙니다. 여러 출처를 병합한 그래프라면 어떤 협력사가 불만 기록을 아직 보내지 않았을 수 있습니다. 쓰기 전에 "이 데이터는 완전한가?"를 먼저 확인해야 합니다. Module 5의 SHACL이 이런 닫힌 세계 검사를 다룹니다.',
      },

      /* ---------------- Lesson 9 ---------------- */
      'c9-forms': {
        type: 'match',
        q: '각 상황에 맞는 질의 형태는?',
        categories: ['SELECT', 'ASK', 'CONSTRUCT'],
        items: [
          { t: '보고서에 "리콜 대상 제품" 절을 넣을지 정하기 위해, 리콜 대상이 하나라도 있는지 확인한다.', a: 1 },
          { t: '거래액 5000달러 초과 고객을 <code>:PreferredCustomer</code>로 분류하는 트리플을 만들어 다른 시스템에 게시한다.', a: 2 },
          { t: '고객 이름과 거래액을 표로 뽑아 스프레드시트에 붙여 넣는다.', a: 0 },
          { t: '부모·자녀 관계 여러 형식을 <code>:hasParent</code> 하나로 바꾼 새 그래프를 만든다.', a: 2 },
          { t: '오늘 배송 지연 건이 있는지 대시보드에 빨간불/초록불로 보여 준다.', a: 1 },
        ],
        explain: 'ASK는 참/거짓 한 비트, SELECT는 변수 바인딩 표, CONSTRUCT는 새 RDF 그래프를 돌려줍니다. 결과를 다른 RDF와 병합하거나 의미를 URI로 분명히 담아 넘겨야 하면 CONSTRUCT입니다.',
      },
      't9-ask': {
        type: 'sparql-tests', mode: 'query', dataset: 'movies',
        q: '〈자이언트〉(<code>:Giant</code>)에 출연한 사람 가운데 <strong>1920년 1월 1일 이전</strong>에 태어난 사람이 있는지 묻는 <code>ASK</code> 질의를 쓰세요. 테스트는 영화 데이터와 작은 데이터 두 개에 같은 질의를 실행합니다.',
        starter: `ASK {
  ?a :playedIn :Giant .
}`,
        solution: `ASK {
  ?a :playedIn :Giant ;
     :bornOn ?b .
  FILTER (?b < "1920-01-01"^^xsd:date)
}`,
        tests: [
          { name: '영화 데이터: 그런 출연자는 없다', dataset: 'movies', expect: false },
          { name: '1915년생 출연자가 있으면 true', data: '@prefix : <http://example.org/movies#> .\n@prefix xsd: <http://www.w3.org/2001/XMLSchema#> .\n:X :playedIn :Giant ; :bornOn "1915-03-01"^^xsd:date .', expect: true },
          { name: '다른 영화의 출연자는 세지 않는다', data: '@prefix : <http://example.org/movies#> .\n@prefix xsd: <http://www.w3.org/2001/XMLSchema#> .\n:Y :playedIn :EastOfEden ; :bornOn "1900-01-01"^^xsd:date .\n:Z :playedIn :Giant ; :bornOn "1931-01-01"^^xsd:date .', expect: false },
        ],
        hint: '생일 패턴(<code>:bornOn</code>)과 날짜 비교 FILTER를 더하세요. 날짜 리터럴에는 <code>^^xsd:date</code>가 필요합니다.',
        explain: 'ASK는 패턴이 한 번이라도 맞으면 true입니다. 시작 질의는 출연자가 있기만 하면 true라서 첫 테스트를 통과하지 못했습니다. 테스트를 여러 데이터로 나누면 "우연히 맞은 답"을 걸러 낼 수 있습니다(Module 2의 테스트 주도 모델링과 같은 생각입니다).',
      },
      'c9-son': {
        type: 'single',
        q: '규칙 <code>CONSTRUCT { ?f :hasSon ?c } WHERE { ?c :hasFather ?f }</code>를 가족 데이터에 실행했더니 <code>:Sargent :hasSon :Maria</code>가 나왔습니다(마리아는 <code>:Woman</code>). 가장 좋은 고침은?',
        options: [
          '결과에서 <code>:Maria</code>가 들어간 트리플을 손으로 지운다.',
          'WHERE에 <code>?c a :Man .</code>을 더해 규칙의 적용 대상을 제한한다.',
          '틀(CONSTRUCT 부분)에 <code>?c a :Man</code>을 더한다.',
          '<code>SELECT DISTINCT</code>로 바꾼다.',
        ],
        answer: 1,
        fb: [
          '데이터가 바뀌면 같은 문제가 또 생깁니다. 규칙 자체가 너무 넓게 적용되는 것이 원인입니다.',
          null,
          '틀에 넣으면 "마리아는 남자다"라는 잘못된 트리플까지 <em>만들어</em> 냅니다. 조건은 WHERE에 둡니다.',
          '중복 문제가 아니라 규칙의 범위 문제입니다.',
        ],
        explain: '규칙은 패턴에 맞는 <em>모든</em> 경우에 적용됩니다. "아들"은 남자인 자녀에게만 해당하므로 그 조건을 WHERE에 넣습니다. 이렇게 규칙을 특정 클래스로 제한하는 일이 아주 흔합니다.',
      },
      't9-parent': {
        type: 'sparql-tests', mode: 'query', dataset: 'family',
        q: '데이터마다 부모–자녀 관계가 <code>:hasFather</code>, <code>:hasMother</code>(자녀→부모), <code>:hasSon</code>, <code>:hasDaughter</code>(부모→자녀)로 뒤섞여 있습니다. 이 넷을 모두 <code>?child :hasParent ?parent</code> 하나로 바꾸는 <code>CONSTRUCT</code> 질의를 쓰세요.',
        starter: `CONSTRUCT { ?child :hasParent ?parent }
WHERE { ?child :hasFather ?parent }`,
        solution: `CONSTRUCT { ?child :hasParent ?parent }
WHERE {
  { ?child :hasFather ?parent } UNION { ?child :hasMother ?parent }
  UNION { ?parent :hasSon ?child } UNION { ?parent :hasDaughter ?child }
}`,
        tests: [
          { name: '아버지와 어머니', data: '@prefix : <http://example.org/family#> .\n:A :hasFather :B ; :hasMother :C .', expect: ':A :hasParent :B , :C .' },
          { name: '방향이 반대인 아들과 딸', data: '@prefix : <http://example.org/family#> .\n:P :hasSon :S ; :hasDaughter :D .', expect: ':S :hasParent :P .\n:D :hasParent :P .' },
          { name: '형제·자매 관계는 부모가 아니다', data: '@prefix : <http://example.org/family#> .\n:X :hasBrother :Y ; :hasSister :Z ; :hasFather :W .', expect: ':X :hasParent :W .' },
          { name: '가족 데이터 전체: 8개', dataset: 'family', expect: ':Caroline :hasParent :John .\n:John :hasParent :Joe .\n:Eunice :hasParent :Joe .\n:Maria :hasParent :Eunice , :Sargent .\n:Robert :hasParent :Joe .\n:Ted :hasParent :Joe .\n:Patrick :hasParent :Ted .' },
        ],
        hint: '네 패턴을 <code>{ … } UNION { … }</code>로 묶으세요. <code>:hasSon</code>과 <code>:hasDaughter</code>는 부모가 주어이므로 패턴에서 변수 자리를 바꿔 씁니다.',
        explain: 'UNION으로 네 가지 표현을 모으고, 방향이 반대인 것은 패턴에서 주어와 목적어 자리를 바꿔 하나의 방향으로 맞췄습니다. 이런 데이터 변환은 여러 출처를 병합한 뒤 흔히 필요합니다. Module 4에서는 <code>owl:inverseOf</code>와 <code>rdfs:subPropertyOf</code>로 같은 일을 선언적으로 합니다.',
      },
      't9-preferred': {
        type: 'sparql', dataset: 'customers',
        q: '업무 규칙 "총 거래액(<code>:totalBusiness</code>)이 5000 <strong>초과</strong>인 고객은 우대 고객(<code>:PreferredCustomer</code>)이다"를 <code>CONSTRUCT</code>로 쓰세요. 만들어지는 트리플은 <code>?c a :PreferredCustomer</code>입니다.',
        starter: `CONSTRUCT { ?c a :PreferredCustomer }
WHERE { ?c :totalBusiness ?tb . }`,
        solution: `CONSTRUCT { ?c a :PreferredCustomer }
WHERE { ?c :totalBusiness ?tb .
        FILTER (?tb > 5000) }`,
        hint: 'WHERE에 거래액 조건을 FILTER로 더하세요.',
        explain: 'ACME와 PRIME 두 고객에 대해 트리플 두 개가 만들어집니다. 규칙의 결과가 RDF 트리플이므로 원래 데이터와 병합해 다른 질의나 규칙의 입력으로 쓸 수 있습니다.',
      },
      't9-exact': {
        type: 'sparql', dataset: 'linked',
        q: '이 영화 데이터베이스는 배우와 감독을 따로 저장해서, 감독 겸 배우는 URI가 둘입니다. 같은 외부 식별 페이지(<code>foaf:page</code>)를 가리키는 두 자원 사이에 <code>?a skos:exactMatch ?b</code>를 만드세요. 단, <strong>자기 자신과의 짝은 빼고, 한 쌍에 트리플 하나만</strong> 만듭니다. 주어는 URI 문자열이 사전 순으로 앞선 쪽입니다.',
        starter: `CONSTRUCT { ?a skos:exactMatch ?b }
WHERE {
  ?a foaf:page ?page .
  ?b foaf:page ?page .
}`,
        solution: `CONSTRUCT { ?a skos:exactMatch ?b }
WHERE {
  ?a foaf:page ?page .
  ?b foaf:page ?page .
  FILTER (STR(?a) < STR(?b))
}`,
        hint: '시작 질의를 실행해 어떤 트리플이 나오는지 보세요. <code>FILTER (?a != ?b)</code>는 자기 짝만 없앱니다. 한 방향만 남기려면 <code>STR()</code>로 URI를 문자열로 바꿔 크기를 비교하세요.',
        explain: '시작 질의는 자기 자신과의 짝 여섯 개와 양방향 짝 네 개를 모두 만듭니다. SPARQL이 패턴에 맞는 모든 경우를 찾기 때문입니다. <code>STR(?a) &lt; STR(?b)</code> 하나로 두 문제가 모두 풀려, 클린트 이스트우드와 워런 비티의 짝 두 개만 남습니다. 무엇을 같음의 근거로 삼을지는 모델러가 정합니다.',
      },

      /* ---------------- Lesson 10 ---------------- */
      'c10-zero': {
        type: 'single',
        q: '<code>SELECT ?x WHERE { ?x :hasParent* :Joe }</code>의 결과에 <code>:Joe</code> 자신이 들어갈까요?',
        options: [
          '들어간다. <code>*</code>는 길이 0인 경로도 맞기 때문이다.',
          '들어가지 않는다. 조는 자기 자신의 자녀가 아니기 때문이다.',
          '데이터에 <code>:Joe :hasParent :Joe</code>가 있을 때만 들어간다.',
          '<code>DISTINCT</code>를 쓸 때만 들어간다.',
        ],
        answer: 0,
        fb: [
          null,
          '<code>+</code>라면 맞는 말입니다. <code>*</code>는 0번 이상이라서, 한 번도 따라가지 않은 경로(출발점=도착점)도 맞습니다.',
          '길이 0인 경로는 트리플이 없어도 맞습니다.',
          'DISTINCT는 중복 행만 없앨 뿐 결과에 무엇이 들어가는지는 바꾸지 않습니다.',
        ],
        explain: '<code>p*</code>는 0번 이상, <code>p+</code>는 1번 이상입니다. "조의 자손"만 원하면 <code>+</code>를, "조의 가족(조 포함)"을 원하면 <code>*</code>를 씁니다.',
      },
      't10-desc': {
        type: 'sparql', dataset: 'familyPlaces',
        q: '<strong>조(<code>:Joe</code>)의 모든 자손</strong>(조 자신 제외)을 구하세요. 이 데이터의 부모–자녀 관계는 <code>:hasFather</code>, <code>:hasMother</code>(자녀→부모)와 <code>:hasSon</code>(부모→자녀)이 섞여 있습니다. CONSTRUCT 없이 프로퍼티 경로 하나로 풀어 보세요.',
        starter: `SELECT ?d WHERE {
  ?d :hasFather :Joe .
}`,
        solution: `SELECT ?d WHERE {
  :Joe (^:hasFather|^:hasMother|:hasSon)+ ?d .
}`,
        hint: '조에서 출발해 "자녀로 한 걸음"을 반복합니다. 자녀로 가는 한 걸음은 <code>^:hasFather</code>(거꾸로), <code>^:hasMother</code>(거꾸로), <code>:hasSon</code>(그대로) 중 하나입니다. <code>( … | … | … )+</code>로 묶으세요.',
        explain: '일곱 명(존, 유니스, 로버트, 테드, 캐럴라인, 마리아, 패트릭)입니다. 시작 질의는 아버지가 조라고 적힌 두 명만 찾았습니다. <code>^</code>로 방향을 뒤집고 <code>|</code>로 표현을 합쳐, Lesson 9에서 CONSTRUCT로 하던 정리를 질의 안에서 했습니다. 다만 결과는 끝점뿐이라 "몇 대 자손인지"는 알 수 없습니다.',
      },
      't10-uk': {
        type: 'sparql', dataset: 'familyPlaces',
        q: '지리 데이터에서 <strong>영국(<code>geo:UK</code>)에 속하는 모든 곳</strong>을 구하세요. 장소는 <code>geo:isIn</code>(도시→지역)과 <code>geo:partOf</code>(구성국→영국)로 몇 단계든 이어질 수 있습니다.',
        starter: `SELECT ?place WHERE {
  ?place geo:partOf geo:UK .
}`,
        solution: `SELECT ?place WHERE {
  ?place (geo:isIn|geo:partOf)+ geo:UK .
}`,
        hint: '두 속성 중 아무것이나 한 번 이상 따라가 영국에 닿는 경로입니다.',
        explain: '구성국 넷에 더해 워릭셔, 스트랫퍼드, 런던, 에든버러까지 여덟 곳입니다. 계층의 깊이를 몰라도 되는 것이 전이적 질의의 장점입니다.',
      },

      /* ---------------- Lesson 11 ---------------- */
      'c11-map': {
        type: 'match',
        q: '각 Cypher 요소에 대응하는 SPARQL/RDF 요소는?',
        categories: ['rdf:type 트리플', '리터럴 목적어 트리플', 'FILTER', 'OPTIONAL { }', 'GROUP BY'],
        items: [
          { t: '레이블 <code>(m:Movie)</code>', a: 0 },
          { t: '노드 속성 <code>{title:\'Giant\'}</code>', a: 1 },
          { t: '<code>WHERE m.year &lt; 1950</code>', a: 2 },
          { t: '<code>OPTIONAL MATCH (a)-[:DIED_ON]-&gt;…</code>', a: 3 },
          { t: '<code>RETURN d.name, count(m)</code>에서 암묵적으로 묶이는 <code>d.name</code>', a: 4 },
        ],
        explain: '레이블은 타입 트리플, 노드 속성은 리터럴을 목적어로 하는 트리플입니다. Cypher의 <code>WHERE</code>는 SPARQL의 <code>FILTER</code>에 해당하고(SPARQL의 <code>WHERE</code>는 패턴 전체), Cypher가 암묵적으로 정하는 그룹 기준은 SPARQL에서 <code>GROUP BY</code>로 적습니다.',
      },
      't11-cy-costar': {
        type: 'cypher', dataset: 'moviesLPG',
        q: '<span class="lang-tag cypher">Cypher</span> 제임스 딘과 <strong>같은 영화에 출연한 다른 사람들의 이름</strong>을 중복 없이 구하세요.',
        starter: `MATCH (j:Actor {name:'James Dean'})-[:PLAYED_IN]->(m)
RETURN m.title`,
        solution: `MATCH (j:Actor {name:'James Dean'})-[:PLAYED_IN]->(m)<-[:PLAYED_IN]-(co)
RETURN DISTINCT co.name`,
        hint: '영화에서 다시 들어오는 <code>&lt;-[:PLAYED_IN]-(co)</code>를 패턴에 이으세요. 두 영화에 함께 나온 사람이 있으니 <code>DISTINCT</code>가 필요합니다.',
        explain: '여덟 명입니다. 제임스 딘 자신은 나오지 않습니다. 한 MATCH 패턴 안에서 제임스 딘의 <code>PLAYED_IN</code> 관계가 이미 첫 화살표에 쓰였기 때문입니다.',
      },
      't11-sp-costar': {
        type: 'sparql', dataset: 'movies',
        q: '<span class="lang-tag sparql">SPARQL</span> 같은 질문을 SPARQL로 쓰세요. 제임스 딘과 같은 영화에 출연한 <strong>다른</strong> 사람들의 이름(<code>rdfs:label</code>)을 중복 없이 구합니다.',
        starter: `SELECT ?name WHERE {
  :JamesDean :playedIn ?m .
  ?co :playedIn ?m ;
      rdfs:label ?name .
}`,
        solution: `SELECT DISTINCT ?name WHERE {
  :JamesDean :playedIn ?m .
  ?co :playedIn ?m ;
      rdfs:label ?name .
  FILTER (?co != :JamesDean)
}`,
        hint: '시작 질의 결과에 "James Dean"이 몇 번 나오는지 보세요. SPARQL은 같은 트리플이 두 패턴에 모두 맞는 것을 막지 않습니다. FILTER와 DISTINCT가 필요합니다.',
        explain: 'Cypher와 같은 여덟 명이 나옵니다. SPARQL에는 "한 패턴 안에서 관계를 재사용하지 않는다"는 규칙이 없으므로 <code>:JamesDean :playedIn ?m</code> 트리플이 두 번째 패턴에도 맞아 <code>?co = :JamesDean</code>인 행이 생깁니다. 그래서 <code>FILTER (?co != :JamesDean)</code>을 직접 씁니다. 이름도 노드 속성이 아니라 <code>rdfs:label</code> 트리플로 가져옵니다.',
      },
      't11-cy-count': {
        type: 'cypher', dataset: 'moviesLPG',
        q: '<span class="lang-tag cypher">Cypher</span> <strong>감독 이름과 그 감독이 연출한 영화 수</strong>를 구하세요. 결과 열은 두 개(이름, 수)입니다.',
        starter: `MATCH (m:Movie)-[:DIRECTED_BY]->(d:Director)
RETURN d.name, m.title`,
        solution: `MATCH (m:Movie)-[:DIRECTED_BY]->(d:Director)
RETURN d.name, count(m)`,
        hint: '<code>count(m)</code>을 RETURN하면 집계되지 않은 <code>d.name</code>이 자동으로 그룹 기준이 됩니다.',
        explain: 'Cypher는 RETURN에서 집계되지 않은 식(<code>d.name</code>)을 그룹 기준으로 삼습니다. 그룹 기준을 따로 적지 않아도 됩니다.',
      },
      't11-sp-count': {
        type: 'sparql', dataset: 'movies',
        q: '<span class="lang-tag sparql">SPARQL</span> 같은 질문을 SPARQL로 쓰세요. 감독 이름(<code>rdfs:label</code>)과 연출한 영화 수, 두 열입니다.',
        starter: `SELECT ?name (COUNT(?m) AS ?n) WHERE {
  ?m :directedBy ?d .
  ?d rdfs:label ?name .
}`,
        solution: `SELECT ?name (COUNT(?m) AS ?n) WHERE {
  ?m :directedBy ?d .
  ?d rdfs:label ?name .
}
GROUP BY ?name`,
        hint: '시작 질의를 실행하면 오류가 납니다. 메시지가 말하는 대로 그룹 기준을 명시하세요.',
        explain: 'SPARQL은 그룹 기준을 <code>GROUP BY</code>로 명시해야 합니다. 같은 이름의 다른 감독이 있을 수 있다면 <code>GROUP BY ?d ?name</code>처럼 IRI로 묶는 편이 더 정확합니다. 이름이 아니라 정체성(IRI)으로 묶는다는 것이 RDF다운 생각입니다.',
      },
      'c11-choose': {
        type: 'single',
        q: '한 회사가 (가) 사내 추천 서비스에서 "이 사용자와 3단계 안에 연결된 사용자 경로"를 실시간으로 보여 주는 기능과, (나) 여러 공공 기관이 웹에 게시한 데이터를 회사 데이터와 합쳐 분석하는 기능을 만들려 합니다. 가장 자연스러운 선택은?',
        options: [
          '(가)는 RDF와 SPARQL, (나)는 LPG와 Cypher',
          '둘 다 RDF와 SPARQL. 경로 질의도 프로퍼티 경로로 경로 자체를 돌려받을 수 있으니까',
          '(가)는 LPG와 Cypher, (나)는 RDF와 SPARQL',
          '둘 다 LPG와 Cypher. 외부 데이터도 노드 ID로 자동으로 합쳐지니까',
        ],
        answer: 2,
        fb: [
          '반대입니다. 경로 자체를 값으로 다루고 빠르게 탐색하는 것은 LPG/Cypher의 강점이고, 웹 전역 이름으로 여러 출처를 병합하는 것은 RDF의 강점입니다.',
          'SPARQL 프로퍼티 경로는 끝점만 돌려줍니다. 경로 자체나 길이는 변수에 담을 수 없습니다.',
          null,
          'LPG의 노드 ID는 데이터베이스 내부용이라 외부 데이터와 자동으로 합쳐지지 않습니다. 웹 전역 식별자가 필요한 일입니다.',
        ],
        explain: '두 기술은 다른 문제를 풀려고 나왔습니다. 한 데이터베이스 안에서 연결을 따라가는 빠른 탐색과 경로 값은 LPG/Cypher, 웹에 흩어진 데이터를 전역 IRI로 병합하고 표준 질의·연합하는 일은 RDF/SPARQL입니다. 실제로는 둘을 함께 쓰는 시스템도 많습니다.',
      },
    },

    /* ================================================================ */
    /* Final evaluation                                                  */
    /* ================================================================ */
    quiz: {
      intro: '<p>모듈 전체를 학습 목표별로 평가합니다. Turtle, SPARQL, Cypher 문항은 직접 작성하는 실기 문항입니다. 실행해 결과를 확인하며 풀 수 있지만, 채점은 제출할 때 한 번에 이루어집니다.</p><p class="small">복수 선택은 모두 맞아야 정답, 분류는 맞힌 비율만큼 부분 점수, 실기 문항은 결과(또는 트리플 집합, 테스트)가 모두 맞아야 정답입니다. 통과 기준: 전체 80% 이상 + 각 학습 목표 75% 이상.</p>',
      passScore: 0.8,
      loPassScore: 0.75,
      passMessage: '<strong>통과했습니다.</strong> 다섯 가지 학습 목표를 모두 달성했습니다. Module 4에서는 이번에 CONSTRUCT 규칙으로 손수 만들던 결론들을 RDFS의 표준 어휘가 어떻게 자동으로 만들어 내는지(추론) 배웁니다.',
      failMessage: '<strong>아직 통과 기준에 이르지 못했습니다.</strong> 보강이 필요한 학습 목표와 복습할 레슨을 확인하고, 문항별 해설과 모범 답안을 읽은 뒤 다시 응시하세요.',
      objectives: {
        LO1: { short: 'LO1 · 트리플과 Turtle', text: '트리플·URI·네임스페이스·블랭크 노드로 표현하고 Turtle로 직렬화', review: 'turtle' },
        LO2: { short: 'LO2 · 병합과 URI', text: '그래프 병합에서 URI가 식별자로서 하는 역할 설명', review: 'merge' },
        LO3: { short: 'LO3 · 고차 관계', text: 'reification과 n-ary 관계를 표현하고 LPG 관계 속성과 비교', review: 'higher-order' },
        LO4: { short: 'LO4 · SELECT/CONSTRUCT/ASK', text: 'SPARQL SELECT/CONSTRUCT/ASK를 쓰고 CONSTRUCT를 규칙으로 활용', review: 'construct' },
        LO5: { short: 'LO5 · Cypher와 SPARQL', text: '같은 질의를 Cypher와 SPARQL로 작성해 비교', review: 'compare' },
      },
      questions: [
        /* ---- LO1 ---- */
        {
          lo: 'LO1', type: 'turtle',
          q: '도서관 목록의 한 항목을 Turtle로 적으세요. 아래 트리플 여섯 개가 정확히 나와야 하고, 같은 주어는 <code>;</code>로 묶어야 합니다.<table><tr><th>주어</th><th>술어</th><th>목적어</th></tr><tr><td><code>:Book42</code></td><td><code>rdf:type</code></td><td><code>:Book</code></td></tr><tr><td><code>:Book42</code></td><td><code>:title</code></td><td>독일어 문자열 "Demian"</td></tr><tr><td><code>:Book42</code></td><td><code>:title</code></td><td>한국어 문자열 "데미안"</td></tr><tr><td><code>:Book42</code></td><td><code>:published</code></td><td>정수 1919</td></tr><tr><td><code>:Book42</code></td><td><code>:author</code></td><td><code>:HermannHesse</code></td></tr><tr><td><code>:HermannHesse</code></td><td><code>rdfs:label</code></td><td>문자열 "Hermann Hesse"</td></tr></table>',
          starter: `@prefix : <http://example.org/library#> .
@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .

`,
          solution: `@prefix : <http://example.org/library#> .
@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .

:Book42 a :Book ;
    :title "Demian"@de , "데미안"@ko ;
    :published 1919 ;
    :author :HermannHesse .
:HermannHesse rdfs:label "Hermann Hesse" .`,
          require: [{ re: ';', msg: '같은 주어의 트리플은 <code>;</code>로 이어 쓰세요.' }],
          explain: '언어 태그(<code>@de</code>, <code>@ko</code>)가 다른 두 제목은 서로 다른 리터럴이라 트리플이 둘이고, <code>,</code>로 이을 수 있습니다. 연도는 따옴표 없이 써야 정수입니다. <code>a</code>는 <code>rdf:type</code>의 약칭이라 <code>rdf:</code> 선언이 필요 없습니다.',
        },
        {
          lo: 'LO1', type: 'single',
          q: '다음 중 트리플 <code>ex:Kim ex:speaks ex:Korean</code>, <code>ex:Kim ex:speaks ex:English</code>, <code>ex:Kim ex:livesIn ex:Seoul</code> <strong>세 개만</strong> 정확히 나타내는 Turtle은?',
          options: [
            '<code>ex:Kim ex:speaks ex:Korean , ex:English ; ex:livesIn ex:Seoul .</code>',
            '<code>ex:Kim ex:speaks ex:Korean ; ex:English , ex:livesIn ex:Seoul .</code>',
            '<code>ex:Kim ex:speaks ex:Korean , ex:English , ex:livesIn ex:Seoul .</code>',
            '<code>ex:Kim ex:speaks ( ex:Korean ex:English ) ; ex:livesIn ex:Seoul .</code>',
          ],
          answer: 0,
          explain: '<code>,</code>는 주어와 술어를 공유해 목적어만 잇고, <code>;</code>는 주어만 공유해 술어와 목적어를 잇습니다. 둘째는 <code>;</code> 뒤에 술어 자리로 <code>ex:English</code>가 와서 다른 트리플이 됩니다. 셋째는 <code>ex:livesIn</code>을 목적어로 읽어 오류입니다. 넷째는 목록을 만들어 트리플이 3개가 아니라 6개가 됩니다(목록이 블랭크 노드 칸으로 펼쳐짐).',
        },
        {
          lo: 'LO1', type: 'match',
          q: 'Turtle의 각 항은 어떤 종류의 RDF 항일까요?',
          categories: ['IRI', '리터럴', '블랭크 노드'],
          items: [
            { t: '<code>&lt;http://example.org/lib#Book42&gt;</code>', a: 0 },
            { t: '<code>lib:Book42</code> (접두사 선언이 있는 문서에서)', a: 0 },
            { t: '<code>"1919"^^xsd:gYear</code>', a: 1 },
            { t: '<code>_:donor</code>', a: 2 },
            { t: '<code>[ a lib:Person ]</code>', a: 2 },
            { t: '<code>"데미안"@ko</code>', a: 1 },
            { t: '<code>a</code> (술어 자리에서)', a: 0 },
          ],
          explain: '접두사 이름은 IRI를 줄여 쓴 것이고, <code>a</code>도 <code>rdf:type</code>이라는 IRI의 약칭입니다. 데이터 타입이나 언어 태그가 붙은 따옴표 값은 리터럴입니다. <code>_:</code> 레이블과 <code>[ … ]</code>는 블랭크 노드입니다.',
        },
        {
          lo: 'LO1', type: 'single',
          q: '박물관이 "1890년에 이 그림을 기증한, 이름이 기록되지 않은 기증자"를 기록하려 합니다. 이 기증자에 대해서는 이 기록 말고 다른 데이터가 가리킬 일이 없습니다. 가장 알맞은 표현은?',
          options: [
            '<code>ex:Painting7 ex:donatedBy [ a ex:Person ; ex:donationYear 1890 ] .</code>처럼 블랭크 노드로',
            '<code>ex:Painting7 ex:donatedBy "unknown" .</code>처럼 문자열로',
            '<code>ex:Painting7 ex:donatedBy ex:UnknownDonor .</code>처럼 모든 미상 기증자가 함께 쓰는 IRI로',
            '정체를 모르므로 기록하지 않는다',
          ],
          answer: 0,
          explain: '블랭크 노드는 "그런 사람이 존재한다"를 말하면서 정체를 아는 척하지 않습니다. 문자열 "unknown"은 사람이 아니라 글자를 목적어로 만들어 그 사람에 대해 더 말할 수 없게 하고, 공용 IRI <code>ex:UnknownDonor</code>를 쓰면 서로 다른 미상 기증자들이 병합 후 한 사람으로 합쳐지는 잘못된 결론이 생깁니다. 다른 데이터에서 가리킬 일이 생기면 그때 URI를 줍니다.',
        },
        {
          lo: 'LO1', type: 'single',
          q: '다음 Turtle은 트리플 몇 개를 나타낼까요?<pre><code>ex:Team1 ex:name "Blue" ;\n    ex:members ( ex:Ann ex:Bo ) ;\n    ex:coach [ ex:name "Cy" ] .</code></pre>',
          options: ['8개', '4개', '5개', '6개'],
          answer: 0,
          explain: '<code>ex:name</code> 1 + <code>ex:members</code> 1(목록 첫 칸으로) + 목록 두 칸 × (<code>rdf:first</code>, <code>rdf:rest</code>) 4 + <code>ex:coach</code> 1(블랭크 노드로) + 코치의 <code>ex:name</code> 1 = 8개입니다.',
        },

        /* ---- LO2 ---- */
        {
          lo: 'LO2', type: 'single',
          q: '병원 A는 환자를 <code>http://a.example/patient/17</code>, 병원 B는 같은 환자를 <code>http://b.example/p/17</code>로 기록했습니다. 두 그래프를 병합한 뒤 "이 환자의 A 병원 처방과 B 병원 검사 결과"를 한 번에 찾는 질의가 실패했습니다. 원인과 대처로 가장 알맞은 것은?',
          options: [
            'URI가 달라 두 노드가 따로 남았다. 둘이 같은 사람이라는 것을 따로 선언하거나(예: owl:sameAs) 공통 식별자를 쓰기로 합의해야 한다.',
            '저장소의 병합 기능이 고장 났다. 끝의 번호 17이 같으므로 합쳐졌어야 한다.',
            '병합 전에 두 병원의 속성 목록 순서를 맞추지 않았다.',
            '환자를 블랭크 노드로 바꾸면 자동으로 합쳐진다.',
          ],
          answer: 0,
          explain: 'RDF는 URI가 정확히 같을 때만 합칩니다. URI의 일부가 비슷하다고 합치지 않고, 다른 URI가 같은 대상인지 모른다고 봅니다(비고유 이름 가정). 같음을 명시하는 것은 Module 4의 owl:sameAs 같은 도구의 몫입니다. 블랭크 노드는 오히려 절대 합쳐지지 않습니다.',
        },
        {
          lo: 'LO2', type: 'multi',
          q: '여러 출처의 RDF를 병합할 때 URI의 역할에 대해 옳은 것을 <strong>모두</strong> 고르세요.',
          options: [
            '전체 URI가 같은 노드는 출처가 달라도 하나로 합쳐진다.',
            '접두사 이름이 같으면(<code>lit:Hamlet</code>) 항상 같은 자원이다.',
            '이름 문자열 대신 URI로 식별하면 같은 이름의 다른 대상이 잘못 합쳐지는 것을 막을 수 있다.',
            'URI를 역참조할 수 없으면 병합에 쓸 수 없다.',
            '병합으로 어느 출처도 혼자서는 답할 수 없던 질문에 답할 수 있게 되는 것은, 출처들이 같은 URI를 통해 이어지기 때문이다.',
          ],
          answer: [0, 2, 4],
          explain: '병합의 근거는 전체 URI의 동일성입니다. 접두사 이름은 문서마다 다른 URI에 연결될 수 있어 그 자체로는 판단 근거가 아니고, 역참조 가능 여부는 병합과 상관없습니다. 공유 URI가 출처들을 잇는 접점이 되어 새로운 질문에 답할 수 있게 합니다.',
        },
        {
          lo: 'LO2', type: 'single',
          q: '세 문서의 선언입니다. A: <code>@prefix x: &lt;http://e.org/ns#&gt;</code> 후 <code>x:Kim</code>. B: <code>@prefix y: &lt;http://e.org/ns#&gt;</code> 후 <code>y:Kim</code>. C: <code>@prefix x: &lt;http://e.org/ns/&gt;</code> 후 <code>x:Kim</code>. 병합하면 김 씨를 나타내는 노드는 몇 개일까요?',
          options: ['2개', '1개', '3개', '알 수 없다'],
          answer: 0,
          explain: 'A와 B는 모두 <code>http://e.org/ns#Kim</code>으로 풀려 한 노드입니다. C는 <code>http://e.org/ns/Kim</code>(# 대신 /)이라 다른 URI입니다. 접두사 글자는 판단에 쓰이지 않고, URI는 한 글자만 달라도 다른 이름입니다.',
        },
        {
          lo: 'LO2', type: 'single',
          q: '연구팀이 수십억 트리플 규모의 공개 생물학 데이터를 복사하지 않고, 자기 실험 데이터의 유전자 ID와 맞춰 그 유전자의 기능 설명을 가져오려 합니다. 공개 데이터는 SPARQL 엔드포인트로 제공됩니다. 알맞은 방법은?',
          options: [
            '자기 데이터에 대한 질의 안에서 <code>SERVICE &lt;엔드포인트&gt; { … }</code>로 기능 설명 패턴을 보낸다. 가능하면 유전자를 공통 URI(또는 정확한 대응 링크)로 잇는다.',
            '공개 데이터 전체를 내려받아 자기 저장소에 병합한 뒤 질의한다.',
            '유전자 이름 문자열로 공개 데이터 전체를 검색한다.',
            'RDF로는 불가능하므로 공개 데이터를 표로 바꿔 조인한다.',
          ],
          answer: 0,
          explain: '데이터가 너무 크거나 원격에만 있으면 질의 시점 연합(SERVICE)이 알맞습니다. 이때도 정확한 결과를 얻으려면 이름 문자열이 아니라 공통 URI나 <code>skos:exactMatch</code> 같은 정확한 연결로 잇는 것이 중요합니다. 같은 이름의 다른 대상이 섞이는 문제를 피할 수 있습니다.',
        },

        /* ---- LO3 ---- */
        {
          lo: 'LO3', type: 'sparql-tests', mode: 'data',
          q: '"앨리스는 2019년부터 2023년까지 Acme에서 엔지니어로 일했다"를 n-ary 패턴으로 적으세요. 고용(employment)을 자원 하나로 만들어 타입 <code>:Employment</code>를 주고, <code>:employee :Alice</code>, <code>:employer :Acme</code>, <code>:role "Engineer"</code>, <code>:from 2019</code>, <code>:to 2023</code>(연도는 정수)을 답니다.',
          starter: `@prefix : <http://example.org/hr#> .

:Alice :worksFor :Acme .
`,
          solution: `@prefix : <http://example.org/hr#> .

:Job1 a :Employment ;
    :employee :Alice ;
    :employer :Acme ;
    :role "Engineer" ;
    :from 2019 ;
    :to 2023 .`,
          tests: [
            { name: '고용 자원이 있다', query: 'ASK { ?e a :Employment ; :employee :Alice ; :employer :Acme }', expect: true },
            { name: '직무와 기간이 같은 고용 자원에 달려 있다', query: 'SELECT ?role ?from ?to WHERE { ?e a :Employment ; :employee :Alice ; :role ?role ; :from ?from ; :to ?to }', expect: [['"Engineer"', 2019, 2023]] },
            { name: '2020년에 Acme에서 일한 사람을 찾을 수 있다', query: 'SELECT ?who WHERE { ?e :employer :Acme ; :employee ?who ; :from ?f ; :to ?t . FILTER (?f <= 2020 && ?t >= 2020) }', expect: [[':Alice']] },
          ],
          explain: '고용이라는 사건을 자원으로 만들었기 때문에 기간·직무 같은 세부를 달 수 있고, "2020년에 일한 사람" 같은 질문에 답할 수 있습니다. LPG라면 <code>-[:WORKED_AT {role:\'Engineer\', from:2019, to:2023}]-&gt;</code>로 쓸 수 있지만, 고용을 다른 대상(부서, 계약서)과 이어야 하면 노드로 만듭니다.',
        },
        {
          lo: 'LO3', type: 'single',
          q: '센서 데이터 플랫폼이 "온도계 T7이 오전 9시에 21.5도를 쟀다"는 측정과, "이 측정값은 업체 B의 게이트웨이가 보고했고 신뢰도는 0.6이다"를 함께 기록하려 합니다. 가장 알맞은 조합은?',
          options: [
            '측정은 n-ary 자원(센서·시각·값을 묶은 관측 자원)으로, 보고 출처와 신뢰도는 그 관측 자원(또는 그에 대한 문장)에 대한 진술로 단다.',
            '측정을 <code>ex:T7 ex:temperature 21.5</code> 한 트리플로 적고, 시각과 출처는 생략한다.',
            '모두 reification으로만 적으면 원래 측정값도 자동으로 주장된다.',
            '시각·값·출처를 한 문자열 <code>"09:00 21.5 B 0.6"</code>에 넣는다.',
          ],
          answer: 0,
          explain: '측정은 참여 요소(센서, 시각, 값)가 여럿인 사건이라 n-ary 자원이 맞고, 출처·신뢰도는 그 기록에 대한 말이므로 자원이 된 관측(또는 reification한 문장)에 답니다. reification은 원래 트리플을 주장하지 않으며, 문자열에 몰아넣으면 질의할 수 없습니다.',
        },
        {
          lo: 'LO3', type: 'sparql', dataset: 'provenance',
          q: '신뢰도(<code>src:trust</code>)가 <strong>0.5보다 큰</strong> 출처가 말한 주장만 골라, 주장된 트리플의 주어와 목적어(<code>?s ?o</code>)를 구하세요. 술어는 <code>lit:wrote</code>로 정해져 있습니다.',
          starter: `SELECT ?s ?o WHERE {
  ?s lit:wrote ?o .
}`,
          solution: `SELECT ?s ?o WHERE {
  ?source src:says ?st ;
          src:trust ?t .
  FILTER (?t > 0.5)
  ?st rdf:subject ?s ;
      rdf:predicate lit:wrote ;
      rdf:object ?o .
}`,
          explain: '신뢰하는 출처(백과사전 A)가 말한 두 주장(셰익스피어–햄릿, 셰익스피어–맥베스)만 나옵니다. 시작 질의는 reification된 주장이 아니라 직접 주장된 트리플(셰익스피어–리어 왕)만 찾습니다. reification 덕분에 "누가 말했나"를 기준으로 무엇을 믿을지 질의에서 정할 수 있습니다.',
        },
        {
          lo: 'LO3', type: 'match',
          q: 'LPG의 관계 속성, RDF n-ary, RDF reification을 비교한 설명입니다. 각 설명은 어느 것에 해당할까요?',
          categories: ['LPG 관계 속성', 'RDF n-ary', 'RDF reification'],
          items: [
            { t: '연결 하나에 속성을 바로 달 수 있어 가장 간결하다.', a: 0 },
            { t: '원래의 트리플을 주장하지 않는다.', a: 2 },
            { t: '사건을 자원으로 만들어 참여자 여럿과 세부를 단다. LPG의 "사실을 노드로"와 같은 생각이다.', a: 1 },
            { t: '단서에서 다른 노드로 관계를 그을 수 없다.', a: 0 },
            { t: '<code>rdf:subject</code>, <code>rdf:predicate</code>, <code>rdf:object</code>라는 표준 어휘를 쓴다.', a: 2 },
          ],
          explain: 'LPG 관계 속성은 간결하지만 관계에서 다른 노드로 관계를 그을 수 없습니다. n-ary는 사건을 자원으로, reification은 문장을 자원으로 만들며 reification은 원래 트리플을 주장하지 않습니다.',
        },

        /* ---- LO4 ---- */
        {
          lo: 'LO4', type: 'sparql', dataset: 'movies',
          q: '<strong>1950년대(1950–1959년)</strong>에 개봉한 영화의 제목(<code>?title</code>)과 감독 이름(<code>?director</code>)을 구하세요. 영화의 개봉 연도는 <code>:year</code>(정수)입니다.',
          starter: `SELECT ?title ?director WHERE {
  ?m a :Movie ;
     rdfs:label ?title .
}`,
          solution: `SELECT ?title ?director WHERE {
  ?m a :Movie ;
     rdfs:label ?title ;
     :year ?y ;
     :directedBy ?d .
  ?d rdfs:label ?director .
  FILTER (?y >= 1950 && ?y <= 1959)
}`,
          explain: '네 편(〈자이언트〉, 〈에덴의 동쪽〉, 〈이유 없는 반항〉, 〈수색자〉)입니다. 연도 패턴으로 <code>?y</code>에 값을 준 다음 FILTER로 걸렀고, 감독 이름은 감독 자원의 <code>rdfs:label</code> 트리플로 가져왔습니다.',
        },
        {
          lo: 'LO4', type: 'sparql-tests', mode: 'query', dataset: 'movies',
          q: '같은 영화에 출연한 <strong>서로 다른</strong> 두 사람 사이에 <code>:coStarredWith</code> 관계를 <strong>양방향으로</strong> 만드는 <code>CONSTRUCT</code> 규칙을 쓰세요. 출연은 <code>?person :playedIn ?movie</code>입니다.',
          starter: `CONSTRUCT { ?a :coStarredWith ?b }
WHERE { ?a :playedIn ?m . }`,
          solution: `CONSTRUCT { ?a :coStarredWith ?b }
WHERE {
  ?a :playedIn ?m .
  ?b :playedIn ?m .
  FILTER (?a != ?b)
}`,
          tests: [
            { name: '두 사람이 한 영화에', data: '@prefix : <http://example.org/movies#> .\n:A :playedIn :M . :B :playedIn :M . :C :playedIn :N .', expect: ':A :coStarredWith :B .\n:B :coStarredWith :A .' },
            { name: '두 영화를 함께 해도 관계는 한 쌍', data: '@prefix : <http://example.org/movies#> .\n:A :playedIn :M , :N . :B :playedIn :M , :N .', expect: ':A :coStarredWith :B .\n:B :coStarredWith :A .' },
            { name: '혼자 출연하면 아무것도 만들지 않는다', data: '@prefix : <http://example.org/movies#> .\n:A :playedIn :M .', expect: '' },
          ],
          explain: '두 출연 패턴을 같은 <code>?m</code>으로 잇고, 자기 자신과의 짝을 FILTER로 뺐습니다. 양방향은 SPARQL이 (a, b)와 (b, a)를 모두 찾아 주므로 저절로 생깁니다. 같은 쌍이 두 영화에서 맞아도 결과는 트리플 <em>집합</em>이라 한 번만 남습니다.',
        },
        {
          lo: 'LO4', type: 'single',
          q: '어느 데이터에 직원 3명이 있고, 그중 2명만 <code>:phone</code> 트리플이 있습니다(한 사람에 하나씩). <code>SELECT ?e ?p WHERE { ?e a :Employee . OPTIONAL { ?e :phone ?p } }</code>의 결과는?',
          options: [
            '3행. 전화번호가 없는 직원의 <code>?p</code>는 바인딩 없음',
            '2행. 전화번호가 없는 직원은 빠진다',
            '3행. 전화번호가 없는 직원의 <code>?p</code>는 빈 문자열 ""',
            '5행. 직원 3명과 전화번호 2개를 따로 나열한다',
          ],
          answer: 0,
          explain: 'OPTIONAL은 맞지 않아도 행을 없애지 않고, 맞지 않은 변수는 바인딩 없음으로 둡니다. 빈 문자열 같은 값을 만들어 넣지 않습니다. OPTIONAL이 없었다면 2행입니다.',
        },
        {
          lo: 'LO4', type: 'single',
          q: '규칙 <code>CONSTRUCT { ?x a :Manager } WHERE { ?y :reportsTo ?x }</code>를 조직 데이터에 적용했더니, 인턴의 멘토 역할로 <code>:reportsTo</code>가 기록된 선임 엔지니어들까지 관리자가 되었습니다. 이 현상을 가장 잘 설명하는 것은?',
          options: [
            '규칙은 패턴에 맞는 모든 경우에 적용된다. 적용 대상을 제한하는 조건(예: <code>?y a :Employee</code>, <code>?x :hasRole :TeamLead</code>)을 WHERE에 더하거나 속성을 더 세분해야 한다.',
            'CONSTRUCT는 원래 무작위로 결과를 만든다.',
            '틀에 <code>?y</code>를 넣지 않았기 때문이다.',
            'SPARQL 규칙은 한 번만 적용되므로 생긴 오류다.',
          ],
          answer: 0,
          explain: 'CONSTRUCT 규칙은 "이것을 보면 저것을"이라서, "이것"의 패턴이 의도보다 넓으면 결론도 넓어집니다(<code>:hasFather</code>→<code>:hasSon</code>에서 딸까지 아들이 된 것과 같은 문제). 조건으로 범위를 좁히거나, 서로 다른 의미를 한 속성에 섞어 쓰지 않도록 모델을 고칩니다.',
        },
        {
          lo: 'LO4', type: 'single',
          q: '병합된 고객 그래프에서 <code>ASK { :Kim :hasOverdueInvoice ?i }</code>가 <code>false</code>를 돌려주었습니다. 맞는 해석은?',
          options: [
            '이 그래프에는 김 씨의 연체 청구서 트리플이 없다. 실제로 연체가 없다고 결론 내리려면 데이터가 완전하다는 근거가 따로 필요하다.',
            '김 씨는 연체 청구서가 없다는 것이 증명되었다.',
            '질의 오류다. ASK에는 변수를 쓸 수 없다.',
            '김 씨라는 고객이 데이터에 없다.',
          ],
          answer: 0,
          explain: 'ASK는 패턴이 이 그래프에서 한 번이라도 맞는지만 봅니다. false는 "이 데이터에서 찾지 못했다"이고, 열린 세계에서는 "사실이 아니다"를 뜻하지 않습니다. 김 씨가 데이터에 있는지는 이 질의가 알려 주지 않습니다.',
        },

        /* ---- LO5 ---- */
        {
          lo: 'LO5', type: 'cypher', dataset: 'moviesLPG',
          q: '<span class="lang-tag cypher">Cypher</span> 나탈리 우드와 <strong>같은 영화에 출연한 다른 사람들의 이름</strong>을 중복 없이 구하세요.',
          starter: `MATCH (n:Actor {name:'Natalie Wood'})
RETURN n.name`,
          solution: `MATCH (n:Actor {name:'Natalie Wood'})-[:PLAYED_IN]->(m)<-[:PLAYED_IN]-(co)
RETURN DISTINCT co.name`,
          explain: '〈이유 없는 반항〉의 제임스 딘·살 미네오·데니스 호퍼와 〈수색자〉의 존 웨인, 네 명입니다. 한 MATCH 패턴 안에서 같은 관계를 다시 쓰지 않으므로 나탈리 우드 자신은 나오지 않습니다.',
        },
        {
          lo: 'LO5', type: 'sparql', dataset: 'movies',
          q: '<span class="lang-tag sparql">SPARQL</span> 위와 같은 질문을 SPARQL로 쓰세요. 나탈리 우드(<code>:NatalieWood</code>)와 같은 영화에 출연한 <strong>다른</strong> 사람들의 이름(<code>rdfs:label</code>)을 중복 없이 구합니다.',
          starter: `SELECT ?name WHERE {
  :NatalieWood :playedIn ?m .
}`,
          solution: `SELECT DISTINCT ?name WHERE {
  :NatalieWood :playedIn ?m .
  ?co :playedIn ?m ;
      rdfs:label ?name .
  FILTER (?co != :NatalieWood)
}`,
          explain: 'Cypher와 같은 네 명입니다. SPARQL은 같은 트리플이 두 패턴에 모두 맞는 것을 막지 않으므로 나탈리 우드 자신을 FILTER로 빼야 합니다. 이름은 <code>rdfs:label</code> 트리플로 가져옵니다.',
        },
        {
          lo: 'LO5', type: 'single',
          q: '동료가 Cypher 질의 <code>MATCH (a:Person)-[:KNOWS]-&gt;(f)&lt;-[:KNOWS]-(b) RETURN a, b</code>를 SPARQL <code>SELECT ?a ?b WHERE { ?a a :Person . ?a :knows ?f . ?b :knows ?f . }</code>로 옮겼더니, SPARQL 결과에만 <code>?a</code>와 <code>?b</code>가 같은 행이 있었습니다. 이유와 고침은?',
          options: [
            'Cypher는 한 패턴 안에서 같은 관계를 두 번 쓰지 않지만 SPARQL은 같은 트리플이 두 패턴에 모두 맞을 수 있다. <code>FILTER (?a != ?b)</code>를 더한다.',
            'SPARQL 엔진의 버그다. 두 질의는 같은 결과를 내야 한다.',
            'SPARQL에서는 변수 이름이 다르면 다른 값이어야 하는데, 데이터가 잘못되었다.',
            'Cypher에 <code>DISTINCT</code>가 없어서 생긴 차이다.',
          ],
          answer: 0,
          explain: 'Cypher의 관계 고유성(한 MATCH 패턴 안에서 관계 재사용 금지)이 a ≠ b를 사실상 보장했습니다. SPARQL에는 그런 규칙이 없고, 서로 다른 변수도 같은 값에 묶일 수 있습니다. 같은 뜻을 내려면 조건을 명시합니다.',
        },
        {
          lo: 'LO5', type: 'single',
          q: 'Cypher 질의 <code>MATCH (c:Customer)-[:PLACED]-&gt;(o:Order) RETURN c.name, count(o)</code>와 같은 뜻의 SPARQL은?',
          options: [
            '<code>SELECT ?name (COUNT(?o) AS ?n) WHERE { ?c a :Customer ; :placed ?o ; rdfs:label ?name . ?o a :Order } GROUP BY ?name</code>',
            '<code>SELECT ?name COUNT(?o) WHERE { ?c a :Customer ; :placed ?o ; rdfs:label ?name . ?o a :Order }</code>',
            '<code>SELECT ?name (COUNT(?o) AS ?n) WHERE { ?c a :Customer ; :placed ?o ; rdfs:label ?name . ?o a :Order }</code>',
            '<code>SELECT ?c.name (COUNT(?o) AS ?n) WHERE { ?c :placed ?o } GROUP BY ?c</code>',
          ],
          answer: 0,
          explain: 'SPARQL에서는 집계에 <code>(COUNT(…) AS ?n)</code>으로 이름을 붙이고, 그대로 SELECT하는 변수는 GROUP BY로 명시합니다. GROUP BY가 빠지면 오류입니다. <code>?c.name</code> 같은 속성 접근 문법은 SPARQL에 없고, 이름은 트리플 패턴(<code>rdfs:label</code>)으로 가져옵니다. 레이블 <code>:Customer</code>, <code>:Order</code>는 <code>a</code> 트리플이 됩니다.',
        },
        {
          lo: 'LO5', type: 'match',
          q: '각 요구 사항은 어느 쪽 언어에서 더 직접적으로 표현될까요?',
          categories: ['Cypher가 더 직접적', 'SPARQL이 더 직접적'],
          items: [
            { t: '두 사람 사이의 최단 경로와 그 길이를 결과로 돌려받기', a: 0 },
            { t: '질의 결과를 새 RDF 그래프로 만들어 다른 데이터와 병합하기', a: 1 },
            { t: '"데이터에 어떤 속성들이 쓰였나"를 패턴의 술어 자리 변수로 묻기', a: 1 },
            { t: '원격 엔드포인트의 데이터를 한 질의 안에서 함께 묻기', a: 1 },
            { t: '관계에 달린 가중치로 조건 걸기', a: 0 },
          ],
          explain: '경로를 값으로 다루고(<code>shortestPath</code>, <code>length(p)</code>) 관계 속성을 바로 쓰는 것은 LPG/Cypher의 강점입니다. 결과를 그래프로 돌려주고(CONSTRUCT), 술어도 변수로 묻고, 원격 데이터와 연합(SERVICE)하는 것은 웹 데이터를 위해 만든 RDF/SPARQL의 강점입니다. SPARQL 프로퍼티 경로는 끝점만 돌려줍니다.',
        },
      ],
    },
  };
})();
