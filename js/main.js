/**
 * 2027 대한심장학회 기초과학연구회 동계심포지엄
 * ------------------------------------------------
 * 수정이 잦은 설정은 아래 CONFIG만 바꾸면 됩니다.
 */

const CONFIG = {
  /**
   * 초록집 PDF 준비 여부
   * - false : 버튼 유지 + Coming Soon 안내
   * - true  : Google Drive 초록집 링크로 연결
   */
  ABSTRACT_BOOK_READY: true,

  /** 초록집 파일 경로 (Google Drive) */
  ABSTRACT_BOOK_PATH: "https://drive.google.com/file/d/1gLqyvE1Nykv6qnlYJ5E8oIYWOIqnARAh/view?usp=drive_link",

  /**
   * Venue & Floor Plan 이미지 후보 경로
   * - assets 폴더에 파일을 넣으면 자동으로 표시됩니다.
   * - png / jpg 모두 시도합니다.
   */
  FLOOR_PLAN_B1_CANDIDATES: ["./assets/floor-plan-b1.jpg", "./assets/floor-plan-b1.png"],
  FLOOR_PLAN_1F_CANDIDATES: ["./assets/floor-plan-1f.jpg", "./assets/floor-plan-1f.png"],
};

document.addEventListener("DOMContentLoaded", () => {
  initMobileNav();
  initActiveNavOnScroll();
  initAbstractBook();
  initSmoothCloseOnNavClick();
  initFloorPlanSection();
});

/* ---------- 모바일 내비게이션 ---------- */
function initMobileNav() {
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.querySelector("#site-nav");
  if (!toggle || !nav) return;

  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "메뉴 닫기" : "메뉴 열기");
  });
}

function initSmoothCloseOnNavClick() {
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.querySelector("#site-nav");
  if (!nav) return;

  nav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      nav.classList.remove("is-open");
      if (toggle) {
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-label", "메뉴 열기");
      }
    });
  });
}

/* ---------- 스크롤 시 현재 섹션 메뉴 강조 ---------- */
function initActiveNavOnScroll() {
  const links = [...document.querySelectorAll(".site-nav a[href^='#']")];
  const map = links
    .map((link) => {
      const id = link.getAttribute("href");
      const section = id ? document.querySelector(id) : null;
      return section ? { link, section } : null;
    })
    .filter(Boolean);

  if (!map.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const current = map.find((item) => item.section === entry.target);
        if (!current) return;
        links.forEach((link) => link.classList.remove("is-active"));
        current.link.classList.add("is-active");
      });
    },
    {
      rootMargin: "-40% 0px -50% 0px",
      threshold: 0.01,
    }
  );

  map.forEach(({ section }) => observer.observe(section));
}

/* ---------- 초록집 다운로드 ---------- */
function initAbstractBook() {
  const downloadBtn = document.querySelector("#abstract-download");
  if (!downloadBtn) return;

  if (CONFIG.ABSTRACT_BOOK_READY) {
    // HTML에 이미 Google Drive 링크가 있으면 속성만 맞춰 둔다
    if (downloadBtn.tagName === "A") {
      downloadBtn.href = CONFIG.ABSTRACT_BOOK_PATH;
      downloadBtn.setAttribute("target", "_blank");
      downloadBtn.setAttribute("rel", "noopener noreferrer");
      downloadBtn.removeAttribute("download");
      downloadBtn.classList.remove("is-coming-soon");
      return;
    }

    const link = document.createElement("a");
    link.className = "btn btn-primary";
    link.id = "abstract-download";
    link.href = CONFIG.ABSTRACT_BOOK_PATH;
    link.setAttribute("target", "_blank");
    link.setAttribute("rel", "noopener noreferrer");
    link.textContent = "초록집 PDF 다운로드";
    downloadBtn.replaceWith(link);
    return;
  }

  downloadBtn.classList.add("is-coming-soon");
}

