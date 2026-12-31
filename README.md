# 통계위키

[표준편차 원고](content/sd.md)부터 시작하는 한국어 통계 학습 위키입니다. 현재 10개 개념을 입문, 기초, 학부, 심화, 논문 단계로 나누었습니다.

## 읽기

저장소를 복제하거나 압축을 푼 다음 `docs/index.html`을 브라우저에서 엽니다. 읽기와 실험에는 설치, 로그인, 네트워크가 필요 없습니다. 논문 링크를 따라가면 외부 사이트가 열리며 일부 원문은 구독이 필요할 수 있습니다.

- 첫 화면은 **학부**입니다. 상단에서 레벨 하나를 누르면 그 단계의 설명만 보입니다. 본문과 연결된 개념을 눌러도 같은 레벨로 이동합니다.
- 표준편차의 보라색 꼭짓점을 좌우로 당기면 평균이 바뀝니다. 양 옆의 흰 점을 당기면 폭이 달라집니다. **분산**으로 이동하면 같은 곡선에서 제곱 관계를 확인할 수 있습니다. 입문에서는 블록을 옮깁니다.
- **개념 지도**에서 개념을 고르거나 **Ctrl+K** 또는 **⌘K**로 검색합니다. 브라우저 뒤로 가기는 이전 개념의 레벨과 실험값을 복원합니다.
- 공유 버튼은 웹에서는 링크를, 로컬에서는 실험 코드를 보여 줍니다. 로컬 코드는 같은 버전의 위키에서 개념 검색에 붙여 넣고 Enter를 누릅니다.
- 북마크, 마지막 레벨, 실험값, 테마는 브라우저의 로컬 저장소를 사용합니다. 브라우저의 파일 저장 정책에 따라 유지되지 않을 수 있고 다른 기기로 동기화되지 않습니다.

## 원고 편집과 배포용 파일 만들기

[content](content)의 각 Markdown 파일은 제한된 형식을 씁니다. 맨 위 네 줄은 `# 한글 제목`, 영문명, 검색 키워드, 연결할 개념 ID 세 개입니다. 이어서 `## 1`부터 `## 5`까지 단계마다 한 줄 요약, `### 소제목`과 두 줄 이상의 본문을 씁니다. 빈 줄을 제외한 각 줄이 독립 문단입니다.

- `[평균](mean)`은 위키 내부 링크입니다. `[논문 제목](https://doi.org/...)`은 외부 링크입니다. 논문 단계에는 출처가 있어야 합니다.
- `> r = ...`처럼 시작하면 별도의 수식으로 보입니다. `> @sd` 등은 [wiki.js](docs/wiki.js)의 `formula`에서 정의한 MathML을 씁니다.
- 새 개념은 [목차](content/index.json)에 영문 소문자 ID를 등록하고 원고를 작성합니다. [plots.js](docs/plots.js)의 `spec`과 `draw`에 실험을 연결하고 [wiki.js](docs/wiki.js)의 `spark`와 `mapView`에 아이콘, 위치와 연결을 추가합니다.

Node.js 22 이상이 있는 환경에서 저장소 루트에서 실행합니다. 빌드와 기본 테스트에는 패키지 설치가 필요 없습니다.

```sh
npm run build
npm test
```

`docs/lessons.js`는 자동 생성됩니다. 수정한 원고와 함께 커밋하세요. 빌드 때마다 `release/통계위키.html`도 갱신됩니다. 이 한 파일을 전달하면 받는 사람은 브라우저에서 바로 읽을 수 있습니다.

브라우저 검증은 선택 사항입니다. Playwright와 Chromium이 있는 개발 환경에서 `npm run test:browser`를 실행합니다. 설치된 Chrome을 사용할 경우 `CHROME_PATH`에 실행 파일 경로를 지정할 수 있습니다.

## Git으로 업데이트하기

원격 저장소를 연결한 뒤에는 작업 전에 변경 사항을 내려받습니다. 수정 후 생성 파일과 원고를 함께 검토하고 올립니다.

```sh
git pull --ff-only
# 원고를 수정한 뒤
npm run build
npm test
git add content docs
git diff --cached
git commit -m "표준편차 입문 예시 수정"
git push
```

개인 메모는 `private/`에 두세요. 이 폴더는 Git과 빌드 대상에서 제외됩니다. 이미 추적 중인 파일과 이전 커밋은 이 설정만으로 숨겨지지 않습니다.

## 웹에 공개할 때

이 프로젝트 자체는 외부로 자료를 보내지 않습니다. GitHub Pages를 사용하려면 공개할 원고와 커밋 기록을 검토한 후 공개 저장소에 올리고, 저장소의 **Settings → Pages → Deploy from a branch**에서 **main**과 **/docs**를 선택하세요. 공개 저장소에서는 원고와 커밋 기록도 누구나 볼 수 있습니다. [GitHub Pages 공식 안내](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

비공개 원고를 함께 관리하는 경우에는 공개할 문서만 빌드해 `docs/`만 배포하세요. [Cloudflare Pages Git 연동](https://developers.cloudflare.com/pages/get-started/git-integration/)은 비공개 원격 저장소도 지원합니다. 현재 [목차](content/index.json)에 이름이 있는 모든 원고의 다섯 레벨이 공개 파일과 오프라인 파일에 포함됩니다.

아이콘 일부는 [Lucide 라이선스](docs/lucide-LICENSE.txt)를 따릅니다. 각 개념의 참고 논문은 해당 페이지의 논문 단계에서 확인할 수 있습니다.
