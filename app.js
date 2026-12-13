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
       noFace:      false,                   true nếu AI thấy không có khuôn mặt (lớp nonface)
       all: [{ className: "Buồn ngủ", probability: 0.93 }, ...]   cả 3 lớp
   }
   "mm:error"       { code, message }        code: "camera-denied" | "model-failed" | "unknown"

   Có thể đọc nhanh giá trị gần nhất: window.MoodMirror.latest
   Phiên bản model đang chạy: window.MoodMirror.version ("v1" hoặc "v2")
   ============================================================ */

// Hai phiên bản model (link kết thúc bằng dấu /)
//   v1: 3 lớp bình thường, ngáp, ngủ
//   v2: thêm lớp nonface (không có khuôn mặt) và thêm ảnh của Trinh, sửa lỗi bản 1 nhận nhầm vật lạ thành biểu cảm
// Mặc định dùng v2. Muốn chạy lại bộ thử với bản 1 thì mở trang với ?v=1
const MODELS = {
  v1: "https://teachablemachine.withgoogle.com/models/r2G0A_Fv6/",
  v2: "https://teachablemachine.withgoogle.com/models/-TO1ljzt0/", // train lại ngày 13/12/2026, bổ sung ảnh Internet; bản ngày 10/12 còn ở models/v2/
};
const MODEL_VERSION = new URLSearchParams(location.search).get("v") === "1" ? "v1" : "v2";
const MODEL_URL = MODELS[MODEL_VERSION];

// Dưới ngưỡng này thì coi là "AI chưa chắc"
const CONFIDENCE_THRESHOLD = 0.7;


const CAMERA_SIZE = 400;

let model = null;
let webcam = null;
let running = false;
let starting = false; // đang tải model/camera: chặn bấm Bắt đầu 2 lần (nút ở Trải nghiệm và nút trong game)

// Làm mượt: lấy trung bình vài khung hình gần nhất
const SMOOTH_FRAMES = 5;
const history = [];

// Chuẩn hoá tên 3 lớp biểu cảm chính
const LABEL_MAP = {
  "buồn ngủ": "Buồn ngủ",
  "ngủ gật": "Buồn ngủ",
  "ngủ": "Buồn ngủ",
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
  version: MODEL_VERSION,
  start: startAI,
  stop: stopAI,
};

function emit(name, detail = {}) {
  window.dispatchEvent(new CustomEvent(name, { detail }));
}

async function startAI() {
  if (running || starting) return;
  starting = true;
  try {
    await setupAI();
  } finally {
    starting = false;
  }
}

async function setupAI() {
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
    noFace: detectedNoFace,
    all: all,
  };

  window.MoodMirror.latest = result;
  emit("mm:prediction", result);
}