// ===== 여기 숫자를 바꾸면 난이도와 화면 분위기가 달라집니다 =====
const SETTINGS = {
  // 시간
  startHour: 20,          // 총회 시작 시각 (저녁 8시)
  endHour: 24,            // 총회 마감 시각 (0시). 이때 모인 인원으로 성공과 실패를 가름
  secondsPerHour: 300,    // 게임 속 1시간이 지나가는 실제 시간 (초). 300초 = 5분
  tickMinutes: 0.5,       // 준비도를 계산하는 간격 (게임 속 분)

  // 경영
  startFunds: 50,         // 시작 자금 (만원)
  maxMembers: 5,          // 학생회장을 포함한 최대 인원
  startSkillPoints: 2,    // 처음 받는 스킬 포인트
  pointsPerStage: 2,      // 총회에 성공하면 단계 × 이 값만큼 포인트를 받음
  clearBonusPoints: 5,    // 마지막 총회까지 성공하면 더 받는 포인트
  gainPerMinute: 0.125,   // 준비도가 쌓이는 속도
  moralePerMinute: 0.16,  // 활동 중 1분마다 깎이는 사기
  activitiesPerLevel: 12, // 임원이 성장하는 데 필요한 활동 수

  // 호응 (화면 두드리기)
  cheerClicks: 30,        // 인원이 모이는 데 필요한 두드림 횟수
  cheerClicksPerSkill: 1, // 연설 1레벨마다 줄어드는 횟수
  cheerMaxPerSecond: 8,   // 1초에 인정하는 최대 두드림 (사람 평균 약 6~7번보다 조금 많게)
  cheerScore: 3,          // 다 채웠을 때 오르는 준비 점수 (인원 = 점수 × 총회의 scale)
  cheerScorePerSkill: 1,  // 인맥 1레벨마다 더해지는 점수

  // 방해꾼 (시간은 모두 게임 속 분)
  encounterChance: 0.12,  // 계산할 때마다 방해꾼이 나타날 확률
  encounterMinGap: 8,     // 방해꾼을 만난 뒤 쉬는 최소 시간
  encounterMaxGap: 20,    // 이 시간이 지나면 반드시 나타남
  loseMorale: 12,         // 졌을 때 깎이는 사기
  muteMinutes: 6,         // 마이크를 뺏긴 뒤 새 마이크가 올 때까지 걸리는 시간
  battleSeconds: 10,      // 대결 제한 시간 (실제 초)
  battleBase: 11,         // 방해꾼이 1초마다 미는 기본 힘
  battlePerStage: 4,      // 총회 단계마다 방해꾼이 더 세지는 정도
  mashPower: 4.5,         // 좌우를 번갈아 한 번 누를 때 미는 힘

  // 시작 화면 배경
  crowdSpacing: 34,       // 군중 사이 간격 (작을수록 빽빽함)
  candleRatio: 0.55,      // 촛불을 든 사람의 비율 (0~1)
};

// target: 필요한 준비 점수, scale: 점수 1점이 참여 인원 몇 명인지
const STAGES = [
  { name: "학과 총회", target: 700, scale: 1 },
  { name: "단과대 총회", target: 1500, scale: 1 },
  { name: "전체 학생총회", target: 2300, scale: 2 },
  { name: "대학 연합 총회", target: 3200, scale: 5 },
  { name: "전국 학생총회", target: 4200, scale: 10 },
];

const STATS = ["promo", "logic", "unity"];
const STAT_NAMES = { promo: "홍보", logic: "논리", unity: "결속" };
const STAT_COLORS = { promo: "#ffb454", logic: "#6bbcff", unity: "#ff8397" };

// promo, logic, unity: 활동이 각 준비도를 올리는 정도. minutes: 게임 속 분
const ACTIVITIES = {
  poster: { name: "대자보 붙이기", minutes: 8, cost: 4, promo: 1.1, logic: 0.7, unity: 0.1 },
  sns: { name: "SNS 생중계", minutes: 6, cost: 6, promo: 2.2, logic: 0.1, unity: 0.3 },
  debate: { name: "자유 발언대", minutes: 8, cost: 6, promo: 0.2, logic: 2.0, unity: 0.2 },
  visit: { name: "동아리방 방문", minutes: 8, cost: 3, promo: 0.3, logic: 0.2, unity: 1.5 },
  fund: { name: "모금함 돌리기", minutes: 8, cost: 0, promo: 0, logic: 0, unity: 0.3, funds: true },
  cheer: { name: "응원 공연", minutes: 5, cost: 0, promo: 0, logic: 0, unity: 0, rest: true },
};
// 활동을 고르지 않은 동안에도 학생회장의 연설만으로 조금씩 모입니다.
const SPEECH_ONLY = { promo: 0.3, logic: 0.3, unity: 0.3 };

const SPEECHES = [
  "학우 여러분!", "탄핵을 규탄한다!", "함께해 주십시오!", "우리 목소리를 냅시다!",
  "자리를 지켜 주십시오!", "총회를 성사시킵시다!", "0시까지 함께합시다!",
];

const SKILL_MAX = 20;
// value: 1레벨마다 오르는 값. 연설과 인맥의 값은 SETTINGS의 호응 항목에 있습니다.
const SKILLS = {
  design: { name: "디자인 감각", text: "학생회장의 홍보 능력 +0.5", value: 0.5 },
  speech: { name: "연설", text: "호응에 필요한 두드림 -1번" },
  network: { name: "인맥", text: "호응으로 모이는 인원 +33%" },
  thrift: { name: "살림꾼", text: "새 게임의 시작 자금 +6만원", value: 6 },
  mental: { name: "강철 멘탈", text: "최대 사기 +5", value: 5 },
  agility: { name: "순발력", text: "대결을 시작할 때 게이지 +1.5", value: 1.5 },
  grit: { name: "뚝심", text: "좌우 연타로 미는 힘 +5%", value: 0.05 },
};

// 특정 인물이나 집단을 떠올리게 하지 않도록 이름 뒤에 번호만 붙입니다.
const ENEMIES = {
  heckler: { name: "방해꾼", fromStage: 1, strength: 0, color: "#7d6bb0", count: 1 },
  press: { name: "반대언론", fromStage: 1, strength: 1, color: "#4f7f8c", count: 1 },
  group: { name: "방해집단", fromStage: 2, strength: 2, color: "#6f7a4a", count: 3 },
  lawmaker: { name: "국회의원", fromStage: 2, strength: 2, color: "#59627f", count: 1 },
};
const ATTACKS = {
  mic: { warning: "마이크를 뺏으려 합니다!", won: "마이크를 지켰다!", lost: "마이크를 뺏겼다..." },
  podium: { warning: "단상을 점령하려 합니다!", won: "단상을 지켰다!", lost: "단상을 뺏겼다..." },
};

const RECRUIT_TITLES = [
  "국문과 새내기", "컴공과 복학생", "체육과 응원단장", "미대 졸업반", "경영학과 총무",
  "철학과 토론왕", "방송부 아나운서", "사진 동아리장", "밴드부 보컬", "도서관 지킴이",
  "통계학과 조교", "연극부 연출",
];

