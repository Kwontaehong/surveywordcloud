const questionSetsEl = document.querySelector("#questionSets");
const fileInput = document.querySelector("#fileInput");
const fileName = document.querySelector("#fileName");
const dropZone = document.querySelector("#dropZone");
const minLengthInput = document.querySelector("#minLength");
const maxWordsInput = document.querySelector("#maxWords");
const stopWordsInput = document.querySelector("#stopWords");
const addSetBtn = document.querySelector("#addSetBtn");
const analyzeBtn = document.querySelector("#analyzeBtn");
const sampleBtn = document.querySelector("#sampleBtn");
const clearBtn = document.querySelector("#clearBtn");
const downloadPdfBtn = document.querySelector("#downloadPdfBtn");
const resultsContainer = document.querySelector("#resultsContainer");
const emptyState = document.querySelector("#emptyState");
const totalSets = document.querySelector("#totalSets");
const totalWords = document.querySelector("#totalWords");
const uniqueWords = document.querySelector("#uniqueWords");

const palette = ["#0f766e", "#c77700", "#2563eb", "#c2414b", "#15803d", "#6d28d9", "#334155"];
const shapeWords = [
  "경쟁력",
  "경영진",
  "변화",
  "개선",
  "전략",
  "책임",
  "혁신",
  "실행",
  "신뢰",
  "성과",
  "시장",
  "조직",
  "품질",
  "속도",
  "차별화",
  "고객",
  "소통",
  "관리",
  "의사결정",
  "현장",
  "대응",
  "수준",
  "프로세스",
  "리더십",
  "방향성",
  "일정",
  "산출물",
  "문제해결",
  "협업",
  "우선순위",
  "책임자",
  "실행력",
];
const baseStopWords = new Set([
  "그리고",
  "그러나",
  "그래서",
  "너무",
  "정말",
  "조금",
  "대한",
  "것이",
  "있는",
  "없는",
  "합니다",
  "했습니다",
  "입니다",
  "좋았습니다",
  "좋아요",
  "같아요",
  "the",
  "and",
  "for",
  "with",
  "that",
  "this",
  "was",
  "are",
]);

const sampleSets = [
  {
    question: "우리 회사가 시장에서 경쟁력을 잃고 있다고 느끼는 이유는 무엇인가요?",
    answer: `가격 경쟁력이 낮고 제품 차별성이 부족합니다.
경쟁사는 더 빠르게 움직이는데 우리는 의사결정이 느립니다.
시장 변화에 뒤처지고 혁신 속도도 부족합니다.
품질과 서비스 모두 예전보다 약해졌다는 의견이 많습니다.`,
  },
  {
    question: "조직이 더 나아지기 위해 경영진에게 필요한 변화는 무엇인가요?",
    answer: `경영진의 책임 있는 변화가 필요합니다.
전략 방향이 명확하지 않고 실행력이 낮습니다.
소통이 부족해서 구성원이 회사를 신뢰하기 어렵습니다.
리더십 개편과 빠른 의사결정 체계가 필요합니다.`,
  },
];

let questionSets = [{ id: makeId(), question: "", answer: "" }];
let activeSetId = questionSets[0].id;
let lastResults = [];

function makeId() {
  return `set-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  })[char]);
}

function normalizeToken(token) {
  return token
    .toLowerCase()
    .replace(/^[^0-9a-z가-힣]+|[^0-9a-z가-힣]+$/g, "")
    .replace(/(입니다|했습니다|합니다|습니다|립니다|이에요|예요|네요|어요|아요|으로|에서|에게|까지|부터|보다|처럼|하고|하고는|은|는|이|가|을|를|의|도|만|와|과|에)$/u, "");
}

function tokenize(text, minLength, extraStopWords) {
  const stopWords = new Set([...baseStopWords, ...extraStopWords]);
  const rawTokens = text
    .replace(/[“”‘’"'`~!@#$%^&*()[\]{}_=+\\|;:<>,.?/·•…\n\r\t]/g, " ")
    .split(/\s+/)
    .map(normalizeToken)
    .filter(Boolean);

  const counts = new Map();
  for (const token of rawTokens) {
    if (token.length < minLength || stopWords.has(token) || /^\d+$/.test(token)) continue;
    counts.set(token, (counts.get(token) || 0) + 1);
  }

  return {
    rawCount: rawTokens.length,
    entries: [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "ko")),
  };
}

