/**
 * 2027 대한심장학회 기초과학연구회 동계심포지엄
 * ------------------------------------------------
 * 수정이 잦은 설정은 아래 CONFIG만 바꾸면 됩니다.
 */

const CONFIG = {
  /**
   * 초록집 PDF 준비 여부
   * - false : 버튼 유지 + Coming Soon 안내 (현재 편집본 준비 중)
   * - true  : ./assets/abstract-book.pdf 실제 다운로드 연결
   *
   * 확정본을 assets/abstract-book.pdf 로 올린 뒤 true 로 바꾸세요.
   */
  ABSTRACT_BOOK_READY: false,

  /** 초록집 파일 경로 (상대 경로 유지) */
  ABSTRACT_BOOK_PATH: "./assets/abstract-book.pdf",

  /**
   * Venue & Floor Plan 이미지 후보 경로
   * - assets 폴더에 파일을 넣으면 자동으로 표시됩니다.
   * - png / jpg 모두 시도합니다.
   */
  FLOOR_PLAN_CANDIDATES: ["./assets/floor-plan.png", "./assets/floor-plan.jpg"],
  BOOTH_LAYOUT_CANDIDATES: ["./assets/booth-layout.png", "./assets/booth-layout.jpg"],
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

/* ---------- 초록집 다운로드 / Coming Soon ---------- */
function initAbstractBook() {
  const downloadBtn = document.querySelector("#abstract-download");
  const comingSoon = document.querySelector("#abstract-coming-soon");
  if (!downloadBtn || !comingSoon) return;

  if (CONFIG.ABSTRACT_BOOK_READY) {
    // 준비 완료: 실제 PDF 링크로 전환
    const link = document.createElement("a");
    link.className = "btn btn-primary";
    link.id = "abstract-download";
    link.href = CONFIG.ABSTRACT_BOOK_PATH;
    link.setAttribute("download", "");
    link.textContent = "초록집 PDF 다운로드";
    downloadBtn.replaceWith(link);
    comingSoon.hidden = true;
    return;
  }

  // 편집본 준비 중: 버튼은 유지하고 Coming Soon 안내
  downloadBtn.classList.add("is-coming-soon");
  comingSoon.hidden = false;

  downloadBtn.addEventListener("click", () => {
    comingSoon.classList.add("is-highlight");
    comingSoon.scrollIntoView({ behavior: "smooth", block: "nearest" });
    window.setTimeout(() => comingSoon.classList.remove("is-highlight"), 1800);
  });
}

/* ---------- Venue & Floor Plan ---------- */
function initFloorPlanSection() {
  const section = document.querySelector("#floor-plan");
  if (!section) return;

  initPlanTabs(section);
  initPlanModal();

  // Floor Plan / Booth Layout 이미지 자동 탐지
  setupPlanMedia("floor", CONFIG.FLOOR_PLAN_CANDIDATES, "Floor Plan — 행사장 안내도");
  setupPlanMedia("booth", CONFIG.BOOTH_LAYOUT_CANDIDATES, "Booth Layout — 부스배치도");
}

function initPlanTabs(section) {
  const tabs = [...section.querySelectorAll("[data-plan-tab]")];
  const panels = [...section.querySelectorAll("[data-plan-panel]")];
  const jumps = [...section.querySelectorAll("[data-plan-jump]")];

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

  jumps.forEach((btn) => {
    btn.addEventListener("click", () => {
      activate(btn.dataset.planJump);
      section.scrollIntoView({ behavior: "smooth", block: "start" });
    });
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
  const status = document.querySelector(`[data-plan-status="${key}"]`);
  if (!media) return;

  const empty = media.querySelector("[data-plan-empty]");
  const zoomBtn = media.querySelector("[data-plan-zoom]");
  const img = media.querySelector("[data-plan-img]");
  const found = await findFirstExistingImage(candidates);

  if (!found) {
    if (empty) empty.hidden = false;
    if (zoomBtn) zoomBtn.hidden = true;
    if (status) {
      status.textContent = "Coming Soon";
      status.classList.add("coming-soon");
      status.classList.remove("is-ready");
    }
    return;
  }

  if (empty) empty.hidden = true;
  if (zoomBtn) zoomBtn.hidden = false;
  if (img) {
    img.src = found;
    img.alt = altText;
  }
  if (status) {
    status.textContent = "Ready";
    status.classList.remove("coming-soon");
    status.classList.add("is-ready");
  }

  if (zoomBtn) {
    zoomBtn.addEventListener("click", () => openPlanModal(found, altText));
  }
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

  image.src = src;
  image.alt = altText;
  openLink.href = src;
  modal.hidden = false;
  document.body.style.overflow = "hidden";
}

function closePlanModal() {
  const modal = document.querySelector("#plan-modal");
  if (!modal) return;
  modal.hidden = true;
  document.body.style.overflow = "";
}
