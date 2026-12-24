// 방해꾼 대결과 방해단체 쫓아내기에 함께 쓰는 타이밍 막대를 관리합니다.
// 흰 막대가 좌우로 움직이고, 초록 칸에 왔을 때 누르면 성공, 가운데 노란 칸이면 완벽입니다.
// 속도와 칸의 크기는 game.js의 SETTINGS에 있습니다. 위치와 폭은 모두 전체 길이를 1로 본 값입니다.

const TIMING_RESULTS = {
  perfect: { text: "완벽!", color: "#ffe14d" },
  hit: { text: "좋아!", color: "#a6e07a" },
  miss: { text: "빗나감", color: "#ff8397" },
};

function createTiming() {
  const timing = {
    position: 0,
    direction: 1,
    zone: 0,       // 초록 칸의 가운데
    lock: 0,       // 빗나간 뒤 다시 누를 수 있을 때까지 남은 시간 (초)
    result: null,  // 방금 누른 결과
    resultAge: 0,
  };
  moveZone(timing);
  return timing;
}

// 뒤 단계 총회일수록 막대가 빨라집니다.
function timingSpeed() {
  return 1 / (SETTINGS.timingSeconds - (run.stage - 1) * SETTINGS.timingPerStage);
}

// 0시에 가까울수록 칸이 작아지고, 다음 총회가 시작되면 원래 크기로 돌아갑니다.
function shrinkByTime(start, end) {
  return start + (end - start) * Math.min(1, run.minute / totalMinutes());
}
function zoneWidth() { return shrinkByTime(SETTINGS.timingZoneStart, SETTINGS.timingZoneEnd); }
function perfectWidth() { return shrinkByTime(SETTINGS.timingPerfectStart, SETTINGS.timingPerfectEnd); }

// 연달아 누르는 것만으로 맞지 않도록, 초록 칸을 막대에서 떨어진 곳으로 옮깁니다.
function moveZone(timing) {
  const edge = zoneWidth() / 2 + 0.04;
  do {
    timing.zone = edge + Math.random() * (1 - edge * 2);
  } while (Math.abs(timing.zone - timing.position) < 0.3);
}

function updateTiming(timing, dt) {
  timing.lock = Math.max(0, timing.lock - dt);
  timing.resultAge += dt;
  timing.position += timing.direction * timingSpeed() * dt;
  if (timing.position >= 1) {
    timing.position = 2 - timing.position;
    timing.direction = -1;
  } else if (timing.position <= 0) {
    timing.position = -timing.position;
    timing.direction = 1;
  }
}

// 누른 결과(perfect, hit, miss)를 돌려줍니다. 빗나간 직후라 누를 수 없으면 null입니다.
function pressTiming(timing) {
  if (timing.lock > 0) return null;
  const distance = Math.abs(timing.position - timing.zone);
  let result = "miss";
  if (distance <= perfectWidth() / 2) result = "perfect";
  else if (distance <= zoneWidth() / 2) result = "hit";
  timing.result = result;
  timing.resultAge = 0;
  if (result === "miss") timing.lock = SETTINGS.timingLock;
  else moveZone(timing);
  return result;
}

// 맞혔을 때의 효과 배율. 완벽하면 더 큽니다.
function timingPower(result) { return result === "perfect" ? SETTINGS.timingPerfectBonus : 1; }

// (x, y)는 막대 상자의 왼쪽 위, (textX, textY)는 누른 결과를 띄울 곳입니다.
function drawTiming(timing, x, y, w, h, textX, textY) {
  rect("#f3eee1", x - 2, y - 2, w + 4, h + 4);
  rect("#0d1122", x, y, w, h);
  const zone = (size, color) => rect(color, x + (timing.zone - size / 2) * w, y, size * w, h);
  zone(zoneWidth(), "#3f9a4c");
  zone(perfectWidth(), "#ffe14d");
  const markerX = x + timing.position * w;
  rect("#0d1122", markerX - 3, y - 4, 6, h + 8);
  rect(timing.lock > 0 ? "#8087a0" : "#ffffff", markerX - 2, y - 3, 4, h + 6);
  if (!timing.result || timing.resultAge > 0.6) return;
  const { text, color } = TIMING_RESULTS[timing.result];
  label(text, textX, textY - timing.resultAge * 6, 13, color, "#1c1a20");
}