// ===== 저장 =====
// 진행 중인 게임과 배운 스킬은 따로 저장합니다. 새로 시작해도 스킬은 남습니다.
const SAVE_KEY = "studentAssembly.save";
const SKILL_KEY = "studentAssembly.skills";
const SAVE_VERSION = 3;
const SKILL_VERSION = 2;

function readStorage(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null; // 저장이 막혔거나 내용이 깨졌으면 저장이 없는 것으로 봅니다.
  }
}

function writeStorage(key, value) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 저장이 막힌 브라우저에서는 탭을 닫을 때까지만 유지됩니다.
  }
}

let run = loadRun();
let skills = loadSkills();

function loadRun() {
  const save = readStorage(SAVE_KEY);
  return save && save.version === SAVE_VERSION ? save : null;
}

function loadSkills() {
  const saved = readStorage(SKILL_KEY) || {};
  const levels = {};
  for (const id of Object.keys(SKILLS)) {
    levels[id] = Math.min(SKILL_MAX, Math.max(0, Math.floor(saved.levels?.[id]) || 0));
  }
  let points = Number.isInteger(saved.points) ? saved.points : SETTINGS.startSkillPoints;
  if (saved.version !== SKILL_VERSION) {
    // 예전에는 레벨마다 1, 2, 3...점이 들었습니다. 싸진 만큼 돌려줍니다.
    for (const level of Object.values(levels)) {
      points += (level * (level + 1)) / 2 - spentPoints(level);
    }
  }
  return { version: SKILL_VERSION, points, levels };
}

function saveRun() { writeStorage(SAVE_KEY, run); }
function saveSkills() { writeStorage(SKILL_KEY, skills); }

// ===== 공용 창 =====
const dialog = document.getElementById("dialog");
let dialogSpec = null;

// buttons: { label, detail, disabled, run }. cancel이 없으면 반드시 하나를 골라야 합니다.
function openDialog(spec) {
  dialogSpec = spec;
  document.getElementById("dialog-title").textContent = spec.title;
  document.getElementById("dialog-text").textContent = spec.text;
  const box = document.getElementById("dialog-buttons");
  box.classList.toggle("stacked", Boolean(spec.stacked));
  box.replaceChildren(...spec.buttons.map((item) => {
    const button = makeButton(item.label, item.detail);
    button.disabled = Boolean(item.disabled);
    button.addEventListener("click", () => closeDialog(item.run));
    return button;
  }));
  if (!dialog.open) dialog.showModal();
  box.querySelector("button:not(:disabled)").focus();
}

function closeDialog(next) {
  dialogSpec = null;
  dialog.close();
  if (next) next();
  if (currentScreen === "game" && !dialog.open) focusDefault();
}

// 뒤로 가기 등으로 브라우저가 창을 직접 닫은 경우
dialog.addEventListener("close", () => {
  if (!dialogSpec || dialog.open) return;
  if (dialogSpec.cancel) closeDialog(dialogSpec.cancel);
  else dialog.showModal();
});

function makeButton(label, detail) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  if (detail) {
    const small = document.createElement("small");
    small.textContent = detail;
    button.append(small);
  }
  return button;
}

// ===== 화면 전환 =====
const screens = {
  title: document.getElementById("screen-title"),
  game: document.getElementById("screen-game"),
  skills: document.getElementById("screen-skills"),
  quit: document.getElementById("screen-quit"),
};
const continueButton = document.querySelector('[data-action="continue"]');
let currentScreen = "title";

function showScreen(name) {
  currentScreen = name;
  for (const [key, element] of Object.entries(screens)) {
    element.hidden = key !== name;
  }
  if (name === "title") continueButton.disabled = !run;
  if (name === "skills") renderSkills();
  window.scrollTo(0, 0);
  focusDefault();
}

// 키보드로 바로 조작할 수 있게 버튼 하나를 골라 둡니다.
function focusDefault() {
  let button = null;
  if (currentScreen === "title" && run) button = continueButton;
  if (currentScreen === "game") {
    if (run?.phase === "encounter") return;
    button = commandBox.querySelector("button:not(:disabled)") || pauseButton;
  }
  (button || screens[currentScreen].querySelector("button:not(:disabled)")).focus();
}

const actions = {
  new() {
    if (!run) return startNewGame();
    openDialog({
      title: "새로 시작할까요?",
      text: "저장된 게임이 지워지고, 되돌릴 수 없습니다.\n배운 스킬은 그대로 남습니다.",
      buttons: [{ label: "취소" }, { label: "지우고 새로 시작", run: startNewGame }],
      cancel() {},
    });
  },
  continue() { if (run) openGame(); },
  skills() { showScreen("skills"); },
  quit() {
    // 직접 연 탭은 브라우저가 닫기를 막으므로 종료 화면도 함께 보여 줍니다.
    showScreen("quit");
    window.close();
  },
  title() {
    if (run) saveRun();
    battle = null;
    showScreen("title");
  },
  pause() {
    paused = !paused;
    renderGame();
  },
  speed() {
    speed = speed === 4 ? 1 : speed * 2;
    renderGame();
  },
  "reset-skills"() {
    openDialog({
      title: "스킬을 초기화할까요?",
      text: "배운 스킬이 모두 사라지고, 쓴 포인트를 전부 돌려받습니다.",
      buttons: [{ label: "취소" }, { label: "초기화", run: resetSkills }],
      cancel() {},
    });
  },
};

document.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (button) actions[button.dataset.action]();
});

// ===== 스킬 =====
function skillValue(id) { return skills.levels[id] * SKILLS[id].value; }

// 1~5레벨은 1점, 6~10레벨은 2점, 11~15레벨은 3점, 16~20레벨은 4점입니다.
function levelCost(level) { return Math.ceil(level / 5); }
function skillCost(id) { return levelCost(skills.levels[id] + 1); }
function spentPoints(level) {
  let sum = 0;
  for (let i = 1; i <= level; i++) sum += levelCost(i);
  return sum;
}