function renderQuestionSets() {
  questionSetsEl.innerHTML = "";
  questionSets.forEach((set, index) => {
    const card = document.createElement("article");
    card.className = `question-card${set.id === activeSetId ? " active" : ""}`;
    card.dataset.id = set.id;
    card.innerHTML = `
      <div class="question-card-head">
        <strong>세트 ${index + 1}</strong>
        <button class="remove-set icon-button" type="button" title="세트 삭제" aria-label="세트 삭제">×</button>
      </div>
      <label class="field-label" for="question-${set.id}">설문 질문</label>
      <input id="question-${set.id}" class="question-input" type="text" value="${escapeHtml(set.question)}" placeholder="예: 회사의 경쟁력이 낮아졌다고 느끼는 이유는 무엇인가요?" />
      <label class="field-label" for="answer-${set.id}">주관식 답변</label>
      <textarea id="answer-${set.id}" class="answer-input" spellcheck="false" placeholder="질문에 대한 주관식 답변을 여러 줄로 입력하세요.">${escapeHtml(set.answer)}</textarea>
    `;
    questionSetsEl.appendChild(card);
  });
}

function syncQuestionSets() {
  questionSetsEl.querySelectorAll(".question-card").forEach((card) => {
    const set = questionSets.find((item) => item.id === card.dataset.id);
    if (!set) return;
    set.question = card.querySelector(".question-input").value;
    set.answer = card.querySelector(".answer-input").value;
  });
}

function resizeCanvas(canvas) {
  const rect = canvas.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.max(720, Math.floor(rect.width * ratio));
  canvas.height = Math.max(430, Math.floor(rect.height * ratio));
  return canvas.getContext("2d");
}

function rectsOverlap(a, b) {
  return !(a.x + a.w < b.x || b.x + b.w < a.x || a.y + a.h < b.y || b.y + b.h < a.y);
}

function makeWordItems(entries, maxWords) {
  const selected = entries.slice(0, maxWords);
  const top = selected[0]?.[1] || 1;
  const bottom = selected[selected.length - 1]?.[1] || 1;

  return selected.map(([text, count], index) => {
    const weight = top === bottom ? 1 : (count - bottom) / (top - bottom);
    const curvedWeight = Math.pow(weight, 0.58);
    return {
      text,
      count,
      size: 10 + curvedWeight * 58,
      color: palette[index % palette.length],
      rotate: index % 11 === 0 ? -18 : index % 7 === 0 ? 18 : index % 5 === 0 ? -8 : 0,
      helper: false,
    };
  });
}

function addCircularShapeWords(items, entries, maxWords) {
  const existing = new Set(entries.map(([word]) => word));
  const targetVisualWords = Math.min(maxWords, Math.max(45, items.length));
  const helpers = shapeWords
    .filter((word) => !existing.has(word))
    .slice(0, Math.max(0, Math.min(shapeWords.length, targetVisualWords - items.length)));

  return [
    ...items,
    ...helpers.map((word, index) => ({
      text: word,
      count: 0,
      size: 9 + (index % 4),
      color: "rgba(51, 65, 85, 0.42)",
      rotate: index % 3 === 0 ? 0 : index % 3 === 1 ? -12 : 12,
      helper: true,
    })),
  ];
}

function isInsideCircle(box, circle) {
  return [
    [box.x, box.y],
    [box.x + box.w, box.y],
    [box.x, box.y + box.h],
    [box.x + box.w, box.y + box.h],
  ].every(([x, y]) => Math.hypot(x - circle.x, y - circle.y) <= circle.r);
}

function placeWords(ctx, items, width, height) {
  const placed = [];
  const circle = { x: width / 2, y: height / 2, r: Math.max(150, Math.min(width, height) * 0.46) };
  ctx.textBaseline = "middle";

  for (let index = 0; index < items.length; index += 1) {
    const item = items[index];
    let found = false;
    const density = items.length <= 1 ? 0 : index / (items.length - 1);
    const preferredRadius = item.helper
      ? circle.r * (0.34 + (density % 0.58))
      : circle.r * Math.min(0.9, Math.sqrt(density) * 0.84);

    for (const scale of [1, 0.92, 0.82, 0.72, 0.62, 0.54]) {
      const size = Math.max(item.helper ? 8 : 10, item.size * scale);
      ctx.font = `800 ${size}px "Noto Sans KR", system-ui, sans-serif`;
      const padding = item.helper ? 2 : Math.max(3, 8 - index * 0.06);
      const wordWidth = ctx.measureText(item.text).width + padding;
      const wordHeight = size * 0.94 + padding;

      for (let t = 0; t < 3000; t += 1) {
        const angle = 0.55 * t + index * 2.18;
        const wave = Math.sin(t * 0.37 + index) * circle.r * 0.055;
        const spread = (t % 2 === 0 ? 1 : -1) * Math.floor(t / 2) * 1.35;
        const radius = Math.max(0, Math.min(circle.r * 0.985, preferredRadius + spread + wave));
        const x = circle.x + Math.cos(angle) * radius - wordWidth / 2;
        const y = circle.y + Math.sin(angle) * radius - wordHeight / 2;
        const box = { x, y, w: wordWidth, h: wordHeight };
        if (!isInsideCircle(box, circle)) continue;
        if (placed.every((other) => !rectsOverlap(box, other.box))) {
          placed.push({ ...item, size, x: x + wordWidth / 2, y: y + wordHeight / 2, box });
          found = true;
          break;
        }
      }
      if (found) break;
    }
  }

  return placed;
}

