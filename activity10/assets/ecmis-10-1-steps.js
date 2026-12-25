/* ECMIS — แถบขั้นตอนของกระบวนงานความเห็นพนักงานอัยการ ใช้ชุดเดียวกันทุกหน้า (2026-12-25)
   ชื่อขั้นและลำดับตามผัง userflow 24-12-2026 แบ่งเป็นช่วงตามรูปในผัง
   หน้าที่ใช้: ใส่ <div class="stepper"></div> ใน .stepper-card แล้วโหลดไฟล์นี้หลัง ecmis-activity10.js
   ECMISSteps101.render(ช่วง, ขั้น) — ให้หน้าเปลี่ยนแถบเองเมื่อผู้ใช้เลือกทางอื่น */
(function (global) {
  "use strict";
  if (global.ECMISSteps101) return;

  const RECEIVE_ORDER = [
    "ธุรการ รับคำสั่งหรือคำวินิจฉัย",
    "ผอ.กอง มอบหมาย ผอ.กลุ่มงาน",
    "ผอ.กลุ่มงาน มอบหมายนิติกรดำเนินการ",
  ];
  const PHASES = {
    opinion: [
      "ธุรการ รับหนังสืออัยการ",
      "ผอ.กอง มอบหมาย ผอ.กลุ่มงาน",
      "ผอ.กลุ่มงาน มอบหมายนิติกร",
      "นิติกร ทำความเห็น",
      "ผอ.กลุ่มงาน ตรวจร่างความเห็น",
      "ผอ.กอง พิจารณาลงนาม",
      "ธุรการ ออกเลขส่ง",
      "ธุรการผู้บริหาร รับเรื่อง",
      "ผู้บริหาร เสนอคณะกรรมการ ป.ป.ท.",
    ],
    letter: [
      "นิติกร บันทึกผลมติและร่างหนังสือ",
      "ผอ.กลุ่มงาน ตรวจร่างหนังสือ",
      "ผอ.กอง พิจารณาลงนามหนังสือ",
      "ธุรการ ออกเลขส่ง",
      "ธุรการผู้บริหาร รับเรื่อง",
      "ผู้บริหาร เสนอประธานกรรมการ ป.ป.ท.",
      "ธุรการผู้บริหาร ออกเลขส่งหลังลงนาม",
      "นิติกร ส่งหนังสือถึงอัยการ",
    ],
    verdict: RECEIVE_ORDER.concat(["นิติกร บันทึกผลและแจ้งผู้เกี่ยวข้อง", "กองบริหารคดีและผู้รับผิดชอบสำนวน รับเรื่อง"]),
    inquiry: RECEIVE_ORDER.concat([
      "นิติกร ร่างหนังสือไต่สวนเพิ่มเติม",
      "ผอ.กลุ่มงาน ตรวจร่างหนังสือ",
      "ผอ.กอง พิจารณาลงนามหนังสือ",
      "ธุรการ ออกเลขส่ง",
      "ผู้รับผิดชอบสำนวน ไต่สวนเพิ่มเติมและส่งเอกสาร",
    ]),
  };

  /* เลขนำหน้าชื่อหน้า → [ช่วง, ขั้น] · "order" = เลือกช่วงตามประเภทเรื่องของสำนวน */
  const PAGES = {
    "04": ["opinion", 2], "05": ["opinion", 3], "06": ["opinion", 4], "07": ["opinion", 5], "08": ["opinion", 6], "09": ["opinion", 7],
    "13": ["letter", 1], "14": ["letter", 2], "15": ["letter", 3], "16": ["letter", 4], "18": ["letter", 8],
    "19": ["order", 1], "20": ["order", 2], "21": ["order", 3], "22": ["verdict", 4],
    "23": ["inquiry", 4], "24": ["inquiry", 5], "25": ["inquiry", 6], "26": ["inquiry", 7], "27": ["inquiry", 8], "28": ["verdict", 5],
  };
  /* หน้าดูรายละเอียดสำนวน (03) แสดงขั้นที่สำนวนอยู่จริง */
  const BY_STATUS = {
    PENDING_DIRECTOR: ["opinion", 2], PENDING_GROUP_DIRECTOR: ["opinion", 3], DRAFTING_OPINION: ["opinion", 4],
    PENDING_GROUP_REVIEW: ["opinion", 5], PENDING_DIRECTOR_APPROVAL: ["opinion", 6], PENDING_DISPATCH: ["opinion", 7],
    PENDING_DEPUTY_SG: ["opinion", 8],
    PENDING_OFFICER_FINAL_DOC: ["letter", 1], PENDING_GROUP_FINAL_REVIEW: ["letter", 2], PENDING_DIRECTOR_FINAL_REVIEW: ["letter", 3],
    PENDING_FINAL_DISPATCH_ROUND2: ["letter", 4], SUBMITTED_TO_EXEC_ROUND2: ["letter", 5], PENDING_OFFICER_EXTERNAL_DISPATCH: ["letter", 8],
    DISPATCHED_TO_PROSECUTOR: ["order", 1], PENDING_ADMIN_OAG_VERDICT_INTAKE: ["order", 1], PENDING_DIRECTOR_OAG_VERDICT_REVIEW: ["order", 2],
    PENDING_GROUP_OAG_VERDICT_REVIEW: ["order", 3], PENDING_OFFICER_FINAL_NOTIFICATION: ["verdict", 4], COMPLETED_OAG_RESOLVED: ["verdict", 5],
    PENDING_OFFICER_INQUIRY_LETTER: ["inquiry", 4], PENDING_GROUP_INQUIRY_REVIEW: ["inquiry", 5], PENDING_DIRECTOR_INQUIRY_SIGN: ["inquiry", 6],
    PENDING_INQUIRY_DISPATCH: ["inquiry", 7], PENDING_CASE_OWNER_INQUIRY: ["inquiry", 8],
  };
  const EXEC_OFFSET = { RECEIVE: 0, PROPOSE: 1, CHAIR_SIGN: 2 };

  function pageKey() {
    return decodeURIComponent(global.location.pathname.split("/").pop() || "").slice(0, 2);
  }

  function currentCaseData() {
    const id = new URLSearchParams(global.location.search).get("id");
    return (id && global.Activity10 && global.Activity10.getCases().find(function (c) { return c.id === id; })) || {};
  }

  function positionOf(caseObj) {
    const at = BY_STATUS[caseObj.statusCode] || ["opinion", 1];
    const route = global.Activity10 && global.Activity10.execRouteOf(caseObj);
    return route ? [at[0], at[1] + EXEC_OFFSET[route.stage]] : at;
  }

  function item(label, no, current) {
    const box = document.createElement("div");
    const circle = document.createElement("div");
    const text = document.createElement("div");
    const isDone = no < current;
    box.className = "step-item" + (isDone ? " completed" : no === current ? " active" : "");
    box.id = "step" + no;
    box.style.flex = "1 1 0";
    circle.className = "step-circle";
    if (isDone) circle.innerHTML = '<i class="fa-solid fa-check" aria-hidden="true"></i>';
    else circle.textContent = no;
    if (no === current) box.setAttribute("aria-current", "step");
    text.className = "step-label";
    text.style.whiteSpace = "normal";
    text.style.textAlign = "center";
    text.textContent = no + ". " + label;
    box.append(circle, text);
    return box;
  }

  function render(phase, current) {
    const host = document.querySelector(".stepper-card .stepper");
    if (!host) return;
    const name = phase === "order" ? (currentCaseData().oagOrderType === "ADDITIONAL_INQUIRY" ? "inquiry" : "verdict") : phase;
    host.style.alignItems = "flex-start";
    host.style.maxWidth = "none";
    host.style.minWidth = PHASES[name].length > 5 ? "860px" : "0";
    host.closest(".stepper-card").style.overflowX = "auto";
    host.replaceChildren.apply(host, PHASES[name].map(function (label, i) { return item(label, i + 1, current); }));
  }

  global.ECMISSteps101 = { PHASES: PHASES, PAGES: PAGES, BY_STATUS: BY_STATUS, positionOf: positionOf, render: render };

  const at = typeof document === "undefined" ? null : pageKey() === "03" ? positionOf(currentCaseData()) : PAGES[pageKey()];
  if (at) render(at[0], at[1]);
})(typeof window !== "undefined" ? window : globalThis);