function learnSkill(id) {
  const cost = skillCost(id);
  if (skills.levels[id] >= SKILL_MAX || skills.points < cost) return;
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
      levelText.textContent = `Lv.${level}/${SKILL_MAX}`;
      text.textContent = `레벨마다 ${skill.text}`;
      info.append(name, levelText, text);

      const full = level >= SKILL_MAX;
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

// ===== 게임 진행 =====
// phase: plan(활동 고르기) ↔ work(활동 중). 두 단계 모두 시계가 흐름 → encounter(대결) → reward(총회 성공 보상)
const commandBox = document.getElementById("commands");
const pauseButton = document.getElementById("pause");
let paused = false;
let speed = 1;
let tickTimer = 0;
let battle = null;
let popups = []; // 캐릭터 위로 떠오르는 점수
let popupSums = {}; // 1점이 될 때까지 모아 두는 값

function randomInt(min, max) { return min + Math.floor(Math.random() * (max - min + 1)); }
function pick(list) { return list[randomInt(0, list.length - 1)]; }
function maxMorale() { return 100 + skillValue("mental"); }
function stageInfo() { return STAGES[run.stage - 1]; }

function totalMinutes() { return (SETTINGS.endHour - SETTINGS.startHour) * 60; }
function tickSeconds() { return (SETTINGS.secondsPerHour / 60) * SETTINGS.tickMinutes; }
function clockText() {
  const minute = Math.floor(run.minute) + SETTINGS.startHour * 60;
  const two = (value) => String(value).padStart(2, "0");
  return `${two(Math.floor(minute / 60) % 24)}:${two(minute % 60)}`;
}

function startNewGame() {
  run = {
    version: SAVE_VERSION,
    stage: 1,
    minute: 0, // 총회를 시작한 뒤 지난 시간
    muted: 0,  // 마이크 없이 버텨야 하는 남은 시간
    funds: SETTINGS.startFunds + skillValue("thrift"),
    morale: maxMorale(),
    stats: { promo: 0, logic: 0, unity: 0 },
    members: [{ name: "학생회장", promo: 3, logic: 3, unity: 3, level: 1, xp: 0, look: 0 }],
    candidates: [],
    phase: "plan",
    activity: null,
    encounter: null,
    sinceEncounter: 0,
    guard: 0,
    met: {},
  };
  refreshCandidates();
  saveRun();
  openGame();
  setMessage("저녁 8시, 학과 총회를 시작합니다. 화면을 두드리면 사람이 더 모입니다!");
}

function openGame() {
  paused = false;
  run.morale = Math.min(run.morale, maxMorale());
  tickTimer = 0;
  popups = [];
  popupSums = {};
  battle = null;
  setMessage("총회를 이어서 진행합니다.");
  showScreen("game");
  renderGame();
  if (run.phase === "encounter") beginBattle();
  else if (run.phase === "reward") openReward();
  else focusDefault();
}

// 학생회장의 홍보 능력에는 배운 스킬이 더해집니다.
function memberStat(member, stat) {
  const boosted = member === run.members[0] && stat === "promo";
  return member[stat] + (boosted ? skillValue("design") : 0);
}

// 한쪽만 높으면 불리하도록 가장 낮은 점수의 비중을 높였습니다.
function assemblyScore() {
  const values = STATS.map((stat) => run.stats[stat]);
  const total = values.reduce((sum, value) => sum + value, 0);
  return total * 0.6 + Math.min(...values) * 3 * 0.4;
}

// ----- 호응: 화면을 두드려 인원 모으기 -----
let cheer = 0; // 군중이 들썩이는 정도. 두드리면 1이 되고 서서히 줄어듭니다.

function cheerNeeded() {
  return SETTINGS.cheerClicks - skills.levels.speech * SETTINGS.cheerClicksPerSkill;
}
function cheerGain() {
  return SETTINGS.cheerScore + skills.levels.network * SETTINGS.cheerScorePerSkill;
}

// 최근 1초 동안 인정한 두드림이 상한에 닿았으면 더 세지 않습니다.
let cheerTimes = [];
function withinCheerLimit() {
  const now = performance.now();
  cheerTimes = cheerTimes.filter((time) => now - time < 1000);
  if (cheerTimes.length >= SETTINGS.cheerMaxPerSecond) return false;
  cheerTimes.push(now);
  return true;
}

// (x, y)는 두드린 위치에 띄울 글자의 그림 좌표입니다.
function cheerOn(x, y) {
  if (!run || !["plan", "work"].includes(run.phase) || paused || dialog.open) return;
  if (!withinCheerLimit()) return;
  run.clicks = (run.clicks || 0) + 1;
  cheer = 1;
  popups.push({ x, y, text: pick(["와!", "옳소!", "짝짝!"]), color: "#f3eee1", age: 0.5 });
  if (run.clicks < cheerNeeded()) return;

  run.clicks = 0;
  const gain = cheerGain();
  // 세 준비도를 똑같이 올리면 준비 점수가 정확히 gain만큼 오릅니다.
  for (const stat of STATS) run.stats[stat] += gain / 3;
  popups.push({ x: 160, y: 138, text: `+${gain * stageInfo().scale}명!`, color: "#ffc96b", size: 18, age: -0.4 });
  saveRun();
  renderGame();
}

function chooseActivity(id) {
  const activity = ACTIVITIES[id];
  if (run.phase !== "plan" || run.funds < activity.cost) return;
  run.funds -= activity.cost;
  run.activity = { id, left: activity.minutes };
  run.phase = "work";
  paused = false;
  setMessage(`${josa(activity.name, "을", "를")} 진행하고 있습니다.`);
  saveRun();
  renderGame();
  pauseButton.focus();
}

function passTick() {
  const minutes = SETTINGS.tickMinutes;
  const activity = run.activity ? ACTIVITIES[run.activity.id] : null;
  const energy = 0.6 + 0.4 * (run.morale / maxMorale());
  run.minute += minutes;
  run.sinceEncounter += minutes;

  run.members.forEach((member, index) => {
    const isPresident = index === 0;
    if (isPresident && run.muted > 0) return; // 마이크가 없으면 연설이 들리지 않습니다.
    const effect = activity || (isPresident ? SPEECH_ONLY : {});
    for (const stat of STATS) {
      if (!effect[stat]) continue;
      const amount = memberStat(member, stat) * effect[stat] * energy
        * SETTINGS.gainPerMinute * minutes * (0.8 + Math.random() * 0.4);
      run.stats[stat] += amount;
      collectPopup(index, stat, amount, "", STAT_COLORS[stat]);
    }
    if (effect.funds) {
      const amount = (0.5 + memberStat(member, "unity") * 0.35) * minutes;
      run.funds += amount;
      collectPopup(index, "funds", amount, "만원", "#a6e07a");
    }
  });
  run.muted = Math.max(0, run.muted - minutes);

  if (activity) {
    // 활동만으로 게임이 끝나지는 않도록 사기 1은 남깁니다.
    run.morale = activity.rest
      ? Math.min(maxMorale(), run.morale + 4 * minutes)
      : Math.max(Math.min(run.morale, 1), run.morale - SETTINGS.moralePerMinute * minutes);
    run.activity.left -= minutes;
  }
  const finished = activity && run.activity.left <= 0;
  if (finished) finishActivity(activity);
  if (run.minute >= totalMinutes()) return holdAssembly();
  if (shouldEncounter()) return startEncounter();
  saveRun();
  renderGame();
  // 다른 버튼을 고르고 있었다면 그대로 둡니다.
  if (finished && [pauseButton, document.body].includes(document.activeElement)) focusDefault();
}

function finishActivity(activity) {
  run.phase = "plan";
  run.activity = null;
  refreshCandidates();
  let text = `${activity.name} 완료! 다음 활동을 고르세요.`;
  if (!activity.rest) {
    for (const member of run.members) {
      member.xp += 1;
      if (member.xp < SETTINGS.activitiesPerLevel) continue;
      member.xp = 0;
      member.level += 1;
      const best = STATS.reduce((a, b) => (activity[b] > activity[a] ? b : a));
      member[best] += 1;
      text = `${activity.name} 완료! ${STAT_NAMES[best]} 능력이 오른 임원이 있습니다.`;
    }
  }
  setMessage(text);
}

// ----- 임원 영입 -----
function makeRecruit(bonus = 0) {
  const recruit = { name: "", promo: 1, logic: 1, unity: 1, level: 1, xp: 0, look: randomInt(1, 6) };
  const used = run.members.concat(run.candidates).map((member) => member.name);
  recruit.name = pick(RECRUIT_TITLES.filter((title) => !used.includes(title)));
  const extra = 3 + run.stage + bonus + randomInt(0, 2);
  const strong = pick(STATS);
  for (let i = 0; i < extra; i++) recruit[Math.random() < 0.5 ? strong : pick(STATS)] += 1;
  recruit.cost = 6 + (recruit.promo + recruit.logic + recruit.unity) * 2;
  return recruit;
}

function refreshCandidates() {
  run.candidates = [];
  for (let i = 0; i < 3; i++) run.candidates.push(makeRecruit());
}

function statText(member) {
  return STATS.map((stat) => `${STAT_NAMES[stat]} ${member[stat]}`).join(", ");
}

function openRecruit() {
  openDialog({
    title: "임원 영입",
    text: `함께할 임원을 고르세요. 자금 ${Math.floor(run.funds)}만원, 인원 ${run.members.length}/${SETTINGS.maxMembers}명`,
    stacked: true,
    buttons: [
      ...run.candidates.map((recruit) => ({
        label: `${recruit.name} (${recruit.cost}만원)`,
        detail: statText(recruit),
        disabled: run.funds < recruit.cost,
        run() {
          run.funds -= recruit.cost;
          run.members.push(recruit);
          run.candidates = run.candidates.filter((other) => other !== recruit);
          setMessage(`${josa(recruit.name, "이", "가")} 학생회에 합류했습니다.`);
          saveRun();
          renderGame();
        },
      })),
      { label: "닫기" },
    ],
    cancel() {},
  });
}

// ----- 총회와 보상 -----
function holdAssembly() {
  const info = stageInfo();
  const score = assemblyScore();
  const result = `참여 ${toPeople(score)}명 / 정족수 ${toPeople(info.target)}명`;
  if (score < info.target) {
    return endRun("총회 무산", `0시가 되었지만 ${info.name}에 정족수가 모이지 않았습니다.\n${result}`, 1);
  }
  const points = run.stage * SETTINGS.pointsPerStage;
  if (run.stage === STAGES.length) {
    return endRun("전국 학생총회 성사!", `0시까지 정족수를 지켜 모든 총회를 성공시켰습니다!\n${result}`, points + SETTINGS.clearBonusPoints);
  }
  skills.points += points;
  run.phase = "reward";
  run.activity = null;
  run.reward = {
    text: `0시, ${info.name} 성사! ${result}\n스킬 포인트 +${points}. 다음 총회에 가져갈 보상을 고르세요.`,
    options: shuffle(Object.keys(REWARDS).filter((id) => id !== "alumni" || run.members.length < SETTINGS.maxMembers)).slice(0, 3),
  };
  saveSkills();
  saveRun();
  renderGame();
  openReward();
}

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = randomInt(0, i);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

const REWARDS = {
  sponsor: { name: "든든한 후원", text: "자금 +50만원", apply() { run.funds += 50; } },
  workshop: {
    name: "단체 워크숍", text: "모든 임원의 모든 능력 +1",
    apply() { for (const member of run.members) for (const stat of STATS) member[stat] += 1; },
  },
  rumor: {
    name: "입소문", text: "다음 총회를 모든 준비도 +25로 시작",
    apply() { for (const stat of STATS) run.stats[stat] += 25; },
  },
  guard: { name: "질서 유지단", text: "방해꾼이 나타날 확률 감소", apply() { run.guard += 1; } },
  alumni: {
    name: "졸업생 합류", text: "능력 좋은 임원 한 명이 무료로 합류",
    apply() { run.members.push(makeRecruit(3)); },
  },
};

function openReward() {
  openDialog({
    title: "총회 성공!",
    text: run.reward.text,
    stacked: true,
    buttons: run.reward.options.map((id) => ({
      label: REWARDS[id].name,
      detail: REWARDS[id].text,
      run() { startNextStage(id); },
    })),
  });
}

function startNextStage(rewardId) {
  run.stage += 1;
  run.minute = 0;
  run.muted = 0;
  tickTimer = 0;
  run.stats = { promo: 0, logic: 0, unity: 0 };
  run.funds += 20;
  run.morale = Math.min(maxMorale(), run.morale + 40);
  run.phase = "plan";
  run.reward = null;
  run.sinceEncounter = 0;
  REWARDS[rewardId].apply();
  refreshCandidates();
  setMessage(`${stageInfo().name} 시작! 다시 저녁 8시입니다. 자금 20만원을 지원받았습니다.`);
  saveRun();
  renderGame();
}

// 한 판이 끝나면 저장은 지워지고 스킬 포인트만 남습니다.
function endRun(title, text, points) {
  skills.points += points;
  saveSkills();
  run = null;
  battle = null;
  writeStorage(SAVE_KEY, null);
  openDialog({
    title,
    text: `${text}\n스킬 포인트 +${points}`,
    buttons: [
      { label: "스킬 세팅", run() { showScreen("skills"); } },
      { label: "시작 화면으로", run() { showScreen("title"); } },
    ],
    cancel() { showScreen("title"); },
  });
}

// ===== 방해꾼 대결 =====
// 방해꾼은 마이크를 뺏거나(mic) 단상을 점령하려(podium) 합니다. 대결 중에는 시계가 멈춥니다.
// 그림 좌표는 가로 320, 세로 180을 기준으로 합니다.
const SCENE_WIDTH = 320;
const SCENE_HEIGHT = 180;
const pad = document.getElementById("pad");

function shouldEncounter() {
  if (run.sinceEncounter < SETTINGS.encounterMinGap) return false;
  if (run.sinceEncounter >= SETTINGS.encounterMaxGap + run.guard * 6) return true;
  return Math.random() < SETTINGS.encounterChance * 0.6 ** run.guard;
}

function startEncounter() {
  const kind = pick(Object.keys(ENEMIES).filter((id) => ENEMIES[id].fromStage <= run.stage));
  // 마이크가 없는 동안에는 단상만 노립니다.
  const attack = run.muted > 0 ? "podium" : pick(Object.keys(ATTACKS));
  run.met[kind] = (run.met[kind] || 0) + 1;
  run.encounter = { kind, attack, name: ENEMIES[kind].name + run.met[kind], back: run.phase };
  run.phase = "encounter";
  run.sinceEncounter = 0;
  saveRun();
  beginBattle();
}

function beginBattle() {
  const { kind, attack, name } = run.encounter;
  battle = {
    enemy: ENEMIES[kind],
    attack,
    name,
    state: "ready", // ready → fight → done
    timer: 2.2,
    won: false,
    gauge: 50 + skillValue("agility"), // 100이 되면 승리, 0이 되면 패배
    side: null, // 마지막으로 누른 방향
    push: 0,
  };
  setMessage(`${josa(name, "이", "가")} ${ATTACKS[attack].warning} ← →를 번갈아 연타하세요.`);
  document.activeElement?.blur();
  window.scrollTo(0, 0);
  renderGame();
}

function updateBattle(dt) {
  battle.timer -= dt;
  battle.push = Math.max(0, battle.push - dt * 8);
  if (battle.state === "ready") {
    if (battle.timer > 0) return;
    battle.state = "fight";
    battle.timer = SETTINGS.battleSeconds;
  } else if (battle.state === "fight") {
    battle.gauge -= (SETTINGS.battleBase + run.stage * SETTINGS.battlePerStage + battle.enemy.strength) * dt;
    if (battle.gauge <= 0 || battle.timer <= 0) endBattle(false);
  } else if (battle.timer <= 0) {
    finishEncounter(battle.won);
  }
}

function endBattle(won) {
  battle.state = "done";
  battle.won = won;
  battle.timer = 1.4;
  battle.gauge = won ? 100 : 0;
}

// 왼쪽과 오른쪽을 번갈아 눌러야 힘이 들어갑니다.
function mash(side) {
  if (battle?.state !== "fight" || paused || battle.side === side) return;
  battle.side = side;
  battle.push = 1;
  battle.gauge += SETTINGS.mashPower * (1 + skillValue("grit"));
  showNextSide();
  if (battle.gauge >= 100) endBattle(true);
}

function showNextSide() {
  for (const button of pad.children) {
    button.classList.toggle("used", battle?.side === button.dataset.side);
  }
}

function finishEncounter(won) {
  const { name, attack, back } = run.encounter;
  battle = null;
  run.encounter = null;
  run.phase = back;
  if (won) {
    const bonus = 1 + run.stage;
    for (const stat of STATS) run.stats[stat] += bonus;
    run.funds += 3;
    setMessage(`${josa(name, "을", "를")} 물리쳤습니다! 모든 준비도 +${bonus}, 후원금 3만원`);
  } else {
    run.morale -= SETTINGS.loseMorale;
    if (attack === "mic") {
      run.muted = SETTINGS.muteMinutes;
      setMessage(`${name}에게 마이크를 뺏겼습니다. 새 마이크가 올 때까지 ${SETTINGS.muteMinutes}분 걸립니다.`);
    } else {
      for (const stat of STATS) run.stats[stat] *= 0.95;
      setMessage(`${name}에게 단상을 뺏겨 어수선해졌습니다. 모인 인원이 줄었습니다.`);
    }
  }
  if (run.morale <= 0) {
    return endRun("학생회 해산", `${name}의 방해로 사기가 바닥나 더는 버틸 수 없습니다.`, 1);
  }
  saveRun();
  renderGame();
  focusDefault();
}

// ===== 입력 =====
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    event.preventDefault();
    if (dialog.open) {
      if (dialogSpec?.cancel) closeDialog(dialogSpec.cancel);
    } else if (currentScreen !== "title") {
      actions.title();
    }
    return;
  }

  const inBattle = battle && currentScreen === "game" && !dialog.open;
  if (inBattle && !paused) {
    // 꾹 누르기는 연타로 치지 않습니다.
    if (event.key === "ArrowLeft" && !event.repeat) mash("left");
    if (event.key === "ArrowRight" && !event.repeat) mash("right");
    if (event.key.startsWith("Arrow") || event.key === " ") event.preventDefault();
    return;
  }

  // 스페이스바는 화면 두드리기입니다. 버튼은 Enter로 누릅니다.
  if (event.key === " " && currentScreen === "game" && !dialog.open) {
    event.preventDefault();
    if (!event.repeat) cheerOn(20 + Math.random() * 280, 140);
    return;
  }

  const step = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[event.key];
  if (!step) return;
  event.preventDefault();
  const area = dialog.open ? dialog : screens[currentScreen];
  const buttons = [...area.querySelectorAll("button:not(:disabled)")]
    .filter((button) => button.offsetParent);
  const index = buttons.indexOf(document.activeElement);
  const next = index < 0 ? 0 : (index + step + buttons.length) % buttons.length;
  buttons[next].focus();
});

