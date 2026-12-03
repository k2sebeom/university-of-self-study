# AGENTS.md — __COURSE_TITLE__

이 코스에만 해당하는 규칙이다. 모든 코스에 공통인 작성 가이드는 저장소 루트의 [`AGENTS.md`](../AGENTS.md)에 있고, 둘이 충돌하면 이 파일이 우선한다.

## 코스 정보

- localStorage 접두사(`data-course`): `__COURSE_PREFIX__`
- 언어: 한국어

## 교재와 읽는 법

`textbooks/`는 커밋하지 않는다. 책마다 쪽 오프셋과 텍스트 추출 명령을 적는다.

| 태그 | 경로 | 읽는 법 |
|---|---|---|
| TAG | `textbooks/<book-slug>/` | PDF 쪽 = 책 쪽 + N → `pdftotext -f <p+N> -l <q+N> -layout textbooks/<book-slug>/<file>.pdf /tmp/mN/tag.txt` |

## 코스 전용 엔진

먼저 공통 엔진(`course.js`의 `Course.ui` 위젯, 문항 타입 `single`·`multi`·`match`·`order`·`text`·`js`, `Course.codeTask`)으로 충분한지 본다(`templates/components.html`). 맞는 것이 없으면 디자인 토큰을 지켜 직접 만들어도 된다(루트 `AGENTS.md`의 "공통 요소와 직접 만든 요소"). 여러 모듈에서 쓰는 것은 `course/assets/`에 이 코스만 쓰는 엔진(`<engine>.js`, 스타일은 `<engine>.css`)으로 두고, 파일·공개 API·문항 타입 필드·채점 방식·로드 순서를 여기에 적는다.

## 코스 전용 주의 사항

- (예) 교재와 표준이 다르게 정의하는 용어, 엔진이 단순화한 부분
