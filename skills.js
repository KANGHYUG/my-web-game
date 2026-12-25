// 스킬의 종류, 효과, 비용, 저장, 스킬 세팅 화면을 관리합니다.
// index.html에서 game.js보다 먼저 불러옵니다.

// ===== 여기 숫자를 바꾸면 스킬의 성장 속도가 달라집니다 =====
const SKILL_SETTINGS = {
  maxLevel: 20,         // 스킬마다 배울 수 있는 최고 레벨
  startPoints: 2,       // 처음 받는 스킬 포인트
  pointsPerStage: 2,    // 총회에 성공하면 단계 × 이 값만큼 포인트를 받음
  clearBonusPoints: 5,  // 마지막 총회까지 성공하면 더 받는 포인트
};

// value: 1레벨마다 오르는 값. 화면 설명의 {value} 자리에도 들어갑니다.
// 주의: 연설은 value × maxLevel이 game.js의 gatherMinutes(6)보다,
// 버티기는 value × maxLevel이 100보다 작아야 합니다.
const SKILLS = {
  design: { name: "디자인 감각", value: 0.5, text: "학생회장의 홍보 능력 +{value}" },
  speech: { name: "연설", value: 0.2, text: "사람이 모이는 간격 -{value}분" },
  network: { name: "인맥", value: 5, text: "한 번에 모이는 인원 +{value}명 (큰 총회는 더 많이)" },
  thrift: { name: "살림꾼", value: 6, text: "새 게임의 시작 자금 +{value}만원" },
  mental: { name: "강철 멘탈", value: 5, text: "최대 사기 +{value}" },
  agility: { name: "순발력", value: 1.5, text: "대결을 시작할 때 게이지 +{value}" },
  grit: { name: "근력", value: 5, text: "대결에서 타이밍을 맞힐 때 미는 힘 +{value}%" },
  endure: { name: "버티기", value: 2, text: "방해꾼이 미는 힘 -{value}%" },
  persuade: { name: "설득력", value: 5, text: "타이밍을 맞히면 방해단체가 {value}% 더 빨리 떠남" },
};

// 1~5레벨은 1점, 6~10레벨은 2점, 11~15레벨은 3점, 16~20레벨은 4점입니다.
function levelCost(level) { return Math.ceil(level / 5); }

// ===== 저장 =====
const SKILL_KEY = "studentAssembly.skills";
const SKILL_VERSION = 2;

function loadSkills() {
  const saved = readStorage(SKILL_KEY) || {};
  const levels = {};
  for (const id of Object.keys(SKILLS)) {
    levels[id] = Math.min(SKILL_SETTINGS.maxLevel, Math.max(0, Math.floor(saved.levels?.[id]) || 0));
  }
  let points = Number.isInteger(saved.points) ? saved.points : SKILL_SETTINGS.startPoints;
  if (saved.version !== SKILL_VERSION) {
    // 예전에는 레벨마다 1, 2, 3...점이 들었습니다. 싸진 만큼 돌려줍니다.
    for (const level of Object.values(levels)) {
      points += (level * (level + 1)) / 2 - spentPoints(level);
    }
  }
  return { version: SKILL_VERSION, points, levels };
}

function saveSkills() { writeStorage(SKILL_KEY, skills); }

// ===== 배우기, 초기화, 화면 =====
function skillValue(id) { return skills.levels[id] * SKILLS[id].value; }

function skillCost(id) { return levelCost(skills.levels[id] + 1); }
function spentPoints(level) {
  let sum = 0;
  for (let i = 1; i <= level; i++) sum += levelCost(i);
  return sum;
}

function learnSkill(id) {
  const cost = skillCost(id);
  if (skills.levels[id] >= SKILL_SETTINGS.maxLevel || skills.points < cost) return;
  skills.points -= cost;
  skills.levels[id] += 1;
  saveSkills();
  renderSkills();
  const button = document.querySelector(`[data-skill="${id}"]`);
  if (button.disabled) focusDefault();
  else button.focus();
}

function resetSkills() {
  for (const id of Object.keys(SKILLS)) {
    skills.points += spentPoints(skills.levels[id]);
    skills.levels[id] = 0;
  }
  if (run) run.morale = Math.min(run.morale, maxMorale());
  if (run) saveRun();
  saveSkills();
  renderSkills();
  focusDefault();
}

function renderSkills() {
  document.getElementById("skill-points").textContent = skills.points;
  document.getElementById("reset-skills").disabled =
    Object.values(skills.levels).every((level) => level === 0);
  document.getElementById("skill-list").replaceChildren(
    ...Object.entries(SKILLS).map(([id, skill]) => {
      const level = skills.levels[id];
      const item = document.createElement("li");
      const info = document.createElement("div");
      const name = document.createElement("strong");
      const levelText = document.createElement("span");
      const text = document.createElement("small");
      name.textContent = skill.name;
      levelText.className = "level";
      levelText.textContent = `Lv.${level}/${SKILL_SETTINGS.maxLevel}`;
      text.textContent = `레벨마다 ${skill.text.replace("{value}", skill.value)}`;
      info.append(name, levelText, text);

      const full = level >= SKILL_SETTINGS.maxLevel;
      const button = makeButton(
        full ? "최고 레벨" : `${level ? "강화" : "배우기"} (${skillCost(id)}점)`
      );
      button.dataset.skill = id;
      button.setAttribute("aria-label", `${skill.name} ${button.textContent}`);
      button.disabled = full || skills.points < skillCost(id);
      button.addEventListener("click", () => learnSkill(id));
      item.append(info, button);
      return item;
    })
  );
}