for (const button of pad.children) {
  button.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    mash(button.dataset.side);
  });
  button.addEventListener("contextmenu", (event) => event.preventDefault());
}

// 그림의 왼쪽 절반과 오른쪽 절반을 번갈아 두드려도 됩니다.
const scene = document.getElementById("scene");
scene.addEventListener("pointerdown", (event) => {
  if (!battle) return;
  event.preventDefault();
  const box = scene.getBoundingClientRect();
  mash(event.clientX < box.left + box.width / 2 ? "left" : "right");
});

// 버튼이 아닌 곳이면 게임 화면 어디를 두드려도 호응이 됩니다.
screens.game.addEventListener("pointerdown", (event) => {
  if (battle || event.button !== 0 || event.target.closest("button")) return;
  const box = scene.getBoundingClientRect();
  const x = ((event.clientX - box.left) / box.width) * SCENE_WIDTH;
  const y = ((event.clientY - box.top) / box.height) * SCENE_HEIGHT;
  cheerOn(Math.max(14, Math.min(SCENE_WIDTH - 14, x)), Math.max(40, Math.min(SCENE_HEIGHT - 8, y)));
});
// 연달아 두드려도 글자가 선택되거나 고른 버튼이 풀리지 않게 합니다.
screens.game.addEventListener("mousedown", (event) => {
  if (!event.target.closest("button")) event.preventDefault();
});

