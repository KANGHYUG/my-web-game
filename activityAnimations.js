// 활동마다 다른 애니메이션을 관리합니다. index.html에서 game.js보다 먼저 불러옵니다.
// 이름(poster, sns...)은 activities.js의 ACTIVITIES와 같아야 합니다.
// 애니메이션이 없는 활동을 추가해도 게임은 그대로 동작합니다.
//
// 필요한 것만 만들면 됩니다.
// back(time, progress): 임원들 뒤쪽에 그리는 모습
// scene(time, progress): 임원들 앞쪽에 그리는 모습.
//   임원 이름을 가리지 않도록 가로 0~59 또는 261~320 안에 그립니다.
// podium(time, progress): 학생회장 대신 단상 위에 그리는 모습. podiumLabel은 단상에 적는 글자
// prop(x, y, time): 임원이 손에 드는 소품. (x, y)는 임원의 두 발 사이 위치
// 사람이 많이 모이면 그림이 멀어집니다. 사람은 drawZoomed로 감싸 함께 작아지게 하고,
// 글자가 있는 것(대자보, 화면, 대화창)은 읽을 수 있게 그대로 둡니다.
// time은 초, progress는 활동이 진행된 정도(0~1)입니다.

// 대자보와 자유 발언대의 문구는 스테이지마다 다르므로 game.js의 STAGES에 있습니다.
const OPEN_MIC_SPEAKERS = 4; // 발언자 4명 = 활동하는 동안 3번 바뀜
const CHAT_MESSAGES = ["총회 와줘!", "지금 갈게!", "학우 집결!", "나도 갈래!", "광장이야!", "친구도 감!"];

const HELPER_GROUND = 140;
const HELPER_SKIN = "#f1c9a5";
const HELPERS = [
  { hair: "#3a2820", shirt: "#2f9e8f" },
  { hair: "#1f1b26", shirt: "#e08a3c" },
  { hair: "#5a3825", shirt: "#5a7fd0" },
  { hair: "#2a2430", shirt: "#d9d3c4" },
];

// 0에서 1까지 seconds초마다 되풀이되는 값
function loopPhase(time, seconds, offset = 0) {
  return (time / seconds + offset) % 1;
}

function drawArm(fromX, fromY, toX, toY, color = HELPER_SKIN) {
  pen.strokeStyle = color;
  pen.lineWidth = 3;
  pen.lineCap = "butt";
  pen.beginPath();
  pen.moveTo(fromX, fromY);
  pen.lineTo(toX, toY);
  pen.stroke();
}

function drawHeart(x, y) {
  rect("#ff5c74", x - 3, y - 2, 2, 3);
  rect("#ff5c74", x + 1, y - 2, 2, 3);
  rect("#ff5c74", x - 2, y - 1, 4, 3);
  rect("#ff5c74", x - 1, y + 2, 2, 1);
}

function drawNote(x, y, color) {
  rect(color, x, y - 7, 1.5, 8);
  rect(color, x, y - 7, 5, 2);
  rect(color, x - 3, y - 1, 4, 3);
}

// 휴대폰을 든 사람과 그 왼쪽의 대화창. 자기가 쓴 글은 노란색으로 오른쪽에 붙습니다.
function drawChatter(x, look, time) {
  const beat = time / 1.3;
  const newest = Math.floor(beat) + 4; // 처음부터 글 네 개가 보이게 합니다.
  const isMine = (number) => number % 2 === 0;
  const tap = isMine(newest) ? Math.abs(Math.sin(time * 12)) * 1.5 : 0;
  drawZoomed(x, PODIUM.top, () => {
    drawCharacter(x, 104, look, { hideArms: true, mouth: isMine(newest) ? 2 : 0 });
    rect("#0d1122", x - 3, 83, 7, 11);
    rect("#ffe14d", x - 2, 84, 5, 8);
    rect(HELPER_SKIN, x - 8, 88, 6, 3);
    rect(HELPER_SKIN, x + 3, 89 + tap, 5, 3);
  });

  const left = x - 71;
  rect("#0d1122", left, 34, 60, 40);
  rect("#0d1122", left + 60, 66, 4, 4);
  pen.save();
  pen.beginPath();
  pen.rect(left + 2, 36, 56, 36);
  pen.clip();
  rect("#a9c1d6", left + 2, 36, 56, 36);
  const slide = Math.max(0, 1 - (beat % 1) * 5) * 12; // 새 글이 아래에서 밀고 올라옵니다.
  for (let i = 0; i < 4; i++) {
    const number = newest - i;
    const boxX = isMine(number) ? left + 13 : left + 3;
    const y = 61 - i * 12 + slide;
    rect(isMine(number) ? "#ffe14d" : "#ffffff", boxX, y, 44, 10);
    label(CHAT_MESSAGES[number % CHAT_MESSAGES.length], boxX + 22, y + 8, 8.5, "#1c1a20");
  }
  pen.restore();
}