function drawCircleGuide(ctx, width, height) {
  const radius = Math.max(150, Math.min(width, height) * 0.46);
  ctx.save();
  ctx.beginPath();
  ctx.arc(width / 2, height / 2, radius, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(15, 118, 110, 0.028)";
  ctx.fill();
  ctx.strokeStyle = "rgba(15, 118, 110, 0.22)";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([8, 10]);
  ctx.stroke();
  ctx.restore();
}

function drawCloud(canvas, entries) {
  const ctx = resizeCanvas(canvas);
  const ratio = window.devicePixelRatio || 1;
  const width = canvas.width / ratio;
  const height = canvas.height / ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = "rgba(15, 118, 110, 0.09)";
  ctx.lineWidth = 1;
  for (let x = 0; x < width; x += 42) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y < height; y += 42) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  drawCircleGuide(ctx, width, height);

  const maxWords = clampNumber(maxWordsInput.value, 10, 120);
  const items = addCircularShapeWords(makeWordItems(entries, maxWords), entries, maxWords);
  const placed = placeWords(ctx, items, width, height);

  placed.forEach((item) => {
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.rotate((item.rotate * Math.PI) / 180);
    ctx.font = `${item.helper ? 700 : 800} ${item.size}px "Noto Sans KR", system-ui, sans-serif`;
    ctx.fillStyle = item.color;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(item.text, 0, 0);
    ctx.restore();
  });
}

function getThemeScore(theme, entries, text, question) {
  return theme.keywords.reduce((score, keyword) => {
    return score + entries.reduce((sum, [word, count], index) => {
      const matched = word.includes(keyword) || keyword.includes(word);
      const rankBoost = index < 5 ? 2 : index < 10 ? 1 : 0;
      return matched ? sum + count + rankBoost : sum;
    }, 0);
  }, 0);
}

function getMatchedWords(theme, entries) {
  return entries
    .filter(([word]) => theme.keywords.some((keyword) => word.includes(keyword) || keyword.includes(word)))
    .slice(0, 4)
    .map(([word]) => word);
}

function pickWords(entries, candidates, limit = 4) {
  const matches = entries
    .filter(([word]) => candidates.some((keyword) => word.includes(keyword) || keyword.includes(word)))
    .map(([word]) => word);
  const fallback = entries.map(([word]) => word);
  return [...new Set([...matches, ...fallback])].slice(0, limit);
}

function makeSentenceList(words) {
  return words.filter(Boolean).join(", ") || "핵심 단어";
}

function buildInsightCategories(entries) {
  const categories = [
    {
      id: "quality",
      title: "결과물 품질 기준 재정의",
      keywords: ["디자인", "품질", "수준", "완성", "결과", "산출", "차별", "서비스", "기대"],
      focus: "결과물의 완성도와 체감 수준",
    },
    {
      id: "reliability",
      title: "납기/대응 신뢰 회복",
      keywords: ["신뢰", "대응", "문제", "해결", "지연", "마감", "일정", "불만", "늦"],
      focus: "신뢰를 떨어뜨리는 대응 경험",
    },
    {
      id: "ownership",
      title: "책임 구조와 의사결정 체계 정비",
      keywords: ["담당", "담당자", "책임", "관리", "경영진", "리더", "의사결정", "현장", "조직", "실행"],
      focus: "책임 소재와 관리 체계",
    },
    {
      id: "competitiveness",
      title: "외부 비교 경쟁력 보완",
      keywords: ["경쟁", "경쟁력", "가격", "시장", "차별", "비교", "부족", "낮", "뒤처"],
      focus: "외부 비교 관점의 경쟁력",
    },
    {
      id: "process",
      title: "프로젝트 운영 방식 개선",
      keywords: ["과정", "프로세스", "업무", "방식", "절차", "소통", "협업", "빠르게", "느립", "복잡"],
      focus: "일하는 방식과 진행 과정",
    },
    {
      id: "customer",
      title: "고객 접점 경험 개선",
      keywords: ["고객", "사용자", "응대", "안내", "설명", "편의", "화면", "예약", "상담", "친절"],
      focus: "고객이 직접 체감하는 경험",
    },
  ];

  return categories
    .map((category) => ({
      ...category,
      score: getThemeScore(category, entries, "", ""),
      matchedWords: getMatchedWords(category, entries),
    }))
    .filter((category) => category.score > 0 && category.matchedWords.length > 0)
    .sort((a, b) => b.score - a.score);
}

