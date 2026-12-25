/* ECMIS — โครงหน้าขั้นตอนแบบเดียวกันทุกหน้า (2026-12-24, ห่อการ์ดอัตโนมัติ 2026-12-25) ใช้คู่กับ ecmis-page-frame.css
   ลำดับในหน้า: แถบขั้นตอน → ข้อมูลขั้นก่อนหน้า (พับ) → งานของขั้นนี้ (กาง) → ปุ่มท้ายหน้า
   - การ์ดที่ยังพับไม่ได้ (ไม่มี data-prev-step) ถูกห่อเป็นส่วนพับได้ให้เอง ใช้ชื่อและป้ายจากหัวการ์ดเดิม
     (data-pf-closed ที่การ์ด = พับไว้ก่อน)
   - ปุ่ม "ขยายทั้งหมด / ย่อทั้งหมด" เหนือส่วนแรก (หน้าที่มีส่วนพับได้ตั้งแต่ 2 ส่วน)
   - ปุ่มท้ายฟอร์มย้ายออกมาอยู่ท้ายหน้า ⇒ พับส่วนไหนอยู่ก็ยังกดได้
   - เอกสารคู่ฟอร์มแบบ .l2-split ลากปรับสัดส่วนได้ (ต้องโหลด ecmis-split.js + ecmis-10-3-paper.css)
   ECMISPageFrame.warn(fieldId, text) — แจ้งช่องที่กรอกไม่ครบ กางส่วนที่ช่องนั้นอยู่ แล้วโฟกัสให้
   ต้องโหลดหลัง ecmis-shell.js (ใช้ส่วนพับได้ของ ECMISPrevStep) */