/* ---------- Venue & Floor Plan ---------- */
function initFloorPlanSection() {
  const section = document.querySelector("#floor-plan");
  if (!section) return;

  initPlanTabs(section);
  initPlanModal();

  // 지하 1층 / 1층 행사장 안내도 자동 탐지
  setupPlanMedia("b1", CONFIG.FLOOR_PLAN_B1_CANDIDATES, "지하 1층 행사장 안내도 — 베어홀 · 부스 I");
  setupPlanMedia("1f", CONFIG.FLOOR_PLAN_1F_CANDIDATES, "1층 행사장 안내도 — 출입구 · 부스 II");
}

function initPlanTabs(section) {
  const tabs = [...section.querySelectorAll("[data-plan-tab]")];
  const panels = [...section.querySelectorAll("[data-plan-panel]")];

  const activate = (key) => {
    tabs.forEach((tab) => {
      const on = tab.dataset.planTab === key;
      tab.classList.toggle("is-active", on);
      tab.setAttribute("aria-selected", String(on));
    });
    panels.forEach((panel) => {
      const on = panel.dataset.planPanel === key;
      panel.classList.toggle("is-active", on);
      panel.hidden = !on;
    });
  };

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => activate(tab.dataset.planTab));
  });
}

function probeImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(src);
    img.onerror = () => resolve(null);
    img.src = `${src}?v=${Date.now()}`; // 캐시로 인한 오탐 방지(배포 시에도 안전)
  });
}

async function findFirstExistingImage(candidates) {
  for (const src of candidates) {
    const found = await probeImage(src);
    if (found) return found.split("?")[0];
  }
  return null;
}

async function setupPlanMedia(key, candidates, altText) {
  const media = document.querySelector(`[data-plan-media="${key}"]`);
  if (!media) return;

  const empty = media.querySelector("[data-plan-empty]");
  // 기존에 남아 있을 수 있는 빈 이미지 버튼은 제거
  media.querySelectorAll("[data-plan-zoom]").forEach((el) => el.remove());

  const found = await findFirstExistingImage(candidates);

  if (!found) {
    if (empty) empty.hidden = false;
    return;
  }

  // 이미지가 있을 때만 img 태그를 생성 (빈 src 노출 방지)
  if (empty) empty.hidden = true;

  const zoomBtn = document.createElement("button");
  zoomBtn.type = "button";
  zoomBtn.className = "plan-image-btn";
  zoomBtn.setAttribute("data-plan-zoom", "");
  zoomBtn.setAttribute("aria-label", `${altText} 크게 보기`);

  const img = document.createElement("img");
  img.src = found;
  img.alt = altText;

  const hint = document.createElement("span");
  hint.className = "plan-zoom-hint";
  hint.textContent = "클릭하여 크게 보기";

  zoomBtn.append(img, hint);
  zoomBtn.addEventListener("click", () => openPlanModal(found, altText));
  media.appendChild(zoomBtn);
}

function initPlanModal() {
  const modal = document.querySelector("#plan-modal");
  if (!modal) return;

  modal.querySelectorAll("[data-plan-modal-close]").forEach((el) => {
    el.addEventListener("click", closePlanModal);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !modal.hidden) closePlanModal();
  });
}

function openPlanModal(src, altText) {
  const modal = document.querySelector("#plan-modal");
  const image = document.querySelector("#plan-modal-image");
  const openLink = document.querySelector("#plan-modal-open");
  if (!modal || !image || !openLink) return;

  image.hidden = false;
  image.src = src;
  image.alt = altText;
  openLink.href = src;
  modal.hidden = false;
  document.body.style.overflow = "hidden";
}

function closePlanModal() {
  const modal = document.querySelector("#plan-modal");
  const image = document.querySelector("#plan-modal-image");
  if (!modal) return;
  modal.hidden = true;
  if (image) {
    image.removeAttribute("src");
    image.hidden = true;
    image.alt = "";
  }
  document.body.style.overflow = "";
}
