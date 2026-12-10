/**
 * arflow.co — landing page behaviour
 * 1. Config  2. Helpers  3. Video frames + loading screen  4. Fullscreen  5. Forms & CTAs
 */

// 1. Config -------------------------------------------------------------------
const CONFIG = {
  whatsapp: "6289660481186", // country code first, no "+" or spaces
  email: "domain@example.com",
  maxLoadWait: 20000, // ms: the page opens anyway if a video fails or is slow
  fullscreenButtonVisibleMs: 3000, // touch: how long the button stays after a tap
};

const MESSAGES = {
  question: "Hi, I have a question about a motion design project.",
  intro: "Hi, I’d like to start a project.",
  labels: {
    name: "Name",
    email: "Email",
    company: "Company/product",
    deadline: "Target deadline",
    projectType: "Project type",
    package: "Package",
    materials: "Materials",
    summary: "Summary",
    reference: "Reference",
  },
};

const FULLSCREEN_ICON =
  '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 6.5V2h4.5M11.5 2H16v4.5M16 11.5V16h-4.5M6.5 16H2v-4.5"/></svg>';

// 2. Helpers ------------------------------------------------------------------
const root = document.documentElement;
const form = document.getElementById("brief");
const prefersReducedMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
).matches;

const openWhatsApp = (text) => {
  const url = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`;
  window.open(url, "_blank", "noopener");
};

// 3. Video frames + loading screen --------------------------------------------
const frames = [...document.querySelectorAll("[data-video]")];
const loaderFill = document.getElementById("loaderFill");
const loaderText = document.getElementById("loaderText");

/** Builds an iframe (YouTube/Vimeo link) or a muted looping <video> inside a frame. */
function createPlayer(frame, src, onStarted) {
  const youtube = src.match(/(?:youtu\.be\/|[?&]v=|shorts\/)([\w-]{11})/);
  const vimeo = src.match(/vimeo\.com\/(\d+)/);

  if (youtube || vimeo) {
    const iframe = document.createElement("iframe");
    iframe.src = youtube
      ? `https://www.youtube-nocookie.com/embed/${youtube[1]}?autoplay=1&mute=1&loop=1&playlist=${youtube[1]}&playsinline=1`
      : `https://player.vimeo.com/video/${vimeo[1]}?autoplay=1&muted=1&loop=1`;
    iframe.allow = "autoplay; fullscreen; picture-in-picture";
    iframe.title = "Video";
    iframe.addEventListener("load", onStarted);
    frame.classList.add("is-playing");
    return iframe;
  }

  const isHero = frame.classList.contains("hero__reel");
  const video = Object.assign(document.createElement("video"), {
    src,
    muted: true,
    loop: true,
    playsInline: true,
    preload: "auto",
    autoplay: !prefersReducedMotion,
    controls: isHero || prefersReducedMotion,
  });
  video.addEventListener("loadeddata", () => {
    frame.classList.add("is-playing");
    if (prefersReducedMotion) onStarted();
  });
  video.addEventListener("playing", onStarted, { once: true });
  video.addEventListener("error", () => {
    // missing file: keep the placeholder
    video.remove();
    onStarted();
  });
  video.addEventListener("webkitbeginfullscreen", () =>
    setFullscreenState(video, true),
  ); // iPhone
  video.addEventListener("webkitendfullscreen", () =>
    setFullscreenState(video, false),
  );
  return video;
}

/** Loads one frame. Resolves when it plays, fails, or autoplay is blocked. */
function loadFrame(frame) {
  return new Promise((resolve) => {
    const src = (frame.dataset.video || "").trim();
    if (!src) return resolve();

    const player = createPlayer(frame, src, resolve);
    player.classList.add("media__player");
    frame.append(player);
    // The hero keeps its native player controls (which already include fullscreen)
    if (!frame.classList.contains("hero__reel")) {
      frame.append(createFullscreenButton(frame));
      revealButtonOnTouch(frame);
    }

    if (player.tagName === "VIDEO" && !prefersReducedMotion) {
      player.play().catch(() => {
        // autoplay blocked: show controls, don't block the page
        player.controls = true;
        resolve();
      });
    }
  });
}

