/* ============================================================
   FILE NÀY DO: NGƯỜI 2 (lõi AI)
   Chỉ làm: tải model, bật camera trước, dự đoán, ngưỡng tin cậy.
   KHÔNG sửa HTML, KHÔNG tự hiển thị kết quả (việc của ui.js).

   GIAO KÈO với ui.js (Leader) và game.js (Người 4):
   app.js phát các sự kiện trên `window`:

   "mm:loading"     {}                       đang tải model/camera
   "mm:ready"       {}                       camera và model sẵn sàng
   "mm:prediction"  {
       label:       "Vui vẻ",                lớp cao nhất
       probability: 0.93,                    từ 0 đến 1
       confident:   true,                    false nếu dưới CONFIDENCE_THRESHOLD
       all: [{ className: "Vui vẻ", probability: 0.93 }, ...]   cả 5 lớp
   }
   "mm:error"       { code, message }        code: "camera-denied" | "model-failed" | "unknown"

   Có thể đọc nhanh giá trị gần nhất: window.MoodMirror.latest
   ============================================================ */

// TODO (Người 2): dán link model Teachable Machine vào đây (kết thúc bằng dấu /)
// Khi train bản 2: chỉ cần đổi dòng này.
const MODEL_URL = "https://teachablemachine.withgoogle.com/models/XXXXXXXX/";

// Dưới ngưỡng này thì coi là "AI chưa chắc"
const CONFIDENCE_THRESHOLD = 0.7;

const CAMERA_SIZE = 400;

let model = null;
let webcam = null;
let running = false;

window.MoodMirror = {
  latest: null,
  start: startAI,
  stop: stopAI,
};

function emit(name, detail = {}) {
  window.dispatchEvent(new CustomEvent(name, { detail }));
}

async function startAI() {
  if (running) return;
  emit("mm:loading");

  try {
    if (!model) {
      model = await tmImage.load(MODEL_URL + "model.json", MODEL_URL + "metadata.json");
    }
  } catch (err) {
    emit("mm:error", { code: "model-failed", message: String(err) });
    return;
  }

  try {
    // flip = true: lật gương cho tự nhiên
    webcam = new tmImage.Webcam(CAMERA_SIZE, CAMERA_SIZE, true);
    // facingMode "user" = camera trước (quan trọng trên điện thoại)
    await webcam.setup({ facingMode: "user" });
    await webcam.play();
  } catch (err) {
    const denied = err && (err.name === "NotAllowedError" || err.name === "PermissionDeniedError");
    emit("mm:error", {
      code: denied ? "camera-denied" : "unknown",
      message: String(err),
    });
    return;
  }

  const box = document.getElementById("camera-box");
  box.innerHTML = "";
  box.appendChild(webcam.canvas);

  running = true;
  emit("mm:ready");
  window.requestAnimationFrame(loop);
}

function stopAI() {
  running = false;
  if (webcam) webcam.stop();
}

async function loop() {
  if (!running) return;
  webcam.update();
  await predict();
  window.requestAnimationFrame(loop);
}

async function predict() {
  const all = await model.predict(webcam.canvas);

  let top = all[0];
  for (const p of all) {
    if (p.probability > top.probability) top = p;
  }

  const result = {
    label: top.className,
    probability: top.probability,
    confident: top.probability >= CONFIDENCE_THRESHOLD,
    all: all.map(p => ({ className: p.className, probability: p.probability })),
  };

  window.MoodMirror.latest = result;
  emit("mm:prediction", result);
}