function makeEvidenceInsight(theme, entries, topWords, index) {
  const evidenceWords = theme.matchedWords.length ? theme.matchedWords : topWords.slice(index, index + 3);
  const evidence = makeSentenceList(evidenceWords);
  const topEvidence = makeSentenceList(topWords.slice(0, 4));
  const quotedEvidence = evidenceWords.map((word) => `'${word}'`).join(", ");
  const evidenceSubject = `${quotedEvidence} 항목은`;
  const answerWeight = entries.slice(0, 10).reduce((sum, [, count]) => sum + count, 0);
  const signalStrength = theme.score >= Math.max(8, answerWeight * 0.45) ? "강한" : "유의미한";

  const bodyByTheme = {
    ownership: {
      message: `핵심 해석: ${evidenceSubject} 단순 불만보다 책임 소재와 의사결정 경로가 흐릿하다는 ${signalStrength} 신호입니다.`,
      interpretation: `경영적 의미: 현장 이슈가 담당자 개인 역량 문제로만 보이지 않고, 관리 기준과 에스컬레이션 체계가 충분히 작동하지 않는 문제로 읽힙니다.`,
      action: `개선안: 프로젝트별 RACI를 재정의해 최종 책임자, 실무 담당자, 의사결정권자를 분리하고, 지연/품질/고객 이슈가 발생했을 때 24~48시간 내 의사결정되는 승인 단계를 운영하는 것이 현실적입니다.`,
    },
    reliability: {
      message: `핵심 해석: ${evidenceSubject} 고객이나 내부 이해관계자가 결과 자체보다 대응 과정의 예측 가능성을 문제로 보고 있음을 보여줍니다.`,
      interpretation: `경영적 의미: 신뢰 하락은 한 번의 오류보다 일정 공유, 리스크 고지, 문제 발생 후 회복 속도가 일관되지 않을 때 커집니다.`,
      action: `개선안: 주요 프로젝트에 일정 리스크 알림 기준, 이슈 발생 시 1차 안내 문구, 해결 예정일 공유 원칙을 표준화하고, 마감 지연 건은 사후 리뷰에서 원인과 재발 방지 조치를 기록해야 합니다.`,
    },
    quality: {
      message: `핵심 해석: ${evidenceSubject} 결과물에 대한 기대 수준과 실제 산출물 사이의 간극이 응답자에게 체감되고 있다는 뜻입니다.`,
      interpretation: `경영적 의미: 품질 문제는 최종 결과물만의 문제가 아니라 기획, 중간 리뷰, 검수 기준이 느슨하게 운영될 때 반복됩니다.`,
      action: `개선안: 착수 단계에서 품질 기준표를 합의하고, 중간 산출물 리뷰와 최종 검수 체크리스트를 분리해 운영하는 방식이 필요합니다. 특히 반복 지적 항목은 다음 프로젝트의 필수 점검 항목으로 전환해야 합니다.`,
    },
    competitiveness: {
      message: `핵심 해석: ${evidenceSubject} 외부 비교에서 가격, 차별성, 대응 속도 중 하나 이상이 약점으로 인식되고 있다는 신호입니다.`,
      interpretation: `경영적 의미: 경쟁력 저하는 막연한 이미지 문제가 아니라 고객이 비교 가능한 기준에서 대안을 떠올리기 시작했다는 경고로 봐야 합니다.`,
      action: `개선안: 경쟁사 대비 부족하다고 언급된 항목을 가격 경쟁력, 산출물 차별성, 진행 속도, 고객 신뢰 네 축으로 나눠 진단하고, 가장 많이 반복된 축부터 개선 목표와 담당 조직을 지정하는 접근이 적합합니다.`,
    },
    process: {
      message: `핵심 해석: ${evidenceSubject} 프로젝트 진행 방식에서 속도, 협업, 절차상의 병목이 체감되고 있음을 보여줍니다.`,
      interpretation: `경영적 의미: 프로세스 문제는 구성원이 열심히 일해도 고객 입장에서는 느리고 복잡하게 느껴지는 구조적 비효율로 이어집니다.`,
      action: `개선안: 프로젝트 단계별 대기 시간을 측정하고, 승인/검토/전달 과정에서 반복적으로 멈추는 구간을 제거해야 합니다. 주간 단위로 병목 과제를 공개하고 의사결정 SLA를 두는 방식이 실무 적용성이 높습니다.`,
    },
    customer: {
      message: `핵심 해석: ${evidenceSubject} 고객이 접점에서 받은 안내, 응대, 사용 경험을 중요한 평가 기준으로 보고 있음을 의미합니다.`,
      interpretation: `경영적 의미: 고객 경험 이슈는 기능 개선만으로 해결되지 않고, 안내 문구, 상담 톤, 후속 응대의 일관성이 함께 개선되어야 합니다.`,
      action: `개선안: 고객 접점별 불편 유형을 상담/안내/화면/예약/후속 대응으로 나누고, 문의가 반복되는 지점은 FAQ와 화면 문구를 먼저 수정하는 방식이 빠른 효과를 낼 수 있습니다.`,
    },
  };

  return {
    ...theme,
    rank: index + 1,
    body: bodyByTheme[theme.id] || {
      message: `핵심 해석: ${evidence}가 반복되어 ${theme.focus}에 대한 개선 필요성이 확인됩니다.`,
      interpretation: `경영적 의미: 상위 단어 ${topEvidence}와 연결해 보면, 해당 이슈는 단순 의견보다 운영 방식의 개선 과제로 보는 것이 적합합니다.`,
      action: `개선안: 관련 응답을 유형화하고, 반복 빈도가 높은 유형부터 책임자와 완료 기준을 정해 관리하는 방식이 필요합니다.`,
    },
  };
}

