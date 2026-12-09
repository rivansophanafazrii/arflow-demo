// ===== Ganti dengan data asli =====
const CONFIG = {
  whatsapp: "6289660481186", // format 62..., tanpa + atau spasi
  email: "domain@example.com",
};

const form = document.getElementById("brief");
// ===== Bahasa ID / EN =====
// Teks Indonesia ada di HTML, teks Inggris di atribut data-en*
const ATTRS = ["placeholder", "aria-label", "content", "value"];
const items = [];
document.querySelectorAll("*").forEach((el) => {
  if (el.hasAttribute("data-en"))
    items.push({ el, id: el.textContent, en: el.getAttribute("data-en") });
  ATTRS.forEach((attr) => {
    if (el.hasAttribute(`data-en-${attr}`))
      items.push({
        el,
        attr,
        id: el.getAttribute(attr),
        en: el.getAttribute(`data-en-${attr}`),
      });
  });
});

let lang = "en";
function setLang(next) {
  lang = next === "id" ? "id" : "en";
  items.forEach((item) => {
    if (item.attr) item.el.setAttribute(item.attr, item[lang]);
    else item.el.textContent = item[lang];
  });
  document.documentElement.lang = lang;
  document
    .querySelectorAll("[data-lang]")
    .forEach((btn) =>
      btn.setAttribute("aria-pressed", btn.dataset.lang === lang),
    );
}
document.querySelectorAll("[data-lang]").forEach((btn) =>
  btn.addEventListener("click", () => {
    setLang(btn.dataset.lang);
    try {
      localStorage.setItem("arflow-lang", lang);
    } catch (e) {} // simpan hanya pilihan pengunjung
  }),
);

// Urutan: ?lang=id di URL, lalu pilihan pengunjung, lalu Inggris
let saved;
try {
  saved = localStorage.getItem("arflow-lang");
} catch (e) {}
setLang(new URLSearchParams(location.search).get("lang") || saved);

const MSG = {
  id: {
    ask: "Halo, saya ingin tanya soal project motion design.",
    start: "Halo, saya ingin memulai project.",
    labels: [
      "Nama",
      "Email",
      "Perusahaan/produk",
      "Target deadline",
      "Jenis project",
      "Paket",
      "Materi",
      "Ringkasan",
      "Referensi",
    ],
  },
  en: {
    ask: "Hi, I have a question about a motion design project.",
    start: "Hi, I’d like to start a project.",
    labels: [
      "Name",
      "Email",
      "Company/product",
      "Target deadline",
      "Project type",
      "Package",
      "Materials",
      "Summary",
      "Reference",
    ],
  },
};

const openWA = (text) =>
  window.open(
    `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`,
    "_blank",
    "noopener",
  );

// Tombol "Chat via WhatsApp"
document.querySelector("[data-wa]").addEventListener("click", (e) => {
  e.preventDefault();
  openWA(MSG[lang].ask);
});

// Email
document.querySelector("[data-mail]").href = `mailto:${CONFIG.email}`;

// Video otomatis di setiap frame. Sumbernya diatur lewat data-video di index.html
const reduceMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
).matches;

function loadVideo(frame) {
  const src = (frame.dataset.video || "").trim();
  if (!src) return;
  const hero = frame.id === "reel"; // hanya hero yang punya kontrol (untuk menyalakan suara)
  const yt = src.match(/(?:youtu\.be\/|[?&]v=|shorts\/)([\w-]{11})/);
  const vimeo = src.match(/vimeo\.com\/(\d+)/);
  let player;
  if (yt || vimeo) {
    player = document.createElement("iframe");
    player.src = yt
      ? `https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1&mute=1&loop=1&playlist=${yt[1]}&playsinline=1`
      : `https://player.vimeo.com/video/${vimeo[1]}?autoplay=1&muted=1&loop=1`;
    player.allow = "autoplay; fullscreen; picture-in-picture";
    player.title = "Video";
    frame.classList.add("playing");
  } else {
    player = document.createElement("video");
    Object.assign(player, {
      muted: true,
      loop: true,
      playsInline: true,
      preload: "auto",
      autoplay: !reduceMotion,
      controls: hero || reduceMotion,
      src,
    });
    player.addEventListener("loadeddata", () => frame.classList.add("playing"));
    player.addEventListener("error", () => player.remove()); // file belum ada: tampilan awal tetap
  }
  player.classList.add("player");
  frame.append(player);
}

// Muat saat frame terlihat, jeda saat keluar layar (hemat kuota dan baterai)
const watcher = new IntersectionObserver(
  (entries) => {
    entries.forEach(({ target, isIntersecting }) => {
      const player = target.querySelector(".player");
      if (!player) {
        if (isIntersecting) loadVideo(target);
        return;
      }
      if (player.tagName !== "VIDEO" || reduceMotion) return;
      if (isIntersecting)
        player.play().catch(() => {
          player.controls = true;
        });
      else player.pause();
    });
  },
  { threshold: 0.25 },
);
document
  .querySelectorAll("[data-video]")
  .forEach((frame) => watcher.observe(frame));

// "Pilih paket" -> isi dropdown di form (urutan kartu = urutan opsi)
document.querySelectorAll(".plans a").forEach((btn, i) => {
  btn.addEventListener("click", () => {
    form.elements.paket.selectedIndex = i + 1;
  });
});

// "Belum ada" tidak bisa dipilih bersama materi lain
const materi = [...form.querySelectorAll('input[name="materi"]')];
const kosong = document.getElementById("mt8");
materi.forEach((m) =>
  m.addEventListener("change", () => {
    if (!m.checked) return;
    if (m === kosong)
      materi.forEach((x) => {
        if (x !== kosong) x.checked = false;
      });
    else kosong.checked = false;
  }),
);

// Kirim brief ke WhatsApp (validasi bawaan browser berjalan lebih dulu)
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const d = new FormData(form);
  const paket = form.elements.paket.selectedIndex === 0 ? "-" : d.get("paket");
  const values = [
    d.get("nama"),
    d.get("email"),
    d.get("produk"),
    d.get("deadline"),
    d.get("jenis"),
    paket,
    d.getAll("materi").join(", "),
    d.get("ringkasan"),
    d.get("referensi"),
  ];
  const lines = MSG[lang].labels.map(
    (label, i) => `${label}: ${values[i] || "-"}`,
  );
  openWA([MSG[lang].start, "", ...lines].join("\n"));
});
