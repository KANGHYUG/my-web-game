// ===== 여기 숫자를 바꾸면 난이도가 달라집니다 =====
const SETTINGS = {
  lives: 3,            // 시작 목숨
  basketWidth: 90,     // 바구니 너비
  basketSpeed: 420,    // 키보드 이동 속도 (픽셀/초)
  starSpeed: 160,      // 별이 떨어지는 처음 속도
  speedUp: 6,          // 1점마다 빨라지는 정도
  spawnInterval: 0.9,  // 별이 나오는 간격 (초)
};

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const livesEl = document.getElementById("lives");
const bestEl = document.getElementById("best");
const startButton = document.getElementById("start");

const BASKET_HEIGHT = 18;
const BASKET_Y = canvas.height - 40;
const STAR_RADIUS = 13;

const keys = { ArrowLeft: false, ArrowRight: false };
let basketX = canvas.width / 2; // 바구니의 가운데 위치
let stars = [];
let score = 0;
let lives = SETTINGS.lives;
let best = loadBest();
let running = false;
let spawnTimer = 0;
let lastTime = 0;

function loadBest() {
  try {
    return Number(localStorage.getItem("bestScore")) || 0;
  } catch {
    return 0;
  }
}

function saveBest() {
  try {
    localStorage.setItem("bestScore", String(best));
  } catch {
    // 저장이 막힌 브라우저에서도 게임은 계속됩니다.
  }
}

function moveBasket(x) {
  const half = SETTINGS.basketWidth / 2;
  basketX = Math.max(half, Math.min(canvas.width - half, x));
}

function startGame() {
  stars = [];
  score = 0;
  lives = SETTINGS.lives;
  spawnTimer = 0;
  moveBasket(canvas.width / 2);
  running = true;
  startButton.disabled = true;
  showStatus();
  lastTime = performance.now();
  requestAnimationFrame(loop);
}

function endGame() {
  running = false;
  if (score > best) {
    best = score;
    saveBest();
  }
  startButton.disabled = false;
  startButton.textContent = "다시 하기";
  showStatus();
}

function showStatus() {
  scoreEl.textContent = score;
  livesEl.textContent = lives;
  bestEl.textContent = best;
}

function update(dt) {
  if (keys.ArrowLeft) moveBasket(basketX - SETTINGS.basketSpeed * dt);
  if (keys.ArrowRight) moveBasket(basketX + SETTINGS.basketSpeed * dt);

  spawnTimer -= dt;
  if (spawnTimer <= 0) {
    const range = canvas.width - STAR_RADIUS * 2;
    stars.push({ x: STAR_RADIUS + Math.random() * range, y: -STAR_RADIUS });
    spawnTimer = SETTINGS.spawnInterval;
  }

  const speed = SETTINGS.starSpeed + score * SETTINGS.speedUp;
  const reach = SETTINGS.basketWidth / 2 + STAR_RADIUS;

  stars = stars.filter((star) => {
    star.y += speed * dt;
    const atBasket =
      star.y + STAR_RADIUS >= BASKET_Y && star.y <= BASKET_Y + BASKET_HEIGHT;

    if (atBasket && Math.abs(star.x - basketX) <= reach) {
      score += 1;
      return false;
    }
    if (star.y > canvas.height + STAR_RADIUS) {
      lives = Math.max(0, lives - 1);
      return false;
    }
    return true;
  });

  showStatus();
  if (lives === 0) endGame();
}

function drawStar(x, y) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? STAR_RADIUS : STAR_RADIUS / 2;
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    ctx.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
  }
  ctx.closePath();
  ctx.fill();
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#ffd166";
  stars.forEach((star) => drawStar(star.x, star.y));

  ctx.fillStyle = "#ef8354";
  ctx.fillRect(
    basketX - SETTINGS.basketWidth / 2,
    BASKET_Y,
    SETTINGS.basketWidth,
    BASKET_HEIGHT
  );

  if (!running && lives === 0) {
    ctx.fillStyle = "#f2f5f3";
    ctx.textAlign = "center";
    ctx.font = "bold 34px sans-serif";
    ctx.fillText("게임 끝!", canvas.width / 2, canvas.height / 2 - 10);
    ctx.font = "22px sans-serif";
    ctx.fillText(`점수: ${score}`, canvas.width / 2, canvas.height / 2 + 28);
  }
}

function loop(now) {
  if (!running) return;
  // 다른 탭에 다녀와도 별이 순간이동하지 않도록 시간을 제한합니다.
  const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
  lastTime = now;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

window.addEventListener("keydown", (event) => {
  if (event.key in keys) {
    keys[event.key] = true;
    event.preventDefault();
  }
});
window.addEventListener("keyup", (event) => {
  if (event.key in keys) keys[event.key] = false;
});
window.addEventListener("blur", () => {
  keys.ArrowLeft = false;
  keys.ArrowRight = false;
});
canvas.addEventListener("pointermove", (event) => {
  if (!running) return;
  const box = canvas.getBoundingClientRect();
  moveBasket(((event.clientX - box.left) / box.width) * canvas.width);
});
startButton.addEventListener("click", startGame);

showStatus();
draw();
