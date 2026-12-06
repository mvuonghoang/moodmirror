/* ============================================================
   FILE NÀY DO: LEADER (hiển thị kết quả)
   Chỉ ĐỌC sự kiện từ app.js, không tự gọi model.
   ============================================================ */

// Tên lớp phải KHỚP CHÍNH XÁC với tên lớp trong Teachable Machine.
// Nếu Người 2 đổi tên lớp thì sửa ở đây.
const CLASS_STYLE = {
  "Vui vẻ":      { emoji: "😄", color: "var(--c-vui-ve)" },
  "Ngạc nhiên":  { emoji: "😲", color: "var(--c-ngac-nhien)" },
  "Bình thường": { emoji: "😐", color: "var(--c-binh-thuong)" },
  "Buồn ngủ":    { emoji: "😴", color: "var(--c-buon-ngu)" },
  "Tức giận":    { emoji: "😠", color: "var(--c-tuc-gian)" },
};

const elStart = document.getElementById("start-btn");
const elStatus = document.getElementById("status-msg");
const elEmoji = document.getElementById("result-emoji");
const elLabel = document.getElementById("result-label");
const elBars = document.getElementById("bars");

let barsBuilt = false;

elStart.addEventListener("click", () => {
  window.MoodMirror.start();
});

window.addEventListener("mm:loading", () => {
  elStart.disabled = true;
  elStatus.textContent = "Đang tải AI và bật camera...";
});

window.addEventListener("mm:ready", () => {
  elStart.style.display = "none";
  elStatus.textContent = "";
});

window.addEventListener("mm:error", (e) => {
  elStart.disabled = false;
  const messages = {
    "camera-denied": "Bạn chưa cho phép dùng camera. Hãy bật quyền camera cho trang này rồi bấm Bắt đầu lại.",
    "model-failed": "Không tải được AI. Hãy kiểm tra mạng rồi thử lại.",
    "unknown": "Không bật được camera. Hãy thử trình duyệt khác hoặc tải lại trang.",
  };
  elStatus.textContent = messages[e.detail.code] || messages["unknown"];
});

window.addEventListener("mm:prediction", (e) => {
  const r = e.detail;

  if (!barsBuilt) buildBars(r.all);

  if (r.confident) {
    const style = CLASS_STYLE[r.label] || { emoji: "❔" };
    elEmoji.textContent = style.emoji;
    elLabel.textContent = r.label + " " + Math.round(r.probability * 100) + "%";
  } else {
    elEmoji.textContent = "🤔";
    elLabel.textContent = "AI chưa chắc";
  }

  updateBars(r.all);
});

function buildBars(all) {
  elBars.innerHTML = "";
  for (const item of all) {
    const style = CLASS_STYLE[item.className] || { color: "#888" };
    const row = document.createElement("div");
    row.className = "bar-row";
    row.dataset.name = item.className;
    row.innerHTML =
      '<span class="bar-name"></span>' +
      '<span class="bar-track"><span class="bar-fill"></span></span>' +
      '<span class="bar-value"></span>';
    row.querySelector(".bar-name").textContent = item.className;
    row.querySelector(".bar-fill").style.background = style.color;
    elBars.appendChild(row);
  }
  barsBuilt = true;
}

function updateBars(all) {
  for (const item of all) {
    const row = elBars.querySelector('[data-name="' + item.className + '"]');
    if (!row) continue;
    const pct = Math.round(item.probability * 100);
    row.querySelector(".bar-fill").style.width = pct + "%";
    row.querySelector(".bar-value").textContent = pct + "%";
  }
}

// TODO (Leader): đổ nội dung "AI sai khi nào?" từ Người 3 vào #ai-sai-list
