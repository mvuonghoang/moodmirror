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


const CAMERA_SIZE = 400;

let model = null;
let webcam = null;
let running = false;

// Làm mượt: lấy trung bình vài khung hình gần nhất
const SMOOTH_FRAMES = 5;
const history = [];

// Chuẩn hoá tên 3 lớp biểu cảm chính
const LABEL_MAP = {
  "buồn ngủ": "Buồn ngủ",
  "ngủ gật": "Buồn ngủ",
  "bình thường": "Bình thường",
  "ngáp": "Ngáp",
};

// Nhận diện lớp nonface (bất kể viết hoa/thường hay noface/nonface)
function isNoFaceClass(name) {
  const key = String(name || "").trim().toLowerCase().replace(/[\s_-]+/g, "");
  return key === "nonface" || key === "noface" || key === "khongcoai" || key === "khôngcóai";
}

function normalizeLabel(name) {
  const key = String(name || "").trim().toLowerCase();
  return LABEL_MAP[key] || String(name || "").trim();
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
    webcam = new tmImage.Webcam(CAMERA_SIZE, CAMERA_SIZE, true);
    await webcam.setup({ facingMode: "user" });
    await webcam.play();
  } catch (err) {
    const denied = err && (err.name === "NotAllowedError" || err.name === "PermissionDeniedError");
    const missing = err && (err.name === "NotFoundError");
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

  history.push(raw.map(p => p.probability));
  if (history.length > SMOOTH_FRAMES) history.shift();

  // Trung bình xác suất qua các khung hình gần nhất
  const averaged = raw.map((p, i) => ({
    isNoFace: isNoFaceClass(p.className),
    className: normalizeLabel(p.className),
    probability: history.reduce((sum, h) => sum + h[i], 0) / history.length,
  }));

  // Tìm lớp cao nhất trong cả 4 lớp
  let topRaw = averaged[0];
  for (const p of averaged) {
    if (p.probability > topRaw.probability) topRaw = p;
  }

  const noFaceItem = averaged.find(p => p.isNoFace);
  const noFaceProb = noFaceItem ? noFaceItem.probability : 0;

  // Xác định đang là nonface nếu nonface đứng đầu hoặc chiếm từ 35% trở lên
  const detectedNoFace = topRaw.isNoFace || noFaceProb >= 0.35;

  // Lọc bỏ hoàn toàn nonface khỏi danh sách gửi sang ui.js
  // Nếu là nonface -> ép cả 3 thanh chính về 0
  const all = averaged
    .filter(p => !p.isNoFace)
    .map(p => ({
      className: p.className,
      probability: detectedNoFace ? 0 : p.probability,
    }));

  let topMain = all[0];
  for (const p of all) {
    if (p.probability > topMain.probability) topMain = p;
  }

  const result = {
    label: topMain.className,
    probability: detectedNoFace ? 0 : topMain.probability,
    confident: !detectedNoFace && topMain.probability >= CONFIDENCE_THRESHOLD,
    all: all,
  };

  window.MoodMirror.latest = result;
  emit("mm:prediction", result);
}