// ===== 게임 화면 표시 =====
function toPeople(score) {
  return Math.floor(score * stageInfo().scale).toLocaleString("ko-KR");
}
function setMessage(text) { document.getElementById("message").textContent = text; }
// 받침에 맞는 조사를 붙입니다. 예: josa("방해꾼1", "을", "를") → 방해꾼1을
function josa(word, withFinal, withoutFinal) {
  const last = word.at(-1);
  const hasFinal = /\d/.test(last)
    ? "013678".includes(last)
    : (last.charCodeAt(0) - 0xac00) % 28 > 0;
  return word + (hasFinal ? withFinal : withoutFinal);
}
function setText(id, value) { document.getElementById(id).textContent = value; }

const activityButtons = {};
for (const [id, activity] of Object.entries(ACTIVITIES)) {
  const effects = STATS.filter((stat) => activity[stat] >= 0.7).map((stat) => STAT_NAMES[stat]);
  if (activity.funds) effects.push("자금");
  if (activity.rest) effects.push("사기 회복");
  const cost = activity.cost ? `${activity.cost}만원` : "무료";
  const button = makeButton(activity.name, `${effects.join("+")}, ${activity.minutes}분, ${cost}`);
  button.addEventListener("click", () => chooseActivity(id));
  activityButtons[id] = button;
  commandBox.append(button);
}
const recruitButton = makeButton("임원 영입", "고르는 동안 시간 멈춤");
recruitButton.className = "wide";
recruitButton.addEventListener("click", openRecruit);
commandBox.append(recruitButton);

