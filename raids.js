// 방해단체가 찾아와 머무는 동안 모집을 방해하는 이벤트를 관리합니다.
// 나타나는 빈도, 머무는 시간, 방해하는 정도는 game.js의 SETTINGS에 있습니다.
// 방해꾼 대결과 달리 시계가 멈추지 않으며, 대결과 동시에 일어나지 않습니다.
// 머무는 동안에는 시간이 지나도 사람이 모이지 않고, 나타나는 표적을 맞히면 더 빨리 떠납니다.

// 특정 단체를 떠올리게 하지 않도록 이름 뒤에 번호만 붙이고, 옷도 무늬 없이 그립니다.
const RAID_NAME = "방해단체";
const RAID_LOOKS = [
  { hair: "#2f2a33", shirt: "#6d6478" },
  { hair: "#1c1a20", shirt: "#7a7086" },
  { hair: "#3a3038", shirt: "#6d6478" },
];

let raidShow = 0; // 그림에서 다가온 정도. 0이면 화면 밖, 1이면 군중 앞
let raidShake = 0; // 맞혔을 때 움찔하는 정도
let raidTarget = null; // 지금 나타난 표적 { x, y, key, age }
let lastTarget = null; // 다음 표적이 같은 곳에 나타나지 않게 기억합니다.
let raidWait = 0; // 다음 표적이 나타날 때까지 남은 시간 (초)

// 표적마다 정해지는 방향키와, 화살표를 그릴 때 돌리는 각도
const TARGET_KEYS = { ArrowUp: 0, ArrowRight: 0.5, ArrowDown: 1, ArrowLeft: 1.5 };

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
  setMessage(`${josa(run.raid.name, "이", "가")} 모집을 방해합니다! 표적이나 같은 방향키를 누르세요.`);
}

// 방해단체가 있을 때 준비도가 쌓이는 속도의 배율
function raidGainRate() { return run.raid ? SETTINGS.raidGainRate : 1; }

function passRaid(minutes) {
  run.raid.left -= minutes;
  if (run.raid.left <= 0) endRaid(false);
}

// 표적을 맞혔을 때 줄어드는 머무는 시간. 설득력 스킬이 높을수록 많이 줄어듭니다.
function raidHitMinutes() {
  return SETTINGS.raidMinutesPerHit * (1 + skillValue("persuade") / 100);
}

// 0시에 가까울수록 표적이 빨리 사라집니다.
function targetSeconds() {
  return shrinkByTime(SETTINGS.targetSecondsStart, SETTINGS.targetSecondsEnd);
}

function showTarget() {
  const last = lastTarget;
  do {
    raidTarget = {
      x: randomInt(28, SCENE_WIDTH - 28),
      y: randomInt(55, 145),
      key: pick(Object.keys(TARGET_KEYS)),
      age: 0,
    };
  } while (last && Math.hypot(raidTarget.x - last.x, raidTarget.y - last.y) < 70);
}

function hideTarget() {
  lastTarget = raidTarget;
  raidTarget = null;
  raidWait = SETTINGS.targetGap;
}

// (x, y)는 누른 곳의 그림 좌표입니다. 손가락으로 누르기 쉽게 표적보다 조금 넓게 인정합니다.
function tapRaid(x, y) {
  if (!raidTarget) return;
  strikeRaid(Math.hypot(x - raidTarget.x, y - raidTarget.y) <= SETTINGS.targetRadius + 4);
}

// 맞히면 머무는 시간이 줄고, 빗나가면 조금 늘어납니다. 어느 쪽이든 표적은 사라집니다.
function strikeRaid(hit) {
  if (!run.raid || !raidTarget || paused || dialog.open) return;
  const { x, y } = raidTarget;
  popups.push({ x, y, ...TIMING_RESULTS[hit ? "hit" : "miss"], size: 13, age: 0.4 });
  hideTarget();
  if (!hit) {
    run.raid.left = Math.min(SETTINGS.raidMinutes, run.raid.left + SETTINGS.raidMinutesPerMiss);
    return;
  }
  raidShake = 1;
  run.raid.left -= raidHitMinutes();
  if (run.raid.left > 0) return;
  endRaid(true);
  saveRun();
  renderGame();
}

function endRaid(chased) {
  const { name } = run.raid;
  run.raid = null;
  raidTarget = null;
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
  raidTarget = null;
}

function updateRaidView(dt) {
  raidShow = Math.max(0, Math.min(1, raidShow + (run.raid ? dt : -dt)));
  raidShake = Math.max(0, raidShake - dt * 3);
  if (!run.raid || raidShow < 1) {
    raidTarget = null;
    return;
  }
  // 표적은 배속의 영향을 받지 않습니다.
  if (!raidTarget) {
    raidWait -= dt;
    if (raidWait <= 0) showTarget();
    return;
  }
  raidTarget.age += dt;
  if (raidTarget.age >= targetSeconds()) hideTarget();
}

// 오른쪽에서 걸어 들어와 군중 앞 가운데에 섭니다.
// 임원 이름을 가리지 않도록 세로 142 아래에 그립니다.
function drawRaid(time) {
  if (raidShow <= 0) return;
  const walking = raidShow < 1;
  const shake = Math.sin(time * 40) * raidShake * 3;
  // 화면 밖에서 들어오는 거리는 멀리서 볼 때도 같게 합니다.
  const center = 160 + ((1 - raidShow) * 205 + shake) / zoom;
  drawZoomed(160, SCENE_HEIGHT, () => RAID_LOOKS.forEach((look, i) => {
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
  }));
  if (raidTarget) drawTarget();
}

// 바깥의 노란 테두리가 줄어들어 다 없어지면 표적이 사라집니다.
function drawTarget() {
  const { x, y, key, age } = raidTarget;
  const radius = SETTINGS.targetRadius;
  const circle = (color, size) => {
    pen.fillStyle = color;
    pen.beginPath();
    pen.arc(x, y, size, 0, Math.PI * 2);
    pen.fill();
  };
  circle("#1c1a20", radius);
  pen.fillStyle = "#ffe14d";
  pen.beginPath();
  pen.moveTo(x, y);
  pen.arc(x, y, radius - 1, -Math.PI / 2, Math.PI * (1.5 - 2 * Math.min(1, age / targetSeconds())));
  pen.fill();
  circle("#c4202e", radius - 4);
  circle("#f3eee1", radius - 8);
  // 키보드로 누를 방향
  pen.save();
  pen.translate(x, y);
  pen.rotate(TARGET_KEYS[key] * Math.PI);
  pen.fillStyle = "#1c1a20";
  pen.beginPath();
  pen.moveTo(0, -8);
  pen.lineTo(7, 1);
  pen.lineTo(-7, 1);
  pen.fill();
  pen.fillRect(-2.5, 0, 5, 7);
  pen.restore();
}

// 모집 게이지 자리에 방해단체가 얼마나 더 머물지 보여 줍니다.
function drawRaidGauge() {
  label(`${run.raid.name} 쫓아내기!`, 272, 17, 9, "#ff8397", "#1c1a20");
  rect("#0d1122", 232, 22, 80, 7);
  rect("#b06bff", 233, 23, 78 * Math.max(0, Math.min(1, run.raid.left / SETTINGS.raidMinutes)), 5);
}
