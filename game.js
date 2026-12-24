// ===== 여기 숫자를 바꾸면 난이도와 화면 분위기가 달라집니다 =====
const SETTINGS = {
  // 경영
  stageDays: 30,          // 총회까지 준비하는 날 수
  daySeconds: 1.1,        // 하루가 지나가는 시간 (초)
  startFunds: 50,         // 시작 자금 (만원)
  maxMembers: 5,          // 학생회장을 포함한 최대 인원
  startSkillPoints: 2,    // 처음 받는 스킬 포인트

  // 방해꾼
  encounterChance: 0.14,  // 하루마다 방해꾼이 나타날 확률
  encounterMinGap: 4,     // 방해꾼을 만난 뒤 쉬는 최소 날 수
  encounterMaxGap: 10,    // 이 날 수가 지나면 반드시 나타남
  loseMorale: 15,         // 졌을 때 깎이는 사기
  hitMorale: 4,           // 회피 중 한 번 맞을 때 깎이는 사기
  dodgeSeconds: 9,        // 회피 대결 시간
  dodgeLives: 3,          // 이만큼 맞으면 패배
  mashSeconds: 10,        // 연타 대결 시간
  mashPower: 5.5,         // 한 번 누를 때 미는 힘

  // 시작 화면 배경
  crowdSpacing: 34,       // 군중 사이 간격 (작을수록 빽빽함)
  candleRatio: 0.55,      // 촛불을 든 사람의 비율 (0~1)
};

// target: 필요한 준비 점수, scale: 점수 1점이 참여 인원 몇 명인지
const STAGES = [
  { name: "학과 총회", target: 260, scale: 0.5 },
  { name: "단과대 총회", target: 750, scale: 1 },
  { name: "전체 학생총회", target: 1250, scale: 2 },
  { name: "대학 연합 총회", target: 1650, scale: 5 },
  { name: "전국 학생총회", target: 2050, scale: 10 },
];

const STATS = ["promo", "logic", "unity"];
const STAT_NAMES = { promo: "홍보", logic: "논리", unity: "결속" };
const STAT_COLORS = { promo: "#ffb454", logic: "#6bbcff", unity: "#ff8397" };

// promo, logic, unity: 능력치 1당 하루에 쌓이는 점수
const ACTIVITIES = {
  poster: { name: "대자보 붙이기", days: 4, cost: 8, promo: 1.1, logic: 0.7, unity: 0.1 },
  sns: { name: "SNS 홍보", days: 3, cost: 14, promo: 2.2, logic: 0.1, unity: 0.3 },
  debate: { name: "공개 토론회", days: 4, cost: 12, promo: 0.2, logic: 2.0, unity: 0.2 },
  visit: { name: "강의실 방문", days: 4, cost: 5, promo: 0.3, logic: 0.2, unity: 1.5 },
  fund: { name: "모금 활동", days: 4, cost: 0, promo: 0, logic: 0, unity: 0.3, funds: true },
  rest: { name: "휴식", days: 2, cost: 0, promo: 0, logic: 0, unity: 0, rest: true },
};

const SKILL_MAX = 5;
const SKILLS = {
  design: { name: "디자인 감각", text: "학생회장의 홍보 능력 +1" },
  speech: { name: "연설", text: "학생회장의 논리 능력 +1" },
  network: { name: "인맥", text: "학생회장의 결속 능력 +1" },
  thrift: { name: "살림꾼", text: "새 게임의 시작 자금 +12만원" },
  mental: { name: "강철 멘탈", text: "최대 사기 +10" },
  agility: { name: "순발력", text: "회피할 때 이동 속도 +10%" },
  grit: { name: "뚝심", text: "연타할 때 미는 힘 +10%" },
};