function renderGame() {
  if (!run) return;
  const info = stageInfo();
  setText("stage-name", `${run.stage}. ${info.name}`);
  setText("clock", clockText());
  setText("funds", Math.floor(run.funds));
  setText("morale", `${Math.max(0, Math.ceil(run.morale))}/${maxMorale()}`);
  setText("forecast", toPeople(assemblyScore()));
  setText("quorum", toPeople(info.target));
  for (const stat of STATS) {
    // 세 준비도가 각각 목표의 3분의 1에 닿으면 성공합니다. (3등분 × 1.0 = 목표)
    const goal = info.target / 3;
    setText(`num-${stat}`, `${Math.floor(run.stats[stat])}/${Math.ceil(goal)}`);
    document.getElementById(`bar-${stat}`).style.width = `${Math.min(100, (run.stats[stat] / goal) * 100)}%`;
  }

  const planning = run.phase === "plan";
  for (const [id, button] of Object.entries(activityButtons)) {
    button.disabled = !planning || run.funds < ACTIVITIES[id].cost;
  }
  recruitButton.disabled = !planning || run.members.length >= SETTINGS.maxMembers;
  pauseButton.textContent = paused ? "계속하기" : "일시정지";
  setText("speed", `속도 ×${speed}`);

  commandBox.hidden = Boolean(battle);
  pad.hidden = !battle;
  showNextSide();
}

function updateGame(dt) {
  if (!run || paused || dialog.open) return;
  cheer = Math.max(0, cheer - dt * 3);
  popups = popups.filter((popup) => (popup.age += dt * speed) < 1.1);
  if (battle) return updateBattle(dt); // 대결은 배속의 영향을 받지 않습니다.
  tickTimer += dt * speed;
  if (tickTimer >= tickSeconds()) {
    tickTimer = 0;
    passTick();
  }
}

// ===== 게임 그림 =====
const pen = scene.getContext("2d");
pen.scale(scene.width / SCENE_WIDTH, scene.height / SCENE_HEIGHT);
const LOOKS = [
  { hair: "#2a2430", shirt: "#c4202e" }, { hair: "#5a3825", shirt: "#3f7fb5" },
  { hair: "#1f1f2b", shirt: "#4d9a6a" }, { hair: "#8a5a33", shirt: "#d99a3c" },
  { hair: "#3b2a4a", shirt: "#8d6bc0" }, { hair: "#242a33", shirt: "#d8d2c4" },
  { hair: "#6b3030", shirt: "#4a5a7a" },
];

function rect(color, x, y, w, h) {
  pen.fillStyle = color;
  pen.fillRect(x, y, w, h);
}
function label(text, x, y, size, color, outline) {
  pen.font = `${size}px "Black Han Sans", "Malgun Gothic", sans-serif`;
  pen.textAlign = "center";
  if (outline) {
    pen.strokeStyle = outline;
    pen.lineWidth = size / 4;
    pen.lineJoin = "round";
    pen.strokeText(text, x, y);
  }
  pen.fillStyle = color;
  pen.fillText(text, x, y);
}
// 학생회장은 단상 가운데, 임원들은 단상 양옆에 섭니다.
const PODIUM = { x: 160, top: 90, half: 50 };
function memberSpot(index) {
  if (index === 0) return { x: PODIUM.x, y: PODIUM.top };
  return { x: [86, 234, 30, 290][index - 1], y: 113 };
}

function collectPopup(index, key, amount, unit, color) {
  const id = `${index}-${key}`;
  popupSums[id] = (popupSums[id] || 0) + amount;
  const whole = Math.floor(popupSums[id]);
  if (whole < 1) return;
  popupSums[id] -= whole;
  const spot = memberSpot(index);
  const shift = { promo: -16, logic: 0, unity: 16, funds: 0 }[key];
  popups.push({ x: spot.x + shift - (index ? 0 : 38), y: spot.y - 38, text: `+${whole}${unit}`, color, age: 0 });
}

// (x, y)는 두 발 사이의 바닥 위치입니다.
function drawCharacter(x, y, look, options = {}) {
  const skin = "#f1c9a5";
  const step = options.step || 0;
  rect("#2b2f42", x - 5, y - 7, 4, 7 - Math.max(0, step));
  rect("#2b2f42", x + 1, y - 7, 4, 7 - Math.max(0, -step));
  rect(look.shirt, x - 7, y - 18, 14, 12);
  if (!options.hideArms) {
    rect(skin, x - 9, y - 17, 2, 8);
    rect(skin, x + 7, y - 17, 2, 8);
  }
  rect(skin, x - 8, y - 32, 16, 14);
  rect(look.hair, x - 9, y - 35, 18, 6);
  rect(look.hair, x - 9, y - 30, 2, 7);
  rect(look.hair, x + 7, y - 30, 2, 7);
  rect("#1c1a20", x - 4, y - 26, 2, 3);
  rect("#1c1a20", x + 2, y - 26, 2, 3);
  if (options.mouth) rect("#8f1621", x - 2, y - 22, 4, options.mouth);
  if (options.angry) {
    rect("#1c1a20", x - 6, y - 29, 4, 1);
    rect("#1c1a20", x + 2, y - 29, 4, 1);
    rect("#8f1621", x - 2, y - 21, 4, 1);
  }
  if (options.headband) {
    rect("#f3eee1", x - 9, y - 30, 18, 3);
    rect("#c4202e", x - 2, y - 30, 4, 3);
  }
}

function drawMic(x, y) {
  rect("#1c1a20", x - 1, y, 3, 8);
  rect("#c9ced9", x - 2, y - 4, 5, 5);
}

// 마이크를 들고 열변을 토하는 학생회장
function drawPresident(time) {
  const { x, y } = memberSpot(0);
  const beat = paused ? 0 : time;
  const bob = Math.round(Math.abs(Math.sin(beat * 5)) * 2);
  const top = y - bob;
  const skin = "#f1c9a5";
  drawCharacter(x, top, LOOKS[0], {
    headband: true, hideArms: true, mouth: 1 + Math.round(Math.abs(Math.sin(beat * 9)) * 3),
  });
  // 왼팔은 주먹을 들었다 내리며 호소합니다.
  const raised = Math.sin(beat * 3.2) > -0.2;
  if (raised) {
    rect(LOOKS[0].shirt, x - 11, top - 24, 4, 9);
    rect(skin, x - 12, top - 30 - Math.round(Math.sin(beat * 10)), 5, 6);
  } else {
    rect(LOOKS[0].shirt, x - 15, top - 18, 8, 4);
    rect(skin, x - 19, top - 19, 5, 5);
  }
  rect(LOOKS[0].shirt, x + 7, top - 17, 4, 5);
  rect(skin, x + 6, top - 19, 5, 4);
  if (run.muted > 0) {
    label("마이크 없음!", x + 44, y - 26, 9, "#ff8397", "#1c1a20");
    return;
  }
  drawMic(x + 7, top - 22);
  // 퍼져 나가는 목소리
  for (let i = 0; i < 3; i++) {
    const wave = (beat * 2 + i / 3) % 1;
    pen.globalAlpha = 1 - wave;
    rect("#ffc96b", x + 14 + wave * 12, top - 24 - wave * 4, 2, 5 + wave * 8);
  }
  pen.globalAlpha = 1;

  const speech = SPEECHES[Math.floor(beat / 4) % SPEECHES.length];
  pen.font = '8.5px "Black Han Sans", "Malgun Gothic", sans-serif';
  const boxWidth = pen.measureText(speech).width + 10;
  rect("#f3eee1", 192, 47, boxWidth, 15);
  rect("#f3eee1", 188, 56, 4, 3);
  label(speech, 192 + boxWidth / 2, 58, 8.5, "#1c1a20");
}

