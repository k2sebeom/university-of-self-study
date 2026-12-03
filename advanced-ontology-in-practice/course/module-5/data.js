/* Module 5 — 확인 문제와 최종 평가 */
(function () {
  const Q = '@prefix q: <http://example.org/questionnaire#> .\n@prefix d: <http://example.org/data#> .\n';
  const BB = '@prefix : <http://example.org/baseball#> .\n';

  window.MODULE_DATA = {
    checks: {
      /* ---------------- Lesson 1 ---------------- */
      'c1-svf': {
        type: 'single',
        q: '<code>:MajorLeaguePlayer owl:equivalentClass (:playsFor some :MajorLeagueTeam)</code>이고 <code>:Yankees a :MajorLeagueTeam</code>입니다. 다음 중 OWL 추론기가 <code>:MajorLeaguePlayer</code>의 원소라고 결론 내는 것은?',
        options: [
          '<code>:Lee a :BaseballPlayer</code>만 적힌 <code>:Lee</code>',
          '<code>:Park :playsFor :Yankees , :Bears</code>인 <code>:Park</code>은 값 하나가 메이저리그 팀이 아니므로 원소가 아니다',
          '<code>:Jeter :playsFor :Yankees</code>인 <code>:Jeter</code>',
          '<code>:Kim :playsFor :Tigers</code>인 <code>:Kim</code> (<code>:Tigers</code>의 타입은 적혀 있지 않음)',
        ],
        answer: 2,
        fb: [
          '야구 선수라는 사실만으로는 메이저리그 팀에서 뛴다는 근거가 없습니다.',
          'someValuesFrom은 "적어도 하나"입니다. 다른 값이 무엇이든 <code>:Yankees</code> 하나로 충분하므로 <code>:Park</code>도 원소입니다.',
          null,
          '<code>:Tigers</code>가 메이저리그 팀인지 알 수 없으므로 조건을 만족한다고 증명할 수 없습니다. 열린 세계에서는 "모름"이지 "아님"도 아닙니다.',
        ],
        explain: 'someValuesFrom 규칙은 <code>?x ?p ?y . ?y a ?C</code>가 모두 알려졌을 때만 <code>?x</code>를 원소로 분류합니다. 값 하나만 C에 속하면 되고, 나머지 값은 상관없습니다.',
      },
      'c1-direction': {
        type: 'single',
        q: '"태양 둘레를 도는 것은 모두 태양계 천체다"를 표현하려 합니다. 그래서 새 데이터 <code>:Ceres :orbits :TheSun</code>이 들어오면 <code>:Ceres a :SolarBody</code>가 추론되기를 원합니다. 제한 <code>R = (:orbits value :TheSun)</code>과 <code>:SolarBody</code>를 어떻게 이어야 하나요? (가장 약한 선언을 고르세요.)',
        options: [
          '<code>:orbits rdfs:domain :SolarBody</code>로 써야 하며 제한으로는 할 수 없다',
          '<code>R rdfs:subClassOf :SolarBody</code>',
          '<code>:SolarBody rdfs:subClassOf R</code>',
          '<code>:SolarBody owl:equivalentClass R</code>만 가능하다',
        ],
        answer: 1,
        fb: [
          'domain은 <code>:orbits</code>를 쓰는 <em>모든</em> 트리플에 적용됩니다. 달이 지구를 돌면 달까지 태양계 천체가 됩니다. 목적어가 태양일 때만 적용하려면 제한이 필요합니다.',
          null,
          '이것은 "태양계 천체는 모두 태양 둘레를 돈다"입니다. 추론 방향이 반대라서 케레스가 태양계 천체임을 알아낼 수 없습니다.',
          '<code>equivalentClass</code>도 원하는 추론을 내지만, 반대 방향의 주장까지 더하는 더 강한 선언입니다. 필요한 것은 한 방향뿐입니다.',
        ],
        explain: '<code>A rdfs:subClassOf B</code>는 "A의 원소이면 B의 원소"라는 한 방향 규칙입니다. 데이터(태양 둘레를 돈다)에서 클래스(태양계 천체)로 가려면 제한이 하위 쪽에 있어야 합니다.',
      },
      'p1-answered': {
        type: 'infer-predict', profile: 'owl', only: ['rdf:type'],
        q: 'OWL 추론기가 이 데이터에서 <strong>새로</strong> 만드는 <code>rdf:type</code> 트리플 중, 이름 있는 클래스에 대한 것을 모두 적으세요. (이름 없는 제한 클래스에 대한 타입은 적지 않습니다.)',
        data: Q + `
q:hasSelectedOption rdfs:subPropertyOf q:hasOption .
q:AnsweredQuestion owl:equivalentClass
    [ a owl:Restriction ; owl:onProperty q:hasSelectedOption ; owl:someValuesFrom q:Answer ] .
q:AnsweredQuestion rdfs:subClassOf q:Question .

d:Q1 q:hasOption d:A1 , d:A2 ; q:hasSelectedOption d:A1 .
d:Q2 a q:Question ; q:hasOption d:A3 .
d:Q3 a q:Question ; q:hasSelectedOption d:X3 .
d:Q4 a q:AnsweredQuestion .
d:A1 a q:Answer .  d:A2 a q:Answer .  d:A3 a q:Answer .`,
        starter: '# 예: d:Something a q:SomeClass .\n',
        hint: '선택된 선택지가 <code>q:Answer</code>로 알려진 질문만 조건을 만족합니다. 답한 질문은 질문이기도 합니다. 이미 주장된 타입은 빼세요.',
        explain: '새 트리플은 3개입니다. <code>d:Q1</code>은 선택한 <code>d:A1</code>이 답이므로 답한 질문이 되고, subClassOf로 질문이 됩니다. <code>d:Q2</code>는 선택한 것이 없고, <code>d:Q3</code>의 <code>d:X3</code>은 답인지 알 수 없어 분류되지 않습니다. <code>d:Q4</code>는 답한 질문이라고 주장되어 있으므로 질문이라는 타입만 새로 생깁니다. 반대로 <code>d:Q4</code>가 무엇을 골랐는지는 알 수 없습니다(이름 없는 값이 있다는 것만 압니다).',
      },
      't1-majorleague': {
        type: 'infer-tests', profile: 'owl',
        q: '"메이저리그 선수란 메이저리그 팀에서 뛰는 <em>야구 선수</em>다"를 <code>:MajorLeaguePlayer</code>의 정의로 쓰세요. 데이터만 보고 분류되어야 하고, 메이저리그 선수라고 주장된 사람은 야구 선수이기도 해야 합니다. 메이저리그 팀에서 뛰는 것으로 보이지만 야구 선수라고 알려지지 않은 개체(팀 마스코트)는 분류되면 안 됩니다.',
        data: BB + `
:AmericanLeagueTeam rdfs:subClassOf :MajorLeagueTeam .
:Yankees a :MajorLeagueTeam .   :RedSox a :AmericanLeagueTeam .   :Bisons a :MinorLeagueTeam .

:Jeter  a :BaseballPlayer ; :playsFor :Yankees .
:Ortiz  a :BaseballPlayer ; :playsFor :RedSox .
:Rookie a :BaseballPlayer ; :playsFor :Bisons .
:Wally  :playsFor :RedSox .                       # 마스코트
:Ruth   a :MajorLeaguePlayer .`,
        starter: BB + '\n:MajorLeaguePlayer rdfs:subClassOf\n    [ a owl:Restriction ; owl:onProperty :playsFor ; owl:someValuesFrom :MajorLeagueTeam ] .\n',
        solution: BB + '\n:MajorLeaguePlayer owl:equivalentClass\n    [ owl:intersectionOf ( :BaseballPlayer\n        [ a owl:Restriction ; owl:onProperty :playsFor ; owl:someValuesFrom :MajorLeagueTeam ] ) ] .\n',
        forbid: [{ re: '\\b(Jeter|Ortiz|Rookie|Wally|Ruth)\\b', msg: '개별 선수에 대한 트리플을 쓰지 말고 클래스 정의만으로 해결하세요.' }],
        tests: [
          { name: '양키스의 지터는 메이저리그 선수', query: 'ASK { :Jeter a :MajorLeaguePlayer }', expect: true },
          { name: '하위 클래스 팀(레드삭스)의 오티즈도', query: 'ASK { :Ortiz a :MajorLeaguePlayer }', expect: true },
          { name: '마이너리그 선수는 아님', query: 'ASK { :Rookie a :MajorLeaguePlayer }', expect: false },
          { name: '마스코트는 아님', query: 'ASK { :Wally a :MajorLeaguePlayer }', expect: false },
          { name: '메이저리그 선수라고 주장된 루스는 야구 선수', query: 'ASK { :Ruth a :BaseballPlayer }', expect: true },
        ],
        hint: '데이터로 분류하려면 <code>equivalentClass</code>, "야구 선수<em>이면서</em> …"는 <code>owl:intersectionOf ( … )</code>입니다. 리스트 안에 이름 있는 클래스와 제한을 함께 넣을 수 있습니다.',
        explain: '시작 코드는 방향이 반대(<code>subClassOf</code>)라 아무도 분류되지 않습니다. 제한만으로 <code>equivalentClass</code>를 쓰면 마스코트까지 분류됩니다. 자연어 정의에 숨은 교집합을 드러내야 둘 다 해결됩니다. 교집합은 각 구성 클래스의 하위 클래스이므로 루스는 야구 선수이기도 합니다.',
      },

      /* ---------------- Lesson 2 ---------------- */
      'c2-direction': {
        type: 'match',
        q: '각 추론이 어느 제한에서 나오는지 분류하세요. (<code>R</code>은 <code>:p</code>에 대한 제한)',
        categories: ['someValuesFrom', 'allValuesFrom', 'hasValue'],
        items: [
          { t: '<code>:x :p :y . :y a :C</code> ⇒ <code>:x a R</code>', a: 0 },
          { t: '<code>:x a R . :x :p :y</code> ⇒ <code>:y a :C</code>', a: 1 },
          { t: '<code>:x a R</code> ⇒ <code>:x :p :v</code> (특정 값)', a: 2 },
          { t: '값이 하나도 없는 개체도 R의 원소일 수 있다', a: 1 },
          { t: '<code>:x a R</code>이면 이름은 몰라도 C에 속하는 값이 반드시 있다', a: 0 },
          { t: '<code>:x :p :v</code> ⇒ <code>:x a R</code>, 그리고 그 반대도', a: 2 },
        ],
        explain: 'someValuesFrom은 값에서 주인으로(그리고 값의 존재를 약속), allValuesFrom은 주인에서 값으로(존재는 약속하지 않음), hasValue는 특정 값 하나와 양방향으로 추론됩니다.',
      },
      'p2-vegetarian': {
        type: 'infer-predict', profile: 'owl', only: ['rdf:type'],
        q: 'OWL 추론기가 새로 만드는 <code>rdf:type</code> 트리플 중 이름 있는 클래스에 대한 것을 모두 적으세요.',
        data: `@prefix : <http://example.org/food#> .

:Vegetarian rdfs:subClassOf
    [ a owl:Restriction ; owl:onProperty :eats ; owl:allValuesFrom :VegetarianFood ] .
:VegetarianFood rdfs:subClassOf :Food .
:eats rdfs:domain :Person .

:Ann a :Vegetarian ; :eats :Tofu , :Marzipan .
:Max :eats :Steak , :Tofu .
:Steak a :Food .`,
        starter: '# 예: :Something a :SomeClass .\n',
        hint: '제한은 채식주의자의 <code>:eats</code> 값에만 적용됩니다. domain은 <code>:eats</code>를 쓰는 모든 주어에 적용됩니다. 결론에 subClassOf를 한 번 더 적용하세요.',
        explain: '새 트리플은 6개입니다. 앤이 먹는 두부와 마지팬은 채식 음식, 따라서 음식이 됩니다. domain으로 앤과 맥스는 사람입니다. 맥스는 채식주의자가 아니므로 스테이크는 아무 타입도 새로 얻지 않습니다. 이것이 지역 range입니다. 두부가 채식 음식이 된 것은 앤 덕분이고, 맥스와는 관계없습니다.',
      },
      'c2-boys': {
        type: 'single',
        q: '<code>:ParentOfBoysOnly owl:equivalentClass (:hasChild only :Boy)</code>이고, 데이터에는 <code>:Diane :hasChild :Kevin . :Kevin a :Boy .</code>뿐입니다. OWL 추론기의 결론은?',
        options: [
          '<code>:Diane a :ParentOfBoysOnly</code>. 알려진 자녀가 모두 아들이기 때문',
          '<code>:Diane a :ParentOfBoysOnly</code>. 자녀가 하나뿐이라고 데이터에 나와 있기 때문',
          '모순이다. 딸이 있을 수도 있는데 아들만 두었다고 볼 수는 없기 때문',
          '<code>:Diane</code>이 <code>:ParentOfBoysOnly</code>인지 결론 내지 않는다',
        ],
        answer: 3,
        fb: [
          '열린 세계에서는 아직 듣지 못한 자녀(딸)가 있을 수 있습니다. 알려진 자녀가 모두 아들이라는 것만으로는 부족합니다.',
          '데이터에 트리플이 하나 있다는 것은 "자녀가 하나뿐"이라는 뜻이 아닙니다. 그렇게 말하려면 카디널리티로 세계를 닫아야 합니다(레슨 4).',
          '모순은 함께 참일 수 없는 주장이 있을 때만 생깁니다. 여기서는 그저 결론이 나오지 않을 뿐입니다.',
          null,
        ],
        explain: 'allValuesFrom의 원소라고 결론 내려면 <em>모든</em> 값이 C임을 알아야 합니다. 열린 세계에서는 모르는 값이 있을 수 있으므로, <code>(:hasChild max 1)</code> 같은 사실로 세계를 닫아야 합니다.',
      },
      't2-productline': {
        type: 'infer-tests', profile: 'owl',
        q: '표에서 바로 가져온 제품 데이터는 제품군을 문자열 <code>mfg:productLine</code>으로만 갖습니다. 다른 출처는 <code>rdf:type</code>으로 제품군을 알려 줍니다. <code>mfg:SafetyValve</code>("Safety valve")와 <code>mfg:PaperMachine</code>("Paper machine")을 정의해서, <strong>어느 쪽으로 들어온 데이터든</strong> 클래스와 문자열이 모두 갖춰지게 하세요.',
        data: `@prefix mfg: <http://example.org/mfg#> .

mfg:P1 mfg:productLine "Safety valve" .
mfg:P2 mfg:productLine "Paper machine" .
mfg:P3 mfg:productLine "Safety Valve" .     # 대소문자가 다름
mfg:P9 a mfg:PaperMachine .                 # 다른 출처`,
        starter: '@prefix mfg: <http://example.org/mfg#> .\n\nmfg:SafetyValve rdfs:subClassOf\n    [ a owl:Restriction ; owl:onProperty mfg:productLine ; owl:hasValue "Safety valve" ] .\n',
        solution: '@prefix mfg: <http://example.org/mfg#> .\n\nmfg:SafetyValve owl:equivalentClass\n    [ a owl:Restriction ; owl:onProperty mfg:productLine ; owl:hasValue "Safety valve" ] .\nmfg:PaperMachine owl:equivalentClass\n    [ a owl:Restriction ; owl:onProperty mfg:productLine ; owl:hasValue "Paper machine" ] .\n',
        forbid: [{ re: 'mfg:P\\d', msg: '개별 제품에 대한 트리플을 쓰지 말고 클래스 정의만으로 해결하세요.' }],
        tests: [
          { name: '문자열로 들어온 P1은 안전밸브', query: 'ASK { mfg:P1 a mfg:SafetyValve }', expect: true },
          { name: '문자열로 들어온 P2는 제지기', query: 'ASK { mfg:P2 a mfg:PaperMachine }', expect: true },
          { name: '타입으로 들어온 P9에 문자열이 생긴다', query: 'SELECT ?l WHERE { mfg:P9 mfg:productLine ?l }', expect: [['"Paper machine"']] },
          { name: '철자가 다른 P3은 분류되지 않는다', query: 'ASK { mfg:P3 a mfg:SafetyValve }', expect: false },
        ],
        hint: '양방향 추론이 필요하므로 <code>owl:equivalentClass</code>, 값 하나로 정의하므로 <code>owl:hasValue</code>입니다. 제품군마다 한 번씩.',
        explain: 'hasValue를 <code>equivalentClass</code>로 이으면 "문자열이 있으면 클래스", "클래스면 문자열"이 모두 성립해 두 표현이 언제나 일관됩니다. 시작 코드의 <code>subClassOf</code>는 클래스 → 문자열 방향만 있어서 표에서 온 행을 분류하지 못합니다. 리터럴은 정확히 같아야 하므로 P3은 걸러지지 않습니다. 정리할 데이터가 있다는 신호로 쓸 수 있습니다.',
      },

      /* ---------------- Lesson 3 ---------------- */
      'c3-union': {
        type: 'single',
        q: '<code>:JBallTeam owl:equivalentClass [ owl:unionOf ( :PacificLeagueTeam :CentralLeagueTeam ) ]</code>와 <code>:JBallTeam rdfs:subClassOf :BaseballTeam</code>가 있습니다. 개체에 대한 데이터가 하나도 없을 때 추론되는 것은?',
        options: [
          '<code>:PacificLeagueTeam rdfs:subClassOf :BaseballTeam</code>',
          '<code>:JBallTeam rdfs:subClassOf :PacificLeagueTeam</code>',
          '<code>:PacificLeagueTeam owl:disjointWith :CentralLeagueTeam</code>',
          '개체가 없으므로 아무것도 추론되지 않는다',
        ],
        answer: 0,
        fb: [
          null,
          '합집합은 구성 클래스보다 <em>큽니다</em>. 일본 야구팀이 모두 퍼시픽리그 팀일 수는 없습니다(센트럴리그 팀도 있으니까요).',
          '합집합은 두 클래스가 겹치는지에 대해 아무 말도 하지 않습니다. 서로소라는 것은 따로 선언해야 합니다.',
          '클래스 정의만으로 클래스 사이의 관계가 나옵니다(T-box 추론). 데이터는 필요 없습니다.',
        ],
        explain: '각 클래스는 합집합의 하위 클래스이므로 <code>:PacificLeagueTeam ⊑ :JBallTeam</code>, 여기에 subClassOf의 전이성을 더하면 <code>:PacificLeagueTeam ⊑ :BaseballTeam</code>입니다.',
      },
      'c3-complement': {
        type: 'single',
        q: '동료가 <code>:Vegetable owl:complementOf :Meat</code>로 "고기가 아닌 것은 채소"를 표현했습니다. 이 정의의 가장 큰 문제는?',
        options: [
          '고기와 채소가 서로소라는 것이 따로 선언되지 않아서 의미가 없다',
          '고기가 아닌 <em>모든 것</em>(사람, 자동차, 행성)이 채소의 원소가 된다',
          '<code>complementOf</code>는 리스트를 받아야 하므로 문법 오류다',
          '열린 세계에서는 여집합을 정의하는 것 자체가 허용되지 않는다',
        ],
        answer: 1,
        fb: [
          '클래스와 그 여집합은 정의상 서로소입니다. 따로 선언할 필요가 없습니다.',
          null,
          '<code>complementOf</code>는 클래스 하나를 받으므로 트리플 하나로 씁니다. 문법은 맞습니다.',
          '여집합은 OWL에서 정상적인 구문입니다. 다만 "타입이 없다"가 "여집합에 속한다"가 아닐 뿐입니다.',
        ],
        explain: '여집합은 "그 클래스에 속하지 않는 모든 것"입니다. 의도한 뜻은 <code>:Vegetable ≡ (:Food and (not :Meat))</code>처럼 교집합으로 범위를 좁혀야 나옵니다. 그래도 채소가 아닌 과일이 들어가므로, 이 정의 자체가 의도에 맞는지 다시 볼 필요가 있습니다.',
      },
      'c3-manchester': {
        type: 'single',
        q: '약식 표기 <code>(:Planet and (:orbits value :TheSun))</code>을 Turtle로 바르게 옮긴 것은?',
        options: [
          '<code>[ owl:intersectionOf ( :Planet [ a owl:Restriction ; owl:onProperty :orbits ; owl:someValuesFrom :TheSun ] ) ]</code>',
          '<code>:Planet owl:onProperty :orbits ; owl:hasValue :TheSun .</code>',
          '<code>[ owl:intersectionOf ( :Planet [ a owl:Restriction ; owl:onProperty :orbits ; owl:hasValue :TheSun ] ) ]</code>',
          '<code>[ owl:unionOf ( :Planet [ a owl:Restriction ; owl:onProperty :orbits ; owl:hasValue :TheSun ] ) ]</code>',
        ],
        answer: 2,
        fb: [
          '<code>:TheSun</code>은 클래스가 아니라 개체입니다. 특정 값 하나에는 <code>hasValue</code>를 씁니다(<code>value</code>).',
          '<code>:Planet</code> 자체에 제한 속성을 붙이면 행성 클래스를 제한 클래스로 바꿔 버리고, 교집합의 뜻도 사라집니다.',
          null,
          '<code>and</code>는 교집합입니다. 합집합(<code>or</code>)이면 태양 둘레를 도는 혜성도, 태양을 돌지 않는 외계 행성도 들어갑니다.',
        ],
        explain: '맨체스터 구문의 <code>and</code>/<code>or</code>/<code>not</code>은 <code>intersectionOf</code>/<code>unionOf</code>/<code>complementOf</code>, <code>some</code>/<code>only</code>/<code>value</code>는 <code>someValuesFrom</code>/<code>allValuesFrom</code>/<code>hasValue</code>입니다.',
      },
      't3-candidate': {
        type: 'infer-tests', profile: 'owl',
        q: '"후보 질문"은 <em>물어볼 수 있으면서</em>(<code>q:EnabledQuestion</code>) <em>우선순위가 높은</em>(<code>q:HighPriorityItem</code>) 질문입니다. <code>q:CandidateQuestion</code>을 정의하세요.',
        data: Q + `
q:HighPriorityItem owl:equivalentClass
    [ a owl:Restriction ; owl:onProperty q:hasPriority ; owl:hasValue q:High ] .

d:Q1 a q:EnabledQuestion ; q:hasPriority q:High .
d:Q2 a q:EnabledQuestion ; q:hasPriority q:Low .
d:Q3 q:hasPriority q:High .`,
        starter: Q + '\nq:CandidateQuestion owl:equivalentClass\n    [ owl:unionOf ( q:EnabledQuestion q:HighPriorityItem ) ] .\n',
        solution: Q + '\nq:CandidateQuestion owl:equivalentClass\n    [ owl:intersectionOf ( q:EnabledQuestion q:HighPriorityItem ) ] .\n',
        forbid: [{ re: 'd:Q\\d', msg: '개별 질문에 대한 트리플을 쓰지 말고 클래스 정의만으로 해결하세요.' }],
        tests: [
          { name: 'Q1(열림 + 높음)은 후보', query: 'ASK { d:Q1 a q:CandidateQuestion }', expect: true },
          { name: 'Q2(열림 + 낮음)는 후보 아님', query: 'ASK { d:Q2 a q:CandidateQuestion }', expect: false },
          { name: 'Q3(높음, 열렸는지 모름)은 후보 아님', query: 'ASK { d:Q3 a q:CandidateQuestion }', expect: false },
          { name: '후보 질문은 언제나 물어볼 수 있는 질문', query: 'ASK { q:CandidateQuestion rdfs:subClassOf q:EnabledQuestion }', expect: true },
        ],
        hint: '"그리고"는 교집합입니다.',
        explain: '시작 코드의 합집합은 "둘 중 하나라도"라서 Q2와 Q3까지 후보가 됩니다. 교집합은 두 조건이 모두 알려진 질문만 분류하고, 정의만으로 <code>q:CandidateQuestion ⊑ q:EnabledQuestion</code>을 결론 냅니다.',
      },

      /* ---------------- Lesson 4 ---------------- */
      'c4-oneof': {
        type: 'single',
        q: '<code>:JamesDeanMovie owl:oneOf ( :Giant :EastOfEden :Rebel )</code>만 있고, 새로 <code>:LastNight a :JamesDeanMovie</code>가 들어왔습니다. 맞는 설명은?',
        options: [
          '<code>:LastNight</code>는 목록에 없으므로 모순이다',
          '<code>:LastNight owl:sameAs :Giant</code>, <code>:EastOfEden</code>, <code>:Rebel</code>이 모두 추론된다',
          '<code>:LastNight</code>가 목록에 넷째 원소로 추가된다',
          '<code>:LastNight</code>는 셋 중 하나와 같아야 하지만, 어느 것인지 모르므로 새 트리플은 생기지 않는다',
        ],
        answer: 3,
        fb: [
          '이름이 다르다고 다른 영화는 아닙니다(비고유 이름). <code>:LastNight</code>는 세 영화 중 하나의 다른 이름일 수 있습니다.',
          '"셋 중 하나와 같다"를 "셋 모두와 같다"로 바꾸면 세 영화까지 서로 같아집니다. 추론기는 이렇게 하지 않습니다.',
          '<code>oneOf</code>는 목록을 닫습니다. 아무도 원소를 더할 수 없습니다.',
          null,
        ],
        explain: '<code>oneOf</code>는 원소가 더 있을 가능성(열린 세계)을 닫지만 같음은 닫지 않습니다. 후보를 <code>differentFrom</code>으로 지워 하나만 남아야 구체적인 <code>sameAs</code>가 나옵니다.',
      },
      'p4-rimbaud': {
        type: 'infer-predict', profile: 'owl', only: ['owl:sameAs'],
        q: 'OWL 추론기가 새로 만드는 <code>owl:sameAs</code> 트리플을 모두 적으세요.',
        data: `@prefix : <http://example.org/movies#> .

:JamesDeanMovie owl:oneOf ( :Giant :EastOfEden :Rebel ) .
[] a owl:AllDifferent ; owl:distinctMembers ( :Giant :EastOfEden :Rebel ) .

:M1 a :JamesDeanMovie ; owl:differentFrom :Giant , :EastOfEden .
:M2 a :JamesDeanMovie ; owl:differentFrom :Giant .
:M3 owl:differentFrom :Giant , :EastOfEden .`,
        starter: '# 예: :A owl:sameAs :B .\n',
        hint: '후보가 하나만 남는 영화는 무엇인가요? 제임스 딘 영화라고 알려지지 않은 영화에는 <code>oneOf</code>가 적용되지 않습니다. <code>sameAs</code>는 대칭입니다.',
        explain: '새 트리플은 2개입니다. <code>:M1</code>은 셋 중 둘과 다르므로 <code>:Rebel</code>과 같고, 대칭성으로 <code>:Rebel owl:sameAs :M1</code>도 생깁니다. <code>:M2</code>는 후보가 둘 남아 결론이 없고, <code>:M3</code>은 제임스 딘 영화라는 말이 없으므로 목록과 관계가 없습니다.',
      },
      'c4-count': {
        type: 'single',
        q: '<code>:Fan</code>이 <code>(:ownsMovie some :JamesDeanMovie)</code>와 <code>(:ownsMovie some :JudyGarlandMovie)</code>의 원소입니다. 추론기가 <code>:Fan a (:ownsMovie min 2)</code>를 결론 내려면 무엇이 더 필요한가요?',
        options: [
          '아무것도 필요 없다. 제한이 두 개이므로 값도 두 개다',
          '<code>:JamesDeanMovie owl:disjointWith :JudyGarlandMovie</code>',
          '두 영화의 이름(URI)이 데이터에 적혀 있어야 한다',
          '<code>:ownsMovie</code>가 함수형 속성이 아니라는 선언',
        ],
        answer: 1,
        fb: [
          '같은 영화 하나가 제임스 딘 영화이면서 주디 갈런드 영화일 수 있습니다. 그러면 값은 하나뿐입니다.',
          null,
          '이름을 몰라도 someValuesFrom은 값의 존재를 보장합니다. 문제는 그 두 값이 <em>서로 다르다</em>고 알 수 있느냐입니다.',
          'OWL에서 속성은 원래 여러 값을 가질 수 있습니다. 그런 선언은 따로 없고 필요하지도 않습니다.',
        ],
        explain: '카디널리티는 <em>서로 다른</em> 값의 수입니다. 두 클래스가 서로소이면 각 클래스에서 온 값은 서로 다르므로 적어도 둘입니다. 폴의 일곱 편도 이 방식으로 셉니다.',
      },
      't4-enabled': {
        type: 'infer-tests', profile: 'owl',
        q: '"전제 조건이 모두 선택된 질문은 물어볼 수 있다"(<code>q:EnabledQuestion ≡ (q:hasPrerequisite only q:SelectedAnswer)</code>)가 있습니다. <code>d:Q</code>의 전제 조건으로 알려진 <code>d:A1</code>, <code>d:A2</code>는 모두 선택되었지만, 추론기는 <code>d:Q</code>를 열지 않습니다. <code>d:Q</code>와 전제 조건에 대한 <strong>사실</strong>을 더해 <code>d:Q</code>가 열리게 하세요. 단, <code>d:Q a q:EnabledQuestion</code>을 직접 쓰면 안 됩니다.',
        data: Q + `
q:EnabledQuestion owl:equivalentClass
    [ a owl:Restriction ; owl:onProperty q:hasPrerequisite ; owl:allValuesFrom q:SelectedAnswer ] .

d:Q q:hasPrerequisite d:A1 , d:A2 .
d:A1 a q:SelectedAnswer .
d:A2 a q:SelectedAnswer .`,
        starter: Q + '\n# d:Q의 전제 조건은 정확히 둘이다\nd:Q a [ a owl:Restriction ; owl:onProperty q:hasPrerequisite ; owl:cardinality 2 ] .\n',
        solution: Q + '\nd:Q a [ a owl:Restriction ; owl:onProperty q:hasPrerequisite ; owl:cardinality 2 ] .\nd:A1 owl:differentFrom d:A2 .\n',
        forbid: [{ re: 'a\\s+q:EnabledQuestion|q:EnabledQuestion\\s*[.;]', msg: '<code>d:Q a q:EnabledQuestion</code>을 직접 쓰지 말고, 추론기가 결론 내게 하세요.' }],
        tests: [
          { name: 'd:Q가 열린다', query: 'ASK { d:Q a q:EnabledQuestion }', expect: true },
          { name: '모순이 없다', consistent: true },
        ],
        hint: '시작 코드는 개수를 닫았지만, 두 전제 조건이 같은 답의 두 이름일 수도 있습니다. 그러면 아직 모르는 둘째 전제 조건이 남습니다.',
        explain: '개수를 닫는 사실(<code>cardinality 2</code>)과 같음을 닫는 사실(<code>differentFrom</code>)이 모두 있어야 "알려진 둘이 전부"가 됩니다. 그러면 allValuesFrom의 전제 조건이 모두 충족되었다고 결론 낼 수 있습니다. 세계를 개체 하나에 대해서만 닫은 것입니다.',
      },

      /* ---------------- Lesson 5 ---------------- */
      'c5-patterns': {
        type: 'multi',
        q: '다음 정의에서 OWL 추론기가 결론 내는 클래스 관계를 모두 고르세요.<br><code>:Starter ≡ (:Pitcher and (:startsIn some :Game))</code>, <code>:Pitcher ⊑ :Player</code>, <code>:LeftyOrRighty ≡ (:LeftHanded or :RightHanded)</code>, <code>:Roster ≡ (:hasMember exactly 26)</code>, <code>:Legal ≡ (:hasMember max 26)</code>',
        options: [
          '<code>:Player ⊑ :Starter</code>',
          '<code>:Starter ⊑ :Player</code>',
          '<code>:LeftHanded ⊑ :LeftyOrRighty</code>',
          '<code>:Roster ⊑ :Legal</code>',
          '<code>:LeftyOrRighty ⊑ :LeftHanded</code>',
        ],
        answer: [1, 2, 3],
        explain: '교집합은 각 구성 클래스의 하위 클래스이고(⊑ 투수 ⊑ 선수), 각 클래스는 합집합의 하위 클래스이며, "정확히 26"은 "많아야 26"을 함의합니다. 합집합이 구성 클래스의 하위 클래스이거나, 상위 클래스가 교집합의 하위 클래스가 되는 일은 없습니다.',
      },
      'p5-classify': {
        type: 'infer-predict', profile: 'owl', only: ['rdfs:subClassOf'],
        q: '이름 있는 클래스 사이에서 OWL 추론기가 <strong>새로</strong> 찾는 <code>rdfs:subClassOf</code> 관계를 모두 적으세요. 데이터에 개체는 없습니다. (이름 없는 제한과의 관계는 적지 않습니다.)',
        data: BB + `
:AllStarBaseballTeam owl:equivalentClass [ owl:intersectionOf ( :BaseballTeam :AllStarTeam ) ] .
:JBallTeam owl:equivalentClass [ owl:unionOf ( :PacificLeagueTeam :CentralLeagueTeam ) ] .
:JBallTeam rdfs:subClassOf :BaseballTeam .
:FullTeam     owl:equivalentClass [ a owl:Restriction ; owl:onProperty :hasPlayer ; owl:cardinality 10 ] .
:PlayableTeam owl:equivalentClass [ a owl:Restriction ; owl:onProperty :hasPlayer ; owl:minCardinality 9 ] .
:AllStarPlayer owl:equivalentClass [ a owl:Restriction ; owl:onProperty :playsFor ; owl:someValuesFrom :AllStarTeam ] .
:playsFor rdfs:domain :Player .`,
        starter: '# 예: :A rdfs:subClassOf :B .\n:JBallTeam rdfs:subClassOf :BaseballTeam .\n',
        hint: '교집합, 합집합(그리고 전이성), 카디널리티 산수, domain을 차례로 따져 보세요. 시작 코드의 트리플은 이미 주장된 것입니다.',
        explain: '새 관계는 8개입니다. 교집합에서 2개(올스타 야구팀 ⊑ 야구팀, ⊑ 올스타팀), 합집합에서 2개(퍼시픽·센트럴 ⊑ 일본 야구팀)와 전이성으로 2개(⊑ 야구팀), 카디널리티 산수로 1개(정원이 찬 팀 ⊑ 경기 가능한 팀), domain으로 1개(올스타 선수는 어떤 팀에서 뛰므로 선수)입니다.',
      },
      'c5-allvalues': {
        type: 'single',
        q: '<code>:BaseballTeam ⊑ (:hasPlayer some :Pitcher)</code>에서는 <code>:BaseballTeam ⊑ (:hasPlayer min 1)</code>이 추론됩니다. 그런데 <code>:BaseballTeam ⊑ (:hasPlayer only :Pitcher)</code>에서는 추론되지 않습니다. 왜일까요?',
        options: [
          '추론기가 아직 카디널리티를 계산하지 않았기 때문',
          '투수 클래스에 원소가 없기 때문',
          'allValuesFrom은 값이 있다는 것을 약속하지 않으므로, 선수가 하나도 없는 팀도 조건을 만족한다',
          'allValuesFrom은 상위 클래스 쪽에 쓸 수 없는 구문이기 때문',
        ],
        answer: 2,
        fb: [
          '추론기가 덜 계산한 것이 아니라, 논리적으로 따라 나오지 않는 결론입니다.',
          '두 경우 모두 투수 클래스에 원소가 있는지와 관계없이 정의만으로 판단합니다.',
          null,
          '<code>subClassOf</code>의 오른쪽에 allValuesFrom을 쓰는 것은 지역 range 패턴으로, 아주 흔합니다.',
        ],
        explain: 'someValuesFrom은 "그런 값이 있다"를 품고, allValuesFrom은 "값이 있다면"일 뿐입니다. 값 0개는 allValuesFrom을 저절로 만족하므로 <code>min 1</code>이 따라 나오지 않습니다.',
      },
      'c5-tbox': {
        type: 'single',
        q: '팀 데이터를 하나도 불러오기 전에 추론기가 "퍼시픽리그 팀은 모두 야구팀"이라고 결론 냈습니다. 이 추론에 대한 설명으로 맞는 것은?',
        options: [
          '개체에 대한 A-box 추론이며, 팀 데이터가 들어오면 다시 계산해야 결론이 유지된다',
          '데이터가 없으므로 이 결론은 추측이고, 열린 세계에서는 뒤집힐 수 있다',
          '모델러가 <code>subClassOf</code>를 직접 썼을 때만 나오는 결론이다',
          '클래스에 대한 T-box 추론이며, 나중에 어떤 퍼시픽리그 팀이 들어와도 그 팀에 그대로 적용된다',
        ],
        answer: 3,
        fb: [
          '클래스 사이의 결론은 개체 데이터에 의존하지 않습니다. 새 팀이 들어와도 결론은 그대로입니다.',
          'OWL 추론은 단조적(monotonic)입니다. 새 사실이 더해져도 이미 증명된 결론은 뒤집히지 않습니다. 모순이 생길 수는 있지만 그것은 다른 문제입니다.',
          '합집합·교집합·제한 같은 정의에서도 클래스 관계가 증명됩니다. 직접 쓴 subClassOf가 없어도 됩니다.',
          null,
        ],
        explain: 'T-box 추론은 모델을 미리 컴파일하는 것과 같습니다. 정의에서 증명된 클래스 관계는 데이터와 무관하게 성립하고, 데이터가 들어오면 그대로 적용됩니다.',
      },

      /* ---------------- Lesson 6 ---------------- */
      'c6-which': {
        type: 'single',
        q: '<code>:Meat owl:disjointWith :Fruit</code>, <code>:Vegetarian ⊑ (:eats only :Fruit)</code>입니다. 다음 중 모순인 것은?',
        options: [
          '<code>:Ann :eats :Ham . :Ham a :Meat .</code> (채식주의자라는 말이 없음)',
          '<code>:Ann a :Vegetarian ; :eats :Ham . :Ham a :Meat .</code>',
          '<code>:Ann a :Vegetarian ; :eats :Tofu .</code> (<code>:Tofu</code>의 타입은 없음)',
          '<code>:Ann a :Vegetarian .</code> (먹는 것이 하나도 적혀 있지 않음)',
        ],
        answer: 1,
        fb: [
          '앤이 채식주의자라는 말이 없으면 allValuesFrom 규칙이 적용되지 않습니다.',
          null,
          '두부는 과일로 추론될 뿐입니다. 이상한 결론이지만 모순은 아닙니다. 이것이 "추론은 검증이 아니다"의 예입니다.',
          'allValuesFrom은 값이 없으면 저절로 만족합니다.',
        ],
        explain: '앤이 채식주의자이므로 햄은 과일이어야 하는데, 햄은 고기이고 고기와 과일은 서로소입니다. 함께 참일 수 없는 주장이 생겼습니다.',
      },
      'c6-kinds': {
        type: 'match',
        q: '각 상황을 분류하세요.',
        categories: ['모순', '만족 불가능한 클래스 (모순은 아님)', '둘 다 아님'],
        items: [
          { t: '<code>:X ≡ (:A and :B)</code>, <code>:A disjointWith :B</code>. <code>:X</code>의 원소는 없음', a: 1 },
          { t: '위의 <code>:X</code>에 <code>:x1 a :X</code>를 더함', a: 0 },
          { t: '<code>:x2 owl:sameAs :x3 . :x2 owl:differentFrom :x3 .</code>', a: 0 },
          { t: '<code>:Y ≡ (:A or :B)</code>, <code>:A disjointWith :B</code>', a: 2 },
          { t: '<code>:Z ⊑ (:p min 3)</code>, <code>:Z ⊑ (:p max 2)</code>. <code>:Z</code>의 원소는 없음', a: 1 },
          { t: '<code>:teaches rdfs:range :Course . :Ann :teaches :Rex . :Rex a :Dog .</code> (서로소 선언 없음)', a: 2 },
        ],
        explain: '만족 불가능한 클래스는 정의만으로 원소를 가질 수 없는 클래스이고, 원소가 생기는 순간 모순이 됩니다. 서로소인 두 클래스의 합집합은 문제없습니다. 서로소 선언이 없으면 렉스는 강좌로 추론될 뿐입니다.',
      },
      'c6-propagate': {
        type: 'multi',
        q: '<code>:Impossible</code>이 만족 불가능한 클래스입니다. 다음 중 <strong>함께 만족 불가능해지는</strong> 것을 모두 고르세요.',
        options: [
          '<code>:OnlyIt ≡ (:p only :Impossible)</code>',
          '<code>:Sub rdfs:subClassOf :Impossible</code>인 <code>:Sub</code>',
          '<code>:UsesIt ≡ (:p some :Impossible)</code>',
          '<code>:Both ≡ (:Impossible and :Person)</code>',
          '<code>:Either ≡ (:Impossible or :Person)</code>',
        ],
        answer: [1, 2, 3],
        explain: '하위 클래스, someValuesFrom(그런 값이 있어야 하므로), 교집합으로는 번집니다. 합집합은 <code>:Person</code>의 원소로 채울 수 있고, allValuesFrom은 <code>:p</code> 값이 하나도 없는 개체로 채울 수 있으므로 만족 가능합니다.',
      },
      't6-rex': {
        type: 'infer-tests', profile: 'owl',
        q: 'Module 4의 문제입니다. <code>:teaches</code>의 range가 <code>:Course</code>인데, 실수로 개 <code>:Rex</code>를 가르친다고 적어도 아무 오류가 나지 않았습니다. <strong>스키마 한 줄</strong>을 더해, 이런 데이터가 들어오면 추론기가 모순을 보고하게 하세요. 정상적인 데이터에서는 모순이 없어야 합니다.',
        data: `@prefix : <http://example.org/school#> .

:teaches rdfs:range :Course .
:Rex a :Dog .
:Logic a :Course .
:Ann :teaches :Rex .`,
        starter: '@prefix : <http://example.org/school#> .\n\n# 여기에 스키마를 쓰세요\n',
        solution: '@prefix : <http://example.org/school#> .\n\n:Dog owl:disjointWith :Course .\n',
        forbid: [{ re: ':Rex|:Ann', msg: '개체에 대한 트리플을 쓰지 말고 스키마만으로 해결하세요.' }],
        tests: [
          { name: '개를 가르치면 모순', consistent: false },
          { name: '정상 데이터에는 모순이 없음', data: '@prefix : <http://example.org/school#> .\n:teaches rdfs:range :Course .\n:Rex a :Dog .\n:Logic a :Course .\n:Ann :teaches :Logic .', consistent: true },
          { name: '강좌가 아닌 다른 개도 잡힘', data: '@prefix : <http://example.org/school#> .\n:teaches rdfs:range :Course .\n:Fido a :Dog .\n:Bo :teaches :Fido .', consistent: false },
        ],
        hint: '"개와 강좌는 겹칠 수 없다."',
        explain: 'range가 렉스를 강좌로 추론하는 순간, 렉스는 서로소인 두 클래스에 속하게 됩니다. 서로소 선언은 이상한 추론을 모순으로 드러내는 가장 싼 방법입니다. 그래도 이것은 검증이 아닙니다. 서로소로 선언하지 않은 클래스(예: <code>:Cat</code>)의 실수는 여전히 지나갑니다.',
      },

      /* ---------------- Lesson 7 ---------------- */
      'c7-owl': {
        type: 'single',
        q: '스키마에 <code>:Person ⊑ (:hasParent exactly 2)</code>가 있고, 데이터에는 <code>:Willem a :Person ; :hasParent :Beatrix .</code>뿐입니다. OWL 추론기는 어떻게 반응하나요?',
        options: [
          '오류도 모순도 없다. 빌럼에게는 아직 모르는 부모가 하나 더 있다고 볼 뿐이다',
          '모순을 보고한다. 부모가 둘이어야 하는데 하나뿐이기 때문',
          '<code>:Beatrix owl:sameAs</code> 다른 부모를 추론한다',
          '빌럼이 <code>:Person</code>이 아니라고 결론 낸다',
        ],
        answer: 0,
        fb: [
          null,
          '열린 세계에서 부족한 값은 "아직 모름"입니다. 값이 부족해서 생기는 모순은 어떻게 모델링해도 없습니다.',
          'sameAs는 값이 <em>너무 많을</em> 때(<code>max</code>) 나오는 결론입니다.',
          'OWL은 "아니다"를 주장된 사실을 뒤집는 데 쓰지 않습니다. 빌럼은 주장대로 사람입니다.',
        ],
        explain: '카디널리티는 추론 규칙입니다. <code>exactly 2</code>의 원소는 서로 다른 부모 둘을 <em>가진다</em>고 결론 날 뿐, 데이터에 둘이 적혀 있는지 검사하지 않습니다. "부모가 빠졌다"를 보고하려면 SHACL의 <code>sh:minCount</code>가 필요합니다.',
      },
      'c7-which': {
        type: 'match',
        q: '각 요구 사항에 더 알맞은 도구를 고르세요.',
        categories: ['OWL (추론)', 'SHACL (검증)'],
        items: [
          { t: '주문서를 출력하기 전에 배송 주소가 빠진 주문을 찾아 돌려보낸다', a: 1 },
          { t: '두 병원의 환자 데이터를 합칠 때 <code>hasPatient</code>와 <code>isPatientOf</code>가 같은 관계임을 이용한다', a: 0 },
          { t: '<code>rdfs:label</code>을 <code>rdf:label</code>로 잘못 쓴 오타를 잡는다', a: 1 },
          { t: '"메이저리그 팀에서 뛰는 야구 선수"를 데이터만 보고 분류한다', a: 0 },
          { t: '평점 값이 1 이상 5 이하의 정수인지 확인한다', a: 1 },
          { t: '여러 출처의 정의에서 클래스 계층을 자동으로 계산한다', a: 0 },
        ],
        explain: '빠진 값, 오타, 값의 범위처럼 "이 데이터가 기대한 모양인가"는 닫힌 세계의 검증(SHACL)입니다. 출처를 합치고, 분류하고, 클래스 관계를 계산해 "더 많이 알기"는 열린 세계의 추론(OWL)입니다.',
      },
      'q7-skos': {
        type: 'sparql-tests', mode: 'query',
        q: 'SKOS 무결성 조건 "한 개념은 언어마다 <code>skos:prefLabel</code>이 하나뿐이어야 한다"를 검사하는 <code>ASK</code> 질의를 쓰세요. <strong>위반이 있으면 true</strong>가 되어야 합니다. 테스트는 작은 어휘 세 개에 같은 질의를 실행합니다. (Module 4에서는 related와 broader에 대한 조건을 같은 방식으로 검사했습니다.)',
        starter: 'ASK WHERE {\n  ?c skos:prefLabel ?l1 , ?l2 .\n  FILTER (?l1 != ?l2)\n}',
        solution: 'ASK WHERE {\n  ?c skos:prefLabel ?l1 , ?l2 .\n  FILTER (lang(?l1) = lang(?l2) && ?l1 != ?l2)\n}',
        tests: [
          { name: '영어 이름이 둘: 위반', data: '@prefix skos: <http://www.w3.org/2004/02/skos/core#> .\n@prefix : <http://example.org/v#> .\n:Cat skos:prefLabel "cat"@en , "kitty"@en .', expect: true },
          { name: '언어마다 하나씩: 위반 아님', data: '@prefix skos: <http://www.w3.org/2004/02/skos/core#> .\n@prefix : <http://example.org/v#> .\n:Dog skos:prefLabel "dog"@en , "개"@ko .\n:Cat skos:prefLabel "cat"@en , "고양이"@ko .', expect: false },
          { name: '다른 개념끼리는 상관없음', data: '@prefix skos: <http://www.w3.org/2004/02/skos/core#> .\n@prefix : <http://example.org/v#> .\n:Dog skos:prefLabel "dog"@en .\n:Hound skos:prefLabel "hound"@en .', expect: false },
        ],
        hint: '같은 개념의 두 이름이 <em>같은 언어</em>이면서 서로 다를 때가 위반입니다. 언어 태그는 <code>lang(?l)</code>로 꺼냅니다.',
        explain: '시작 질의는 언어를 보지 않아서 영어 이름과 한국어 이름을 함께 가진 정상적인 개념까지 위반으로 봅니다. 이런 질의는 새 사실을 만들지 않고 "조건을 어겼는가"만 묻습니다. 이것이 검증의 관점이고, 레슨 9에서는 같은 조건을 SHACL의 <code>sh:uniqueLang true</code> 한 줄로 씁니다.',
      },
      'c7-shapes': {
        type: 'single',
        q: '같은 <code>schema:Person</code> 데이터를, 친구 목록 앱은 이름과 사진만 필요로 하고 진료 예약 앱은 이름·생년월일·보험 번호를 반드시 요구합니다. 이것이 보여 주는 RDF 검증의 특징은?',
        options: [
          '<code>schema:Person</code>의 정의가 잘못되었으므로 두 클래스로 나눠야 한다',
          '진료 예약 앱은 OWL 카디널리티로 필수 속성을 정의하면 된다',
          '한 앱의 요구가 다른 앱과 충돌하므로 RDF로는 표현할 수 없다',
          '모양은 타입과 같지 않다. 같은 클래스라도 응용(맥락)마다 다른 모양을 정의할 수 있어야 한다',
        ],
        answer: 3,
        fb: [
          '사람이라는 개념은 하나입니다. 다른 것은 응용이 데이터에 기대하는 구조입니다. 그때마다 클래스를 나누면 온톨로지가 응용에 묶입니다.',
          'OWL 카디널리티는 열린 세계의 추론이라서 빠진 값을 보고하지 않습니다.',
          '검증 조건을 온톨로지와 분리해 응용마다 따로 두면 충돌하지 않습니다.',
          null,
        ],
        explain: '검증은 온톨로지(개념)도 인스턴스 데이터도 아닌, "이 응용이 받는 데이터의 구조"에 대한 것입니다. 그래서 SHACL 모양은 클래스와 따로 정의하고, 맥락마다 달리 둘 수 있습니다.',
      },

      /* ---------------- Lesson 8 ---------------- */
      'c8-target': {
        type: 'single',
        q: '모양 그래프에 <code>:S sh:targetClass :User</code>가 있고, 데이터 그래프는 <code>:a a :User . :b a :Student . :Student rdfs:subClassOf :User . :c schema:name "C" .</code>입니다. 초점 노드는?',
        options: [
          '<code>:a</code>, <code>:b</code>, <code>:c</code>',
          '<code>:a</code>, <code>:b</code>, 그리고 <code>:Student</code>',
          '<code>:a</code>와 <code>:b</code>',
          '<code>:a</code>만',
        ],
        answer: 2,
        fb: [
          '<code>:c</code>는 타입이 없어 어떤 대상 선언에도 걸리지 않습니다. 검사하지 않으므로 결과도 없습니다.',
          '<code>:Student</code>는 클래스이지 <code>:User</code>의 인스턴스가 아닙니다.',
          null,
          'SHACL 인스턴스는 <code>rdf:type/rdfs:subClassOf*</code>로 정해집니다. 추론을 켜지 않아도 데이터 그래프의 subClassOf는 따라갑니다.',
        ],
        explain: '<code>sh:targetClass</code>는 그 클래스의 SHACL 인스턴스, 곧 <code>rdf:type</code> 뒤에 <code>rdfs:subClassOf</code>를 0번 이상 따라가 닿는 노드를 고릅니다. SHACL이 따로 다루는 RDFS 어휘는 이 둘뿐입니다.',
      },
      'c8-report': {
        type: 'single',
        q: '검증 보고서에 <code>sh:resultSeverity sh:Warning</code>인 결과가 2건 있고 <code>sh:Violation</code>은 없습니다. <code>sh:conforms</code>의 값은?',
        options: [
          '검증기마다 다르다',
          '<code>false</code>. 결과가 하나라도 있으면 따르지 않는 것이다',
          '<code>true</code>. 경고는 위반이 아니기 때문',
          '<code>true</code>. 다만 <code>sh:result</code>에 경고가 함께 실린다',
        ],
        answer: 1,
        fb: [
          'SHACL 권고가 정해 둔 동작입니다.',
          null,
          '심각도는 결과를 어떻게 다룰지 알려 주는 표시일 뿐, <code>sh:conforms</code>에는 영향을 주지 않습니다.',
          '<code>sh:conforms true</code>는 결과가 하나도 없다는 뜻입니다.',
        ],
        explain: '<code>sh:conforms</code>는 검증 결과가 하나도 없을 때만 <code>true</code>입니다. 경고를 무시하려면 응용이 심각도를 보고 판단하거나, 해당 모양을 <code>sh:deactivated true</code>로 끕니다.',
      },
      's8-book': {
        type: 'shacl', mode: 'shapes',
        q: '도서 목록 응용이 받는 데이터를 검사할 <code>:BookShape</code>를 쓰세요. 대상은 <code>:Book</code>의 인스턴스이고, <code>schema:name</code>은 <strong>정확히 하나의 문자열</strong>, <code>schema:author</code>는 <strong>적어도 하나</strong>, 그리고 저자 값은 모두 <strong>IRI</strong>여야 합니다.',
        data: `@prefix : <http://example.org/books#> .
@prefix schema: <http://schema.org/> .

:b1 a :Book ; schema:name "Hamlet" ; schema:author :Shakespeare .
:b2 a :Book ; schema:name "Sonnets" , "The Sonnets" ; schema:author :Shakespeare .
:b3 a :Book ; schema:name "Anonymous Poems" .
:b4 a :Book ; schema:name 1984 ; schema:author :Orwell .
:b5 a :Book ; schema:name "Tempest" ; schema:author "Shakespeare" .`,
        starter: `@prefix : <http://example.org/books#> .
@prefix schema: <http://schema.org/> .

:BookShape a sh:NodeShape ;
  sh:targetClass :Book ;
  sh:property [
    sh:path schema:name ;
    sh:datatype xsd:string ] .
`,
        solution: `@prefix : <http://example.org/books#> .
@prefix schema: <http://schema.org/> .

:BookShape a sh:NodeShape ;
  sh:targetClass :Book ;
  sh:property [
    sh:path schema:name ;
    sh:minCount 1 ; sh:maxCount 1 ;
    sh:datatype xsd:string ] ;
  sh:property [
    sh:path schema:author ;
    sh:minCount 1 ;
    sh:nodeKind sh:IRI ] .
`,
        tests: [
          { name: ':b1은 통과', clean: [':b1'] },
          { name: '제목이 둘인 :b2는 위반', focus: [':b2'], components: ['MaxCount'] },
          { name: '저자가 없는 :b3은 위반', focus: [':b3'], components: ['MinCount'] },
          { name: '제목이 숫자인 :b4는 위반', focus: [':b4'], components: ['Datatype'] },
          { name: '저자가 문자열인 :b5는 위반', focus: [':b5'], components: ['NodeKind'] },
          { name: '책 다섯 권을 모두 검사', focusCount: 5 },
        ],
        hint: '속성 모양을 하나 더 붙이세요. 개수는 <code>sh:minCount</code>/<code>sh:maxCount</code>, 노드 종류는 <code>sh:nodeKind sh:IRI</code>입니다.',
        explain: '시작 코드는 데이터 타입만 검사해 <code>:b4</code>만 잡습니다. 개수 제약은 기본값이 "0개 이상 무제한"이라서 명시해야 합니다. <code>:b3</code>처럼 값이 <em>없는</em> 경우를 잡는 것이 열린 세계의 OWL로는 할 수 없던 일입니다.',
      },
      'c8-class': {
        type: 'single',
        q: '모양에 <code>sh:property [ sh:path schema:knows ; sh:class :User ]</code>가 있습니다. 데이터에 <code>:alice a :User ; schema:knows :zoe .</code>만 있고 <code>:zoe</code>의 타입은 없습니다. 결과는?',
        options: [
          '위반이 없다. 열린 세계에서는 <code>:zoe</code>가 사용자일 수도 있다',
          '검증기가 <code>:zoe a :User</code>를 추론해 데이터에 더한다',
          '<code>:zoe</code>가 초점 노드가 되어 검사된다',
          '<code>:alice</code>에 대해 <code>sh:value :zoe</code>인 위반이 보고된다',
        ],
        answer: 3,
        fb: [
          '그것은 OWL의 사고방식입니다. SHACL은 데이터 그래프에 있는 것만 보고 판단합니다(닫힌 세계).',
          'SHACL 검증은 데이터를 바꾸지 않습니다. 그렇게 결론 내는 것은 <code>allValuesFrom</code>의 추론입니다.',
          '값 노드는 제약으로 검사될 뿐, 대상 선언에 걸리지 않으면 초점 노드가 아닙니다.',
          null,
        ],
        explain: '<code>sh:class</code>는 값이 데이터 그래프에서 그 클래스의 SHACL 인스턴스인지 봅니다. 타입이 없으면 위반입니다. 같은 모양을 OWL의 <code>(:knows only :User)</code>로 쓰면 정반대로 <code>:zoe a :User</code>가 추론됩니다. 같은 문장이 추론에서는 결론이 되고 검증에서는 조건이 됩니다.',
      },

      /* ---------------- Lesson 9 ---------------- */
      's9-skos': {
        type: 'shacl', mode: 'shapes',
        q: 'SKOS 무결성 조건 "한 개념은 언어마다 <code>skos:prefLabel</code>이 하나뿐"을 SHACL로 쓰세요. 대상은 <code>skos:Concept</code>입니다. 여기에 이 어휘 관리 지침도 더하세요: 모든 개념은 <code>prefLabel</code>이 적어도 하나 있어야 하고, 언어는 영어(<code>en</code>)나 한국어(<code>ko</code>)여야 합니다.',
        data: `@prefix : <http://example.org/v#> .
@prefix skos: <http://www.w3.org/2004/02/skos/core#> .

:Dog    a skos:Concept ; skos:prefLabel "dog"@en , "개"@ko .
:Cat    a skos:Concept ; skos:prefLabel "cat"@en , "kitty"@en .
:Bird   a skos:Concept ; skos:altLabel "birdie"@en .
:Horse  a skos:Concept ; skos:prefLabel "Pferd"@de .
:Fish   a skos:Concept ; skos:prefLabel "fish"@en , "물고기"@ko , "생선"@ko .`,
        starter: `@prefix : <http://example.org/v#> .
@prefix skos: <http://www.w3.org/2004/02/skos/core#> .

:ConceptShape a sh:NodeShape ;
  sh:targetClass skos:Concept ;
  sh:property [ sh:path skos:prefLabel ; sh:maxCount 1 ] .
`,
        solution: `@prefix : <http://example.org/v#> .
@prefix skos: <http://www.w3.org/2004/02/skos/core#> .

:ConceptShape a sh:NodeShape ;
  sh:targetClass skos:Concept ;
  sh:property [ sh:path skos:prefLabel ;
    sh:minCount 1 ; sh:uniqueLang true ; sh:languageIn ( "en" "ko" ) ] .
`,
        tests: [
          { name: '언어마다 하나씩인 :Dog는 통과', clean: [':Dog'] },
          { name: '영어 이름이 둘인 :Cat은 위반', focus: [':Cat'], components: ['UniqueLang'] },
          { name: 'prefLabel이 없는 :Bird는 위반', focus: [':Bird'], components: ['MinCount'] },
          { name: '독일어만 있는 :Horse는 위반', focus: [':Horse'], components: ['LanguageIn'] },
          { name: '한국어 이름이 둘인 :Fish는 위반', focus: [':Fish'] },
        ],
        hint: '<code>sh:maxCount 1</code>은 언어와 상관없이 값을 하나로 제한해 <code>:Dog</code>까지 걸립니다. 언어마다 하나는 <code>sh:uniqueLang true</code>, 언어 목록은 <code>sh:languageIn ( … )</code>입니다.',
        explain: '레슨 7의 SPARQL 위반 질의가 한 줄의 선언으로 바뀌었습니다. <code>uniqueLang</code>은 같은 언어 태그를 가진 값이 둘 이상이면 위반이고, 태그 없는 문자열은 세지 않습니다. 그래서 "태그 없는 이름 금지"는 <code>languageIn</code>이 맡습니다.',
      },
      'c9-xone': {
        type: 'single',
        q: '모양이 <code>sh:xone ( [이름 정확히 하나] [given name 하나 이상 + family name 정확히 하나] )</code>입니다. <code>:dave schema:name "Dave" ; schema:familyName "King" .</code>(given name 없음)의 결과는?',
        options: [
          '통과한다. 첫째 모양만 만족하고 둘째 모양은 만족하지 않으므로 "정확히 하나"이다',
          '위반이다. 두 선택지의 속성을 섞어 썼기 때문',
          '위반이다. 둘째 모양의 family name 조건을 만족하기 때문',
          '<code>xone</code>은 속성 모양에만 쓸 수 있으므로 오류다',
        ],
        answer: 0,
        fb: [
          null,
          '<code>xone</code>은 속성이 섞였는지 보지 않습니다. 만족한 모양의 <em>개수</em>만 셉니다.',
          '둘째 모양은 given name이 없어서 <em>전체적으로</em> 만족하지 않습니다. 일부 조건을 만족하는 것은 세지 않습니다.',
          '<code>xone</code>은 노드 모양에서도 쓸 수 있습니다.',
        ],
        explain: '이것이 xone의 함정입니다. 의도가 "두 방식을 섞지 말라"라면, 각 선택지가 다른 선택지의 속성을 <code>sh:maxCount 0</code>으로 금지하게 만들고 <code>sh:or</code>로 묶어야 합니다.',
      },
      'c9-inference': {
        type: 'single',
        q: '데이터: <code>:Teacher rdfs:subClassOf :User . :teaches rdfs:domain :Teacher . :grace :teaches :Logic ; schema:name 34 .</code> 모양: <code>:UserShape sh:targetClass :User</code>, 이름은 문자열. <strong>추론 없이</strong> 검증하면?',
        options: [
          'SHACL이 domain을 따라 <code>:grace</code>를 교사로, 다시 사용자로 보고 검사한다',
          '<code>:grace</code>에 타입이 없으므로 "타입 없음" 위반이 보고된다',
          '<code>:grace</code>는 검사되지 않아 위반이 없다',
          '<code>:grace</code>의 이름 34가 데이터 타입 위반으로 보고된다',
        ],
        answer: 2,
        fb: [
          'SHACL은 <code>rdfs:domain</code>을 해석하지 않습니다. 따로 다루는 것은 <code>rdf:type</code>과 <code>rdfs:subClassOf</code>뿐입니다.',
          '대상 선언에 걸리지 않은 노드는 검사하지 않을 뿐, 그런 위반을 만들지 않습니다.',
          null,
          '그것은 RDFS 추론을 <em>먼저</em> 돌린 뒤에 검증했을 때의 결과입니다.',
        ],
        explain: '추론 없이는 <code>:grace</code>에 타입이 없어 대상이 아닙니다. RDFS 추론을 먼저 하면 domain → 교사 → (subClassOf) 사용자가 되어 검사 대상이 되고, 이름 34가 위반으로 잡힙니다. 그래서 "추론 전 검증"과 "추론 후 검증"을 구분합니다.',
      },
      's9-data': {
        type: 'shacl', mode: 'data',
        q: '주어진 모양은 <strong>닫힌 모양</strong>입니다. 이 모양을 통과하는 사용자 <code>:alice</code>와 <code>:bob</code>을 데이터로 쓰세요. 둘 다 <code>:User</code>여야 하고, <code>:alice</code>는 <code>:bob</code>을 알아야(<code>schema:knows</code>) 합니다.',
        shapes: `@prefix : <http://example.org/users#> .
@prefix schema: <http://schema.org/> .

:UserShape a sh:NodeShape ;
  sh:targetClass :User ;
  sh:closed true ;
  sh:ignoredProperties ( rdf:type ) ;
  sh:property [ sh:path schema:name ; sh:minCount 1 ; sh:maxCount 1 ; sh:datatype xsd:string ] ;
  sh:property [ sh:path schema:email ; sh:minCount 1 ; sh:nodeKind sh:IRI ] ;
  sh:property [ sh:path schema:knows ; sh:class :User ] .`,
        starter: `@prefix : <http://example.org/users#> .
@prefix schema: <http://schema.org/> .

:alice a :User ;
  schema:name "Alice" ;
  rdfs:label "Alice" ;
  schema:email <mailto:alice@example.org> ;
  schema:knows :bob .
`,
        solution: `@prefix : <http://example.org/users#> .
@prefix schema: <http://schema.org/> .

:alice a :User ;
  schema:name "Alice" ;
  schema:email <mailto:alice@example.org> ;
  schema:knows :bob .

:bob a :User ;
  schema:name "Bob" ;
  schema:email <mailto:bob@example.org> .
`,
        tests: [
          { name: '위반이 없다', conforms: true },
          { name: '사용자 둘을 검사한다', focusCount: 2 },
        ],
        require: [{ re: ':alice[\\s\\S]*schema:knows\\s+:bob', msg: '<code>:alice schema:knows :bob</code>이 있어야 합니다.' }],
        hint: '닫힌 모양은 속성 모양에 직접 적힌 경로(와 무시 목록) 외의 속성을 허용하지 않습니다. <code>:bob</code>이 없으면 <code>sh:class :User</code>도 어깁니다.',
        explain: '시작 데이터의 <code>rdfs:label</code>은 모양에 없는 속성이라 닫힌 모양을 어기고, <code>:bob</code>은 타입이 없어 <code>sh:class</code>를 어깁니다. 닫힌 모양에서 <code>rdf:type</code>을 무시 목록에 넣지 않으면 <code>a :User</code>조차 위반이 됩니다.',
      },

      /* ---------------- Lesson 10 ---------------- */
      'c10-classism': {
        type: 'single',
        q: '<code>:Playwrights :wrote :Plays .</code>와 <code>:ElizabethanPlays rdfs:subClassOf :Plays .</code>가 있는 모델에서 "엘리자베스 시대 희곡을 쓴 것은?"이라고 물으면 극작가가 나오지 않습니다. 이유는?',
        options: [
          'OWL 추론기를 켜지 않았기 때문',
          '클래스와 클래스를 객체 속성으로 이은 트리플에서는 어떤 RDFS·OWL 규칙도 새 트리플을 끌어내지 않기 때문',
          '<code>:wrote</code>의 domain과 range를 선언하지 않았기 때문',
          '<code>:ElizabethanPlays</code>가 <code>:Plays</code>의 하위 클래스가 아니라 상위 클래스여야 하기 때문',
        ],
        answer: 1,
        fb: [
          'OWL에도 클래스 사이의 객체 속성 트리플을 해석하는 규칙은 없습니다.',
          null,
          'domain/range를 더해도 <code>:Playwrights</code>와 <code>:Plays</code>의 <em>타입</em>이 생길 뿐, 하위 클래스로 내려가는 <code>:wrote</code> 트리플은 생기지 않습니다.',
          '방향을 바꿔도 클래스끼리 이은 트리플에서 결론이 나오지 않는 것은 같습니다.',
        ],
        explain: '"극작가들이 희곡들을 썼다"는 <em>집합</em>에 대한 문장이라 추론의 재료가 되지 않습니다. 이것이 rampant classism입니다. 개체는 개체로 두고, 단수 클래스를 쓰고, 문장의 뜻을 <code>:Playwright ⊑ (:wrote some :Play)</code>처럼 제한으로 표현해야 합니다.',
      },
      'c10-match': {
        type: 'match',
        q: '각 증상이 어느 안티패턴인지 분류하세요.',
        categories: ['rampant classism', 'exclusivity', 'objectification', 'creeping conceptualization'],
        items: [
          { t: '<code>:OceanPort ⊑ :City</code>와 <code>:OceanPort ≡ (:connectsTo some :Ocean)</code> 때문에 프랑스가 도시가 됨', a: 1 },
          { t: '"혹시 몰라서" 만든, 원소도 속성도 없는 빈 클래스들이 다섯 단계 계층을 이룸', a: 3 },
          { t: '<code>:TheTempest rdfs:subClassOf :Plays</code>. 희곡 한 편을 클래스로 만듦', a: 0 },
          { t: '"사람이 아닌 것에 <code>hasParent</code>를 쓰면 오류가 나야 한다"며 domain을 선언함', a: 2 },
          { t: '하위 클래스의 원소는 이미 상위 클래스의 원소로 알려진 것 중에서만 나온다고 믿음', a: 1 },
          { t: '클래스가 인스턴스를 찍는 틀이라서, 틀에 없는 속성은 쓸 수 없다고 기대함', a: 2 },
        ],
        explain: 'exclusivity는 교집합으로, rampant classism은 개체·단수 클래스·제한으로, creeping conceptualization은 KISS로 고칩니다. objectification은 요구 사항이 AAA·열린 세계·비고유 이름과 충돌하므로 OWL로 고칠 수 없고, 검증(SHACL)의 문제로 옮겨야 합니다.',
      },
      't10-oceanport': {
        type: 'infer-tests', profile: 'owl',
        q: '다음 모델은 "바다에 닿은 도시"를 찾으려다 exclusivity 안티패턴에 빠졌습니다(프랑스가 도시가 됨). <code>:OceanPort</code>의 정의를 고치세요. <code>:OceanPort rdfs:subClassOf :City</code>는 직접 쓰지 말고 추론되게 하세요.',
        data: `@prefix : <http://example.org/geo#> .

:SanDiego a :City ; :connectsTo :Pacific .
:Boston   a :City .
:France   a :Country ; :connectsTo :Atlantic .
:Pacific  a :Ocean .
:Atlantic a :Ocean .`,
        starter: `@prefix : <http://example.org/geo#> .

:OceanPort rdfs:subClassOf :City ;
    owl:equivalentClass [ a owl:Restriction ; owl:onProperty :connectsTo ; owl:someValuesFrom :Ocean ] .
`,
        solution: `@prefix : <http://example.org/geo#> .

:OceanPort owl:equivalentClass
    [ owl:intersectionOf ( :City
        [ a owl:Restriction ; owl:onProperty :connectsTo ; owl:someValuesFrom :Ocean ] ) ] .
`,
        forbid: [{ re: ':OceanPort\\s+rdfs:subClassOf\\s+:City|rdfs:subClassOf\\s+:City', msg: '<code>:OceanPort rdfs:subClassOf :City</code>를 직접 쓰지 말고 정의에서 추론되게 하세요.' },
                 { re: ':France|:SanDiego|:Boston', msg: '개체에 대한 트리플을 쓰지 말고 클래스 정의를 고치세요.' }],
        tests: [
          { name: '샌디에이고는 항구 도시', query: 'ASK { :SanDiego a :OceanPort }', expect: true },
          { name: '프랑스는 도시가 아니다', query: 'ASK { :France a :City }', expect: false },
          { name: '프랑스는 항구 도시가 아니다', query: 'ASK { :France a :OceanPort }', expect: false },
          { name: '항구 도시는 도시 (추론)', query: 'ASK { :OceanPort rdfs:subClassOf :City }', expect: true },
        ],
        hint: '항구 도시는 "도시<em>이면서</em> 바다에 닿는 것"입니다.',
        explain: '교집합 패턴은 후보를 도시로 알려진 것으로 한정합니다. 교집합은 각 구성 클래스의 하위 클래스이므로 <code>:OceanPort ⊑ :City</code>는 따로 쓰지 않아도 추론됩니다. 시작 모델에서는 바다에 닿는 것이면 무엇이든 항구 도시가 되고, 다시 도시가 됩니다.',
      },
      'c10-naming': {
        type: 'multi',
        q: '이 코스(와 W3C)의 이름 짓기 관례와 지침에 맞는 것을 모두 고르세요.',
        options: [
          '클래스 이름은 복수로 써서 집합임을 드러낸다: <code>lit:Playwrights</code>',
          '이름이 정확하면 추론기도 그 뜻을 이해하므로 정의를 덜 써도 된다',
          '클래스 이름은 단수 명사로 쓴다: <code>lit:Playwright</code>',
          '속성 이름은 소문자로 시작한다: <code>:hasParent</code>',
          '이름만으로 오해할 수 있으면 <code>rdfs:label</code>과 <code>rdfs:comment</code>를 단다',
        ],
        answer: [2, 3, 4],
        explain: '이름은 사람(연결할 사람, 유지보수할 사람)을 위한 것입니다. 추론기에게 이름은 <code>G0001</code>과 같으므로 뜻은 정의로 줘야 합니다(wishful naming 주의). 복수 클래스 이름은 rampant classism과 함께 자주 나타나는 신호입니다.',
      },

      /* ---------------- Lesson 11 ---------------- */
      'c11-philosophy': {
        type: 'match',
        q: '각 진술이 어느 모델링 철학에 가까운지 분류하세요.',
        categories: ['provable model', 'executable model'],
        items: [
          { t: '모델이 함의하는 모든 결론을 찾는다는 보장이 중요하다', a: 0 },
          { t: '모델의 뜻은 추론 엔진이 모델을 처리하며 하는 연산이 정한다', a: 1 },
          { t: '결정 가능성을 지키기 위해 언어의 표현력을 제한한다', a: 0 },
          { t: '모델이 어떤 데이터에서 잘못 동작하면 프로그램처럼 디버그한다', a: 1 },
          { t: '기술 논리와 타블로 알고리즘', a: 0 },
          { t: '규칙 엔진, datalog, SPARQL CONSTRUCT로 처리', a: 1 },
        ],
        explain: '증명 가능한 모델은 형식 논리로 뜻을 정하고 완전한 추론을 원합니다(OWL 2 DL). 실행 가능한 모델은 모델을 데이터 변환 프로그램처럼 보고, 결정 불가능한 자바처럼 공학적으로 다룹니다(규칙, RL).',
      },
      'c11-el': {
        type: 'single',
        q: '클래스가 수십만 개이고 거의 모든 정의가 <code>(:partOf some :Heart)</code> 같은 someValuesFrom과 교집합으로 이루어진 생의학 온톨로지를 빠르게 분류하고 싶습니다. 어울리는 프로파일은?',
        options: ['OWL 2 RL', 'OWL 2 DL이어야만 한다', 'OWL 2 EL', 'OWL 2 QL'],
        answer: 2,
        fb: [
          'RL은 규칙 엔진으로 개체 데이터를 처리하는 데 맞습니다. 상위 클래스 쪽의 someValuesFrom을 다루지 못해 이런 정의에 약합니다.',
          'DL로도 할 수 있지만, 이 정도 규모에서는 EL의 다항 시간 분류가 바로 이런 경우를 위해 만들어졌습니다.',
          null,
          'QL은 단순한 스키마 위에서 대량의 데이터에 질의를 빠르게 답하는(SQL로 다시 쓰는) 용도입니다. 대형 온톨로지의 분류가 목적이 아닙니다.',
        ],
        explain: 'OWL 2 EL은 someValuesFrom과 교집합 중심의 큰 온톨로지(OBO 계열 생명과학 온톨로지)를 다항 시간에 분류하도록 설계되었습니다. 대신 allValuesFrom, 카디널리티, 합집합, 여집합 등을 뺐습니다.',
      },
      'c11-rl': {
        type: 'single',
        q: 'OWL 2 RL은 <code>:Person rdfs:subClassOf (:hasParent some :Person)</code>처럼 <strong>상위 클래스 쪽에</strong> someValuesFrom을 쓰는 것을 허용하지 않습니다. 가장 근본적인 이유는?',
        options: [
          '이 문장은 "이름 모를 새 개체가 있다"는 결론을 내는데, IF/THEN 규칙은 데이터에 없는 새 개체를 만들 수 없기 때문',
          '이 문장이 결정 불가능성을 일으키기 때문',
          'RL은 someValuesFrom을 어디에서도 지원하지 않기 때문',
          '부모 관계가 전이적이라서 끝없이 계산하기 때문',
        ],
        answer: 0,
        fb: [
          null,
          'OWL 2 DL은 이 문장을 허용하고 여전히 결정 가능합니다. 문제는 결정 가능성이 아니라 규칙으로 처리할 수 있느냐입니다.',
          'RL도 하위 클래스 쪽(<code>(:p some :C) ⊑ :D</code>)의 someValuesFrom은 허용합니다. 값을 보고 주인을 분류하는 규칙은 쉽게 쓸 수 있으니까요.',
          '<code>:hasParent</code>가 전이적이라는 선언은 없습니다. 그리고 전이 속성은 RL 규칙으로 처리됩니다.',
        ],
        explain: 'RL 규칙은 이미 있는 노드 사이에 트리플을 더할 뿐입니다. "어떤 부모가 있다"를 실체화하려면 새 노드가 필요합니다. 이 코스의 추론기는 임시 값을 만들어 이 한계를 일부 넘지만, 그 값은 결과에 남기지 않습니다.',
      },
      't11-chain': {
        type: 'infer-tests', profile: 'owl',
        q: '"새끼는 부모와 같은 종이다"를 <code>owl:propertyChainAxiom</code>으로 쓰세요. 종은 <code>:hasSpecies</code>, 부모는 <code>:hasParent</code>입니다. 개체마다 종을 직접 적으면 안 됩니다.',
        data: `@prefix : <http://example.org/farm#> .

:Lulu  :hasSpecies :Cow .
:Elsie :hasParent :Lulu .
:Daisy :hasParent :Elsie .
:Rex   :hasSpecies :Dog .`,
        starter: `@prefix : <http://example.org/farm#> .

:hasSpecies owl:propertyChainAxiom ( :hasSpecies :hasParent ) .
`,
        solution: `@prefix : <http://example.org/farm#> .

:hasSpecies owl:propertyChainAxiom ( :hasParent :hasSpecies ) .
`,
        forbid: [{ re: ':(Elsie|Daisy|Lulu|Rex)\\s', msg: '개체에 대한 트리플을 쓰지 말고 속성 연쇄 하나로 해결하세요.' }],
        tests: [
          { name: '엘시는 소', query: 'ASK { :Elsie :hasSpecies :Cow }', expect: true },
          { name: '엘시의 새끼 데이지도 소 (연쇄가 다시 적용됨)', query: 'ASK { :Daisy :hasSpecies :Cow }', expect: true },
          { name: '종이 섞이지 않는다', query: 'SELECT ?x WHERE { ?x :hasSpecies :Dog }', expect: [[':Rex']] },
        ],
        hint: '연쇄는 왼쪽부터 따라갑니다: x —부모→ y —종→ z 이면 x —종→ z.',
        explain: '<code>( :hasParent :hasSpecies )</code>는 "부모의 종"입니다. 시작 코드처럼 순서를 바꾸면 "종의 부모"가 되어 아무것도 나오지 않습니다. 결론으로 나온 <code>:Elsie :hasSpecies :Cow</code>가 다시 연쇄의 재료가 되어 데이지까지 전파됩니다. 이 패턴은 종(개체)과 종의 동물들(클래스)을 punning 없이 잇는 클래스-개체 거울 패턴과도 잘 어울립니다.',
      },
    },

    quiz: {
      intro: '<p>모듈 전체를 학습 목표별로 평가합니다. 추론 예측·추론 과제·SHACL 과제는 직접 작성하는 실기 문항입니다. 실습 상자처럼 바로 해석되지만, 채점은 제출할 때 한 번에 이루어집니다.</p><p class="small">복수 선택은 모두 맞아야 정답, 분류는 맞힌 비율만큼 부분 점수, 실기 문항은 트리플 집합이나 테스트가 모두 맞아야 정답입니다. 통과 기준: 전체 80% 이상 + 각 학습 목표 75% 이상.</p>',
      passScore: 0.8,
      loPassScore: 0.75,
      passMessage: '<strong>통과했습니다.</strong> 다섯 가지 학습 목표를 모두 달성했습니다. 이제 OWL로 클래스를 정의하고, 추론기가 찾아낸 관계와 모순을 읽고, SHACL로 데이터를 검사하고, 모델의 안티패턴을 알아보고, 목적에 맞는 OWL 2 프로파일을 고를 수 있습니다. 코스 전체를 마쳤습니다.',
      failMessage: '<strong>아직 통과 기준에 이르지 못했습니다.</strong> 보강이 필요한 학습 목표와 복습할 레슨을 확인하고, 문항별 해설을 읽은 뒤 다시 응시하세요. 실습 상자에서 정의를 하나씩 바꾸며 추론과 검증 결과가 어떻게 달라지는지 확인해 보면 도움이 됩니다.',
      objectives: {
        LO1: { short: 'LO1 · 클래스 정의', text: 'restriction(someValuesFrom, allValuesFrom, hasValue), cardinality, 집합 연산으로 클래스를 정의', review: 'restrictions' },
        LO2: { short: 'LO2 · 추론기의 결론', text: '추론기가 클래스 관계, 모순, 만족 불가능한 클래스를 찾아내는 과정을 설명', review: 'classify' },
        LO3: { short: 'LO3 · OWL과 SHACL', text: 'OWL(열린 세계, 추론)과 SHACL(닫힌 세계, 검증)이 각각 언제 필요한지 구분', review: 'owa-cwa' },
        LO4: { short: 'LO4 · 안티패턴', text: 'rampant classism, exclusivity, objectification 같은 모델링 안티패턴을 알아보고 고침', review: 'antipatterns' },
        LO5: { short: 'LO5 · 프로파일과 철학', text: 'OWL 2 프로파일(EL/QL/RL)과 provable / executable model을 비교', review: 'profiles' },
      },
      questions: [
        /* ---- LO1 ---- */
        {
          lo: 'LO1', type: 'single',
          q: '병원 데이터에서 "심장 질환 진단을 하나라도 받은 환자"(<code>:CardiacPatient</code>)를 데이터만 보고 자동으로 분류하고 싶습니다. 진단은 <code>:hasDiagnosis</code>, 심장 질환은 <code>:HeartDisease</code> 클래스입니다. 가장 알맞은 정의는?',
          options: [
            '<code>:CardiacPatient ≡ (:Patient and (:hasDiagnosis some :HeartDisease))</code>',
            '<code>:CardiacPatient ≡ (:Patient and (:hasDiagnosis only :HeartDisease))</code>',
            '<code>:CardiacPatient ⊑ (:Patient and (:hasDiagnosis some :HeartDisease))</code>',
            '<code>:hasDiagnosis rdfs:domain :CardiacPatient ; rdfs:range :HeartDisease</code>',
          ],
          answer: 0,
          explain: '"하나라도"는 someValuesFrom, "환자"는 교집합, 데이터로 분류하려면 <code>equivalentClass</code>입니다. <code>only</code>는 진단이 하나도 없는 환자까지 포함하고 열린 세계에서는 분류도 거의 안 됩니다. <code>⊑</code>는 방향이 반대이고, domain/range는 진단을 받은 모든 것을 심장 환자로, 모든 진단을 심장 질환으로 만들어 버립니다.',
        },
        {
          lo: 'LO1', type: 'single',
          q: '식당 데이터에서 "어린이 메뉴에 들어간 재료는 모두 견과류가 없는 재료다"라는 규칙을 표현하려 합니다. 다른 메뉴의 재료에는 영향을 주면 안 됩니다. 어떻게 쓰나요?',
          options: [
            '<code>:KidsMenu rdfs:subClassOf (:hasIngredient only :NutFree)</code>',
            '<code>:KidsMenu owl:equivalentClass (:hasIngredient some :NutFree)</code>',
            '<code>:hasIngredient rdfs:range :NutFree</code>',
            '<code>:NutFree rdfs:subClassOf (:isIngredientOf value :KidsMenu)</code>',
          ],
          answer: 0,
          explain: '특정 클래스에만 적용되는 range, 곧 지역 range는 <code>subClassOf</code> + <code>allValuesFrom</code> 패턴입니다. 어린이 메뉴의 재료만 견과류 없는 재료로 추론됩니다. range는 모든 메뉴에 적용되고, someValuesFrom은 "적어도 하나"라서 다른 재료를 말하지 못합니다. hasValue를 쓴 넷째 보기는 <code>:KidsMenu</code>를 개체로 다루는 다른 이야기입니다.',
        },
        {
          lo: 'LO1', type: 'infer-tests', profile: 'owl',
          q: '"이중 언어 사용자"(<code>:Bilingual</code>)는 <strong>서로 다른</strong> 언어를 둘 이상 말하는 사람입니다. 데이터만 보고 분류되도록 정의하세요. <code>:Hangugeo</code>는 <code>:Korean</code>의 다른 이름일 수도 있는 IRI입니다.',
          data: `@prefix : <http://example.org/lang#> .

[] a owl:AllDifferent ; owl:distinctMembers ( :Korean :English :French ) .
:Kim  :speaks :Korean , :English .
:Lee  :speaks :Korean .
:Park :speaks :Korean , :Hangugeo .
:Choi :speaks :Korean , :English , :French .`,
          starter: '@prefix : <http://example.org/lang#> .\n\n:Bilingual owl:equivalentClass\n    [ a owl:Restriction ; owl:onProperty :speaks ; owl:someValuesFrom owl:Thing ] .\n',
          solution: '@prefix : <http://example.org/lang#> .\n\n:Bilingual owl:equivalentClass\n    [ a owl:Restriction ; owl:onProperty :speaks ; owl:minCardinality 2 ] .\n',
          forbid: [{ re: ':(Kim|Lee|Park|Choi)\\b', msg: '개별 사람에 대한 트리플을 쓰지 말고 클래스 정의만으로 해결하세요.' }],
          tests: [
            { name: '김은 이중 언어 사용자', query: 'ASK { :Kim a :Bilingual }', expect: true },
            { name: '세 언어를 말하는 최도', query: 'ASK { :Choi a :Bilingual }', expect: true },
            { name: '한 언어만 말하는 이는 아님', query: 'ASK { :Lee a :Bilingual }', expect: false },
            { name: '같은 언어일 수 있는 두 이름은 세지 않음', query: 'ASK { :Park a :Bilingual }', expect: false },
          ],
          hint: '개수에 대한 정의는 카디널리티입니다. "둘 이상"은 <code>owl:minCardinality</code>.',
          explain: '<code>minCardinality 2</code>는 서로 다르다고 <em>알려진</em> 값이 둘 이상일 때만 분류합니다. 박의 두 언어는 같은 언어의 두 이름일 수 있으므로(비고유 이름) 세지 않습니다. 시작 코드의 someValuesFrom은 값 하나로 충분해서 이까지 분류합니다.',
        },
        {
          lo: 'LO1', type: 'single',
          q: '회의실 예약 데이터에 <code>:Weekend owl:oneOf ( :Saturday :Sunday )</code>가 있고, <code>:mtg1 :on :d1 . :d1 a :Weekend ; owl:differentFrom :Saturday .</code>가 들어왔습니다. <code>:d1 owl:sameAs :Sunday</code>가 추론되나요?',
          options: [
            '추론된다. 주말은 둘뿐이고 그중 토요일이 아니므로 남은 것은 일요일이다',
            '추론되지 않는다. <code>:Saturday</code>와 <code>:Sunday</code>가 서로 다르다는 선언이 없기 때문',
            '추론되지 않는다. oneOf는 원소를 닫지 않기 때문',
            '모순이다. <code>:d1</code>은 목록에 없기 때문',
          ],
          answer: 0,
          explain: 'oneOf는 원소를 닫고, <code>differentFrom</code>이 후보 하나를 지웠으므로 남은 <code>:Sunday</code>와 같아야 합니다. 이 추론에는 토요일과 일요일이 서로 다르다는 사실이 필요 없습니다(설령 같더라도 <code>:d1</code>은 일요일과 같습니다). 다만 개수를 세는 추론에는 서로 다르다는 사실이 필요합니다.',
        },
        {
          lo: 'LO1', type: 'match',
          q: '각 요구 사항을 표현하는 데 가장 알맞은 구문을 고르세요.',
          categories: ['someValuesFrom', 'allValuesFrom', 'hasValue', 'cardinality'],
          items: [
            { t: '서울에 본사가 있는 회사들', a: 2 },
            { t: '좌석이 정확히 두 개인 차', a: 3 },
            { t: '수상 경력이 있는 영화가 적어도 하나 있는 감독', a: 0 },
            { t: '비건 식당이 파는 음식은 모두 비건 음식', a: 1 },
            { t: '보호자가 많아야 둘인 아동', a: 3 },
            { t: '한국어로 번역된 책', a: 2 },
          ],
          explain: '특정 개체(서울, 한국어) 하나와의 관계는 hasValue, 어떤 클래스의 값이 적어도 하나 있음은 someValuesFrom, 값이 있다면 모두 그 클래스임(지역 range)은 allValuesFrom, 서로 다른 값의 수는 cardinality입니다.',
        },

        /* ---- LO2 ---- */
        {
          lo: 'LO2', type: 'infer-predict', profile: 'owl', only: ['rdfs:subClassOf'],
          q: '동물원 온톨로지입니다. 이름 있는 클래스 사이에서(그리고 <code>owl:Nothing</code>과의 사이에서) OWL 추론기가 <strong>새로</strong> 찾는 <code>rdfs:subClassOf</code>를 모두 적으세요.',
          data: `@prefix : <http://example.org/zoo#> .

:Carnivore owl:equivalentClass [ a owl:Restriction ; owl:onProperty :eats ; owl:allValuesFrom :Meat ] .
:Herbivore owl:equivalentClass [ a owl:Restriction ; owl:onProperty :eats ; owl:allValuesFrom :Plant ] .
:Meat owl:disjointWith :Plant .
:MeatEatingHerbivore owl:intersectionOf ( :Herbivore
    [ a owl:Restriction ; owl:onProperty :eats ; owl:someValuesFrom :Meat ] ) .
:Lion rdfs:subClassOf :MeatEatingHerbivore .
:PickyEater owl:intersectionOf ( :Carnivore :Herbivore ) .`,
          starter: '# 예: :A rdfs:subClassOf :B .\n:PickyEater rdfs:subClassOf owl:Nothing .\n',
          hint: '교집합은 각 구성 클래스의 하위 클래스입니다. 어떤 클래스의 원소가 "고기만 먹지 않는 동물이 고기를 먹는다"는 상황에 놓이나요? 아무것도 먹지 않는 동물은 어디에 속할 수 있나요?',
          explain: '새 관계는 6개입니다. 교집합에서 3개(<code>:MeatEatingHerbivore ⊑ :Herbivore</code>, <code>:PickyEater ⊑ :Carnivore</code>, <code>⊑ :Herbivore</code>), 전이성으로 1개(<code>:Lion ⊑ :Herbivore</code>), 그리고 만족 불가능한 클래스 2개입니다. 고기 먹는 초식 동물은 고기를 먹어야 하는데 먹는 것은 모두 식물이고, 고기와 식물은 서로소입니다. 하위 클래스 <code>:Lion</code>으로 번집니다. <code>:PickyEater</code>는 모순처럼 보이지만 아무것도 먹지 않는 동물로 채울 수 있으므로 만족 가능합니다. allValuesFrom은 존재를 약속하지 않습니다.',
        },
        {
          lo: 'LO2', type: 'single',
          q: '추론기가 클래스 다섯 개를 만족 불가능하다고 보고했습니다: <code>:A</code>, <code>:B ⊑ :A</code>, <code>:C ≡ (:p some :A)</code>, <code>:D ⊑ :C</code>, <code>:E ≡ (:A and :F)</code>. 모델을 고칠 때 가장 먼저 들여다볼 곳은?',
          options: [
            '<code>:A</code>의 정의. 나머지는 모두 <code>:A</code>에서 번진 것으로 설명된다',
            '<code>:D</code>의 정의. 가장 아래에 있는 클래스가 원인이다',
            '<code>:E</code>의 정의. 교집합이 만족 불가능성의 원인이다',
            '다섯 클래스 모두에 개체를 하나씩 넣어 어느 쪽에서 모순이 나는지 본다',
          ],
          answer: 0,
          explain: '만족 불가능성은 하위 클래스(<code>:B</code>), someValuesFrom(<code>:C</code>, 다시 하위 클래스 <code>:D</code>), 교집합(<code>:E</code>)을 따라 번집니다. 다섯 개 모두 <code>:A</code> 하나로 설명되므로 원인은 <code>:A</code>입니다. 개체를 넣으면 다섯 곳 모두 모순이 나므로 원인을 가려내지 못합니다.',
        },
        {
          lo: 'LO2', type: 'single',
          q: '<code>:Stock owl:disjointWith :Bond</code>와 <code>:SafeFund ⊑ (:holds only :Bond)</code>가 있습니다. 데이터 <code>:F1 a :SafeFund ; :holds :X . :X a :Stock .</code>을 넣었더니 추론기가 모순을 보고했습니다. 이 결과에 대한 설명으로 맞는 것은?',
          options: [
            '이 주장들이 함께 참일 수 없다는 것만 알 뿐, <code>:F1</code>의 분류, <code>:X</code>의 분류, 서로소 선언 중 어느 것이 틀렸는지는 모델러가 판단해야 한다',
            '추론기는 가장 나중에 들어온 <code>:X a :Stock</code>을 틀린 사실로 보고 버린다',
            '<code>:X</code>가 채권으로 추론되었으므로 <code>:X a :Stock</code>이 자동으로 지워진다',
            '<code>:SafeFund</code>가 만족 불가능한 클래스가 되었다',
          ],
          answer: 0,
          explain: '모순은 "이 사실들의 조합이 일관되지 않다"는 결론입니다. OWL은 사실을 지우거나 고르지 않으며, 무엇이 틀렸는지는 모델링하는 세계의 문제입니다. <code>:SafeFund</code>는 채권만 담은 펀드로 얼마든지 채울 수 있으므로 만족 가능합니다. 문제는 이 개체 데이터입니다.',
        },
        {
          lo: 'LO2', type: 'multi',
          q: '다음 정의에서 OWL 추론기가 결론 내는 것을 모두 고르세요.<br><code>:Korea a :Country .</code> <code>:KoreanCompany ≡ (:basedIn value :Korea)</code> <code>:AsianCompany ≡ (:basedIn some :Country)</code> <code>:basedIn rdfs:domain :Company</code> <code>:Startup ≡ (:hasEmployee max 50)</code> <code>:Small ≡ (:hasEmployee max 100)</code>',
          options: [
            '<code>:KoreanCompany ⊑ :AsianCompany</code>',
            '<code>:KoreanCompany ⊑ :Company</code>',
            '<code>:Startup ⊑ :Small</code>',
            '<code>:Small ⊑ :Startup</code>',
            '<code>:AsianCompany ⊑ :KoreanCompany</code>',
          ],
          answer: [0, 1, 2],
          explain: 'hasValue의 값이 <code>:Country</code>이므로 <code>(:basedIn value :Korea) ⊑ (:basedIn some :Country)</code>입니다(이름이 "Asian"인 것과는 상관없습니다. 정의가 그렇게 되어 있을 뿐입니다). domain으로 그 값을 가진 것은 회사이고, "많아야 50"은 "많아야 100"을 함의합니다. 거꾸로는 성립하지 않습니다.',
        },
        {
          lo: 'LO2', type: 'single',
          q: '어떤 온톨로지에 만족 불가능한 클래스 <code>:Q</code>가 하나 있지만, 어떤 개체도 <code>:Q</code>에 속한다고 주장되거나 추론되지 않습니다. 이 온톨로지에 대한 설명으로 맞는 것은?',
          options: [
            '일관되다(모순이 없다). 다만 <code>:Q</code>의 설계에 문제가 있다는 강한 신호다',
            '모순이다. 만족 불가능한 클래스가 있으면 온톨로지 전체가 일관되지 않다',
            '<code>:Q</code>가 자동으로 삭제된다',
            '<code>:Q owl:equivalentClass owl:Thing</code>이 추론된다',
          ],
          answer: 0,
          explain: '만족 불가능한 클래스를 정의하는 것 자체는 모순이 아닙니다. 추론기는 <code>:Q ⊑ owl:Nothing</code>을 결론 낼 뿐입니다. 개체가 하나라도 <code>:Q</code>에 들어가는 순간 모순이 됩니다. <code>owl:Nothing</code>은 공집합이므로 <code>owl:Thing</code>과는 정반대입니다.',
        },

        /* ---- LO3 ---- */
        {
          lo: 'LO3', type: 'shacl', mode: 'shapes',
          q: '주문 처리 시스템이 받는 주문 데이터를 검사할 모양을 쓰세요. 대상은 <code>:Order</code>의 인스턴스입니다. 주문마다 <code>:shipTo</code>(배송지)는 <strong>정확히 하나의 IRI</strong>, <code>:quantity</code>는 <strong>정확히 하나의 1 이상인 정수</strong>(<code>xsd:integer</code>)여야 합니다.',
          data: `@prefix : <http://example.org/shop#> .

:o1 a :Order ; :shipTo :addr1 ; :quantity 2 .
:o2 a :Order ; :quantity 1 .
:o3 a :Order ; :shipTo :addr2 , :addr3 ; :quantity 1 .
:o4 a :Order ; :shipTo :addr4 ; :quantity 0 .
:o5 a :Order ; :shipTo "Seoul" ; :quantity 1 .
:o6 a :Order ; :shipTo :addr5 ; :quantity "3" .`,
          starter: '@prefix : <http://example.org/shop#> .\n\n:OrderShape a sh:NodeShape ;\n  sh:targetClass :Order .\n',
          solution: `@prefix : <http://example.org/shop#> .

:OrderShape a sh:NodeShape ;
  sh:targetClass :Order ;
  sh:property [ sh:path :shipTo ; sh:minCount 1 ; sh:maxCount 1 ; sh:nodeKind sh:IRI ] ;
  sh:property [ sh:path :quantity ; sh:minCount 1 ; sh:maxCount 1 ;
                sh:datatype xsd:integer ; sh:minInclusive 1 ] .
`,
          tests: [
            { name: ':o1은 통과', clean: [':o1'] },
            { name: '배송지가 없는 :o2', focus: [':o2'], components: ['MinCount'] },
            { name: '배송지가 둘인 :o3', focus: [':o3'], components: ['MaxCount'] },
            { name: '수량 0인 :o4', focus: [':o4'], components: ['MinInclusive'] },
            { name: '배송지가 문자열인 :o5', focus: [':o5'], components: ['NodeKind'] },
            { name: '수량이 문자열인 :o6', focus: [':o6'], components: ['Datatype'] },
          ],
          hint: '속성 모양 두 개. 범위는 <code>sh:minInclusive</code>입니다.',
          explain: '빠진 배송지(<code>:o2</code>)는 열린 세계의 OWL에서는 "아직 모름"이었지만, SHACL은 데이터 그래프에 있는 것만 세므로 위반입니다. 배송지가 둘인 <code>:o3</code>도 OWL에서는 두 IRI가 같은 주소라고 결론 낼 뿐이지만, SHACL은 서로 다른 RDF 항을 셉니다.',
        },
        {
          lo: 'LO3', type: 'single',
          q: '상품 피드를 SHACL로 검증했더니 <code>sh:conforms true</code>였습니다. 그런데 화면에 가격이 비어 있는 상품이 많습니다. 모양은 <code>sh:targetClass :Product</code>와 <code>:price sh:minCount 1</code>입니다. 가장 먼저 의심할 것은?',
          options: [
            '가격이 빠진 상품에 <code>rdf:type :Product</code>가 없어서 검사 대상이 되지 않았다',
            'SHACL은 열린 세계에서 동작하므로 빠진 가격을 "모름"으로 보았다',
            '<code>sh:minCount</code>는 경고(<code>sh:Warning</code>)만 내므로 conforms에 영향이 없다',
            '가격이 빠진 상품이 다른 상품과 <code>owl:sameAs</code>여서 가격을 물려받았다',
          ],
          answer: 0,
          explain: '대상 선언에 걸리지 않은 노드는 검사하지 않으므로 결과도 없습니다. <code>sh:conforms true</code>만으로는 "검사해서 통과"와 "검사하지 않음"을 구별할 수 없습니다. 타입 없는 노드도 잡으려면 <code>sh:targetSubjectsOf :sku</code> 같은 대상을 함께 씁니다. SHACL은 닫힌 세계이고, 심각도의 기본값은 <code>sh:Violation</code>이며, SHACL은 <code>owl:sameAs</code>를 해석하지 않습니다.',
        },
        {
          lo: 'LO3', type: 'single',
          q: '<code>:hasCEO</code>가 "많아야 하나"인 회사 데이터에 <code>:Acme :hasCEO :Kim , :KimJ .</code>가 들어왔습니다. OWL(<code>:Company ⊑ (:hasCEO max 1)</code>)과 SHACL(<code>sh:maxCount 1</code>)의 반응을 바르게 짝지은 것은?',
          options: [
            'OWL: <code>:Kim owl:sameAs :KimJ</code>를 추론한다 / SHACL: <code>:Acme</code>의 maxCount 위반을 보고한다',
            'OWL: 모순을 보고한다 / SHACL: 위반을 보고한다',
            'OWL: 아무 반응이 없다 / SHACL: <code>:Kim</code>과 <code>:KimJ</code>가 같은지 확인한 뒤 판단한다',
            'OWL: <code>:KimJ</code>를 버린다 / SHACL: 위반을 보고한다',
          ],
          answer: 0,
          explain: '비고유 이름 가정에서 이름이 다른 두 값은 같을 수 있으므로, OWL은 "많아야 하나"를 지키기 위해 둘이 같다고 결론 냅니다(서로 다르다고 알려졌다면 모순). SHACL은 데이터 그래프의 서로 다른 RDF 항을 세므로 값이 둘이면 위반입니다. 통합 시에는 OWL의 결론이, 응용의 입력 검사에는 SHACL의 보고가 쓸모 있습니다.',
        },
        {
          lo: 'LO3', type: 'single',
          q: '팀이 RDFS 추론으로 <code>:Employee</code> 타입을 만들어 내는 파이프라인을 운영합니다. "추론까지 거친 결과에 모든 직원이 소속 부서를 갖고 있는가"를 확인하려 합니다. 어떻게 검증해야 하나요?',
          options: [
            '추론을 돌린 <em>뒤</em> SHACL로 검증한다',
            '추론을 돌리기 <em>전</em>에 SHACL로 검증한다. SHACL이 알아서 domain/range를 해석한다',
            'OWL에 <code>:Employee ⊑ (:inDepartment min 1)</code>을 더한다',
            '검증 결과는 추론 전후에 항상 같으므로 아무 때나 한다',
          ],
          answer: 0,
          explain: 'SHACL은 <code>rdf:type</code>과 <code>rdfs:subClassOf</code> 외의 추론을 하지 않습니다. 추론으로만 직원이 되는 노드는 추론 전에는 검사 대상이 아닙니다. 확인하려는 것이 "추론 결과"라면 추론 후에 검증합니다. OWL 카디널리티는 빠진 부서를 보고하지 않습니다.',
        },
        {
          lo: 'LO3', type: 'match',
          q: '각 문장이 OWL(열린 세계)과 SHACL(닫힌 세계) 중 어느 쪽의 동작인지 분류하세요.',
          categories: ['OWL', 'SHACL'],
          items: [
            { t: '값이 없는 필수 속성을 결과로 보고한다', a: 1 },
            { t: '"타입이 없다"를 "그 클래스가 아니다"로 보지 않는다', a: 0 },
            { t: '<code>(:knows only :User)</code>를 보고 값을 <code>:User</code>로 분류한다', a: 0 },
            { t: '<code>sh:class :User</code>를 보고, 타입이 없는 값을 위반으로 보고한다', a: 1 },
            { t: '결과물이 새 트리플과 모순이다', a: 0 },
            { t: '결과물이 RDF로 된 보고서다', a: 1 },
          ],
          explain: '같은 문장도 OWL에서는 결론을 만드는 규칙, SHACL에서는 데이터가 지켜야 할 조건입니다. 어느 도구가 맞는지는 "더 많이 알고 싶은가, 데이터의 모양을 확인하고 싶은가"로 고릅니다.',
        },

        /* ---- LO4 ---- */
        {
          lo: 'LO4', type: 'infer-tests', profile: 'owl',
          q: '문학 데이터의 시작 모델은 rampant classism에 빠져 있습니다(<code>:Poets :wrote :Poems .</code>). "시를 썼다는 것이 곧 시인이라는 뜻"이 되도록 <code>:Poet</code>을 정의하세요. 셰익스피어는 희곡도 썼지만 〈템페스트〉가 시가 되면 안 됩니다.',
          data: `@prefix : <http://example.org/lit#> .

:Homer       :wrote :Iliad .                 :Iliad a :Poem .
:Shakespeare :wrote :TheTempest , :Sonnet18 . :TheTempest a :Play .  :Sonnet18 a :Poem .
:Marlowe     :wrote :Faustus .               :Faustus a :Play .`,
          starter: '@prefix : <http://example.org/lit#> .\n\n:Poets :wrote :Poems .\n',
          solution: '@prefix : <http://example.org/lit#> .\n\n:Poet owl:equivalentClass\n    [ a owl:Restriction ; owl:onProperty :wrote ; owl:someValuesFrom :Poem ] .\n',
          forbid: [{ re: ':(Homer|Shakespeare|Marlowe)\\b', msg: '개별 작가에 대한 트리플을 쓰지 말고 클래스 정의만으로 해결하세요.' }],
          tests: [
            { name: '호메로스는 시인', query: 'ASK { :Homer a :Poet }', expect: true },
            { name: '셰익스피어는 시인', query: 'ASK { :Shakespeare a :Poet }', expect: true },
            { name: '말로는 시인이 아님', query: 'ASK { :Marlowe a :Poet }', expect: false },
            { name: '템페스트는 시가 아님', query: 'ASK { :TheTempest a :Poem }', expect: false },
          ],
          hint: '레슨 10의 세 가지 뜻 중 셋째입니다. 단수 클래스를 쓰세요.',
          explain: '클래스끼리 이은 <code>:Poets :wrote :Poems</code>에서는 아무 추론도 나오지 않습니다. <code>:Poet ≡ (:wrote some :Poem)</code>은 시를 하나라도 쓴 작가를 시인으로 분류합니다. <code>(:wrote only :Poem)</code>을 쓰면 셰익스피어가 시인일 때 〈템페스트〉까지 시가 되어 버립니다. 이것이 경계를 미는 모델 테스트입니다.',
        },
        {
          lo: 'LO4', type: 'single',
          q: '쇼핑몰 모델에 <code>:PremiumProduct</code> 클래스가 있고 설명은 <code>rdfs:comment "100만 원 이상의 상품"</code>뿐입니다. "프리미엄 상품 목록" 질의가 빈 결과를 돌려줍니다. 이 상황을 가장 잘 설명하는 것은?',
          options: [
            'wishful naming: 이름과 주석은 추론기에게 아무 뜻도 없으므로, 어떤 상품도 그 클래스로 추론되지 않는다',
            'exclusivity: 상위 클래스가 선언되지 않아서 후보가 없다',
            'creeping conceptualization: 클래스가 너무 많아서 추론기가 포기했다',
            'objectification: 상품 클래스가 틀 역할을 하지 못한다',
          ],
          answer: 0,
          explain: '추론기에게 <code>:PremiumProduct</code>는 <code>:G0001</code>과 같습니다. 원소가 추론되려면 뜻이 정의로 표현되어야 합니다. 이 경우 가격 비교는 OWL 2의 데이터 범위로 쓸 수도 있고, 규칙(SPARQL CONSTRUCT)이 더 자연스러울 수도 있습니다. 어느 쪽이든 "어떤 추론이 나오는가"로 확인합니다.',
        },
        {
          lo: 'LO4', type: 'single',
          q: '자동차 모델에 <code>:ElectricCar rdfs:subClassOf :Car</code>와 <code>:ElectricCar owl:equivalentClass (:poweredBy some :Battery)</code>가 있습니다. 배터리로 움직이는 스마트폰 데이터가 들어오면 무슨 일이 생기고, 어떻게 고치나요?',
          options: [
            '스마트폰이 전기차를 거쳐 자동차로 추론된다. <code>:ElectricCar ≡ (:Car and (:poweredBy some :Battery))</code>로 고친다',
            '모순이 난다. 스마트폰과 자동차를 서로소로 선언하면 해결된다',
            '아무 일도 없다. 스마트폰은 자동차가 아니므로 후보가 아니다',
            '스마트폰이 전기차로 추론된다. <code>subClassOf</code>를 <code>equivalentClass</code>로 바꾸면 해결된다',
          ],
          answer: 0,
          explain: '전형적인 exclusivity입니다. 하위 클래스의 후보가 상위 클래스의 원소로 제한된다고 믿었지만, AAA 세계에서는 조건만 맞으면 무엇이든 원소가 되고 다시 상위 클래스로 추론됩니다. 교집합 패턴이 후보를 자동차로 제한합니다. 서로소 선언은 이상한 추론을 모순으로 드러낼 뿐, 모델의 뜻을 고치지는 않습니다.',
        },
        {
          lo: 'LO4', type: 'single',
          q: '조직이 "모든 주문에는 고객이 정확히 한 명 지정되어야 하며, 지정되지 않으면 오류"라는 요구 사항을 OWL로 구현해 달라고 합니다. <code>:Order ⊑ (:customer exactly 1)</code>을 썼지만 고객 없는 주문이 아무 문제 없이 통과합니다. 올바른 진단과 처방은?',
          options: [
            'objectification. 요구 사항이 열린 세계와 충돌하므로 OWL을 고쳐서는 안 되고, SHACL(<code>sh:minCount 1 ; sh:maxCount 1</code>)로 옮긴다',
            'wishful naming. <code>:customer</code>를 <code>:hasExactlyOneCustomer</code>로 바꾼다',
            'exclusivity. <code>:Order</code>를 교집합으로 정의한다',
            '카디널리티 대신 <code>:customer</code>를 함수형 속성으로 선언하면 해결된다',
          ],
          answer: 0,
          explain: '"없으면 오류"는 닫힌 세계의 요구입니다. OWL에서 부족한 값은 모순이 될 수 없으므로 어떤 OWL 모델로도 이루지 못합니다. 이것이 objectification이고, 처방은 검증 도구로 옮기는 것입니다. 함수형 속성도 "많아야 하나"를 말할 뿐 값의 존재를 검사하지 않습니다.',
        },
        {
          lo: 'LO4', type: 'single',
          q: '자동차 데이터에 "코롤라는 1966년에 처음 나왔다"와 "내 차는 코롤라다"가 함께 있습니다. <code>:Corolla</code>를 어떻게 모델링하는 것이 좋을까요?',
          options: [
            '모델로서의 코롤라는 개체(<code>:Corolla :firstYear 1966</code>)로, 코롤라 차들은 클래스(<code>:CorollaCar ≡ (:model value :Corolla)</code>)로 따로 둔다',
            '<code>:Corolla</code>를 클래스로 두고 <code>:Corolla :firstYear 1966</code>을 쓴다',
            '<code>:Corolla</code>를 개체로 두고 <code>:myCar a :Corolla</code>를 쓴다',
            '둘을 구분할 필요가 없으므로 아무렇게나 해도 같은 추론이 나온다',
          ],
          answer: 0,
          explain: '"처음 나온 해"처럼 구체적인 값을 아는 것은 개체(모델), "원소를 상상할 수 있는 것"(코롤라 차들)은 클래스입니다. 둘을 hasValue로 잇는 것이 클래스-개체 거울 패턴입니다. 클래스에 속성 값을 붙이면 rampant classism처럼 추론이 나오지 않고, 개체를 타입으로 쓰면 OWL DL 밖으로 나갑니다(punning).',
        },

        /* ---- LO5 ---- */
        {
          lo: 'LO5', type: 'single',
          q: '수억 행의 관계형 데이터베이스 위에 간단한 온톨로지(하위 클래스, 역속성, domain/range 정도)를 얹어, 사용자의 질의를 빠르게 답하고 싶습니다. 데이터를 옮기지 않고 DB가 질의를 실행하게 하려면 어떤 프로파일이 어울리나요?',
          options: ['OWL 2 QL', 'OWL 2 EL', 'OWL 2 RL', 'OWL 2 DL'],
          answer: 0,
          explain: 'QL은 온톨로지를 고려한 질의를 SQL로 다시 써서(query rewriting) DB에서 실행하게 설계되었습니다. 역속성과 하위 클래스는 되지만 카디널리티, <code>sameAs</code>, 전이 속성 같은 것은 뺐습니다. EL은 대형 온톨로지 분류, RL은 규칙 엔진, DL은 완전하지만 무거운 추론용입니다.',
        },
        {
          lo: 'LO5', type: 'single',
          q: '팀이 SPARQL CONSTRUCT 규칙으로 OWL 2 RL 추론을 구현하려 합니다. 다음 공리 중 RL 프로파일에 맞지 않는 것은?',
          options: [
            '<code>:Employee rdfs:subClassOf (:worksFor some :Company)</code>',
            '<code>(:worksFor some :Company) rdfs:subClassOf :Employee</code>',
            '<code>:Manager rdfs:subClassOf (:manages only :Team)</code>',
            '<code>:Person rdfs:subClassOf (:hasSSN max 1)</code>',
          ],
          answer: 0,
          explain: '상위 클래스 쪽의 someValuesFrom은 "이름 모를 회사가 있다"는 새 개체를 요구하므로 규칙으로 처리할 수 없습니다. 하위 클래스 쪽의 someValuesFrom(값으로 주인 분류), 상위 클래스 쪽의 allValuesFrom(지역 range), <code>max 1</code>은 모두 IF/THEN 규칙이 됩니다.',
        },
        {
          lo: 'LO5', type: 'multi',
          q: 'OWL 2 프로파일에 대해 맞는 설명을 모두 고르세요.',
          options: [
            '모든 프로파일은 같은 어휘(이름공간)를 쓰고, 차이는 구문을 어디에 어떻게 쓸 수 있느냐에 있다',
            'EL, QL, RL은 모두 OWL 2 DL의 부분 집합이다',
            'OWL 2 EL에서는 allValuesFrom과 카디널리티를 쓸 수 없다',
            'OWL 2 RL 모델은 결정 가능하지 않으므로 추론이 끝나지 않을 수 있다',
            'OWL 2 QL은 프로파일마다 다른 접두사(<code>owlql:</code>)를 쓴다',
          ],
          answer: [0, 1, 2],
          explain: '프로파일은 같은 어휘의 사용 범위를 제한한 부분 집합이라 RDF 수준에서 서로 호환됩니다. EL은 someValuesFrom 중심이라 allValuesFrom과 카디널리티를 뺐습니다. RL은 다항 시간에 끝나는 규칙 집합으로 처리되며, 별도의 이름공간은 없습니다.',
        },
        {
          lo: 'LO5', type: 'single',
          q: '한 팀은 "모델이 어떤 데이터에서 이상하게 동작하면 테스트 데이터를 넣어 원인을 찾고 고친다. 모든 결론을 찾는다는 보장은 필요 없다"고 말합니다. 다른 팀은 "두 부서의 \'고객\' 정의가 같은지, 하나가 다른 하나를 포함하는지 자동으로 판정할 수 있어야 한다"고 말합니다. 두 팀의 관점은 각각?',
          options: [
            '첫 팀은 executable model, 둘째 팀은 provable model',
            '첫 팀은 provable model, 둘째 팀은 executable model',
            '둘 다 executable model',
            '둘 다 provable model',
          ],
          answer: 0,
          explain: '모델을 프로그램처럼 실행하고 디버그하는 것은 실행 가능한 모델의 관점입니다. 클래스의 같음·포함을 판정하려면 형식 의미론과 결정 가능한 완전한 추론(타블로, OWL 2 DL)이 필요하므로 증명 가능한 모델의 관점입니다.',
        },
        {
          lo: 'LO5', type: 'single',
          q: '동물원 데이터에서 <code>:BaldEagle</code>을 "멸종 위기종 목록의 한 항목"(개체)으로도, "동물원의 흰머리수리들"(클래스)로도 쓰고 싶습니다. 교재가 권하는 방법은?',
          options: [
            '종을 나타내는 개체와 그 종의 동물들을 나타내는 클래스를 따로 두고, <code>:hasSpecies</code> 같은 속성과 hasValue로 잇는다',
            'OWL 2의 punning으로 같은 IRI를 개체와 클래스로 함께 쓴다',
            '<code>:BaldEagle</code>을 클래스로만 두고 멸종 위기 정보는 <code>rdfs:comment</code>에 적는다',
            '<code>:BaldEagle</code>을 <code>owl:Class</code>이자 <code>owl:NamedIndividual</code>로 선언하면 두 뜻이 자동으로 이어진다',
          ],
          answer: 0,
          explain: 'punning은 허용되지만, 같은 IRI의 두 용도 사이에 아무 논리적 연결이 없습니다. 종(개체)과 그 종의 동물들의 집합(클래스)은 정말로 다른 것이므로, 관계를 드러내는 클래스-개체 거울 패턴이 재사용과 추론에 유리합니다. 주석은 추론되지 않습니다.',
        },
      ],
    },
  };
})();
