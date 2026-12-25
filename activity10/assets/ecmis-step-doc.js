/* ECMIS — ตัวอย่างเอกสารคู่ฟอร์มในหน้าที่เดิมไม่มี (2026-12-25)
   ตาราง PAGES: ชื่อหน้า → { kind: แบบเอกสาร, anchor: ช่องในส่วนที่ต้องวางเอกสาร, fields: { คีย์ของแบบ: id ช่องในหน้า } }
   วางเอกสารไว้ข้างฟอร์มของขั้นนี้ ลากปรับสัดส่วนได้ และวาดใหม่ทันทีที่กรอก
   ต้องโหลดหลัง ecmis-split.js, ecmis-10-3-docs.js, ecmis-step-doc-models.js, ecmis-page-frame.js */
(function (global) {
  "use strict";
  if (global.ECMISStepDoc) return;

  const NO_DATE = { no: "in_externalDocNo", date: "in_dispatchDate" };
  const PAGES = {
    "06-officer-opinion": { kind: "opinionMemo", anchor: "in_legalOpinionDraft", fields: { opinion: "in_legalOpinionDraft" } },
    "07-group-director-approval": { kind: "opinionMemo", anchor: "in_groupDirectorReviewNotes", fields: { group: "in_groupDirectorReviewNotes" } },
    "08-legal-director-approval": { kind: "opinionMemo", anchor: "in_directorApprovalNotes", fields: { director: "in_directorApprovalNotes" } },
    "13-officer-final-doc": {
      kind: "finalLetter", anchor: "in_finalDocSummary",
      fields: { subject: "in_finalDocSubject", summary: "in_finalDocSummary", type: "name:in_opinionOption" },
    },
    "14-group-director-final-review": { kind: "finalLetter", anchor: "in_reviewNotes", fields: {} },
    "15-legal-director-final-review": { kind: "finalLetter", anchor: "in_legalDirectorNotes", fields: {} },
    "18-officer-external-dispatch": { kind: "finalLetter", anchor: "in_dispatchNotes", fields: {} },
    "22-officer-case-closed-notify": {
      kind: "verdictNotice", anchor: "in_notifyDocNo",
      fields: { no: "in_notifyDocNo", date: "in_notifyDate", subject: "in_notifySubject", to: "in_notifyTarget", toOwner: "in_notifyCaseOwner", notes: "in_officerNotes" },
    },
    "23-officer-inquiry-letter": { kind: "inquiryLetter", anchor: "in_issues", fields: { unit: "in_unit", subject: "in_subject", issues: "in_issues", due: "in_dueDate" } },
    "24-group-director-inquiry-review": { kind: "inquiryLetter", anchor: "in_notes", fields: {} },
    "25-legal-director-inquiry-sign": { kind: "inquiryLetter", anchor: "in_notes", fields: {} },
    "26-legal-admin-inquiry-dispatch": { kind: "inquiryLetter", anchor: "in_dispatchNo", fields: { no: "in_dispatchNo", date: "in_dispatchDate" } },
    "27-case-owner-additional-inquiry": { kind: "inquiryResultLetter", anchor: "in_resultSummary", fields: { no: "in_sentNo", date: "in_sentDate", summary: "in_resultSummary" } },
    "28-case-closing-receive": { kind: "verdictNotice", anchor: "in_receiveDate", fields: {} },
    "10-2-03-secretariat-opinion": { kind: "disclosureOpinion", anchor: "in_opinionNotes", fields: { opinion: "in_opinionNotes" } },
    "10-2-appeal-04-case-owner-opinion": {
      kind: "appealReceipt", anchor: "in_noticeDocNo",
      fields: { no: "in_noticeDocNo", date: "in_noticeDate" },
    },
    "10-2-appeal-05-secretariat-receive": { kind: "appealAgendaMemo", anchor: "in_agendaNo", fields: { meetingDate: "in_meetingDate", agendaNo: "in_agendaNo", notes: "in_notes" } },
    "10-2-appeal-07-secretariat-memo": { kind: "appealBoardMemo", anchor: "in_considerations", fields: { background: "in_background", considerations: "in_considerations", proposal: "in_proposal" } },
    "10-2-appeal-09-case-bureau-director-board-propose": { kind: "appealBoardMemo", anchor: "in_notes", fields: { director: "in_notes" } },
    "10-2-appeal-12-tracking-secretary-notice-draft": { kind: "appealResultLetter", anchor: "in_noticeBody", fields: { body: "in_noticeBody" } },
    "10-2-appeal-13-case-owner-notify-appellant": { kind: "appealResultLetter", anchor: "in_externalDocNo", fields: { no: "in_externalDocNo" } },
    "10-2-appeal-10-secretariat-dispatch": { kind: "appealBoardMemo", anchor: "in_dispatchNo", fields: { no: "in_dispatchNo", date: "in_dispatchDate" } },
    "10-3-09-legal-admin-dispatch": { kind: "complaintBoardMemo", anchor: "in_internalDocNo", fields: { no: "in_internalDocNo" } },
    "10-3b-05-lawyer-draft-stay-appeal": { kind: "stayAppeal", anchor: "in_notes", fields: { body: "in_notes" } },
    "10-3b-06-group-director-review-stay-appeal": { kind: "stayAppeal", anchor: "in_reviewNotes", fields: {} },
    "10-3b-07-legal-director-sign-stay-appeal": { kind: "stayAppeal", anchor: "in_reviewNotes", fields: {} },
    "10-3b-08-lawyer-file-stay-appeal": { kind: "stayAppeal", anchor: "in_sentDate", fields: { date: "in_sentDate" } },
    "10-3v-11-lawyer-draft-appeal-reply": { kind: "appealReply", anchor: "in_draftText", fields: { body: "in_draftText" } },
    "10-3v-12-group-director-approve": { kind: "appealReply", anchor: "in_approveNotes", fields: {} },
    "10-3v-13-legal-director-sign": { kind: "appealReply", anchor: "in_signNotes", fields: {} },
    "10-3v-14-legal-admin-dispatch": { kind: "replyLetter", anchor: "in_externalDocNo", fields: { no: "in_externalDocNo" } },
    "10-3v-15-lawyer-send-appeal-reply": { kind: "replyLetter", anchor: "in_sendMethod", fields: {} },
    "10-3v-20-group-director-approve1": { kind: "verdictOpinion", anchor: "in_approveNotes", fields: {} },
    "10-3v-21-legal-director-consider": { kind: "verdictOpinion", anchor: "in_approveNotes", fields: {} },
    "10-3v-28-legal-admin-board-propose": { kind: "verdictBoardMemo", anchor: "in_externalDocNo", fields: NO_DATE },
    "10-3v-32-lawyer-draft-appeal2": { kind: "verdictAppeal", anchor: "in_draftText", fields: { body: "in_draftText" } },
    "10-3v-33-group-director-review-appeal2": { kind: "verdictAppeal", anchor: "in_reviewNotes", fields: {} },
    "10-3v-34-legal-director-sign-appeal2": { kind: "verdictAppeal", anchor: "in_signNotes", fields: {} },
    "10-3v-35-legal-admin-dispatch2": { kind: "appealLetter", anchor: "in_externalDocNo", fields: NO_DATE },
    "10-3v-36-lawyer-send-appeal2": { kind: "appealLetter", anchor: "in_sendMethod", fields: {} },
    "10-3v-40-lawyer-no-appeal-intake": { kind: "noAppealLetter", anchor: "in_draftText", fields: { body: "in_draftText" } },
    "10-3v-45-group-director-review3": { kind: "noAppealLetter", anchor: "in_notes", fields: {} },
    "10-3v-46-legal-director-sign3": { kind: "noAppealLetter", anchor: "in_notes", fields: {} },
    "10-3v-47-legal-admin-dispatch3": { kind: "noAppealLetter", anchor: "in_externalDocNo", fields: NO_DATE },
    "10-3v-48-lawyer-send-close": { kind: "noAppealLetter", anchor: "in_sendMethod", fields: {} },
  };
  const HOST_ID = "stepDocPreview";
  const RETRY_MS = 60;
  const MAX_TRIES = 50; /* หน้าเติมข้อมูลและห่อส่วนพับได้เสร็จภายใน ~3 วินาที */
  const REDRAW_MS = 150;

  function pageName() {
    return decodeURIComponent(global.location.pathname.split("/").pop() || "").replace(/\.html$/, "");
  }

  /* currentCase ประกาศด้วย let ในสคริปต์ของหน้า จึงไม่อยู่บน window */
  function pageCase() {
    return typeof currentCase === "undefined" ? null : currentCase;
  }

  function radioText(name) {
    const picked = document.querySelector('input[name="' + name + '"]:checked');
    return picked ? picked.value : "";
  }

  function fieldReader(map) {
    return function (key) {
      const source = map[key];
      if (!source) return "";
      if (source.indexOf("name:") === 0) return radioText(source.slice("name:".length));
      const el = document.getElementById(source);
      return el && "value" in el ? el.value : "";
    };
  }

  /* กล่องเนื้อหาของการ์ดที่มีช่อง anchor — วางในการ์ด ไม่ห่อการ์ดทั้งใบ มิฉะนั้นส่วนพับจะซ้อนสองชั้น */
  function contentOf(body, anchor) {
    const bodies = Array.from(body.querySelectorAll(".form-card-body")).filter(function (n) { return n.contains(anchor); });
    return bodies[0] || anchor.closest(".form-card") || body;
  }

  /* ย้ายเนื้อในไปไว้ช่องซ้าย แล้ววางเอกสารช่องขวา */
  function placeHost(box) {
    const split = document.createElement("div");
    const form = document.createElement("div");
    const host = document.createElement("div");
    split.className = "l3-split l3-split--doc";
    form.className = "l3-split-form";
    host.id = HOST_ID;
    Array.from(box.childNodes).forEach(function (n) {
      if (!(n.matches && n.matches(".form-card-header"))) form.appendChild(n);
    });
    split.appendChild(form);
    split.appendChild(host);
    box.appendChild(split);
  }

  function mountAt(body, anchor, spec, caseObj) {
    const read = fieldReader(spec.fields);
    const start = global.ECMISStepDocModels.build(spec.kind, caseObj, read);
    placeHost(contentOf(body, anchor));
    const viewer = global.ECMIS103Docs.createViewer(HOST_ID, {
      title: start.title,
      fileName: start.title + " " + (caseObj.blackCaseNo || caseObj.id || ""),
    });
    if (!viewer) return;
    let timer = null;
    const draw = function () {
      viewer.render(global.ECMISStepDocModels.build(spec.kind, pageCase() || caseObj, read).model);
    };
    const queue = function () {
      global.clearTimeout(timer);
      timer = global.setTimeout(draw, REDRAW_MS);
    };
    body.addEventListener("input", queue);
    body.addEventListener("change", queue);
    draw();
  }

  /* หน้าที่แสดงร่างของนิติกรอยู่แล้ว (กล่องที่ไม่ถูกซ่อน) ไม่ต้องวางซ้ำ */
  function hasShownDoc(body) {
    const ownDraft = document.getElementById("opinionDocWrap");
    if (ownDraft && !ownDraft.classList.contains("d-none")) return true;
    return Array.from(body.querySelectorAll(".l3-split--doc")).some(function (n) { return !n.closest(".d-none"); });
  }

  function tryMount(spec, triesLeft) {
    const anchor = document.getElementById(spec.anchor);
    const box = anchor && anchor.closest("details.prev-step");
    const body = box && box.querySelector(":scope > .prev-step-body");
    if (body && pageCase()) {
      if (!hasShownDoc(body) && !document.getElementById(HOST_ID)) mountAt(body, anchor, spec, pageCase());
      return;
    }
    if (triesLeft > 0) global.setTimeout(function () { tryMount(spec, triesLeft - 1); }, RETRY_MS);
  }

  function start() {
    const spec = PAGES[pageName()];
    if (spec) tryMount(spec, MAX_TRIES);
  }

  global.ECMISStepDoc = { PAGES: PAGES };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})(window);
