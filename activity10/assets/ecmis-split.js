/* ECMIS — เส้นแบ่งฟอร์ม | เอกสาร ที่ลากปรับสัดส่วนได้ (2026-12-24)
   ย้ายมาจาก enhanceSplit ใน ecmis-10-3-docs.js ให้ทุกกระบวนงานใช้ร่วมกัน และจำสัดส่วนล่าสุดของผู้ใช้
   ECMISSplit.enhance(split, form, doc)
     split = กล่อง grid 2 ช่อง (.l3-split.l3-split--doc) · form = ช่องฟอร์ม (ซ้าย) · doc = ช่องเอกสาร (ขวา)
   ลากเส้นแบ่ง / ลูกศรซ้าย-ขวา = ปรับขนาด (ฝั่งละอย่างน้อย 380px) · ดับเบิลคลิก = กลับครึ่ง-ครึ่ง
   ปุ่ม « » = ขยายฝั่งเดียวเต็มความกว้าง (กดอีกฝั่งเพื่อกลับสองฝั่ง) · จอ ≤1024px วางซ้อน (CSS) */
(function (global) {
  "use strict";
  if (global.ECMISSplit) return;

  const STORE_KEY = "ecmis_split_ratio";
  const MIN_PX = 380;
  const KEY_STEP_PX = 24;
  const DIVIDER_TRACK_PX = 22; /* เส้นแบ่ง 14px + ช่องว่างสองข้าง 4px (ecmis-10-3-paper.css) */
  const LEFT_VAR = "--l3-split-left";

  /* สัดส่วนฝั่งซ้าย 0–1 ที่ใช้ได้ — ค่าอื่นคืน null */
  function parseRatio(raw) {
    const n = Number(raw);
    return raw !== null && raw !== "" && isFinite(n) && n > 0 && n < 1 ? n : null;
  }

  /* ความกว้างที่ลาก (px) → สัดส่วนที่ทั้งสองฝั่งยังไม่แคบกว่า MIN_PX; กล่องแคบเกินไป = null */
  function ratioFromPx(px, total) {
    const max = total - DIVIDER_TRACK_PX - MIN_PX;
    if (max < MIN_PX) return null;
    return Math.min(max, Math.max(MIN_PX, px)) / total;
  }

  function columnCss(ratio) {
    const pct = Math.round(ratio * 10000) / 100;
    return "clamp(" + MIN_PX + "px, " + pct + "%, calc(100% - " + (MIN_PX + DIVIDER_TRACK_PX) + "px))";
  }

  function readRatio() {
    try {
      return parseRatio(global.localStorage.getItem(STORE_KEY));
    } catch (e) {
      return null; /* localStorage ถูกบล็อก — ใช้ครึ่ง-ครึ่ง */
    }
  }

  function writeRatio(ratio) {
    try {
      if (ratio === null) global.localStorage.removeItem(STORE_KEY);
      else global.localStorage.setItem(STORE_KEY, String(ratio));
    } catch (e) {
      /* จำค่าไม่ได้ — ปรับได้เฉพาะหน้านี้ */
    }
  }

  function buildDivider() {
    const divider = document.createElement("div");
    divider.className = "l3-split-divider";
    divider.innerHTML =
      '<div class="l3-split-divider-btns">' +
      '<span class="l3-split-grip" role="separator" aria-orientation="vertical" aria-label="ลากเพื่อปรับขนาดฟอร์มและเอกสาร" ' +
      'title="ลากเพื่อปรับขนาด ดับเบิลคลิกเพื่อแบ่งเท่ากัน" tabindex="0"><i class="fa-solid fa-left-right" aria-hidden="true"></i></span>' +
      '<button type="button" data-split="doc" title="ขยายเอกสารเต็มจอ" aria-label="ขยายเอกสารเต็มจอ"><i class="fa-solid fa-angles-left"></i></button>' +
      '<button type="button" data-split="form" title="ขยายฟอร์มเต็มจอ" aria-label="ขยายฟอร์มเต็มจอ"><i class="fa-solid fa-angles-right"></i></button>' +
      "</div>";
    return divider;
  }

  function enhance(split, form, doc) {
    if (!split || !form || !doc || split.dataset.l3Resizable) return;
    split.dataset.l3Resizable = "1";
    split.classList.add("is-resizable");
    const divider = buildDivider();
    split.insertBefore(divider, doc);
    const grip = divider.querySelector(".l3-split-grip");

    const isFull = function () {
      return split.classList.contains("is-full-doc") || split.classList.contains("is-full-form");
    };
    const setMode = function (mode) {
      split.classList.toggle("is-full-doc", mode === "doc");
      split.classList.toggle("is-full-form", mode === "form");
    };
    const applyRatio = function (ratio) {
      if (ratio === null) split.style.removeProperty(LEFT_VAR);
      else split.style.setProperty(LEFT_VAR, columnCss(ratio));
      grip.setAttribute("aria-valuenow", String(Math.round((ratio === null ? 0.5 : ratio) * 100)));
    };
    const resizeTo = function (px) {
      const ratio = ratioFromPx(px, split.getBoundingClientRect().width);
      if (ratio === null) return;
      applyRatio(ratio);
      writeRatio(ratio);
    };

    divider.addEventListener("click", function (e) {
      const btn = e.target.closest("[data-split]");
      if (btn) setMode(isFull() ? "" : btn.dataset.split);
    });

    divider.addEventListener("dblclick", function (e) {
      if (e.target.closest("button")) return;
      setMode("");
      applyRatio(null);
      writeRatio(null);
    });

    divider.addEventListener("pointerdown", function (e) {
      if (e.button !== 0 || e.target.closest("button") || isFull()) return;
      e.preventDefault();
      divider.setPointerCapture(e.pointerId);
      split.classList.add("is-dragging");
      const left = split.getBoundingClientRect().left;
      const move = function (ev) { resizeTo(ev.clientX - left - divider.offsetWidth / 2); };
      const up = function () {
        split.classList.remove("is-dragging");
        divider.removeEventListener("pointermove", move);
        divider.removeEventListener("pointerup", up);
        divider.removeEventListener("pointercancel", up);
      };
      divider.addEventListener("pointermove", move);
      divider.addEventListener("pointerup", up);
      divider.addEventListener("pointercancel", up);
    });

    grip.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      resizeTo(form.getBoundingClientRect().width + (e.key === "ArrowLeft" ? -KEY_STEP_PX : KEY_STEP_PX));
    });

    applyRatio(readRatio());
  }

  global.ECMISSplit = {
    STORE_KEY: STORE_KEY,
    parseRatio: parseRatio,
    ratioFromPx: ratioFromPx,
    columnCss: columnCss,
    enhance: enhance,
  };
})(typeof window !== "undefined" ? window : globalThis);