(function (global) {
  "use strict";
  if (global.ECMISPageFrame) return;

  const doc = global.document;
  const MIN_SECTIONS_FOR_TOOLS = 2;
  const SPLIT = ".l2-split, .l3-split";
  const HEAD = ".form-card-header";
  const FIELD =
    "input:not([type=hidden]):not([readonly]):not([disabled]), select:not([disabled]), textarea:not([readonly]):not([disabled])";
  const SKIP = "details.prev-step, .pf-flat, dialog, [role='dialog'], .modal, .dash-modal-overlay";
  const autoUnits = new Set(); /* ส่วนที่ไฟล์นี้ห่อเอง — ชื่อ/ป้ายตามหัวการ์ดที่หน้าเขียนใหม่ */
  let hoisted = null; /* { bar, card, box } ปุ่มที่ย้ายไปท้ายหน้า */

  /* ------------------------------------------------------------------ หัวการ์ด → ชื่อ ป้าย ข้อความกำกับ */
  function textOf(el) {
    return el ? el.textContent.replace(/\s+/g, " ").trim() : "";
  }

  function headParts(card) {
    const head = card.querySelector(HEAD);
    if (!head) return null;
    const badges = Array.from(head.querySelectorAll(".badge")).filter(function (b) {
      return !b.classList.contains("d-none") && !b.hidden && b.style.display !== "none";
    });
    const labels = Array.from(head.children).filter(function (el) {
      return !el.matches(".badge, button") && !el.querySelector("button, .badge, input, select");
    });
    const title = textOf(labels[0]);
    const badge = badges.map(textOf).filter(function (t) { return t && t !== "-"; }).join(" · ");
    return title ? { head: head, title: title, tag: badge, hint: labels.slice(1).map(textOf).join(" ") } : null;
  }

  function isShown(el) {
    return el.getClientRects().length > 0;
  }

  /* หัวการ์ดที่มีปุ่ม — คงปุ่มไว้เป็นแถบเครื่องมือ ซ่อนเฉพาะชื่อและป้ายที่ขึ้นไปอยู่บนหัวส่วนแล้ว */
  function keepHeadTools(head) {
    const hasTools = !!head.querySelector("button, a.btn, select, input");
    head.classList.toggle("pf-head-tools", hasTools);
  }

  /* ------------------------------------------------------------------ ห่อการ์ดเป็นส่วนพับได้ */
  /* การ์ดเดียวในกล่องที่มี id = หน้าเขียนทับ innerHTML ของกล่องนั้น ⇒ ห่อที่กล่อง ไม่ใช่ตัวการ์ด */
  function unitOf(card) {
    const unit = card.closest(SPLIT) || card;
    const parent = unit.parentElement;
    const isOwnBox = parent.id && parent.id !== "pageBody" && !parent.matches(".content") && parent.children.length === 1;
    return isOwnBox ? parent : unit;
  }

  /* งานของขั้นนี้ = มีปุ่มท้ายฟอร์ม หรือมีช่องให้กรอกอยู่จริง (ไม่นับฟอร์มแก้ไขที่ยังซ่อนอยู่) */
  function isCurrentUnit(unit) {
    if (unit.querySelector(".form-actions")) return true;
    const fields = Array.from(unit.querySelectorAll(FIELD));
    return isShown(unit) ? fields.some(isShown) : fields.length > 0;
  }

  function wrapCard(card) {
    const parts = headParts(card);
    if (!parts) return;
    const unit = unitOf(card);
    if (unit.hasAttribute("data-prev-step")) return;
    unit.setAttribute("data-prev-step", parts.title);
    if (parts.hint) unit.setAttribute("data-prev-step-hint", parts.hint);
    if (isCurrentUnit(unit)) {
      unit.setAttribute("data-prev-step-current", "");
    } else {
      if (!card.hasAttribute("data-pf-closed")) unit.setAttribute("data-prev-step-open", "");
      unit.setAttribute("data-prev-step-hide-head", "");
      if (!parts.hint) unit.setAttribute("data-prev-step-hint", "ข้อมูลประกอบ");
    }
    autoUnits.add(unit);
    global.ECMISPrevStep.collapse(unit.parentNode);
  }

  function wrapCards() {
    doc.querySelectorAll(".content .form-card").forEach(function (card) {
      if (card.closest(SKIP) || card.parentElement.closest(".form-card")) return;
      wrapCard(card);
    });
  }

  function syncHead(unit) {
    if (!unit.isConnected) {
      autoUnits.delete(unit);
      return;
    }
    const card = unit.matches(".form-card") ? unit : unit.querySelector(".form-card");
    const parts = card && headParts(card);
    const box = unit.closest("details.prev-step");
    if (!parts || !box) return;
    const title = box.querySelector(":scope > summary .prev-step-title");
    const tag = box.querySelector(":scope > summary .prev-step-tag");
    if (title.textContent !== parts.title) title.textContent = parts.title;
    if ((tag ? tag.textContent : "") !== parts.tag) global.ECMISPrevStep.setTag(unit, parts.tag);
    keepHeadTools(parts.head);
  }

  /* ------------------------------------------------------------------ ปุ่มเหนือส่วนแรก + ปุ่มท้ายหน้า */
  function toolButton(text, onClick) {
    const b = doc.createElement("button");
    b.type = "button";
    b.textContent = text;
    b.addEventListener("click", onClick);
    return b;
  }

  function addTools() {
    const boxes = doc.querySelectorAll(".content details.prev-step");
    if (boxes.length < MIN_SECTIONS_FOR_TOOLS || doc.querySelector(".acc-tools")) return;
    const placed = doc.querySelector(".pf-tools");
    if (placed) {
      /* หน้าแทรกส่วนใหม่ไว้บนสุดทีหลัง — เลื่อนปุ่มตามไปเหนือส่วนแรก */
      if (placed.nextElementSibling !== boxes[0]) boxes[0].parentNode.insertBefore(placed, boxes[0]);
      return;
    }
    const tools = doc.createElement("div");
    tools.className = "pf-tools";
    tools.appendChild(toolButton("ขยายทั้งหมด", global.ECMISPrevStep.openAll));
    tools.appendChild(toolButton("ย่อทั้งหมด", global.ECMISPrevStep.closeAll));
    boxes[0].parentNode.insertBefore(tools, boxes[0]);
  }

  /* กดปุ่มขณะพับส่วนของขั้นนี้ไว้ — กางก่อน ให้หน้าแจ้งเตือนแล้วโฟกัสช่องที่ขาดได้ */
  function openCurrent() {
    doc.querySelectorAll(".prev-step--current").forEach(function (box) { box.open = true; });
  }

  /* แถบปุ่มที่หน้าวางไว้นอกการ์ดอยู่แล้ว — หน้าตาเดียวกับแถบที่ย้ายมา */
  function styleLooseActions() {
    doc.querySelectorAll(".content .form-actions:not(.pf-actions)").forEach(function (bar) {
      if (!bar.closest(".form-card, details")) bar.classList.add("pf-actions");
    });
  }

  /* หน้าเขียนการ์ดใหม่ทั้งใบ = ปุ่มชุดเดิมหมดอายุ */
  function dropStaleActions() {
    if (!hoisted || (hoisted.card.isConnected && hoisted.bar.isConnected)) return;
    hoisted.bar.remove();
    hoisted = null;
  }

  /* ย้ายเฉพาะเมื่อมีชุดปุ่มเดียวในขั้นปัจจุบัน — หลายชุด = ปุ่มของแต่ละเอกสาร คงไว้ที่เดิม */
  function hoistActions() {
    const bars = Array.from(doc.querySelectorAll(".prev-step--current .form-actions")).filter(isShown);
    if (hoisted || bars.length !== 1) return;
    const bar = bars[0];
    const box = bar.closest("details.prev-step");
    const siblings = box.parentNode.querySelectorAll(":scope > details.prev-step");
    const last = siblings[siblings.length - 1];
    hoisted = { bar: bar, box: box, card: bar.closest(".form-card") || box };
    bar.classList.add("pf-actions");
    bar.addEventListener("click", openCurrent, true);
    last.parentNode.insertBefore(bar, last.nextSibling);
    const syncHidden = function () { bar.classList.toggle("pf-off", box.hidden); };
    syncHidden();
    new global.MutationObserver(syncHidden).observe(box, { attributes: true, attributeFilter: ["hidden"] });
  }

  /* ------------------------------------------------------------------ เอกสารคู่ฟอร์มแบบเดิม (.l2-split) */
  function enhanceSplits() {
    if (!global.ECMISSplit) return;
    doc.querySelectorAll(".content .l2-split").forEach(function (split) {
      const form = split.querySelector(":scope > .l2-split-form");
      const paper = split.querySelector(":scope > .l2-split-preview");
      if (!form || !paper || split.dataset.l3Resizable) return;
      split.classList.add("l3-split", "l3-split--doc");
      form.classList.add("l3-split-form");
      paper.classList.add("l3-split-preview");
      global.ECMISSplit.enhance(split, form, paper);
    });
  }

  /* ------------------------------------------------------------------ แจ้งช่องที่กรอกไม่ครบ */
  function reveal(field) {
    if (global.ECMISPrevStep) global.ECMISPrevStep.openFor(field);
    if (global.ECMISIntakeAccordion) global.ECMISIntakeAccordion.reveal(field);
  }

  function warn(fieldId, text) {
    const field = doc.getElementById(fieldId);
    if (field) reveal(field);
    /* ช่องวันที่จริงถูกซ่อนหลังช่องแสดงผล พ.ศ. (id + "_th") */
    const target = doc.getElementById(fieldId + "_th") || field;
    return global.Swal.fire({
      icon: "warning",
      title: "ข้อมูลไม่ครบถ้วน",
      text: text,
      confirmButtonText: "ตกลง",
      confirmButtonColor: "#1e3a8a",
      returnFocus: false,
      didClose: function () { if (target) target.focus(); },
    });
  }

  /* ------------------------------------------------------------------ เริ่มทำงาน */
  function arrange() {
    enhanceSplits();
    wrapCards();
    autoUnits.forEach(syncHead);
    addTools();
    dropStaleActions();
    hoistActions();
    styleLooseActions();
  }

  /* ปุ่มกล่องข้อความที่หน้าไม่ได้ระบุคำไว้ ใช้คำไทยแทน OK / Cancel */
  function useThaiDialogButtons() {
    const Swal = global.Swal;
    if (!Swal || Swal.isThaiDefault) return;
    const fire = Swal.fire;
    Swal.fire = function (first, text, icon) {
      const options = first && typeof first === "object" ? first : { title: first, html: text, icon: icon };
      return fire.call(this, Object.assign({ confirmButtonText: "ตกลง", cancelButtonText: "ยกเลิก" }, options));
    };
    Swal.isThaiDefault = true;
  }

  /* การ์ดที่หน้าสร้างหรือเขียนทับทีหลัง — จัดซ้ำรอบเดียวต่อการเปลี่ยนแปลงหนึ่งชุด */
  function watch() {
    const content = doc.querySelector(".content");
    if (!content || !global.MutationObserver) return;
    let isQueued = false;
    new global.MutationObserver(function () {
      if (isQueued) return;
      isQueued = true;
      global.setTimeout(function () {
        isQueued = false;
        arrange();
      }, 0);
    }).observe(content, { childList: true, subtree: true });
  }

  function mount() {
    doc.body.classList.add("ecmis-frame");
    useThaiDialogButtons();
    /* รอให้สคริปต์ของหน้าเติมข้อมูลเสร็จก่อน (ลงทะเบียน DOMContentLoaded ทีหลังไฟล์นี้) */
    global.setTimeout(function () {
      arrange();
      watch();
    }, 0);
  }

  global.ECMISPageFrame = { warn: warn, reveal: reveal };

  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", mount);
  else mount();
})(window);
