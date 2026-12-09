/* ============================================================
   FILE NÀY DO: NGƯỜI 2 (lõi AI)
   Chỉ làm: tải model, bật camera trước, dự đoán, ngưỡng tin cậy.
   KHÔNG sửa HTML, KHÔNG tự hiển thị kết quả (việc của ui.js).

   GIAO KÈO với ui.js (Leader) và game.js (Người 4):
   app.js phát các sự kiện trên `window`:

   "mm:loading"     {}                       đang tải model/camera
   "mm:ready"       {}                       camera và model sẵn sàng
   "mm:prediction"  {
       label:       "Buồn ngủ",              lớp cao nhất
       probability: 0.93,                    từ 0 đến 1
       confident:   true,                    false nếu dưới CONFIDENCE_THRESHOLD
       all: [{ className: "Buồn ngủ", probability: 0.93 }, ...]   cả 3 lớp
   }
   "mm:error"       { code, message }        code: "camera-denied" | "model-failed" | "unknown"

   Có thể đọc nhanh giá trị gần nhất: window.MoodMirror.latest
   ============================================================ */

// TODO (Người 2): dán link model Teachable Machine vào đây (kết thúc bằng dấu /)
// Khi train bản 2: chỉ cần đổi dòng này.
const MODEL_URL = "https://teachablemachine.withgoogle.com/models/-TO1ljzt0/";

// Dưới ngưỡng này thì coi là "AI chưa chắc"
const CONFIDENCE_THRESHOLD = 0.7;

const NO_FACE_LABEL = "Không có ai";


const CAMERA_SIZE = 400;

let model = null;
let webcam = null;
let running = false;

// Làm mượt: lấy trung bình vài khung hình gần nhất
const SMOOTH_FRAMES = 5;
const history = [];

// Chuẩn hoá tên lớp từ Teachable Machine (hỗ trợ cả bản V1 viết thường / "ngủ gật")
const LABEL_MAP = {
  "buồn ngủ": "Buồn ngủ",
  "ngủ gật": "Buồn ngủ",
  "bình thường": "Bình thường",
  "ngáp": "Ngáp",
  "noface": NO_FACE_LABEL,

};

function normalizeLabel(name) {
  const key = String(name || "").trim().toLowerCase();
  return LABEL_MAP[key] || name;
}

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

  if (!window.isSecureContext) {
    emit("mm:error", {
      code: "camera-unsupported",
      message: "Camera only works on HTTPS or localhost.",
    });
    return;
  }

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    emit("mm:error", {
      code: "camera-unsupported",
      message: "This browser does not support camera access.",
    });
    return;
  }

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
    const missing = err && err.name === "NotFoundError";
    const busy = err && (err.name === "NotReadableError" || err.name === "TrackStartError");
    emit("mm:error", {
      code: denied ? "camera-denied" : missing ? "camera-not-found" : busy ? "camera-busy" : "unknown",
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
  history.length = 0;
  if (webcam) webcam.stop();
}

async function loop() {
  if (!running) return;
  webcam.update();
  await predict();
  window.requestAnimationFrame(loop);
}

async function predict() {
  const raw = await model.predict(webcam.canvas);

  // Lưu xác suất của khung hình này, chỉ giữ SMOOTH_FRAMES khung gần nhất
  history.push(raw.map(p => p.probability));
  if (history.length > SMOOTH_FRAMES) history.shift();

  // Trung bình từng lớp qua các khung đã lưu
  const all = raw.map((p, i) => ({
    className: normalizeLabel(p.className),
    probability: history.reduce((sum, h) => sum + h[i], 0) / history.length,
  }));

  let top = all[0];
  for (const p of all) {
    if (p.probability > top.probability) top = p;
  }

  const noFaceItem = all.find(p => p.className === NO_FACE_LABEL);
  const noFaceProb = noFaceItem ? noFaceItem.probability : 0;

  // Chặn không nhận diện biểu cảm nếu rơi vào noface hoặc điểm noface nhích lên >= 20%
  const isValidExpression =
    top.className !== NO_FACE_LABEL &&
    top.probability >= CONFIDENCE_THRESHOLD &&
    noFaceProb < 0.2;

  const result = {
    label: top.className,
    probability: top.probability,
    confident: isValidExpression,
    all: all,
  };

  window.MoodMirror.latest = result;
  emit("mm:prediction", result);
}
