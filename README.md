# 통계위키

**[통계위키 열기](https://dlarbqja1998.github.io/stats-wiki/)**

통계학과 머신러닝에서 같은 현상을 어떻게 설명하는지 비교하는 한국어 학습 위키입니다. v1.1은 30개 개념과 150개 레벨별 본문, 힌트와 풀이가 있는 연습문제 151개로 구성됩니다. 각 개념의 원고는 한 곳에서 관리하고 여러 분야의 목차에서 연결합니다.

## 처음 방문하면

- [회귀 Level 3](https://dlarbqja1998.github.io/stats-wiki/#/regress/3)에서 예측값을 56점과 63점으로 바꿔 오차를 비교합니다. 같은 여섯 명의 자료로 [단순선형회귀](https://dlarbqja1998.github.io/stats-wiki/#/regression/3)의 직선을 구하고 [다중회귀](https://dlarbqja1998.github.io/stats-wiki/#/multiple/3)에서 연습 횟수를 추가합니다. 표 아래에서 CSV를 받을 수 있습니다.
- [모수 추정](https://dlarbqja1998.github.io/stats-wiki/#/estimation/3)과 [모델 학습](https://dlarbqja1998.github.io/stats-wiki/#/learning/3)에서 같은 동전 기록을 사용해 우도와 손실을 비교합니다.
- [어텐션](https://dlarbqja1998.github.io/stats-wiki/#/attention/3)에서 개념 지도를 열고 순환신경망, 트랜스포머, CBAM, ViT의 차이를 살펴봅니다.
- [VLM](https://dlarbqja1998.github.io/stats-wiki/#/vlm/2)과 [VLA](https://dlarbqja1998.github.io/stats-wiki/#/vla/2)에서 그림에 대해 대답하기와 물체 옮기기를 비교합니다. 이 실험들은 규칙이나 예시 수치로 만든 교육용 시뮬레이션입니다. 외부 AI 서비스나 로봇에 연결되지 않습니다.

상단 **Level 1–5**에서 한 단계만 표시합니다. 1은 생활 속 사례, 2는 직관과 기초, 3은 정의와 계산, 4는 수학적 조건과 구조, 5는 논문 읽기입니다. 논문 링크는 외부 사이트를 열며 일부 원문은 구독이 필요할 수 있습니다.

## 탐색과 공유

- 상위 개념 제목을 누르면 개요가 열립니다. 옆 화살표로 하위 목록만 펼칠 수도 있습니다.
- **용어 비교**에서 두 분야의 용어를 나란히 보고, **개념 지도**에서 현재 문서의 앞뒤 관계와 이유를 따라갑니다. 지도 그림에는 최대 여섯 이웃이 보이고 전체 연결은 그림 아래에 있습니다.
- **Ctrl+K** 또는 **⌘K**로 검색합니다. **공유** 링크에는 현재 개념, 레벨, 목차 위치와 기본 그래프의 실험값이 포함됩니다. 본문 속 오차 비교와 모형 선택 및 문제 풀이 상태는 페이지를 옮기면 초기화됩니다.
- 북마크, 최근 레벨, 실험값, 테마는 브라우저에만 저장됩니다. 브라우저의 파일 저장 정책에 따라 유지되지 않을 수 있고 다른 기기와 자동 동기화되지 않습니다.

## Git으로 내려받기

```sh
git clone https://github.com/dlarbqja1998/stats-wiki.git
cd stats-wiki
```

`docs/index.html`을 브라우저에서 열면 설치나 네트워크 없이 실험할 수 있습니다. 오프라인에서는 공유 버튼으로 복사한 코드를 같은 버전의 개념 검색에 붙여 넣고 Enter를 누르면 됩니다.

## 원고와 개념 연결 수정하기

1. [content](content)의 Markdown 원고를 엽니다. 첫 세 줄은 `# 한글 제목`, 영문명, 검색 키워드입니다. `## 1`부터 `## 5`까지 각각 한 줄 요약, `### 소제목`, 두 줄 이상의 본문을 작성합니다. 빈 줄을 제외한 각 줄이 독립 문단이 됩니다. [예시 원고](content/attention.md)
2. `[평균](mean)`은 내부 링크, `[논문 제목](https://doi.org/...)`은 외부 링크입니다. 마지막 단계에는 출처를 넣습니다. `> `로 시작한 줄은 수식입니다. 구조화된 수식은 [wiki.js](docs/wiki.js)의 `formula`에서 MathML로 정의합니다.
3. [목차](content/index.json)에 영문 소문자 ID를 등록합니다. 같은 ID를 여러 목록에 넣어도 원고는 한 개입니다. 분야 아래의 각 키는 직접 열 수 있는 상위 개념입니다.
4. [관계 파일](content/connections.json)에 `["문서ID", "관계", "연결할ID", "연결 이유"]`를 한 번 씁니다. `use`는 활용, `pair`는 두 분야의 관점, `compare`는 비교, `path`는 학습 순서입니다. 반대 방향의 링크는 자동으로 만듭니다. 목차와 본문 링크도 양방향으로 연결됩니다.
5. 새 개념에 기존 실험을 쓸 때는 [plots.js](docs/plots.js)의 `reuse`에 매핑합니다. 새 시각화는 [examples.js](docs/examples.js)의 `spec`과 `draw`에 추가합니다. 같은 실험 키를 쓰는 페이지끼리 입력값을 공유합니다.

### 절과 문제 작성법

한 레벨 안에서 `### `로 절을 추가하면 글의 목차가 생성됩니다. 기본 그래프가 들어갈 자리에 `@lab`을 한 번 적습니다. `@loss`는 오차 비교 실습, `@scores`는 학생 여섯 명의 모형 비교표입니다. `! `로 시작하는 문단은 본문의 주의 사항으로 표시됩니다.

```md
### 잔차 읽기
@lab
? 실제 점수가 60점이고 예측이 62점이면 잔차는 몇 점인가요?
- 2점|빼는 순서를 점검하세요.
+ −2점|예측이 실제보다 2점 높습니다.
~ 실제에서 예측을 뺍니다.
= 60 − 62 = −2입니다.|이 관측값의 잔차제곱은 4입니다.
```

서술형은 선택지 줄을 생략합니다. 선택형은 정답 한 개와 오답을 쓰고 `|` 다음에 각 선택지의 피드백을 적습니다. 모든 문제에 힌트와 풀이를 붙입니다. 풀이 속 `|`는 문단을 구분합니다.

## 업데이트와 배포

원고를 고치기 전에 최신 버전을 내려받고 수정 후 빌드 및 테스트합니다. 기본 빌드와 테스트에는 Node.js 22 이상만 있으면 됩니다.

```sh
git pull --ff-only
# 원고 수정
npm run build
npm test
git add content docs
git diff --cached
git commit -m "회귀 실험 설명 수정"
git push
```

`docs/lessons.js`는 자동 생성됩니다. 원고와 함께 커밋하세요. 빌드마다 오프라인용 `release/통계위키.html`도 생성됩니다. 브라우저 통합 테스트는 Playwright와 Chromium이 있는 환경에서 `npm run test:browser`로 실행합니다. 설치된 Chrome은 `CHROME_PATH`로 지정할 수 있습니다.

GitHub Pages의 배포 대상은 `main` 브랜치의 `/docs`입니다. [GitHub Pages 설정 안내](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

이 저장소의 소스와 변경 이력은 공개됩니다. 개인 메모는 gitignore 처리된 `private/` 또는 저장소 밖에 보관하세요. 배포 폴더와 커밋에는 비공개 자료를 포함하지 마세요.

아이콘 일부는 [Lucide 라이선스](docs/lucide-LICENSE.txt)를 따릅니다. 각 논문의 서지정보는 해당 개념의 Level 5에 수록했습니다.