const ACTIVITY_ANIMATIONS = {
  // 왼쪽 임원들 뒤에서 발판에 올라 대자보에 한 글자씩 적습니다.
  poster: {
    back(time, progress) {
      const letters = [...stageInfo().poster];
      const gap = Math.min(12, 60 / letters.length); // 글자가 많으면 대자보에 들어가도록 줄입니다.
      const letterX = (k) => 7 + gap * (k + 0.5);
      // 마지막 글자까지 적은 뒤 잠시 완성된 모습을 보여 줍니다.
      const step = progress * (letters.length + 1);
      const written = Math.min(letters.length, Math.floor(step));
      const writing = written < letters.length;

      rect("#6b472c", 8, 66, 3, 38);
      rect("#6b472c", 63, 66, 3, 38);
      rect("#6b472c", 3, 36, 68, 32);
      rect("#f3eee1", 5, 38, 64, 28);
      letters.slice(0, written).forEach((letter, k) => label(letter, letterX(k), 57, gap * 1.08, "#c4202e"));
      // 사람이 작아져도 손이 글자에 닿도록 그만큼 발판을 높입니다.
      const handLine = 56;
      const boardY = handLine + 23 * zoom;
      rect("#8a5a33", 14, boardY, 76, 3); // 발판
      rect("#6b472c", 18, boardY + 3, 3, 101 - boardY);
      rect("#6b472c", 83, boardY + 3, 3, 101 - boardY);

      // 적는 글자의 바로 오른쪽에 서고, 다음 글자로 갈 때는 한 걸음 옮깁니다.
      const target = Math.min(written, letters.length - 1);
      const walk = writing && written > 0 ? Math.min(1, (step - written) / 0.15) : 1;
      const x = letterX(target - 1 + walk) + 16 * zoom;
      drawZoomed(x, handLine, () => {
        drawCharacter(x, 79, HELPERS[0], {
          hideArms: true, mouth: writing ? 0 : 2, step: walk < 1 ? Math.sin(time * 14) * 3 : 0,
        });
        if (writing) {
          const handX = x - 13 + Math.sin(time * 9) * 1.5;
          const handY = 56 + Math.cos(time * 7) * 2;
          drawArm(x - 6, 63, handX, handY);
          rect("#8a5a33", handX - 3, handY - 3, 4, 2);
          rect("#1c1a20", handX - 5, handY - 3.5, 3, 3);
          rect(HELPER_SKIN, x + 7, 62, 2, 8);
        } else {
          drawArm(x - 7, 63, x - 11, 53);
          drawArm(x + 7, 63, x + 11, 53);
        }
      });
    },
    prop(x, y) {
      rect("#f3eee1", x + 7, y - 22, 5, 16);
      rect("#c4202e", x + 7, y - 16, 5, 2);
    },
  },

  // 왼쪽 임원들 뒤에서 삼각대로 촬영하고, 오른쪽 위 화면에 중계합니다.
  sns: {
    back(time) {
      drawZoomed(19, PODIUM.top, () => {
        drawCharacter(19, 104, HELPERS[1], { hideArms: true });
        pen.strokeStyle = "#c9ced9";
        pen.lineWidth = 1.5;
        for (const foot of [29, 36, 43]) {
          pen.beginPath();
          pen.moveTo(36, 82);
          pen.lineTo(foot, 105);
          pen.stroke();
        }
        rect("#0d1122", 28, 70, 15, 11);
        rect("#39415f", 43, 72, 5, 7);
        rect("#8fd3ff", 47, 73, 1.5, 5);
        if (loopPhase(time, 1) < 0.6) rect("#ff3347", 30, 72, 3, 3);
        drawArm(25, 90, 31, 81);
      });

      // 중계 화면: 단상 위의 모습을 그대로 작게 보여 줍니다.
      rect("#0d1122", 232, 32, 80, 43);
      pen.save();
      pen.beginPath();
      pen.rect(234, 34, 76, 39);
      pen.clip();
      rect("#1f2743", 234, 34, 76, 39);
      rect("#9c6d45", 234, 69, 76, 4);
      pen.translate(272 - PODIUM.x, 69 - PODIUM.top);
      drawPresident(time);
      pen.restore();
      rect("#e0263a", 235, 35, 24, 8);
      if (loopPhase(time, 1) < 0.7) rect("#ffffff", 237, 38, 2, 2);
      label("LIVE", 249.5, 41.8, 7, "#ffffff");
      for (let i = 0; i < 3; i++) {
        const rise = loopPhase(time, 1.8, i / 3);
        pen.globalAlpha = 1 - rise;
        drawHeart(301 + Math.sin(time * 4 + i * 2) * 3, 69 - rise * 26);
      }
      pen.globalAlpha = 1;
    },
    prop(x, y, time) {
      // 휴대폰 불빛을 흔들며 화면에 함께 나옵니다.
      const wave = Math.sin(time * 4 + x) * 2;
      rect(HELPER_SKIN, x + 8 + wave / 2, y - 28, 3, 12);
      rect("#0d1122", x + 6 + wave, y - 37, 6, 10);
      rect("#fff3c4", x + 7 + wave, y - 36, 4, 4);
    },
  },

  // 학생회장이 자리를 내주고, 발언자들이 차례로 단상에 오릅니다.
  debate: {
    podiumLabel: "자유 발언대",
    podium(time, progress) {
      const turn = Math.min(OPEN_MIC_SPEAKERS - 1, Math.floor(progress * OPEN_MIC_SPEAKERS));
      const part = progress * OPEN_MIC_SPEAKERS - turn;
      const look = HELPERS[turn % HELPERS.length];
      // 왼쪽에서 올라와 연설하고 오른쪽으로 내려갑니다.
      let offset = 0;
      if (part < 0.1) offset = (part / 0.1 - 1) * 42;
      else if (part > 0.92) offset = ((part - 0.92) / 0.08) * 42;
      if (offset) {
        drawZoomed(PODIUM.x, PODIUM.top, () => {
          drawCharacter(PODIUM.x + offset, PODIUM.top, look, { step: Math.sin(time * 14) * 3 });
        });
        return;
      }
      drawZoomed(PODIUM.x, PODIUM.top, () => drawSpeaker(time, look));
      drawSpeech(Math.floor(time / 2) % 2 ? "학우 집결!" : stageInfo().chant);
    },
    prop(x, y, time) {
      // 다음에 발언하겠다고 손을 듭니다.
      rect(HELPER_SKIN, x + 9, y - 30 + Math.sin(time * 5 + x) * 1.5, 3, 14);
    },
  },

  // 오른쪽 끝에서 휴대폰으로 단체방에 글을 올리면 답장이 이어집니다.
  chat: {
    back(time) {
      drawChatter(307, HELPERS[1], time);
    },
    prop(x, y, time) {
      rect("#0d1122", x + 5, y - 19, 7, 11);
      rect("#a9c1d6", x + 6, y - 18, 5, 8);
      rect(HELPER_SKIN, x + 4 + Math.abs(Math.sin(time * 11 + x)) * 2, y - 11, 4, 3);
      if (loopPhase(time, 1.6, x / 100) < 0.6) {
        rect("#ffe14d", x + 12, y - 27, 9, 6);
        rect("#ffe14d", x + 12, y - 22, 3, 3);
      }
    },
  },

  // 왼쪽에서 모금함을 들고 다니면 동전이 쏙쏙 들어갑니다.
  fund: {
    scene(time) {
      const x = 20 + Math.sin(time * 1.4) * 7;
      drawZoomed(x, PODIUM.top, () => {
        const boxX = x + 8;
        drawCharacter(x, HELPER_GROUND, HELPERS[2], { hideArms: true, step: Math.sin(time * 9) * 2 });
        for (let i = 0; i < 3; i++) {
          const fall = loopPhase(time, 1.1, i / 3);
          rect("#ffd166", boxX + 9 + (i - 1) * 4, 105 + fall * 15, 4, 4);
          rect("#c98a1f", boxX + 10.5 + (i - 1) * 4, 106 + fall * 15, 1, 2);
        }
        rect("#f3eee1", boxX, 120, 23, 14);
        rect("#c4202e", boxX, 120, 23, 2);
        rect("#1c1a20", boxX + 6, 120, 11, 1);
        label("모금", boxX + 11.5, 130.5, 8.5, "#c4202e");
        rect(HELPER_SKIN, boxX - 2, 126, 4, 4);
      });
    },
    prop(x, y) {
      rect("#f3eee1", x + 4, y - 16, 11, 9);
      rect("#c4202e", x + 4, y - 16, 11, 2);
      rect("#1c1a20", x + 7, y - 16, 5, 1);
    },
  },

  // 단상 양옆에서 응원단이 번갈아 뛰어오르며 춤춥니다.
  cheer: {
    scene(time) {
      const colors = ["#ff5c74", "#ffd166", "#6bbcff", "#a6e07a"];
      [16, 43, 277, 304].forEach((x, i) => {
        drawZoomed(x, PODIUM.top, () => {
          const jump = Math.abs(Math.sin(time * 5 + i * 1.05)) * 5;
          const y = HELPER_GROUND - jump + 2;
          const up = Math.sin(time * 5 + i * 1.05) > 0;
          drawCharacter(x, y, HELPERS[i], { hideArms: true, mouth: 2, step: up ? 2 : -2 });
          for (const side of [-1, 1]) {
            const raised = up === (side > 0);
            const handY = y - (raised ? 29 : 15);
            rect(HELPER_SKIN, x + side * 9 - 1, Math.min(handY, y - 17), 2, 8);
            rect(colors[i], x + side * 10 - 3, handY - 3, 6, 6);
          }
        });
      });
      for (let i = 0; i < 2; i++) {
        const rise = loopPhase(time, 1.6, i / 2);
        pen.globalAlpha = 1 - rise;
        drawNote(i ? 290 : 29, PODIUM.top + 32 * zoom - rise * 20, "#ffc96b");
      }
      pen.globalAlpha = 1;
    },
    prop(x, y, time) {
      const wave = Math.sin(time * 8 + x) * 3;
      rect("#ffd166", x - 13, y - 21 + wave, 6, 6);
      rect("#ff5c74", x + 7, y - 21 - wave, 6, 6);
    },
  },
};
