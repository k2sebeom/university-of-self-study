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

`course/assets/`에 이 코스만 쓰는 엔진(놀이터, 확장 문항 타입)을 더하면, 파일·공개 API·문항 타입 필드·채점 방식을 여기에 적는다.

## 코스 전용 주의 사항

- (예) 교재와 표준이 다르게 정의하는 용어, 엔진이 단순화한 부분