function makeFallbackInsights(entries, topWords) {
  const chunks = [topWords.slice(0, 3), topWords.slice(3, 6), topWords.slice(6, 9)].filter((chunk) => chunk.length);
  return chunks.map((words, index) => ({
    id: `top-${index}`,
    title: `${index + 1}순위 키워드 묶음`,
    score: words.reduce((sum, word) => sum + (entries.find(([entry]) => entry === word)?.[1] || 1), 0),
    matchedWords: words,
    rank: index + 1,
    body: {
      message: `핵심 해석: ${makeSentenceList(words)}가 응답의 주된 관심사로 확인됩니다.`,
      interpretation: `경영적 의미: 특정 기능이나 부서보다 응답자가 반복적으로 체감한 장면이 먼저 드러난 결과로 볼 수 있습니다.`,
      action: `개선안: 해당 단어가 포함된 원문 답변을 긍정/부정/요청으로 나누고, 부정과 요청이 동시에 많은 항목부터 실행 과제로 전환하는 것이 실무적으로 적합합니다.`,
    },
  }));
}

function makeInsightCards(entries, answer, question) {
  const topWords = entries.slice(0, 5).map(([word]) => word);
  const rankedThemes = buildInsightCategories(entries);
  const cards = rankedThemes.length
    ? rankedThemes.slice(0, 3).map((theme, index) => makeEvidenceInsight(theme, entries, topWords, index))
    : makeFallbackInsights(entries, entries.slice(0, 9).map(([word]) => word));
  const strongest = cards[0]?.matchedWords?.length ? makeSentenceList(cards[0].matchedWords) : makeSentenceList(topWords);

  return {
    summary: `질문 맥락은 "${question || "질문 미입력"}"이며, 상위 단어 ${topWords.join(", ")}가 반복 노출되었습니다. 이 결과는 '${strongest}'를 중심으로 실제 업무 개선 과제를 도출하는 것이 적합합니다.`,
    cards,
  };
}

function renderWordList(entries) {
  if (!entries.length) return `<li class="empty-rank">분석 단어 없음</li>`;
  return entries.slice(0, 15).map(([word, count], index) => `
    <li><em>${index + 1}</em><span title="${escapeHtml(word)}">${escapeHtml(word)}</span><b>${count}</b></li>
  `).join("");
}

function renderResults(results) {
  resultsContainer.innerHTML = "";
  if (!results.length) {
    resultsContainer.appendChild(emptyState);
    emptyState.style.display = "grid";
    return;
  }

  emptyState.style.display = "none";
  results.forEach((result, index) => {
    const insight = makeInsightCards(result.entries, result.answer, result.question);
    const card = document.createElement("article");
    card.className = "result-card";
    card.innerHTML = `
      <div class="result-card-header">
        <div>
          <p class="eyebrow">Set ${index + 1}</p>
          <h3>${escapeHtml(result.question || `질문 ${index + 1}`)}</h3>
        </div>
        <button class="download-result ghost-button compact" type="button" data-id="${result.id}">PNG 저장</button>
      </div>
      <div class="canvas-wrap">
        <canvas class="word-cloud" width="980" height="520" aria-label="세트 ${index + 1} 워드클라우드 결과"></canvas>
      </div>
      <div class="table-panel">
        <div class="table-heading"><h3>언급 순위</h3></div>
        <ol class="word-list">${renderWordList(result.entries)}</ol>
      </div>
      <section class="insight-panel" aria-label="세트 ${index + 1} 개선 방향 인사이트">
        <div class="table-heading">
          <div>
            <p class="eyebrow">Insight</p>
            <h3>개선 방향 제안</h3>
          </div>
        </div>
        <div class="insight-summary"><strong>단어 연계:</strong> ${escapeHtml(insight.summary)}</div>
        <div class="insight-cards">
          ${insight.cards.map((theme) => `
            <article class="insight-card ${theme.id}">
              <div class="insight-rank">${theme.rank}</div>
              <div>
                <h4>${theme.title}</h4>
                <p><strong>${escapeHtml(theme.body.message)}</strong></p>
                <p>${escapeHtml(theme.body.interpretation)}</p>
                <p>${escapeHtml(theme.body.action)}</p>
                <small>연관 단어: ${escapeHtml((theme.matchedWords.length ? theme.matchedWords : result.entries.slice(0, 3).map(([word]) => word)).join(", "))}</small>
              </div>
              <strong>${theme.score}</strong>
            </article>
          `).join("")}
        </div>
      </section>
    `;
    resultsContainer.appendChild(card);
    drawCloud(card.querySelector(".word-cloud"), result.entries);
  });
}

