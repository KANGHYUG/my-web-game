// 대자보 붙이기, SNS 생중계 같은 활동의 종류와 진행을 관리합니다.
// index.html에서 game.js보다 먼저 불러옵니다.

// ===== 여기에 한 줄을 더하면 새 활동 버튼이 생깁니다 =====
// name: 버튼 이름, minutes: 걸리는 시간 (게임 속 분), cost: 비용 (만원)
// funds: true면 자금을 모으고, rest: true면 사기를 회복합니다.
// promo, logic, unity: 활동이 홍보, 논리, 결속을 올리는 정도
const ACTIVITIES = {
  poster: { name: "대자보 붙이기", minutes: 8, cost: 4, promo: 1.1, logic: 0.7, unity: 0.1 },
  sns: { name: "SNS 생중계", minutes: 6, cost: 6, promo: 2.2, logic: 0.1, unity: 0.3 },
  debate: { name: "자유 발언대", minutes: 8, cost: 6, promo: 0.2, logic: 2.0, unity: 0.2 },
  chat: { name: "단체방에 카톡하기", minutes: 8, cost: 3, promo: 0.3, logic: 0.2, unity: 1.5 },
  fund: { name: "모금함 돌리기", minutes: 8, cost: 0, promo: 0, logic: 0, unity: 0.3, funds: true },
  cheer: { name: "응원 공연", minutes: 5, cost: 0, promo: 0, logic: 0, unity: 0, rest: true },
};
// 활동을 고르지 않은 동안에도 학생회장의 연설만으로 조금씩 모입니다.
const SPEECH_ONLY = { promo: 0.3, logic: 0.3, unity: 0.3 };

// ===== 활동 버튼 =====
const activityButtons = {};
function createActivityButtons() {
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
}

// ===== 시작과 완료 =====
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
