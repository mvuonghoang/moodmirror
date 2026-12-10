/* ============================================================
   FILE NÀY DO: LEADER (hiển thị kết quả)
   Chỉ ĐỌC sự kiện từ app.js, không tự gọi model.
   ============================================================ */

// Tên lớp phải KHỚP CHÍNH XÁC với tên lớp trong Teachable Machine.
// Nếu Người 2 đổi tên lớp thì sửa ở đây.
const CLASS_STYLE = {
  "Ngủ":         { emoji: "😴", color: "var(--c-buon-ngu)" },
  "Bình thường": { emoji: "😐", color: "var(--c-binh-thuong)" },
  "Ngáp":        { emoji: "🥱", color: "var(--c-ngap)" },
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

const elCamera = document.getElementById("camera-box");

window.addEventListener("mm:loading", () => {
  elStart.disabled = true;
  elStart.textContent = "Đang tải...";
  elStart.setAttribute("aria-busy", "true");
  elCamera.classList.add("is-loading"); // khung camera hiện vòng xoay cho tới khi có hình
  elStatus.textContent = "Đang tải AI và bật camera. Trình duyệt sẽ hỏi quyền dùng camera, hãy bấm Cho phép.";
});

window.addEventListener("mm:ready", () => {
  elStart.style.display = "none";
  elStart.removeAttribute("aria-busy");
  elCamera.classList.remove("is-loading");
  // ?v=1 dùng để chạy lại bộ thử với bản 1: ghi rõ để người thử không nhầm phiên bản
  elStatus.textContent = window.MoodMirror.version === "v1"
    ? "Đang dùng AI phiên bản 1 (bản cũ, dùng để chạy bộ thử)."
    : "";
});

window.addEventListener("mm:error", (e) => {
  elStart.disabled = false;
  elStart.textContent = "Thử lại";
  elStart.removeAttribute("aria-busy");
  elCamera.classList.remove("is-loading");
  const messages = {
    "camera-denied": "Bạn chưa cho phép dùng camera. Hãy bật quyền camera cho trang này rồi bấm Thử lại.",
    "camera-unsupported": "Camera cần chạy trên HTTPS hoặc localhost. Không dùng được khi mở trang bằng file://.",
    "camera-not-found": "Không tìm thấy camera trên thiết bị.",
    "camera-busy": "Camera đang được ứng dụng khác sử dụng. Hãy đóng ứng dụng đó rồi thử lại.",
    "model-failed": "Không tải được AI. Hãy kiểm tra mạng rồi thử lại.",
    "unknown": "Không bật được camera. Hãy thử trình duyệt khác hoặc tải lại trang.",
  };
  elStatus.textContent = messages[e.detail.code] || messages["unknown"];
});

window.addEventListener("mm:prediction", (e) => {
  const r = e.detail;

  if (!barsBuilt) buildBars(r.all);

  if (r.noFace) {
    elEmoji.textContent = "🙈";
    elLabel.textContent = "Không thấy khuôn mặt";
  } else if (r.confident) {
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

// ---------- "AI sai khi nào?" ----------
// Các trường hợp AI đoán sai mà nhóm tìm ra khi chạy bộ thử, mỗi trường hợp một dòng { ... }.
// Cần ít nhất 3 trường hợp thật. Chỉ ghi chữ, KHÔNG đưa ảnh mặt người lên repo.
//   tinhHuong: chuyện gì xảy ra khi thử
//   doan:      AI đoán là gì
//   thucTe:    biểu cảm thật là gì
//   lyDo:      vì sao nhóm nghĩ AI đoán sai
// Lấy từ bộ thử 24 ảnh chạy trên bản 2 (ngày 10/12/2026), chi tiết trong bảng tự thử.
// Ảnh gốc nằm trong Drive: Test/<tên thành viên>/TC-xx.
const AI_SAI = [
  { tinhHuong: "Cầm đồ vật màu xanh trước camera (TC-24)", doan: "Ngủ 100%", thucTe: "Không có khuôn mặt", lyDo: "Lớp nonface chỉ có 42 ảnh, chủ yếu là tường trống và tay cầm điện thoại, nên một đồ vật khác đưa sát camera vẫn bị xếp vào một biểu cảm." },
  { tinhHuong: "Mặt bình thường, chụp từ dưới lên (TC-16)", doan: "Ngáp 100%", thucTe: "Bình thường", lyDo: "Góc thấp làm cằm và lỗ mũi chiếm nhiều khung hình, giống lúc ngửa đầu ngáp. Ảnh train hầu hết chụp thẳng mặt." },
  { tinhHuong: "Nhắm mắt ngủ trong phòng tối (TC-11)", doan: "Ngáp 100%", thucTe: "Ngủ", lyDo: "Thiếu sáng làm mặt mờ, vùng tối quanh miệng dễ bị hiểu là miệng đang mở. Ảnh train ít ảnh chụp tối." },
  { tinhHuong: "Nhắm mắt ngủ, đầu thẳng (TC-14)", doan: "Bình thường 99%", thucTe: "Ngủ", lyDo: "Mắt nhắm là chi tiết nhỏ. Ảnh Ngủ khi train thường cúi hoặc nghiêng đầu, nên mặt thẳng bị coi là bình thường." },
  { tinhHuong: "Ngáp nhưng ngồi xa camera (TC-15)", doan: "Bình thường 80%", thucTe: "Ngáp", lyDo: "Ngồi xa thì miệng chỉ còn vài điểm ảnh sau khi thu về 224×224, AI không thấy rõ miệng đang mở." },
  { tinhHuong: "Nhắm mắt dưới đèn vàng, đội nón (TC-17)", doan: "Ngáp 89%", thucTe: "Ngủ", lyDo: "Nón che nửa trên mặt và ánh đèn vàng làm màu da khác hẳn ảnh train, AI dựa vào phần còn lại nên đoán sai." },
];

function renderAiSai() {
  const list = document.getElementById("ai-sai-list");
  list.innerHTML = "";
  if (!AI_SAI.length) {
    const li = document.createElement("li");
    li.className = "ai-sai-empty";
    li.textContent = "Nhóm đang tổng hợp các trường hợp AI đoán sai khi thử nghiệm, sẽ cập nhật sớm.";
    list.appendChild(li);
    return;
  }
  for (const c of AI_SAI) {
    const li = document.createElement("li");
    li.innerHTML =
      '<h3></h3>' +
      '<p class="ai-sai-guess">AI đoán <strong class="doan"></strong>, thực tế là <strong class="thuc-te"></strong></p>' +
      '<p class="ai-sai-why"></p>';
    // dùng textContent để chữ trong dữ liệu không bị hiểu thành HTML
    li.querySelector("h3").textContent = c.tinhHuong;
    li.querySelector(".doan").textContent = c.doan;
    li.querySelector(".thuc-te").textContent = c.thucTe;
    li.querySelector(".ai-sai-why").textContent = c.lyDo;
    list.appendChild(li);
  }
}
renderAiSai();

// ---------- Menu trên điện thoại ----------
// Bấm nút 3 gạch thì cửa sổ bên phải trượt vào; chọn mục, bấm nền tối, bấm X hoặc Esc thì đóng.
{
  const header = document.querySelector(".site-header");
  const btn = header.querySelector(".menu-btn");
  const nav = header.querySelector("nav");
  const backdrop = header.querySelector(".nav-backdrop");
  const mobile = matchMedia("(max-width: 1023px)");

  const setOpen = (open) => {
    header.classList.toggle("menu-open", open);
    btn.setAttribute("aria-expanded", open);
    btn.setAttribute("aria-label", open ? "Đóng menu" : "Mở menu");
    // khoá cuộn trên <html>, không phải <body>: overflow trên body làm navbar mất sticky
    document.documentElement.style.overflow = open ? "hidden" : "";
    if (mobile.matches) nav.inert = !open;
    if (open) nav.querySelector("a").focus({ preventScroll: true });
  };

  btn.addEventListener("click", () => setOpen(!header.classList.contains("menu-open")));
  backdrop.addEventListener("click", () => setOpen(false));
  nav.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setOpen(false)));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && header.classList.contains("menu-open")) {
      setOpen(false);
      btn.focus();
    }
  });
  mobile.addEventListener("change", () => {
    setOpen(false);
    nav.inert = mobile.matches;
  });
  nav.inert = mobile.matches;
}