function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 99) {
  const lines = getWrappedLines(ctx, text, maxWidth);
  lines.slice(0, maxLines).forEach((item, index) => ctx.fillText(item, x, y + index * lineHeight));
  return y + Math.min(lines.length, maxLines) * lineHeight;
}

function getWrappedLines(ctx, text, maxWidth) {
  const words = `${text}`.split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";

  words.forEach((word) => {
    const testLine = line ? `${line} ${word}` : word;
    if (ctx.measureText(testLine).width <= maxWidth) {
      line = testLine;
      return;
    }

    if (line) lines.push(line);
    line = word;
  });

  if (line) lines.push(line);
  return lines;
}

function roundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawPdfPages(result, index) {
  const pages = [];
  let page;
  let ctx;
  const insight = makeInsightCards(result.entries, result.answer, result.question);
  const margin = 70;
  const pageWidth = 1240;
  const pageHeight = 1754;
  const bottomMargin = 70;
  let y = margin;

  const addPage = () => {
    page = document.createElement("canvas");
    page.width = pageWidth;
    page.height = pageHeight;
    ctx = page.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, page.width, page.height);
    pages.push(page);
    y = margin;
  };

  const ensureSpace = (height) => {
    if (y + height > pageHeight - bottomMargin) addPage();
  };

  const drawSectionLabel = (label) => {
    ensureSpace(46);
    ctx.fillStyle = "#0f766e";
    ctx.font = "800 22px 'Noto Sans KR', system-ui, sans-serif";
    ctx.fillText(label, margin, y);
    y += 34;
  };

  addPage();

  ctx.fillStyle = "#0f766e";
  ctx.font = "800 24px 'Noto Sans KR', system-ui, sans-serif";
  ctx.fillText(`SET ${index + 1}`, margin, y + 8);
  ctx.fillStyle = "#111827";
  ctx.font = "800 34px 'Noto Sans KR', system-ui, sans-serif";
  y = wrapCanvasText(ctx, result.question || `질문 ${index + 1}`, margin, y + 58, 1100, 42) + 28;

  ensureSpace(600);
  roundedRect(ctx, margin, y, 1100, 560, 18);
  ctx.fillStyle = "#fbfcfd";
  ctx.fill();
  ctx.strokeStyle = "#d9dee8";
  ctx.stroke();
  const sourceCanvas = document.querySelector(`.download-result[data-id="${result.id}"]`)?.closest(".result-card")?.querySelector(".word-cloud");
  if (sourceCanvas) ctx.drawImage(sourceCanvas, 90, y + 18, 1060, 520);
  y += 600;

  ensureSpace(230);
  ctx.fillStyle = "#111827";
  ctx.font = "800 26px 'Noto Sans KR', system-ui, sans-serif";
  ctx.fillText("언급 순위", margin, y);
  y += 32;
  ctx.font = "700 21px 'Noto Sans KR', system-ui, sans-serif";
  result.entries.slice(0, 12).forEach(([word, count], rank) => {
    const col = rank % 4;
    const row = Math.floor(rank / 4);
    const x = 70 + col * 275;
    const chipY = y + row * 54;
    roundedRect(ctx, x, chipY, 245, 38, 12);
    ctx.fillStyle = "#f8fafc";
    ctx.fill();
    ctx.strokeStyle = "#e1e5ec";
    ctx.stroke();
    ctx.fillStyle = "#0f766e";
    ctx.fillText(`${rank + 1}.`, x + 16, chipY + 26);
    ctx.fillStyle = "#111827";
    ctx.fillText(word, x + 54, chipY + 26);
    ctx.fillStyle = "#115e59";
    ctx.fillText(`${count}`, x + 205, chipY + 26);
  });
  y += 190;

  drawSectionLabel("INSIGHT");
  const summaryLines = getWrappedLines(ctx, insight.summary, 920);
  const summaryHeight = Math.max(110, 42 + summaryLines.length * 28);
  ensureSpace(summaryHeight + 35);
  ctx.fillStyle = "#fff7f7";
  roundedRect(ctx, margin, y, 1100, summaryHeight, 14);
  ctx.fill();
  ctx.fillStyle = "#9f1d2b";
  ctx.font = "800 21px 'Noto Sans KR', system-ui, sans-serif";
  ctx.fillText("단어 연계", 95, y + 35);
  ctx.fillStyle = "#343840";
  ctx.font = "600 19px 'Noto Sans KR', system-ui, sans-serif";
  wrapCanvasText(ctx, insight.summary, 205, y + 35, 920, 28);
  y += summaryHeight + 35;

  insight.cards.forEach((theme) => {
    const textParts = [theme.body.message, theme.body.interpretation, theme.body.action];
    ctx.font = "600 18px 'Noto Sans KR', system-ui, sans-serif";
    const lineCount = textParts.reduce((sum, text) => sum + getWrappedLines(ctx, text, 980).length, 0);
    const cardHeight = Math.max(210, 106 + lineCount * 27);
    ensureSpace(cardHeight + 26);

    roundedRect(ctx, margin, y, 1100, cardHeight, 14);
    ctx.fillStyle = theme.id === "competitiveness" ? "#fff8f8" : theme.id === "leadership" ? "#fffbf3" : "#fbfcfd";
    ctx.fill();
    ctx.strokeStyle = theme.id === "competitiveness" ? "#f4b4bc" : theme.id === "leadership" ? "#e6c477" : "#d9dee8";
    ctx.stroke();
    ctx.fillStyle = "#334155";
    ctx.beginPath();
    ctx.arc(104, y + 34, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 20px 'Noto Sans KR', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`${theme.rank}`, 104, y + 41);
    ctx.textAlign = "left";
    ctx.fillStyle = "#111827";
    ctx.font = "800 22px 'Noto Sans KR', system-ui, sans-serif";
    ctx.fillText(theme.title, 140, y + 38);
    ctx.fillStyle = "#0f766e";
    ctx.fillText(`${theme.score}`, 1120, y + 38);
    ctx.fillStyle = "#343840";
    ctx.font = "600 18px 'Noto Sans KR', system-ui, sans-serif";
    let textY = y + 72;
    textParts.forEach((text) => {
      textY = wrapCanvasText(ctx, text, 140, textY, 980, 27) + 8;
    });
    ctx.fillStyle = "#686d76";
    ctx.font = "600 16px 'Noto Sans KR', system-ui, sans-serif";
    const related = (theme.matchedWords.length ? theme.matchedWords : result.entries.slice(0, 3).map(([word]) => word)).join(", ");
    ctx.fillText(`연관 단어: ${related}`, 140, y + cardHeight - 24);
    y += cardHeight + 26;
  });

  return pages.map((item) => item.toDataURL("image/jpeg", 0.92));
}

