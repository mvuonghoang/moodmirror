/* ============================================================
   FILE NÀY DO: NGƯỜI 4 (mini game "Làm mặt theo đề")
   Chỉ ĐỌC kết quả từ app.js qua sự kiện "mm:prediction"
   hoặc window.MoodMirror.latest. KHÔNG tự gọi model.
   Chỉ đổ nội dung vào #game-area.
   Cần thêm style thì viết class bắt đầu bằng "game-" vào style.css
   (báo Leader).

   Dữ liệu nhận được từ "mm:prediction" (e.detail):
     label       tên lớp cao nhất, ví dụ "Vui vẻ"
     probability từ 0 đến 1
     confident   true/false
   ============================================================ */

const GAME_CLASSES = ["Vui vẻ", "Ngạc nhiên", "Bình thường", "Buồn ngủ", "Tức giận"];
const GAME_SECONDS = 5;

const gameArea = document.getElementById("game-area");

let score = 0;
let target = null;
let timeLeft = 0;
let timerId = null;
let playing = false;
let lastPrediction = null;
let correctTime = null;

gameArea.innerHTML =
  '<p id="game-target"></p>' +
  '<p id="game-timer"></p>' +
  '<p id="game-score"></p>' +
  '<button id="game-btn" type="button">Chơi</button>';

const elTarget = document.getElementById("game-target");
const elTimer = document.getElementById("game-timer");
const elScore = document.getElementById("game-score");
const elBtn = document.getElementById("game-btn");

window.addEventListener("mm:prediction", (e) => {
  lastPrediction = e.detail;
});

elBtn.addEventListener("click", () => {
  if (!window.MoodMirror.latest) {
    elTarget.textContent = "Hãy bấm Bắt đầu ở phần Trải nghiệm để bật camera trước.";
    return;
  }
  score = 0;
  nextRound();
});

function nextRound() {
  playing = true;
  target = GAME_CLASSES[Math.floor(Math.random() * GAME_CLASSES.length)];
  timeLeft = GAME_SECONDS; 
  correctTime = null;
   
  elTarget.textContent = "Làm mặt: " + target;
  elScore.textContent = "Điểm: " + score;
  elBtn.disabled = true;

  clearInterval(timerId);
  timerId = setInterval(tick, 200);
}

function tick() {
  timeLeft -= 0.2;
  elTimer.textContent = "Còn " + Math.max(0, timeLeft).toFixed(1) + " giây";

  if (lastPrediction && lastPrediction.confident && lastPrediction.label === target) {

    if (correctTime === null) {
      correctTime = Date.now();
    }

    if (Date.now() - correctTime >= 1000) {
      score += 1;
      elScore.textContent = "Điểm: " + score;
      nextRound();
      return;
    }

  } else {
    correctTime = null;
  }

  if (timeLeft <= 0) {
    endGame();
  }
}


function endGame() {
  clearInterval(timerId);
  playing = false;
  elBtn.disabled = false;
  elBtn.textContent = "Chơi lại";
  elTarget.textContent = "Hết giờ! Bạn được " + score + " điểm.";
  elTimer.textContent = "";
  // TODO (Người 4): ghi lại các lần AI hiểu sai để làm tư liệu cho "AI sai khi nào?"
}
