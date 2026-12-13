/* ============================================================
   FILE NÀY DO: NGƯỜI 4 (mini game "Thử thách biểu cảm")
   Chỉ ĐỌC kết quả từ app.js qua sự kiện "mm:prediction"
   hoặc window.MoodMirror.latest. KHÔNG tự gọi model.
   Chỉ đổ nội dung vào #game-area. Style nằm trong style.css, class bắt đầu bằng "game-".

   Luật chơi: AI ra đề một biểu cảm, người chơi có 5 giây để làm đúng.
   Giữ đúng biểu cảm 1 giây thì được 1 điểm và sang đề mới. Hết 5 giây mà chưa đúng thì thua.

   Dữ liệu nhận được từ "mm:prediction" (e.detail):
     label       tên lớp cao nhất, ví dụ "Buồn ngủ"
     probability từ 0 đến 1
     confident   true/false
     noFace      true nếu không thấy khuôn mặt
   ============================================================ */

// Bọc trong một hàm để biến của game không trùng tên với biến của ui.js (các file dùng chung phạm vi toàn cục)
(() => {
  const GAME_CLASSES = ["Buồn ngủ", "Bình thường", "Ngáp"];
  const GAME_HINT = {
    "Buồn ngủ": "Mắt lim dim gần nhắm, đầu hơi gục",
    "Bình thường": "Mặt thả lỏng, mắt mở, nhìn thẳng",
    "Ngáp": "Há to miệng như đang ngáp",
  };
  // Mỗi biểu cảm một màu cho từ trong đề (màu nằm trong style.css, .game-word[data-cls])
  const GAME_COLOR_KEY = { "Buồn ngủ": "ngu", "Bình thường": "binh-thuong", "Ngáp": "ngap" };
  const GAME_SECONDS = 5;   // thời gian cho mỗi đề
  const HOLD_SECONDS = 1;   // phải giữ đúng bao lâu mới được điểm
  const BEST_KEY = "moodmirror-best";

  const gameArea = document.getElementById("game-area");

  gameArea.innerHTML = `
    <div class="game-card" data-state="idle">
      <div class="game-stage">
        <p class="game-target" id="game-target" aria-live="polite">Bạn có thể bắt kịp thử thách của AI?</p>
        <p class="game-hint" id="game-hint">Thể hiện đúng biểu cảm được yêu cầu trong vòng 5 giây và duy trì ít nhất 1 giây để ghi điểm. Chinh phục càng nhiều thử thách, điểm số của bạn càng cao!</p>
      </div>

      <div class="game-live">
        <canvas class="game-cam" width="480" height="480" aria-hidden="true"></canvas>
        <p class="game-stats">Điểm số: <strong id="game-score">0</strong><span class="game-sep" aria-hidden="true">|</span>Kỷ lục: <strong id="game-best">0</strong></p>
        <p class="game-seen">AI nhận diện: <strong id="game-seen">Đang chờ kết nối camera</strong></p>
      </div>

      <div class="game-meters" aria-hidden="true">
        <div class="game-meter">
          <span class="game-meter-label">Thời gian còn lại</span>
          <span class="game-track"><span class="game-fill game-time"></span></span>
        </div>
        <div class="game-meter">
          <span class="game-meter-label">Tiến độ giữ biểu cảm</span>
          <span class="game-track"><span class="game-fill game-hold"></span></span>
        </div>
      </div>

      <button id="game-btn" type="button">Bắt đầu thử thách</button>
    </div>`;

  const card = gameArea.querySelector(".game-card");
  const elTarget = document.getElementById("game-target");
  const elHint = document.getElementById("game-hint");
  const elScore = document.getElementById("game-score");
  const elBest = document.getElementById("game-best");
  const elSeen = document.getElementById("game-seen");
  const elTime = gameArea.querySelector(".game-time");
  const elHold = gameArea.querySelector(".game-hold");
  const elBtn = document.getElementById("game-btn");
  const camCanvas = gameArea.querySelector(".game-cam");
  const camCtx = camCanvas.getContext("2d");

  let score = 0;
  let best = Number(localStorage.getItem(BEST_KEY)) || 0;
  let target = null;
  let roundStart = 0;
  let correctSince = null;
  let playing = false;
  let timerId = null;
  let waitingCamera = false;
  let lastPrediction = null;

  elBest.textContent = best;

  function setState(state) {
    card.dataset.state = state;
  }

  // ---------- Đọc kết quả từ app.js ----------
  window.addEventListener("mm:prediction", (e) => {
    lastPrediction = e.detail;
    const r = e.detail;
    if (r.noFace) elSeen.textContent = "Không thấy khuôn mặt";
    else if (!r.confident) elSeen.textContent = "Chưa chắc…";
    else elSeen.textContent = r.label + " " + Math.round(r.probability * 100) + "%";
  });

  window.addEventListener("mm:ready", () => {
    elBtn.textContent = "Bắt đầu thử thách";
    elBtn.disabled = false;
    if (waitingCamera) {
      waitingCamera = false;
      startGame();
    }
  });

  window.addEventListener("mm:error", () => {
    if (!waitingCamera) return;
    waitingCamera = false;
    elBtn.disabled = false;
    elBtn.textContent = "Bắt đầu thử thách";
    elTarget.textContent = "Không bật được camera";
    elHint.textContent = "Xem lý do ở phần Trải nghiệm phía trên rồi thử lại.";
  });

  // Khung camera trong game: chép hình từ khung camera ở phần Trải nghiệm,
  // để khi chơi trên điện thoại vẫn thấy mặt mình mà không phải cuộn lên.
  // Chưa bật camera thì hiện dòng chữ chờ.
  camCtx.fillStyle = "#9a9aa3";
  camCtx.font = "500 22px 'Be Vietnam Pro', system-ui, sans-serif";
  camCtx.textAlign = "center";
  camCtx.fillText("Camera của bạn sẽ hiển thị tại đây.", camCanvas.width / 2, camCanvas.height / 2);

  function drawCam() {
    const src = document.querySelector("#camera-box canvas");
    if (src && src.width) {
      const s = Math.min(src.width, src.height);
      camCtx.drawImage(src, (src.width - s) / 2, (src.height - s) / 2, s, s, 0, 0, camCanvas.width, camCanvas.height);
    }
    requestAnimationFrame(drawCam);
  }
  requestAnimationFrame(drawCam);

  // ---------- Âm thanh ----------
  // Tạo tiếng bằng Web Audio nên không cần file âm thanh.
  // Điện thoại (nhất là iPhone) chỉ cho phát tiếng sau khi người dùng chạm, nên mở âm thanh ngay lúc bấm nút.
  let audio = null;
  function unlockAudio() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audio) audio = new Ctx();
    if (audio.state === "suspended") audio.resume();
  }
  // phát lần lượt các nốt: [tần số Hz, lúc bắt đầu (giây), độ dài (giây)]
  function playNotes(notes, type, volume) {
    if (!audio || audio.state !== "running") return;
    const t0 = audio.currentTime + 0.02;
    for (const [freq, at, dur] of notes) {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      // vào nhanh, tắt dần để không bị tiếng "tách"
      gain.gain.setValueAtTime(0.0001, t0 + at);
      gain.gain.exponentialRampToValueAtTime(volume, t0 + at + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + at + dur);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(t0 + at);
      osc.stop(t0 + at + dur + 0.02);
    }
  }
  // làm đúng: hai nốt đi lên, ngắn và vui
  const soundCorrect = () => playNotes([[880, 0, 0.12], [1318.5, 0.09, 0.22]], "sine", 0.25);
  // hết thử thách: ba nốt đi xuống; phá kỷ lục thì bốn nốt đi lên
  const soundOver = () => playNotes([[784, 0, 0.18], [659.3, 0.16, 0.18], [523.3, 0.32, 0.4]], "triangle", 0.3);
  const soundBest = () => playNotes([[523.3, 0, 0.14], [659.3, 0.12, 0.14], [784, 0.24, 0.14], [1046.5, 0.36, 0.45]], "triangle", 0.3);

  // ---------- Luật chơi ----------
  elBtn.addEventListener("click", () => {
    unlockAudio();
    if (window.MoodMirror.latest) {
      startGame();
      return;
    }
    // Chưa bật camera: bật luôn từ game, khi camera sẵn sàng thì vào chơi
    waitingCamera = true;
    elBtn.disabled = true;
    elBtn.textContent = "Đang bật camera…";
    elTarget.textContent = "Đang tải AI và bật camera";
    elHint.textContent = "Trình duyệt sẽ hỏi quyền dùng camera, hãy bấm Cho phép.";
    window.MoodMirror.start();
  });

  function startGame() {
    score = 0;
    elScore.textContent = score;
    playing = true;
    elBtn.hidden = true;
    nextRound();
    // setInterval thay vì requestAnimationFrame: trình duyệt có thể làm chậm requestAnimationFrame
    // (máy yếu, tab bị che) khiến game không kịp nhận ra người chơi đã giữ đúng 1 giây
    clearInterval(timerId);
    timerId = setInterval(tick, 50);
  }

  function nextRound() {
    // đề mới luôn khác đề vừa rồi
    const choices = GAME_CLASSES.filter((c) => c !== target);
    target = choices[Math.floor(Math.random() * choices.length)];
    roundStart = performance.now();
    correctSince = null;

    // chỉ tô màu đúng từ biểu cảm, dùng textContent để chữ không bị hiểu thành HTML
    const word = document.createElement("span");
    word.className = "game-word";
    word.dataset.cls = GAME_COLOR_KEY[target];
    word.textContent = target;
    elTarget.textContent = "Làm mặt: ";
    elTarget.append(word);
    elHint.textContent = GAME_HINT[target];
    setState("playing");
  }

  function tick() {
    if (!playing) return;
    const now = performance.now();

    const elapsed = (now - roundStart) / 1000;
    const left = Math.max(0, GAME_SECONDS - elapsed);
    elTime.style.transform = "scaleX(" + left / GAME_SECONDS + ")";
    card.classList.toggle("game-hurry", left < 1.5);

    const p = lastPrediction;
    const isCorrect = p && p.confident && !p.noFace && p.label === target;
    if (isCorrect) {
      if (correctSince === null) correctSince = now;
      const held = (now - correctSince) / 1000;
      elHold.style.transform = "scaleX(" + Math.min(1, held / HOLD_SECONDS) + ")";
      setState("holding");
      if (held >= HOLD_SECONDS) {
        win();
        return;
      }
    } else {
      correctSince = null;
      elHold.style.transform = "scaleX(0)";
      setState("playing");
    }

    if (left <= 0) {
      endGame();
    }
  }

  function win() {
    score += 1;
    elScore.textContent = score;
    elHold.style.transform = "scaleX(0)";
    soundCorrect();
    // hiệu ứng "+1": gỡ class rồi gắn lại để chạy lại animation
    card.classList.remove("game-hit");
    void card.offsetWidth;
    card.classList.add("game-hit");
    nextRound();
  }

  function endGame() {
    playing = false;
    clearInterval(timerId);
    card.classList.remove("game-hurry");
    elTime.style.transform = "scaleX(0)";
    elHold.style.transform = "scaleX(0)";

    const newBest = score > best;
    if (newBest) {
      best = score;
      localStorage.setItem(BEST_KEY, String(best));
      elBest.textContent = best;
    }
    if (newBest) soundBest();
    else soundOver();

    elTarget.textContent = "Hết giờ! Bạn được " + score + " điểm";
    elHint.textContent = newBest
      ? "Kỷ lục mới! Thử phá tiếp nhé."
      : "Đề cuối là \"" + target + "\". Kỷ lục hiện tại: " + best + " điểm.";
    setState("over");
    elBtn.hidden = false;
    elBtn.textContent = "Thử thách lại";
  }
})();
