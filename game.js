// ===== 여기 숫자를 바꾸면 난이도와 화면 분위기가 달라집니다 =====
const SETTINGS = {
  startStage: 1,      // 새 게임을 시작하는 스테이지
  crowdSpacing: 34,   // 배경 군중 사이 간격 (작을수록 빽빽함)
  candleRatio: 0.55,  // 촛불을 든 사람의 비율 (0~1)
};

// ===== 저장 =====
const SAVE_KEY = "studentAssembly.save";
const SAVE_VERSION = 1;
let currentSave = readSave();

function readSave() {
  try {
    const save = JSON.parse(localStorage.getItem(SAVE_KEY));
    return save && save.version === SAVE_VERSION ? save : null;
  } catch {
    return null; // 저장이 막혔거나 내용이 깨졌으면 저장이 없는 것으로 봅니다.
  }
}

function writeSave(save) {
  currentSave = save;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // 저장이 막힌 브라우저에서는 탭을 닫을 때까지만 유지됩니다.
  }
}

// ===== 화면 전환 =====
const screens = {
  title: document.getElementById("screen-title"),
  game: document.getElementById("screen-game"),
  skills: document.getElementById("screen-skills"),
  quit: document.getElementById("screen-quit"),
};
const confirmDialog = document.getElementById("confirm-new");
const continueButton = document.querySelector('[data-action="continue"]');
let currentScreen = "title";

function showScreen(name) {
  currentScreen = name;
  for (const [key, element] of Object.entries(screens)) {
    element.hidden = key !== name;
  }
  if (name === "title") continueButton.disabled = !currentSave;

  // 키보드로 바로 조작할 수 있게 버튼 하나를 골라 둡니다.
  const first = name === "title" && currentSave
    ? continueButton
    : screens[name].querySelector("button:not(:disabled)");
  first.focus();
}

function startNewGame() {
  // 기존 저장을 새 게임으로 덮어씁니다.
  writeSave({ version: SAVE_VERSION, stage: SETTINGS.startStage });
  openGame();
}

function openGame() {
  document.getElementById("stage").textContent = currentSave.stage;
  showScreen("game");
}

const actions = {
  new() {
    if (currentSave) confirmDialog.showModal();
    else startNewGame();
  },
  "confirm-new"() {
    confirmDialog.close();
    startNewGame();
  },
  "cancel-new"() { confirmDialog.close(); },
  continue() { if (currentSave) openGame(); },
  skills() { showScreen("skills"); },
  quit() {
    // 직접 연 탭은 브라우저가 닫기를 막으므로 종료 화면도 함께 보여 줍니다.
    showScreen("quit");
    window.close();
  },
  title() { showScreen("title"); },
};

document.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (button) actions[button.dataset.action]();
});

// ===== 키보드: 방향키로 고르고 Enter로 실행, Esc로 뒤로 =====
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !confirmDialog.open && currentScreen !== "title") {
    showScreen("title");
    return;
  }

  const step = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[event.key];
  if (!step) return;
  event.preventDefault();
  const area = confirmDialog.open ? confirmDialog : screens[currentScreen];
  const buttons = [...area.querySelectorAll("button:not(:disabled)")];
  const index = buttons.indexOf(document.activeElement);
  const next = index < 0 ? 0 : (index + step + buttons.length) % buttons.length;
  buttons[next].focus();
});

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

function animateBackdrop(now) {
  // 시작 화면이 아닐 때와 '동작 줄이기' 설정에서는 배경을 멈춥니다.
  if (currentScreen === "title" && !reducedMotion.matches) drawBackdrop(now / 1000);
  requestAnimationFrame(animateBackdrop);
}

window.addEventListener("resize", resizeBackdrop);
resizeBackdrop();
showScreen("title");
requestAnimationFrame(animateBackdrop);