// 모인 인원이 정족수에 가까울수록 단상 앞이 꽉 찹니다.
function drawCrowd(time) {
  const ratio = Math.min(1, assemblyScore() / stageInfo().target);
  let id = 1;
  for (let row = 0; row < 3; row++) {
    for (let x = 6 + row * 5; x < SCENE_WIDTH; x += 13) {
      id += 1;
      if (noise(id + 40) > 0.06 + ratio * 0.94) continue;
      const jump = paused ? 0 : Math.round(Math.abs(Math.sin(time * 3 + noise(id) * 9)) * 2 + cheer * noise(id + 7) * 5);
      const y = 150 + row * 13 - jump;
      rect(["#33405f", "#3f3550", "#2f4a4a", "#54414a"][id % 4], x - 6, y + 5, 12, 26);
      rect(["#1f1b26", "#3a2820", "#23202e"][id % 3], x - 4, y - 4, 9, 10);
      if (noise(id + 90) < 0.4) {
        rect("#efe6d2", x + 6, y - 2, 2, 6);
        rect("#ffc96b", x + 6, y - 6, 2, 4);
      }
    }
  }
}

function drawPlaza() {
  rect("#17203d", 0, 0, SCENE_WIDTH, 86);
  rect("#10162c", 8, 36, 304, 50);
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 19; i++) {
      rect(noise(row * 19 + i + 7) > 0.78 ? "#a9824a" : "#1f2743", 15 + i * 16, 42 + row * 13, 7, 7);
    }
  }
  rect("#454c66", 0, 86, SCENE_WIDTH, 94);
  // 단상 위 조명
  pen.fillStyle = "rgb(255 226 161 / 0.13)";
  pen.beginPath();
  pen.moveTo(146, 26);
  pen.lineTo(174, 26);
  pen.lineTo(218, PODIUM.top);
  pen.lineTo(102, PODIUM.top);
  pen.fill();
  // 스피커와 단상
  for (const x of [98, 212]) {
    rect("#0d1122", x, 72, 11, 34);
    rect("#4a5168", x + 2, 76, 7, 7);
    rect("#4a5168", x + 2, 88, 7, 10);
  }
  rect("#9c6d45", PODIUM.x - PODIUM.half, PODIUM.top, PODIUM.half * 2, 3);
  rect("#6b472c", PODIUM.x - PODIUM.half, PODIUM.top + 3, PODIUM.half * 2, 15);
}

function drawRally(time) {
  drawPlaza();
  rect("#8d8674", 100, 6, 2, 84);
  rect("#8d8674", 218, 6, 2, 84);
  rect("#f3eee1", 102, 7, 116, 19);
  rect("#c4202e", 102, 7, 116, 2);
  rect("#c4202e", 102, 24, 116, 2);
  label(stageInfo().name, 160, 20.5, 11, "#1c1a20");
  label(`학생회장 Lv.${run.members[0].level}`, 160, 103, 9, "#f3eee1");

  drawPresident(time);
  run.members.forEach((member, index) => {
    if (index === 0) return;
    const { x, y } = memberSpot(index);
    const working = run.activity && !paused;
    const bob = working ? Math.round(Math.abs(Math.sin(time * 6 + index * 1.3)) * 2) : 0;
    drawCharacter(x, y - bob, LOOKS[member.look]);
    // 좁은 화면에서도 읽히도록 이름을 두 줄로 나눠 크게 씁니다.
    const words = member.name.split(" ");
    const last = words.pop();
    label(words.join(" "), x, y + 10, 9, "#f3eee1", "#1c1a20");
    label(`${last} Lv.${member.level}`, x, y + 20, 9, "#f3eee1", "#1c1a20");
  });
  drawCrowd(time);

  if (run.activity) {
    const activity = ACTIVITIES[run.activity.id];
    const passed = activity.minutes - run.activity.left
      + (tickTimer / tickSeconds()) * SETTINGS.tickMinutes;
    label(activity.name, 48, 17, 10, "#ffc96b", "#1c1a20");
    rect("#0d1122", 8, 22, 80, 7);
    rect("#c4202e", 9, 23, 78 * Math.min(1, passed / activity.minutes), 5);
  }
  // 호응 게이지
  const needed = cheerNeeded();
  const clicks = Math.min(run.clicks || 0, needed);
  label(`호응 ${clicks}/${needed}`, 272, 17, 10, "#ffc96b", "#1c1a20");
  rect("#0d1122", 232, 22, 80, 7);
  rect("#ffb454", 233, 23, 78 * (clicks / needed), 5);

  for (const popup of popups) {
    pen.globalAlpha = Math.max(0, Math.min(1, (1.1 - popup.age) * 3));
    label(popup.text, popup.x, popup.y - popup.age * 14, popup.size || 10, popup.color, "#1c1a20");
    pen.globalAlpha = 1;
  }
}

