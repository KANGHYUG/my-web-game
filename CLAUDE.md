# 프로젝트 안내

HTML, CSS, JavaScript만 쓰는 간단한 웹 게임입니다.

- `index.html`: 화면 구조
- `style.css`: 디자인
- `game.js`: 게임 동작. 난이도 값은 맨 위 `SETTINGS`와 `STAGES`에 있음
- `skills.js`: 스킬 종류, 효과, 비용, 스킬 세팅 화면
- `activities.js`: 대자보 붙이기 같은 활동의 종류, 시간, 비용, 진행
- `activityAnimations.js`: 활동마다 다른 애니메이션
- `raids.js`: 방해단체가 찾아와 모집을 방해하는 이벤트의 진행과 그림
- `timing.js`: 방해꾼과 방해단체에 함께 쓰는 타이밍 막대

## 규칙

- 빌드 도구, 프레임워크, npm 패키지는 요청이 있을 때만 추가한다.
- GitHub Pages에서 열리도록 파일 경로는 상대 경로로 쓴다 (`/style.css`가 아니라 `style.css`).
- 비밀번호나 API 키를 코드에 넣지 않는다. 이 저장소는 공개된다.
- 화면 문구, 주석, 설명은 한국어로 쓴다.
- 키보드와 터치 조작이 모두 되어야 한다.
- 작업상황과 답변은 항상 한국어로 표시한다.
- 코드 작성하고서 검증, 테스트를 끝내고 지적사항이 0건이 된 후에 작성한 코드에 대한 리뷰를 부탁한다.
- push를 진행한 후엔 항상 branch를 최신화한다
- 각 Issue를 진행할 떄 계획한 것, 실제 실시한 내용을 issues 폴더 하부에 해당 issue + issue번호.md 파일로 남길것
 예) #2 진행시 issues2.md

## 실행

VS Code의 Live Server 확장에서 `index.html`을 연다.