// ---------- Navbar trong suốt ở đầu trang, có nền khi đã cuộn xuống ----------
{
  const header = document.querySelector(".site-header");
  const onScroll = () => header.classList.toggle("scrolled", window.scrollY > 10);
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("load", onScroll);
  onScroll();
}

// ---------- Chữ hiện ra khi cuộn tới mỗi mục (mỗi phần tử chỉ chạy một lần, lần lượt từ trên xuống) ----------
// Đo bằng getBoundingClientRect vì IntersectionObserver tính cả clip-path của phần tử đang bị che nên không báo.
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  document.documentElement.classList.add("js-rv");
  let pending = [];
  document.querySelectorAll("main section").forEach((sec) => {
    const items = sec.querySelectorAll(":scope > h2, :scope > p, .intro .y, .team h3, .team p, .ai-sai-empty, #ai-sai-list h3, #ai-sai-list p, .steps li, .steps h3, .steps p, .note, #camera-box, .demo-side, #game-area");
    let i = 0;
    items.forEach((el) => {
      // <li> chỉ điều khiển số 01-02-03 và đường nối, chữ bên trong tự có hiệu ứng riêng
      if (el.tagName !== "LI") el.classList.add("rv");
      el.style.setProperty("--d", (el.tagName === "LI" ? i : i++) * 0.09 + "s");
      pending.push(el);
    });
  });

  let ticking = false;
  const check = () => {
    ticking = false;
    const edge = innerHeight * 0.88;
    pending = pending.filter((el) => {
      if (el.getBoundingClientRect().top >= edge) return true;
      el.classList.add("in");
      return false;
    });
    if (!pending.length) window.removeEventListener("scroll", onScroll);
  };
  const onScroll = () => {
    if (!ticking) { ticking = true; requestAnimationFrame(check); }
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  check();
  window.addEventListener("transitionend", (e) => {
    if (e.propertyName === "clip-path" && e.target.classList.contains("in")) e.target.classList.add("done");
  });
}