function drawBattle(time) {
  const { enemy, state, attack, gauge } = battle;
  const lean = battle.push * (battle.side === "left" ? -3 : 3);
  const top = PODIUM.top;
  const foe = { hair: "#1c1a20", shirt: enemy.color };
  const foeStep = Math.sin(time * 12) * 2;

  // 단상을 크게 비춥니다.
  pen.save();
  pen.translate(160, 142);
  pen.scale(1.75, 1.75);
  pen.translate(-160, -top);
  drawPlaza();
  if (attack === "mic") {
    // 마이크를 사이에 둔 줄다리기. 이기고 있으면 학생회장 쪽으로 끌려옵니다.
    const pull = (50 - gauge) * 0.28;
    const micX = 160 + pull + lean;
    const presidentX = 142 + pull * 0.6 + lean;
    const won = state === "done" && battle.won;
    const lost = state === "done" && !battle.won;
    const foeX = won ? 226 : 178 + pull * 0.6 + lean;
    for (let i = enemy.count - 1; i >= 0; i--) {
      drawCharacter(foeX + i * 15, won ? top + 18 : top, foe, { angry: true, hideArms: i === 0, step: foeStep });
    }
    drawCharacter(presidentX, top, LOOKS[0], { headband: true, hideArms: true, mouth: 3, step: lean });
    const holdX = won ? presidentX + 14 : lost ? foeX - 14 : micX;
    if (!lost) rect("#f1c9a5", presidentX + 7, top - 16, Math.max(3, holdX - presidentX - 7), 3);
    if (!won) rect("#f1c9a5", holdX, top - 14, Math.max(3, foeX - 7 - holdX), 3);
    drawMic(holdX, top - 18);
  } else {
    // 게이지가 낮아질수록 방해꾼이 단상 안쪽으로 밀고 들어옵니다.
    const lost = state === "done" && !battle.won;
    const distance = 20 + gauge * 0.46;
    const presidentX = lost ? 104 : 160 + lean;
    drawCharacter(presidentX, lost ? top + 18 : top, LOOKS[0], { headband: true, mouth: 3, step: lean });
    drawMic(presidentX + 8, (lost ? top + 18 : top) - 20);
    for (let i = 0; i < enemy.count; i++) {
      const side = i % 2 ? -1 : 1;
      const x = 160 + side * (distance + Math.floor(i / 2) * 15);
      const onPodium = Math.abs(x - 160) < PODIUM.half + 4;
      drawCharacter(x, onPodium ? top : top + 18, foe, { angry: true, step: foeStep });
    }
  }
  pen.restore();

  rect("#0d1122", 58, 20, 204, 14);
  rect("#6f3bb0", 60, 22, 200, 10);
  rect("#c4202e", 60, 22, Math.max(0, Math.min(200, gauge * 2)), 10);
  if (state === "fight") {
    label(`${attack === "mic" ? "마이크를" : "단상을"} 지켜라! ${Math.ceil(battle.timer)}초`, 160, 14, 10, "#f3eee1", "#1c1a20");
    label("←", 40, 34, 20, battle.side === "left" ? "#5b637d" : "#ffc96b", "#0d1122");
    label("→", 280, 34, 20, battle.side === "right" ? "#5b637d" : "#ffc96b", "#0d1122");
  } else if (state === "ready") {
    label(`${battle.name} 등장!`, 160, 58, 22, "#f3eee1", "#c4202e");
    label(ATTACKS[attack].warning, 160, 74, 11, "#ffc96b", "#1c1a20");
    label("← → 번갈아 연타!", 160, 14, 11, "#f3eee1", "#1c1a20");
  } else {
    label(battle.won ? ATTACKS[attack].won : ATTACKS[attack].lost, 160, 62, 22,
      battle.won ? "#ffc96b" : "#b9bfd2", "#1c1a20");
  }
}

function drawGame(time) {
  if (!run) return;
  if (battle) drawBattle(time);
  else drawRally(time);
  if (paused) {
    rect("rgb(12 16 30 / 0.6)", 0, 0, SCENE_WIDTH, SCENE_HEIGHT);
    label("일시정지", 160, 98, 26, "#f3eee1");
  }
}

// ===== 배경: 밤의 캠퍼스와 촛불을 든 학생들 =====
const canvas = document.getElementById("backdrop");
const ctx = canvas.getContext("2d");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let width = 0;
let height = 0;
let people = [];

// 창 크기가 바뀌어도 같은 그림이 나오도록 번호로 만드는 난수입니다.
function noise(n) {
  const value = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return value - Math.floor(value);
}

function resizeBackdrop() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

  people = [];
  let id = 1;
  for (let row = 0; row < 3; row++) {
    const size = 9 + row * 4; // 앞줄일수록 크게
    const gap = SETTINGS.crowdSpacing * (0.8 + row * 0.35);
    for (let x = -gap; x < width + gap; x += gap) {
      people.push({
        row,
        size,
        x: x + (noise(id) - 0.5) * gap * 0.6,
        y: height * (0.86 + row * 0.055) + (noise(id + 500) - 0.5) * 12,
        candle: noise(id + 900) < SETTINGS.candleRatio,
        phase: noise(id + 1300) * 10,
      });
      id += 1;
    }
  }
  drawBackdrop(0);
}

function drawCampus() {
  const base = height * 0.88;
  const unit = Math.min(width, 1100) / 100;
  const center = width / 2;
  ctx.fillStyle = "#1b2138";
  ctx.fillRect(center - unit * 46, base - height * 0.17, unit * 92, height * 0.17);
  ctx.fillRect(center - unit * 7, base - height * 0.3, unit * 14, height * 0.3);
  ctx.beginPath();
  ctx.moveTo(center - unit * 8, base - height * 0.3);
  ctx.lineTo(center, base - height * 0.37);
  ctx.lineTo(center + unit * 8, base - height * 0.3);
  ctx.fill();

  // 몇 군데만 불이 켜진 창문
  for (let floor = 0; floor < 3; floor++) {
    for (let i = 0; i < 20; i++) {
      const x = center - unit * 43 + i * unit * 4.4;
      if (Math.abs(x + unit - center) < unit * 9) continue;
      ctx.fillStyle = noise(floor * 20 + i + 70) > 0.75 ? "#a9824a" : "#262d47";
      ctx.fillRect(x, base - height * (0.15 - floor * 0.045), unit * 2.2, height * 0.024);
    }
  }
}

function drawPerson(person, time) {
  const { x, y, size, row } = person;
  ctx.fillStyle = ["#151a2d", "#0f1322", "#090c17"][row];
  ctx.beginPath();
  ctx.arc(x, y, size, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y + size * 3.1, size * 1.8, size * 2.2, 0, 0, Math.PI * 2);
  ctx.fill();
  if (!person.candle) return;

  const flicker = 1 + Math.sin(time * 5 + person.phase) * 0.1
    + Math.sin(time * 11 + person.phase * 3) * 0.06;
  const cx = x + size * 1.5;
  const cy = y + size * 0.4;
  const radius = size * 3 * flicker;
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  glow.addColorStop(0, "rgb(255 184 92 / 0.5)");
  glow.addColorStop(1, "rgb(255 150 60 / 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  ctx.fillStyle = "#efe6d2";
  ctx.fillRect(cx - size * 0.16, cy + size * 0.3, size * 0.32, size * 1.1);
  ctx.fillStyle = "#ffe2a1";
  ctx.beginPath();
  ctx.ellipse(cx, cy, size * 0.2, size * 0.42 * flicker, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawBackdrop(time) {
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, "#0d1122");
  sky.addColorStop(0.65, "#222a49");
  sky.addColorStop(1, "#5b3a3c");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);
  drawCampus();
  people.forEach((person) => drawPerson(person, time));
}

let lastTime = 0;
function frame(now) {
  // 다른 탭에 다녀와도 한꺼번에 시간이 흐르지 않도록 제한합니다.
  const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
  lastTime = now;
  if (currentScreen === "game") {
    updateGame(dt);
    drawGame(now / 1000);
  } else if (currentScreen === "title" && !reducedMotion.matches) {
    drawBackdrop(now / 1000);
  }
  requestAnimationFrame(frame);
}

window.addEventListener("resize", resizeBackdrop);
resizeBackdrop();
showScreen("title");
requestAnimationFrame(frame);
