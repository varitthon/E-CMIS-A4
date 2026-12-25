/* ECMIS — แถบแจ้งว่าขั้นตอนนี้ต้องรับ ส่ง หรือลงนามในเอกสารตัวจริง (2026-12-25)
   ที่มา: สัญลักษณ์รูปกระดาษในผัง userflow 24-12-2026 — ขั้นที่ไม่มีสัญลักษณ์ทำในระบบอย่างเดียว ไม่แสดงแถบ
   PAGES: ชื่อหน้า → [[การกระทำ, เอกสาร], …] */
(function (global) {
  "use strict";
  if (global.ECMISOriginalDoc) return;

  const ACTIONS = {
    receive: { label: "รับเอกสารตัวจริง", icon: "fa-inbox" },
    send: { label: "ส่งเอกสารตัวจริง", icon: "fa-envelope-open-text" },
    sign: { label: "ลงนามในเอกสารตัวจริง", icon: "fa-file-signature" },
    file: { label: "เก็บเอกสารตัวจริงเข้าสำนวน", icon: "fa-box-archive" },
  };

  const PAGES = {
    "02-board-intake": [["receive", "หนังสือความเห็นพนักงานอัยการ คำขอ หรือหมายเรียกและคำฟ้อง"]],
    "09-legal-admin-dispatch": [["send", "บันทึกเสนอความเห็นถึงธุรการผู้บริหาร"]],
    "16-legal-admin-final-dispatch": [["send", "หนังสือความเห็นตามมติ เพื่อเสนอประธานกรรมการ ป.ป.ท. ลงนาม"]],
    "exec-01-admin-receive": [["receive", "เอกสารที่กองกฎหมายเสนอ"]],
    "18-officer-external-dispatch": [["send", "หนังสือความเห็นที่ลงนามแล้ว ถึงพนักงานอัยการหรืออัยการสูงสุด"]],
    "19-legal-admin-oag-verdict-intake": [["receive", "คำวินิจฉัยชี้ขาดหรือคำสั่งไต่สวนเพิ่มเติม"]],
    "22-officer-case-closed-notify": [["file", "คำวินิจฉัยชี้ขาดและหนังสือที่เกี่ยวข้อง"]],
    "27-case-owner-additional-inquiry": [["send", "เอกสารไต่สวนเพิ่มเติม ถึงอัยการสูงสุด"]],
    "28-case-closing-receive": [["receive", "คำวินิจฉัยชี้ขาดและหนังสือแจ้งผลจากกองกฎหมาย"], ["file", "คำวินิจฉัยชี้ขาดและหนังสือที่เกี่ยวข้อง"]],
    "10-2-38-unit-admin-notify": [["send", "หนังสือแจ้งผลการพิจารณาถึงผู้ยื่นคำขอ"]],
    "10-2-appeal-01-legal-admin-intake": [["receive", "คำอุทธรณ์"]],
    "10-2-appeal-01b-district-intake": [["receive", "คำอุทธรณ์"]],
    "10-2-appeal-04-case-owner-opinion": [["send", "หนังสือแจ้งรับอุทธรณ์ถึงผู้อุทธรณ์"]],
    "10-2-appeal-13-case-owner-notify-appellant": [["send", "หนังสือแจ้งผลอุทธรณ์ถึงผู้อุทธรณ์"]],
    "10-3-02-legal-director-assign": [["sign", "หนังสือมอบหมาย"]],
    /* คำให้การ/คำชี้แจงคัดค้านที่ลงนามในตัวจริง: 10-3-18-exec-admin-sign-tracks เรียก show() เองตามฉบับที่เปิด */
    "10-3-23-lawyer-collect-documents": [["send", "คำให้การและเอกสารประกอบ ถึงสำนักงานคดีปกครอง"]],
    "10-3-add-additional": [["send", "เอกสารเพิ่มเติมตามคำสั่งศาล ถึงสำนักงานคดีปกครอง"]],
    "10-3b-03-lawyer-dispatch-stay-objection": [["send", "คำชี้แจงคัดค้านคำขอทุเลา"]],
    "10-3b-04-legal-admin-court-order-intake": [["receive", "คำสั่งศาลเรื่องการทุเลาการบังคับ"]],
    "10-3b-08-lawyer-file-stay-appeal": [["send", "คำอุทธรณ์คำสั่งทุเลา"]],
    "10-3v-00-legal-admin-verdict-intake": [["receive", "คำพิพากษา"]],
    "10-3v-08-legal-admin-appeal-intake": [["receive", "คำสั่งศาลให้ทำคำแก้อุทธรณ์"]],
    "10-3v-15-lawyer-send-appeal-reply": [["send", "คำแก้อุทธรณ์"]],
    "10-3v-36-lawyer-send-appeal2": [["send", "คำอุทธรณ์คำพิพากษา"]],
    "10-3v-48-lawyer-send-close": [["send", "หนังสือแจ้งความประสงค์ไม่อุทธรณ์"]],
  };

  function pageName() {
    return decodeURIComponent(global.location.pathname.split("/").pop() || "").replace(/\.html$/, "");
  }

  function buildBar(entries) {
    const bar = document.createElement("div");
    bar.className = "original-doc-bar";
    bar.setAttribute("role", "note");
    entries.forEach(function (entry) {
      const action = ACTIONS[entry[0]];
      const line = document.createElement("div");
      const icon = document.createElement("i");
      const label = document.createElement("strong");
      icon.className = "fa-solid " + action.icon;
      icon.setAttribute("aria-hidden", "true");
      label.textContent = action.label;
      line.append(icon, label, document.createTextNode(entry[1]));
      bar.appendChild(line);
    });
    return bar;
  }

  /* entries = null → เอาแถบออก (หน้าที่ใช้หลายขั้นเรียกเปลี่ยนเอง) */
  function show(entries) {
    const content = document.querySelector(".content");
    const old = document.querySelector(".original-doc-bar");
    if (old) old.remove();
    if (content && entries) content.insertBefore(buildBar(entries), content.firstChild);
  }

  function start() {
    show(PAGES[pageName()] || null);
  }

  global.ECMISOriginalDoc = { PAGES: PAGES, show: show };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})(window);