// ---------- Bầu trời sao: vẽ một lần, sao dày hơn dọc theo dải ngân hà ----------
{
  const canvas = document.getElementById("sky");
  const ctx = canvas.getContext("2d");
  let seed = 7;
  // số ngẫu nhiên có hạt giống cố định: sao nằm cùng chỗ mỗi lần vẽ lại
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const draw = () => {
    const dpr = window.devicePixelRatio || 1;
    const w = innerWidth, h = innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    seed = 7;

    const count = Math.round((w * h) / 800);
    const angle = (-28 * Math.PI) / 180; // cùng góc nghiêng với .milkyway
    const cx = w / 2, cy = h / 2, diag = Math.hypot(w, h);

    for (let i = 0; i < count; i++) {
      let x = rnd() * w, y = rnd() * h;
      if (rnd() < 0.5) { // một nửa số sao nằm dọc dải ngân hà
        const t = (rnd() - 0.5) * diag;
        const off = (rnd() + rnd() + rnd() - 1.5) * Math.min(w, h) * 0.16;
        x = cx + t * Math.cos(angle) - off * Math.sin(angle);
        y = cy + t * Math.sin(angle) + off * Math.cos(angle);
      }
      const r = rnd() < 0.97 ? rnd() * 0.9 + 0.2 : rnd() * 1.1 + 1;
      const alpha = rnd() * 0.7 + 0.25;
      const warm = rnd() < 0.15;
      ctx.fillStyle = warm ? `rgba(255,220,170,${alpha})` : `rgba(235,238,255,${alpha})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      if (r > 1.3) { // sao sáng có quầng
        const g = ctx.createRadialGradient(x, y, 0, x, y, r * 5);
        g.addColorStop(0, `rgba(255,240,215,${alpha * 0.35})`);
        g.addColorStop(1, "rgba(255,240,215,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r * 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  draw();
  window.addEventListener("resize", draw);
}