// 특정 인물이나 집단을 떠올리게 하지 않도록 이름 뒤에 번호만 붙입니다.
const ENEMIES = {
  heckler: { name: "방해꾼", mode: "mash", fromStage: 1, strength: 0, color: "#7d6bb0", count: 1 },
  press: { name: "반대언론", mode: "dodge", fromStage: 1, item: "paper", color: "#4f7f8c", count: 1 },
  group: { name: "방해집단", mode: "mash", fromStage: 2, strength: 2, color: "#6f7a4a", count: 3 },
  lawmaker: { name: "국회의원", mode: "dodge", fromStage: 2, item: "document", color: "#3d4660", count: 1 },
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
const SAVE_VERSION = 2;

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
  const points = Number.isInteger(saved.points) ? saved.points : SETTINGS.startSkillPoints;
  return { points, levels };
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
    speed = speed === 1 ? 2 : 1;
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
function skillCost(id) { return skills.levels[id] + 1; }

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
    const level = skills.levels[id];
    skills.points += (level * (level + 1)) / 2; // 1 + 2 + ... + level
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
// phase: plan(활동 고르기) → work(날짜가 흐름) → encounter(대결) → reward(총회 성공 보상)
const commandBox = document.getElementById("commands");
const pauseButton = document.getElementById("pause");
let paused = false;
let speed = 1;
let dayTimer = 0;
let battle = null;
let popups = []; // 캐릭터 위로 떠오르는 점수

function randomInt(min, max) { return min + Math.floor(Math.random() * (max - min + 1)); }
function pick(list) { return list[randomInt(0, list.length - 1)]; }
function maxMorale() { return 100 + skills.levels.mental * 10; }
function stageInfo() { return STAGES[run.stage - 1]; }

function startNewGame() {
  run = {
    version: SAVE_VERSION,
    stage: 1,
    day: SETTINGS.stageDays,
    funds: SETTINGS.startFunds + skills.levels.thrift * 12,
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
  setMessage("학과 총회를 준비합시다. 먼저 할 활동을 고르세요.");
}

function openGame() {
  paused = false;
  dayTimer = 0;
  popups = [];
  battle = null;
  setMessage("이어서 총회를 준비합니다.");
  showScreen("game");
  renderGame();
  if (run.phase === "encounter") beginBattle();
  else if (run.phase === "reward") openReward();
  else focusDefault();
}

// 학생회장은 배운 스킬만큼 능력이 더 높습니다.
function memberStat(member, stat) {
  if (member !== run.members[0]) return member[stat];
  const bonus = { promo: "design", logic: "speech", unity: "network" }[stat];
  return member[stat] + skills.levels[bonus];
}

// 한쪽만 높으면 불리하도록 가장 낮은 점수의 비중을 높였습니다.
function assemblyScore() {
  const values = STATS.map((stat) => run.stats[stat]);
  const total = values.reduce((sum, value) => sum + value, 0);
  return total * 0.6 + Math.min(...values) * 3 * 0.4;
}

function chooseActivity(id) {
  const activity = ACTIVITIES[id];
  if (run.phase !== "plan" || run.funds < activity.cost) return;
  run.funds -= activity.cost;
  run.activity = { id, left: activity.days };
  run.phase = "work";
  dayTimer = 0;
  setMessage(`${josa(activity.name, "을", "를")} 진행하고 있습니다.`);
  saveRun();
  renderGame();
  pauseButton.focus();
}

function passDay() {
  const activity = ACTIVITIES[run.activity.id];
  const energy = 0.6 + 0.4 * (run.morale / maxMorale());
  run.day -= 1;
  run.activity.left -= 1;
  run.sinceEncounter += 1;

  run.members.forEach((member, index) => {
    let offset = 0;
    for (const stat of STATS) {
      if (!activity[stat]) continue;
      const amount = memberStat(member, stat) * activity[stat] * energy * (0.8 + Math.random() * 0.4);
      run.stats[stat] += amount;
      if (amount >= 1) addPopup(index, `+${Math.round(amount)}`, STAT_COLORS[stat], offset++);
    }
    if (activity.funds) {
      const amount = Math.round(1 + memberStat(member, "unity") * 0.7);
      run.funds += amount;
      addPopup(index, `+${amount}만원`, "#a6e07a", offset++);
    }
  });
  // 일하다가 게임이 끝나지는 않도록 1은 남깁니다.
  run.morale = activity.rest
    ? Math.min(maxMorale(), run.morale + 14)
    : Math.max(Math.min(run.morale, 1), run.morale - 1.5);

  if (run.activity.left <= 0) finishActivity(activity);
  if (run.day <= 0) return holdAssembly();
  if (!activity.rest && shouldEncounter()) return startEncounter();
  saveRun();
  renderGame();
  if (run.phase === "plan") focusDefault();
}

function finishActivity(activity) {
  run.phase = "plan";
  run.activity = null;
  refreshCandidates();
  let text = `${activity.name} 완료! 다음 활동을 고르세요.`;
  if (!activity.rest) {
    for (const member of run.members) {
      member.xp += 1;
      if (member.xp < 3) continue;
      member.xp = 0;
      member.level += 1;
      const best = STATS.reduce((a, b) => (activity[b] > activity[a] ? b : a));
      member[best] += 1;
      text = `${activity.name} 완료! 임원들의 ${STAT_NAMES[best]} 능력이 올랐습니다.`;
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
    text: `함께할 임원을 고르세요. 자금 ${run.funds}만원, 인원 ${run.members.length}/${SETTINGS.maxMembers}명`,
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
    return endRun("총회 무산", `${info.name}에 정족수가 모이지 않았습니다.\n${result}`, 1);
  }
  const points = run.stage + 1;
  if (run.stage === STAGES.length) {
    return endRun("전국 학생총회 성사!", `모든 총회를 성공시켰습니다. 축하합니다!\n${result}`, points + 3);
  }
  skills.points += points;
  run.phase = "reward";
  run.activity = null;
  run.reward = {
    text: `${info.name} 성사! ${result}\n스킬 포인트 +${points}. 다음 총회에 가져갈 보상을 고르세요.`,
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
  run.day = SETTINGS.stageDays;
  run.stats = { promo: 0, logic: 0, unity: 0 };
  run.funds += 20;
  run.morale = Math.min(maxMorale(), run.morale + 40);
  run.phase = "plan";
  run.reward = null;
  run.sinceEncounter = 0;
  REWARDS[rewardId].apply();
  refreshCandidates();
  setMessage(`${stageInfo().name} 준비를 시작합니다. 자금 20만원을 지원받았습니다.`);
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
// 좌표는 가로 320, 세로 180을 기준으로 합니다.
const SCENE_WIDTH = 320;
const SCENE_HEIGHT = 180;
const GROUND = 158;
const held = { left: false, right: false };
let pointerX = null;

function shouldEncounter() {
  if (run.sinceEncounter < SETTINGS.encounterMinGap) return false;
  if (run.sinceEncounter >= SETTINGS.encounterMaxGap + run.guard * 4) return true;
  return Math.random() < SETTINGS.encounterChance * 0.7 ** run.guard;
}

function startEncounter() {
  const kinds = Object.keys(ENEMIES).filter((id) => ENEMIES[id].fromStage <= run.stage);
  const kind = pick(kinds);
  run.met[kind] = (run.met[kind] || 0) + 1;
  run.encounter = { kind, name: ENEMIES[kind].name + run.met[kind], back: run.phase };
  run.phase = "encounter";
  run.sinceEncounter = 0;
  saveRun();
  beginBattle();
}

function beginBattle() {
  const enemy = ENEMIES[run.encounter.kind];
  battle = {
    enemy,
    name: run.encounter.name,
    state: "ready", // ready → fight → done
    timer: 2.2,
    won: false,
    x: SCENE_WIDTH / 2,
    items: [],
    spawn: 0,
    lives: SETTINGS.dodgeLives,
    hurt: 0,
    gauge: 50,
    push: 0,
  };
  held.left = held.right = false;
  pointerX = null;
  setMessage(enemy.mode === "dodge"
    ? `${battle.name} 등장! ← → 키, 버튼, 끌기로 피하세요.`
    : `${battle.name} 등장! 스페이스바나 버튼을 연타해 밀어내세요.`);
  document.activeElement?.blur();
  window.scrollTo(0, 0);
  renderGame();
}

function updateBattle(dt) {
  battle.timer -= dt;
  battle.hurt = Math.max(0, battle.hurt - dt);
  battle.push = Math.max(0, battle.push - dt * 8);
  if (battle.state === "ready") {
    if (battle.timer > 0) return;
    battle.state = "fight";
    battle.timer = battle.enemy.mode === "dodge" ? SETTINGS.dodgeSeconds : SETTINGS.mashSeconds;
  } else if (battle.state === "fight") {
    if (battle.enemy.mode === "dodge") updateDodge(dt);
    else updateMash(dt);
  } else if (battle.timer <= 0) {
    finishEncounter(battle.won);
  }
}

function endBattle(won) {
  battle.state = "done";
  battle.won = won;
  battle.timer = 1.4;
  battle.items = [];
}

function updateDodge(dt) {
  const moveSpeed = 130 * (1 + skills.levels.agility * 0.1);
  let direction = Number(held.right) - Number(held.left);
  let step = moveSpeed * dt;
  if (!direction && pointerX !== null) {
    direction = Math.sign(pointerX - battle.x);
    step = Math.min(step, Math.abs(pointerX - battle.x));
  }
  battle.x = Math.max(12, Math.min(SCENE_WIDTH - 12, battle.x + direction * step));

  battle.spawn -= dt;
  if (battle.spawn <= 0) {
    battle.spawn = 0.52 - run.stage * 0.045;
    // 셋 중 하나는 지금 서 있는 곳을 노립니다.
    const x = Math.random() < 0.33 ? battle.x : 12 + Math.random() * (SCENE_WIDTH - 24);
    battle.items.push({ x, y: 38, speed: 75 + run.stage * 9 + Math.random() * 30 });
  }

  battle.items = battle.items.filter((item) => {
    item.y += item.speed * dt;
    const touching = Math.abs(item.x - battle.x) < 12 && item.y > GROUND - 28 && item.y < GROUND;
    if (touching && battle.hurt <= 0) {
      battle.lives -= 1;
      battle.hurt = 0.8;
      run.morale = Math.max(0, run.morale - SETTINGS.hitMorale);
      renderGame();
      return false;
    }
    return item.y < GROUND + 4;
  });

  if (battle.lives <= 0) endBattle(false);
  else if (battle.timer <= 0) endBattle(true);
}

function updateMash(dt) {
  battle.gauge -= (10 + run.stage * 2.5 + battle.enemy.strength) * dt;
  if (battle.gauge <= 0 || battle.timer <= 0) endBattle(false);
}

function mash() {
  if (battle?.state !== "fight" || battle.enemy.mode !== "mash" || paused) return;
  battle.gauge += SETTINGS.mashPower * (1 + skills.levels.grit * 0.1);
  battle.push = 1;
  if (battle.gauge >= 100) endBattle(true);
}

function finishEncounter(won) {
  const { name, back } = run.encounter;
  battle = null;
  run.encounter = null;
  run.phase = back;
  dayTimer = 0;
  if (won) {
    const bonus = 3 + run.stage * 2;
    for (const stat of STATS) run.stats[stat] += bonus;
    run.funds += 5;
    setMessage(`${josa(name, "을", "를")} 물리쳤습니다! 모든 준비도 +${bonus}, 후원금 5만원`);
  } else {
    for (const stat of STATS) run.stats[stat] *= 0.95;
    run.morale -= SETTINGS.loseMorale;
    setMessage(`${name}에게 당했습니다. 사기와 준비도가 떨어졌습니다.`);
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
    if (event.key === "ArrowLeft") held.left = true;
    if (event.key === "ArrowRight") held.right = true;
    if (event.key === " " && !event.repeat) mash(); // 꾹 누르기는 연타로 치지 않습니다.
    if (event.key.startsWith("Arrow") || event.key === " ") event.preventDefault();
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

document.addEventListener("keyup", (event) => {
  if (event.key === "ArrowLeft") held.left = false;
  if (event.key === "ArrowRight") held.right = false;
});

function releaseAll() {
  held.left = held.right = false;
  pointerX = null;
}
window.addEventListener("blur", releaseAll);
window.addEventListener("pointerup", releaseAll);
window.addEventListener("pointercancel", releaseAll);

document.querySelectorAll("[data-hold]").forEach((button) => {
  button.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    held.left = held.right = false;
    held[button.dataset.hold] = true;
  });
  button.addEventListener("contextmenu", (event) => event.preventDefault());
});
document.getElementById("mash").addEventListener("pointerdown", (event) => {
  event.preventDefault();
  mash();
});

const scene = document.getElementById("scene");
function trackPointer(event) {
  const box = scene.getBoundingClientRect();
  pointerX = ((event.clientX - box.left) / box.width) * SCENE_WIDTH;
}
scene.addEventListener("pointerdown", (event) => {
  if (!battle) return;
  event.preventDefault();
  if (battle.enemy.mode === "mash") mash();
  else trackPointer(event);
});
scene.addEventListener("pointermove", (event) => {
  if (battle && event.buttons) trackPointer(event);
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
  const button = makeButton(activity.name, `${effects.join("+")}, ${activity.days}일, ${cost}`);
  button.addEventListener("click", () => chooseActivity(id));
  activityButtons[id] = button;
  commandBox.append(button);
}
const recruitButton = makeButton("임원 영입", "날짜가 지나지 않음");
recruitButton.className = "wide";
recruitButton.addEventListener("click", openRecruit);
commandBox.append(recruitButton);

function renderGame() {
  if (!run) return;
  const info = stageInfo();
  setText("stage-name", `${run.stage}. ${info.name}`);
  setText("days", run.day);
  setText("funds", run.funds);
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

  const mode = battle?.enemy.mode;
  commandBox.hidden = Boolean(battle);
  document.getElementById("pad-dodge").hidden = mode !== "dodge";
  document.getElementById("pad-mash").hidden = mode !== "mash";
}

function updateGame(dt) {
  if (!run || paused || dialog.open) return;
  popups = popups.filter((popup) => (popup.age += dt * speed) < 1.1);
  if (battle) return updateBattle(dt); // 대결은 배속의 영향을 받지 않습니다.
  if (run.phase !== "work") return;
  dayTimer += dt * speed;
  if (dayTimer >= SETTINGS.daySeconds) {
    dayTimer = 0;
    passDay();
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
function memberX(index) { return SCENE_WIDTH / 2 + (index - (run.members.length - 1) / 2) * 58; }
function addPopup(index, text, color, offset) {
  popups.push({ x: memberX(index) + (offset - 0.5) * 18, text, color, age: -offset * 0.12 });
}

// (x, y)는 두 발 사이의 바닥 위치입니다.
function drawCharacter(x, y, look, options = {}) {
  const skin = "#f1c9a5";
  const step = options.step || 0;
  rect("#2b2f42", x - 5, y - 7, 4, 7 - Math.max(0, step));
  rect("#2b2f42", x + 1, y - 7, 4, 7 - Math.max(0, -step));
  rect(look.shirt, x - 7, y - 18, 14, 12);
  rect(skin, x - 9, y - 17, 2, 8);
  rect(skin, x + 7, y - 17, 2, 8);
  rect(skin, x - 8, y - 32, 16, 14);
  rect(look.hair, x - 9, y - 35, 18, 6);
  rect(look.hair, x - 9, y - 30, 2, 7);
  rect(look.hair, x + 7, y - 30, 2, 7);
  rect("#1c1a20", x - 4, y - 26, 2, 3);
  rect("#1c1a20", x + 2, y - 26, 2, 3);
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

function drawOffice(time) {
  rect("#e9dcc0", 0, 0, SCENE_WIDTH, 112);
  rect("#cdb98f", 0, 108, SCENE_WIDTH, 4);
  rect("#a9794f", 0, 112, SCENE_WIDTH, 68);
  for (let y = 122; y < 180; y += 14) rect("#9c6d45", 0, y, SCENE_WIDTH, 1);

  // 밤의 캠퍼스가 보이는 창문
  rect("#8b6b47", 18, 20, 74, 48);
  rect("#1d2747", 21, 23, 68, 42);
  rect("#141b33", 30, 46, 50, 19);
  for (let i = 0; i < 5; i++) rect(i % 2 ? "#ffc96b" : "#2c365a", 34 + i * 9, 51, 5, 5);
  rect("#8b6b47", 54, 23, 2, 42);

  // 현수막과 게시판
  rect("#f3eee1", 108, 14, 104, 20);
  rect("#c4202e", 108, 14, 104, 2);
  rect("#c4202e", 108, 32, 104, 2);
  label(stageInfo().name, 160, 28, 11, "#1c1a20");
  rect("#8b6b47", 230, 20, 72, 48);
  rect("#c79a63", 233, 23, 66, 42);
  rect("#f3eee1", 238, 27, 18, 14);
  rect("#ffb454", 261, 28, 14, 18);
  rect("#6bbcff", 280, 27, 14, 12);
  rect("#ff8397", 240, 46, 14, 14);
  rect("#f3eee1", 262, 50, 30, 11);

  const working = run.phase === "work" && !paused;
  run.members.forEach((member, index) => {
    const x = memberX(index);
    const bob = working ? Math.round(Math.abs(Math.sin(time * 6 + index * 1.3)) * 2) : 0;
    drawCharacter(x, 142 - bob, LOOKS[member.look], { headband: index === 0 });
    rect("#7a5232", x - 23, 128, 46, 4);
    rect("#5f3e25", x - 21, 132, 42, 20);
    rect("#39415f", x + 6, 121, 13, 7);
    rect("#8fa0cc", x + 11, 123, 3, 2);
    // 좁은 화면에서도 읽히도록 이름을 두 줄로 나눠 크게 씁니다.
    const words = member.name.split(" ");
    const last = words.length > 1 ? words.pop() : "";
    label(words.join(" "), x, 163, 10, "#f3eee1", "#4a2f1b");
    label(`${last} Lv.${member.level}`.trim(), x, 175, 10, "#f3eee1", "#4a2f1b");
  });

  if (run.activity) {
    const activity = ACTIVITIES[run.activity.id];
    const done = (activity.days - run.activity.left + dayTimer / SETTINGS.daySeconds) / activity.days;
    label(activity.name, 160, 50, 11, "#1c1a20");
    rect("#1c1a20", 110, 55, 100, 7);
    rect("#c4202e", 111, 56, 98 * Math.min(1, done), 5);
  }
  for (const popup of popups) {
    if (popup.age < 0) continue;
    pen.globalAlpha = Math.min(1, (1.1 - popup.age) * 3);
    label(popup.text, popup.x, 100 - popup.age * 22, 10, popup.color, "#1c1a20");
    pen.globalAlpha = 1;
  }
}

function drawEnemy(x, y, enemy, time) {
  for (let i = 0; i < enemy.count; i++) {
    const offset = (i - (enemy.count - 1) / 2) * 20;
    drawCharacter(x + offset, y + (i % 2) * 4, { hair: "#1c1a20", shirt: enemy.color }, {
      angry: true, step: Math.sin(time * 12 + i) * 2,
    });
  }
}

function drawBattle(time) {
  const { enemy, state } = battle;
  const president = LOOKS[0];
  rect("#1d2747", 0, 0, SCENE_WIDTH, 110);
  rect("#141b33", 40, 58, 240, 52);
  for (let i = 0; i < 14; i++) rect(i % 4 === 1 ? "#a9824a" : "#262d47", 50 + i * 16, 70, 8, 9);
  rect("#4a5168", 0, 110, SCENE_WIDTH, 70);
  rect("#5b637d", 0, GROUND + 2, SCENE_WIDTH, 2);

  if (enemy.mode === "dodge") {
    drawEnemy(160 + Math.sin(time * 1.5) * 60, 58, enemy, time);
    for (const item of battle.items) {
      if (enemy.item === "paper") {
        rect("#e6e1d3", item.x - 7, item.y - 5, 14, 10);
        rect("#3a3a42", item.x - 5, item.y - 3, 10, 2);
        rect("#9a968c", item.x - 5, item.y + 1, 7, 1);
      } else {
        rect("#f3eee1", item.x - 5, item.y - 7, 10, 14);
        rect("#c4202e", item.x - 3, item.y - 5, 6, 2);
        rect("#9a968c", item.x - 3, item.y - 1, 6, 1);
        rect("#9a968c", item.x - 3, item.y + 2, 6, 1);
      }
    }
    const moving = held.left || held.right || pointerX !== null;
    if (battle.hurt <= 0 || Math.floor(time * 12) % 2) {
      drawCharacter(battle.x, GROUND, president, {
        headband: true, step: moving ? Math.sin(time * 18) * 3 : 0,
      });
    }
    if (state === "fight") {
      label(`남은 시간 ${Math.ceil(battle.timer)}초`, 44, 14, 10, "#f3eee1");
      label(`남은 기회 ${battle.lives}`, 284, 14, 10, "#ff8397");
    }
  } else {
    const front = 60 + battle.gauge * 2; // 게이지에 따라 맞붙은 위치가 움직입니다.
    drawCharacter(front - 14 + battle.push * 3, GROUND, president, { headband: true, step: battle.push * 3 });
    drawEnemy(front + 14 + (enemy.count - 1) * 10 + battle.push * 4, GROUND, enemy, time);
    rect("#0d1122", 58, 22, 204, 14);
    rect("#6f3bb0", 60, 24, 200, 10);
    rect("#c4202e", 60, 24, Math.max(0, Math.min(200, battle.gauge * 2)), 10);
    if (state === "fight") label(`연타! 남은 시간 ${Math.ceil(battle.timer)}초`, 160, 15, 10, "#f3eee1");
  }

  if (state === "ready") {
    label(`${battle.name} 등장!`, 160, 92, 24, "#f3eee1", "#c4202e");
    label(enemy.mode === "dodge" ? "좌우로 움직여 피하세요" : "연타해서 밀어내세요", 160, 112, 12, "#ffc96b", "#1c1a20");
  } else if (state === "done") {
    label(battle.won ? "물리쳤다!" : "당했다...", 160, 98, 28, battle.won ? "#ffc96b" : "#b9bfd2", "#1c1a20");
  }
}

function drawGame(time) {
  if (!run) return;
  if (battle) drawBattle(time);
  else drawOffice(time);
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
