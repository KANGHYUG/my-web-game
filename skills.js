// 스킬의 종류, 효과, 비용, 저장, 스킬 세팅 화면을 관리합니다.
// index.html에서 game.js보다 먼저 불러옵니다.

// ===== 여기 숫자를 바꾸면 스킬의 성장 속도가 달라집니다 =====
const SKILL_SETTINGS = {
  maxLevel: 20,         // 스킬마다 배울 수 있는 최고 레벨
  startPoints: 2,       // 처음 받는 스킬 포인트
  pointsPerStage: 12,   // 총회에 성공하면 스테이지 × 이 값만큼 포인트를 받음
  clearBonusPoints: 15, // 마지막 총회까지 성공하면 더 받는 포인트
  losePoints: 3,        // 총회에 실패했을 때 받는 포인트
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
  persuade: { name: "설득력", value: 5, text: "표적을 맞히면 방해단체가 {value}% 더 빨리 떠남" },
};

// 레벨과 같은 점수가 듭니다. 1레벨은 1점, 2레벨은 2점 … 20레벨은 20점입니다.
function levelCost(level) { return level; }

// ===== 저장 =====
const SKILL_KEY = "studentAssembly.skills";
const SKILL_VERSION = 3;

function loadSkills() {
  const saved = readStorage(SKILL_KEY) || {};
  const levels = {};
  for (const id of Object.keys(SKILLS)) {
    levels[id] = Math.min(SKILL_SETTINGS.maxLevel, Math.max(0, Math.floor(saved.levels?.[id]) || 0));
  }
  const points = Number.isInteger(saved.points) ? saved.points : SKILL_SETTINGS.startPoints;
  // spent: 지금까지 실제로 쓴 포인트. 가격이 바뀌어도 초기화하면 이만큼만 돌려줍니다.
  let spent = saved.spent;
  if (saved.version !== SKILL_VERSION || !Number.isInteger(spent)) {
    // 버전 2에서는 5레벨마다 1점씩 올랐고, 그보다 전에는 지금과 가격이 같았습니다.
    const oldCost = saved.version === 2 ? (level) => Math.ceil(level / 5) : levelCost;
    spent = 0;
    for (const level of Object.values(levels)) {
      for (let i = 1; i <= level; i++) spent += oldCost(i);
    }
  }
  return { version: SKILL_VERSION, points, spent, levels };
}

function saveSkills() { writeStorage(SKILL_KEY, skills); }

// ===== 배우기, 초기화, 화면 =====
function skillValue(id) { return skills.levels[id] * SKILLS[id].value; }

function skillCost(id) { return levelCost(skills.levels[id] + 1); }

function learnSkill(id) {
  const cost = skillCost(id);
  if (skills.levels[id] >= SKILL_SETTINGS.maxLevel || skills.points < cost) return;
  skills.points -= cost;
  skills.spent += cost;
  skills.levels[id] += 1;
  saveSkills();
  renderSkills();
  const button = document.querySelector(`[data-skill="${id}"]`);
  if (button.disabled) focusDefault();
  else button.focus();
}

function resetSkills() {
  skills.points += skills.spent;
  skills.spent = 0;
  for (const id of Object.keys(SKILLS)) skills.levels[id] = 0;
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