function dataUrlToBinary(dataUrl) {
  const base64 = dataUrl.split(",")[1];
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function makePdf(images) {
  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const objects = [];
  const pages = [];

  const addObject = (content) => {
    objects.push(content);
    return objects.length;
  };

  images.forEach((imageData, index) => {
    const bytes = dataUrlToBinary(imageData);
    const imageObject = addObject({ bytes, width: 1240, height: 1754 });
    const content = `q\n${pageWidth} 0 0 ${pageHeight} 0 0 cm\n/Im${index + 1} Do\nQ`;
    const contentObject = addObject({ stream: content });
    const pageObject = addObject({ imageObject, contentObject, imageName: `Im${index + 1}` });
    pages.push(pageObject);
  });

  const pagesObject = addObject(null);
  const catalogObject = addObject(`<< /Type /Catalog /Pages ${pagesObject} 0 R >>`);
  objects[pagesObject - 1] = `<< /Type /Pages /Kids [${pages.map((id) => `${id} 0 R`).join(" ")}] /Count ${pages.length} >>`;
  pages.forEach((pageId) => {
    const page = objects[pageId - 1];
    objects[pageId - 1] = `<< /Type /Page /Parent ${pagesObject} 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /XObject << /${page.imageName} ${page.imageObject} 0 R >> >> /Contents ${page.contentObject} 0 R >>`;
  });

  const chunks = [];
  let byteLength = 0;
  const appendString = (value) => {
    chunks.push(value);
    byteLength += value.length;
  };
  const appendBytes = (bytes) => {
    chunks.push(bytes);
    byteLength += bytes.length;
  };
  const offsets = [0];
  appendString("%PDF-1.4\n");
  objects.forEach((object, index) => {
    offsets.push(byteLength);
    if (object?.bytes) {
      appendString(`${index + 1} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${object.width} /Height ${object.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${object.bytes.length} >>\nstream\n`);
      appendBytes(object.bytes);
      appendString("\nendstream\nendobj\n");
      return;
    }
    if (object?.stream) {
      appendString(`${index + 1} 0 obj\n<< /Length ${object.stream.length} >>\nstream\n${object.stream}\nendstream\nendobj\n`);
      return;
    }
    const content = typeof object === "string" ? object : "";
    appendString(`${index + 1} 0 obj\n${content}\nendobj\n`);
  });

  const xrefOffset = byteLength;
  appendString(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`);
  offsets.slice(1).forEach((offset) => appendString(`${String(offset).padStart(10, "0")} 00000 n \n`));
  appendString(`trailer\n<< /Size ${objects.length + 1} /Root ${catalogObject} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);
  return new Blob(chunks, { type: "application/pdf" });
}

function downloadPdf() {
  if (!lastResults.length) return;
  const images = lastResults.flatMap((result, index) => drawPdfPages(result, index));
  const pdf = makePdf(images);
  const url = URL.createObjectURL(pdf);
  const link = document.createElement("a");
  link.href = url;
  link.download = "survey-wordcloud-insights.pdf";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function clampNumber(value, min, max) {
  const number = Number(value);
  if (Number.isNaN(number)) return min;
  return Math.min(max, Math.max(min, number));
}

function analyze() {
  syncQuestionSets();
  const minLength = clampNumber(minLengthInput.value, 1, 10);
  const extraStopWords = stopWordsInput.value.split(",").map((word) => normalizeToken(word.trim())).filter(Boolean);

  lastResults = questionSets
    .map((set) => {
      const result = tokenize(set.answer.trim(), minLength, extraStopWords);
      return { ...set, rawCount: result.rawCount, entries: result.entries };
    })
    .filter((set) => set.answer.trim() && set.entries.length);

  const allEntries = new Map();
  lastResults.forEach((set) => set.entries.forEach(([word, count]) => allEntries.set(word, (allEntries.get(word) || 0) + count)));
  totalSets.textContent = lastResults.length.toLocaleString("ko-KR");
  totalWords.textContent = lastResults.reduce((sum, set) => sum + set.rawCount, 0).toLocaleString("ko-KR");
  uniqueWords.textContent = allEntries.size.toLocaleString("ko-KR");
  renderResults(lastResults);
}

async function readFile(file) {
  const text = await file.text();
  syncQuestionSets();
  const active = questionSets.find((set) => set.id === activeSetId) || questionSets[0];
  active.answer = text;
  fileName.textContent = file.name;
  renderQuestionSets();
  analyze();
}

questionSetsEl.addEventListener("input", (event) => {
  const card = event.target.closest(".question-card");
  if (!card) return;
  activeSetId = card.dataset.id;
  syncQuestionSets();
});

questionSetsEl.addEventListener("focusin", (event) => {
  const card = event.target.closest(".question-card");
  if (!card) return;
  activeSetId = card.dataset.id;
  questionSetsEl.querySelectorAll(".question-card").forEach((item) => {
    item.classList.toggle("active", item.dataset.id === activeSetId);
  });
});

questionSetsEl.addEventListener("click", (event) => {
  const remove = event.target.closest(".remove-set");
  if (!remove) return;
  const card = remove.closest(".question-card");
  syncQuestionSets();
  if (questionSets.length > 1) {
    questionSets = questionSets.filter((set) => set.id !== card.dataset.id);
    activeSetId = questionSets[0].id;
    renderQuestionSets();
  }
});

addSetBtn.addEventListener("click", () => {
  syncQuestionSets();
  const next = { id: makeId(), question: "", answer: "" };
  questionSets.push(next);
  activeSetId = next.id;
  renderQuestionSets();
});

fileInput.addEventListener("change", (event) => {
  const [file] = event.target.files;
  if (file) readFile(file);
});

dropZone.addEventListener("dragover", (event) => {
  event.preventDefault();
  dropZone.classList.add("dragging");
});

dropZone.addEventListener("dragleave", () => {
  dropZone.classList.remove("dragging");
});

dropZone.addEventListener("drop", (event) => {
  event.preventDefault();
  dropZone.classList.remove("dragging");
  const [file] = event.dataTransfer.files;
  if (file) readFile(file);
});

analyzeBtn.addEventListener("click", analyze);
downloadPdfBtn.addEventListener("click", downloadPdf);
sampleBtn.addEventListener("click", () => {
  questionSets = sampleSets.map((set) => ({ id: makeId(), ...set }));
  activeSetId = questionSets[0].id;
  fileName.textContent = "샘플 데이터";
  renderQuestionSets();
  analyze();
});
clearBtn.addEventListener("click", () => {
  questionSets = [{ id: makeId(), question: "", answer: "" }];
  activeSetId = questionSets[0].id;
  fileInput.value = "";
  fileName.textContent = "TXT, CSV, JSON";
  totalSets.textContent = "0";
  totalWords.textContent = "0";
  uniqueWords.textContent = "0";
  renderQuestionSets();
  renderResults([]);
});

resultsContainer.addEventListener("click", (event) => {
  const button = event.target.closest(".download-result");
  if (!button) return;
  const card = button.closest(".result-card");
  const canvas = card.querySelector(".word-cloud");
  const link = document.createElement("a");
  link.download = `survey-wordcloud-${button.dataset.id}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
});

window.addEventListener("resize", () => {
  if (lastResults.length) renderResults(lastResults);
});

renderQuestionSets();
renderResults([]);