function initLoadingScreen() {
  let loaded = 0;
  let opened = false;

  const open = () => {
    if (opened) return;
    opened = true;
    root.classList.add("is-loaded");
    pauseVideosOutOfView();
  };
  const onFrameReady = () => {
    loaded += 1;
    const percent = Math.round((loaded / frames.length) * 100);
    loaderFill.style.width = `${percent}%`;
    loaderText.textContent = `Loading ${percent}%`;
    if (loaded === frames.length) setTimeout(open, 350);
  };

  if (!frames.length) return open();
  frames.forEach((frame) => loadFrame(frame).then(onFrameReady));
  setTimeout(open, CONFIG.maxLoadWait);
}

/** Saves battery and data: pause videos that scroll away, resume when visible. */
function pauseVideosOutOfView() {
  if (prefersReducedMotion) return;
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        const video = target.querySelector("video.media__player");
        if (!video) return;
        if (isIntersecting)
          video.play().catch(() => {
            video.controls = true;
          });
        else video.pause();
      });
    },
    { threshold: 0.25 },
  );
  frames.forEach((frame) => observer.observe(frame));
}

// 4. Fullscreen ---------------------------------------------------------------
let fullscreenVideo = null;

function createFullscreenButton(frame) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "media__fullscreen";
  button.setAttribute("aria-label", "Fullscreen");
  button.innerHTML = FULLSCREEN_ICON;
  button.addEventListener("click", () =>
    toggleFullscreen(frame.querySelector(".media__player")),
  );
  return button;
}

/** Touch screens have no hover: a tap on the frame shows the button for a few seconds. */
function revealButtonOnTouch(frame) {
  let timer;
  frame.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse") return;
    frame.classList.add("show-controls");
    clearTimeout(timer);
    timer = setTimeout(
      () => frame.classList.remove("show-controls"),
      CONFIG.fullscreenButtonVisibleMs,
    );
  });
}

function toggleFullscreen(player) {
  if (!player) return;
  if (document.fullscreenElement || document.webkitFullscreenElement) {
    (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    return;
  }
  const request = player.requestFullscreen || player.webkitRequestFullscreen;
  if (request) request.call(player);
  else if (player.webkitEnterFullscreen) player.webkitEnterFullscreen(); // iPhone
}

/** Fullscreen turns sound and controls on; leaving restores the silent loop. */
function setFullscreenState(video, active) {
  if (video?.tagName !== "VIDEO") return;
  const keepControls = video.closest(".hero__reel") || prefersReducedMotion;
  video.muted = !active;
  video.controls = active || Boolean(keepControls);
}

function handleFullscreenChange() {
  const element =
    document.fullscreenElement || document.webkitFullscreenElement;
  if (element) {
    fullscreenVideo = element;
    setFullscreenState(element, true);
  } else if (fullscreenVideo) {
    setFullscreenState(fullscreenVideo, false);
    fullscreenVideo = null;
  }
}
document.addEventListener("fullscreenchange", handleFullscreenChange);
document.addEventListener("webkitfullscreenchange", handleFullscreenChange);

// 5. Forms & CTAs -------------------------------------------------------------
document.querySelector("[data-whatsapp]").addEventListener("click", (event) => {
  event.preventDefault();
  openWhatsApp(MESSAGES.question);
});

document.querySelector("[data-email-link]").href = `mailto:${CONFIG.email}`;

// "Choose package" buttons preselect the matching option in the form
document.querySelectorAll("[data-package]").forEach((button) => {
  button.addEventListener("click", () => {
    form.elements.package.value = button.dataset.package;
  });
});

// "Nothing yet" cannot be combined with other materials
const materials = [...form.querySelectorAll('input[name="materials"]')];
const exclusive = form.querySelector("[data-exclusive]");
materials.forEach((input) => {
  input.addEventListener("change", () => {
    if (!input.checked) return;
    materials.forEach((other) => {
      if (other !== input && (input === exclusive || other === exclusive))
        other.checked = false;
    });
  });
});

// Send the brief to WhatsApp (native browser validation runs first)
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const value = (key) => data.getAll(key).join(", ") || "-";
  const lines = Object.entries(MESSAGES.labels).map(
    ([key, label]) => `${label}: ${value(key)}`,
  );
  openWhatsApp([MESSAGES.intro, "", ...lines].join("\n"));
});

initLoadingScreen();
