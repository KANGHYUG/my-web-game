// 방해단체가 찾아와 머무는 동안 모집을 방해하는 이벤트를 관리합니다.
// 나타나는 빈도, 머무는 시간, 방해하는 정도는 game.js의 SETTINGS에 있습니다.
// 방해꾼 대결과 달리 시계가 멈추지 않으며, 대결과 동시에 일어나지 않습니다.
// 머무는 동안에는 시간이 지나도 사람이 모이지 않고, 타이밍을 맞히면 더 빨리 떠납니다.

// 특정 단체를 떠올리게 하지 않도록 이름 뒤에 번호만 붙이고, 옷도 무늬 없이 그립니다.
const RAID_NAME = "방해단체";
const RAID_LOOKS = [
  { hair: "#2f2a33", shirt: "#6d6478" },
  { hair: "#1c1a20", shirt: "#7a7086" },
  { hair: "#3a3038", shirt: "#6d6478" },
];

let raidShow = 0; // 그림에서 다가온 정도. 0이면 화면 밖, 1이면 군중 앞
let raidShake = 0; // 맞혔을 때 움찔하는 정도
let raidTiming = null; // 군중 앞에 다 온 뒤에 움직이는 타이밍 막대

// ===== 진행 =====
function shouldRaid() {
  const waited = run.sinceRaid || 0;
  if (waited < SETTINGS.raidMinGap) return false;
  if (run.sinceEncounter < SETTINGS.raidAfterEncounter) return false;
  return waited >= SETTINGS.raidMaxGap || Math.random() < SETTINGS.raidChance;
}

function startRaid() {
  run.met.raid = (run.met.raid || 0) + 1;
  run.raid = { name: RAID_NAME + run.met.raid, left: SETTINGS.raidMinutes };
  popups.push({ x: 160, y: 160, text: `${run.raid.name} 등장!`, color: "#ff8397", size: 16, age: -0.8 });
  setMessage(`${josa(run.raid.name, "이", "가")} 모집을 방해해 사람이 모이지 않습니다! 흰 막대가 초록 칸에 올 때 누르세요.`);
}

// 방해단체가 있을 때 준비도가 쌓이는 속도의 배율
function raidGainRate() { return run.raid ? SETTINGS.raidGainRate : 1; }

function passRaid(minutes) {
  run.raid.left -= minutes;
  if (run.raid.left <= 0) endRaid(false);
}

// 타이밍을 맞혔을 때 줄어드는 머무는 시간. 설득력 스킬이 높을수록 많이 줄어듭니다.
function raidHitMinutes(result) {
  return SETTINGS.raidMinutesPerHit * timingPower(result) * (1 + skillValue("persuade") / 100);
}

// 타이밍을 맞히면 머무는 시간이 줄고, 빗나가면 조금 늘어납니다.
function strikeRaid() {
  if (!run?.raid || !raidTiming || paused || dialog.open) return;
  const result = pressTiming(raidTiming);
  if (!result) return;
  if (result === "miss") {
    run.raid.left = Math.min(SETTINGS.raidMinutes, run.raid.left + SETTINGS.raidMinutesPerMiss);
    return;
  }
  raidShake = 1;
  run.raid.left -= raidHitMinutes(result);
  if (run.raid.left > 0) return;
  endRaid(true);
  saveRun();
  renderGame();
}

function endRaid(chased) {
  const { name } = run.raid;
  run.raid = null;
  raidTiming = null;
  run.sinceRaid = 0;
  run.sinceEncounter = 0; // 떠나자마자 방해꾼이 나타나지 않게 합니다.
  popups.push({ x: 160, y: 138, text: chased ? "쫓아냈다!" : "떠났다", color: "#ffc96b", size: 18, age: -0.4 });
  setMessage(chased
    ? `${josa(name, "을", "를")} 쫓아냈습니다! 다시 사람을 모읍시다.`
    : `${josa(name, "이", "가")} 떠났습니다. 다시 사람을 모읍시다.`);
}

// ===== 그림 =====
function resetRaidView() {
  raidShow = 0;
  raidShake = 0;
  raidTiming = null;
}

function updateRaidView(dt) {
  raidShow = Math.max(0, Math.min(1, raidShow + (run.raid ? dt : -dt)));
  raidShake = Math.max(0, raidShake - dt * 3);
  if (!run.raid || raidShow < 1) {
    raidTiming = null;
    return;
  }
  raidTiming ??= createTiming();
  updateTiming(raidTiming, dt); // 배속의 영향을 받지 않습니다.
}

// 오른쪽에서 걸어 들어와 군중 앞 가운데에 섭니다.
// 임원 이름을 가리지 않도록 세로 142 아래에 그립니다.
function drawRaid(time) {
  if (raidShow <= 0) return;
  const walking = raidShow < 1;
  const shake = Math.sin(time * 40) * raidShake * 3;
  const center = 160 + (1 - raidShow) * 205 + shake;
  RAID_LOOKS.forEach((look, i) => {
    const x = center + (i - 1) * 27;
    const y = 180 - Math.round(Math.abs(Math.sin(time * 7 + i)) * 2);
    drawCharacter(x, y, look, {
      angry: true, step: walking ? Math.sin(time * 12 + i) * 2 : 0,
    });
    // 확성기로 연설을 방해합니다.
    rect("#c9ced9", x + 7, y - 19, 4, 4);
    rect("#e8b04a", x + 11, y - 21, 4, 8);
    if (walking) return;
    const wave = (time * 2 + i / 3) % 1;
    pen.globalAlpha = 1 - wave;
    rect("#ff8397", x + 16 + wave * 4, y - 20 - wave * 2, 2, 6 + wave * 4);
    pen.globalAlpha = 1;
  });
  if (raidTiming) drawTiming(raidTiming, 60, 165, 200, 11, 92, 159);
}

// 모집 게이지 자리에 방해단체가 얼마나 더 머물지 보여 줍니다.
function drawRaidGauge() {
  label(`${run.raid.name} 쫓아내기!`, 272, 17, 9, "#ff8397", "#1c1a20");
  rect("#0d1122", 232, 22, 80, 7);
  rect("#b06bff", 233, 23, 78 * Math.max(0, Math.min(1, run.raid.left / SETTINGS.raidMinutes)), 5);
}
