/* ECMIS — ตัวอย่างไฟล์ที่แนบ แสดงใต้ช่องแนบไฟล์ทันทีที่เลือก (2026-12-25)
   PDF และรูปภาพแสดงในหน้า · ไฟล์ชนิดอื่น (Word, Excel) แจ้งว่าเบราว์เซอร์แสดงไม่ได้
   ไม่ทำงานในป๊อปอัป และข้ามช่องที่หน้ามีตัวอย่างของตัวเองแล้ว (data-file-preview="off" หรือหน้ารับเรื่อง 02) */
(function (global) {
  "use strict";
  if (global.ECMISFilePreview) return;

  const SKIP = ".swal2-container, .modal, dialog, [role='dialog'], [data-file-preview='off']";
  const boxes = new WeakMap(); /* input → { box, url, file, files, isListed } */

  function kindOf(file) {
    if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) return "pdf";
    if (/^image\//.test(file.type)) return "image";
    return "other";
  }

  function el(tag, className, text) {
    const n = document.createElement(tag);
    if (className) n.className = className;
    if (text) n.textContent = text;
    return n;
  }

  function clear(input) {
    const old = boxes.get(input);
    if (!old) return;
    URL.revokeObjectURL(old.url);
    old.box.remove();
    boxes.delete(input);
  }

  function paperOf(file, url) {
    const kind = kindOf(file);
    if (kind === "other") return el("div", "fp-note", "ไฟล์ชนิดนี้แสดงตัวอย่างในหน้าไม่ได้ กรุณาตรวจสอบชื่อไฟล์ก่อนบันทึก");
    const paper = el(kind === "pdf" ? "iframe" : "img", "fp-paper is-" + kind);
    paper.src = url;
    paper.title = "ตัวอย่างเอกสาร " + file.name;
    if (kind === "image") paper.alt = paper.title;
    return paper;
  }

  function show(input, files, isListed) {
    clear(input);
    const file = files[files.length - 1];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const box = el("details", "fp-box");
    box.open = true;
    const more = files.length > 1 ? " และอีก " + (files.length - 1) + " ไฟล์" : "";
    box.appendChild(el("summary", "", "ตัวอย่างเอกสาร: " + file.name + more));
    box.appendChild(paperOf(file, url));
    (input.closest(".form-group") || input.parentNode).appendChild(box);
    boxes.set(input, { box: box, url: url, file: file, files: files, isListed: isListed });
  }

  /* บางหน้าเก็บไฟล์เป็นรายการของตัวเองแล้วล้างช่องแนบ — ถือว่ายังแนบอยู่เมื่อชื่อไฟล์ยังแสดงในหน้า */
  function stillListed(files) {
    const texts = [];
    const walker = document.createTreeWalker(document.querySelector(".content"), NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      if (!walker.currentNode.parentNode.closest(".fp-box, script")) texts.push(walker.currentNode.nodeValue);
    }
    const text = texts.join("\n");
    return files.filter(function (f) { return text.indexOf(f.name) >= 0; });
  }

  function afterPick(input, picked) {
    if ((input.files || []).length) return show(input, picked, false);
    const old = boxes.get(input);
    const before = old && old.isListed ? old.files : [];
    const isNew = function (f) { return !picked.some(function (n) { return n.name === f.name; }); };
    return show(input, stillListed(before.filter(isNew).concat(picked)), true);
  }

  function refresh(input) {
    const now = boxes.get(input);
    if (!now) return;
    if (!now.isListed) {
      if (!(input.files || []).length) clear(input);
      return;
    }
    const left = stillListed(now.files);
    if (left.length !== now.files.length) show(input, left, true);
  }

  function isTarget(input) {
    if (!input.matches || !input.matches("input[type=file]")) return false;
    if (!input.closest(".content") || input.closest(SKIP)) return false;
    return !document.querySelector(".intake-preview");
  }

  /* capture: อ่านไฟล์ก่อนโค้ดของหน้าล้างช่อง แล้วแสดงหลังหน้าปรับรายการเสร็จ */
  document.addEventListener("change", function (e) {
    const input = e.target;
    if (!isTarget(input)) return;
    const picked = Array.from(input.files || []);
    global.setTimeout(function () { afterPick(input, picked); }, 0);
  }, true);
  /* ปุ่มลบของแต่ละหน้าไม่ยิง change — ตรวจซ้ำหลังคลิก */
  document.addEventListener("click", function () {
    global.setTimeout(function () { document.querySelectorAll(".content input[type=file]").forEach(refresh); }, 0);
  }, true);

  global.ECMISFilePreview = { kindOf: kindOf };
})(window);
