/* ECMIS — ส่วนที่หน้าอุทธรณ์คำสั่งไม่เปิดเผยใช้ร่วมกัน (2026-12-25)
   ECMISAppeal.renderHistory(kase)   เติมข้อมูลคำอุทธรณ์และผลของขั้นก่อนหน้า (เติมเฉพาะช่องที่มีในหน้า)
   ECMISAppeal.renderRuling(id, kase) บันทึกคำวินิจฉัยแบบอ่านอย่างเดียว
   ECMISAppeal.addWorkingDays(iso, n) นับเฉพาะวันจันทร์ถึงวันศุกร์ (ไม่รวมวันหยุดราชการอื่น)
   ต้องโหลดหลัง ecmis-10-2.js */
(function (global) {
  "use strict";

  const SIGN_SLOTS = [
    { slot: "appealCaseOwnerOpinion", title: "ผู้รับผิดชอบสำนวน" },
    { slot: "appealRuling", title: "คณะอนุกรรมการวินิจฉัยอุทธรณ์" },
    { slot: "appealSecretariatMemo", title: "ฝ่ายเลขานุการคณะอนุกรรมการวินิจฉัยอุทธรณ์ (ทำเรื่องเสนอ)" },
    { slot: "appealBureauDirectorBoardPropose", title: "ผู้อำนวยการกองบริหารคดี" },
    { slot: "appealNoticeDraft", title: "เลขานุการกลุ่มงานบริหารติดตามคดี" },
  ];

  const pad = (n) => String(n).padStart(2, "0");
  const toIso = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());

  function parseIso(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ""));
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  }

  function addDays(iso, days) {
    const d = parseIso(iso);
    return d ? toIso(new Date(d.getFullYear(), d.getMonth(), d.getDate() + days)) : "";
  }

  function addWorkingDays(iso, days) {
    let d = parseIso(iso);
    if (!d) return "";
    let left = days;
    while (left > 0) {
      d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
      if (d.getDay() !== 0 && d.getDay() !== 6) left -= 1;
    }
    return toIso(d);
  }

  function showDate(iso) {
    return (iso && global.Activity10.formatDisplayDate(iso)) || iso || "-";
  }

  /* ผลการตรวจอุทธรณ์ของผู้รับผิดชอบสำนวน */
  function checkText(kase) {
    if (!kase.l2AppealCheckResult) return "-";
    if (kase.l2AppealCheckResult === "ACCEPT") return "รับไว้พิจารณาได้";
    const reason = global.Activity102.labelOf(global.Activity102.APPEAL_NOT_ACCEPT_REASONS, kase.l2AppealCheckReason);
    return "ไม่ควรรับไว้พิจารณา" + (kase.l2AppealCheckReason ? " (" + reason + ")" : "");
  }

  function renderHistory(kase) {
    const ui = global.ECMIS102;
    ui.setText("f_caseNo", kase.id);
    ui.setText("f_title", kase.title);
    ui.renderCaseMeta(kase);
    ui.renderOriginalCaseCard(kase);
    ui.setText("f_requesterName", kase.l2AppellantName || kase.requesterName);
    ui.setText("f_resolution", kase.l2ResolutionTypeName);
    ui.setText("f_receiveNo", kase.l2AppealReceiveNo);
    ui.setText("f_receiveDate", showDate(kase.l2AppealReceiveDate));
    ui.setText("f_channel", kase.l2AppealChannel);
    ui.setText("f_receiveNotes", kase.l2AppealReceiveNotes);
    ui.setText("f_checkResult", checkText(kase));
    ui.setText("f_caseOwnerOpinion", kase.l2AppealCaseOwnerOpinion);
    ui.setText("f_meetingDate", showDate(kase.l2AppealMeetingDate));
    ui.setText("f_agendaNo", kase.l2AppealAgendaNo);
    ui.setText("f_agendaNotes", kase.l2AppealAgendaNotes);
    [
      ["f_attachments", kase.l2AppealAttachmentFileNames],
      ["f_caseOwnerAttachments", kase.l2AppealCaseOwnerAttachmentFileNames],
      ["f_rulingAttachments", kase.l2AppealRulingAttachmentFileNames],
      ["f_memoAttachments", kase.l2AppealMemoAttachmentFileNames],
    ].forEach((row) => {
      if (document.getElementById(row[0])) ui.renderAttachments(row[0], row[1]);
    });
    const signed = SIGN_SLOTS.filter((s) => global.Activity102.isSigned(kase, s.slot));
    if (document.getElementById("f_signatures")) ui.renderSignatureList("f_signatures", kase, signed.length ? signed : SIGN_SLOTS.slice(0, 1));
  }

  function renderRuling(hostId, kase) {
    const section = (label, value) => {
      const box = document.createElement("div");
      const head = document.createElement("span");
      const body = document.createElement("div");
      box.className = "l2-doc-section";
      head.className = "l2-doc-label";
      body.className = "l2-doc-body";
      head.textContent = label;
      body.textContent = value || "-";
      box.append(head, body);
      return box;
    };
    const title = document.createElement("div");
    title.className = "l2-doc-title";
    title.textContent = "บันทึกคำวินิจฉัยอุทธรณ์คำสั่งไม่เปิดเผยข้อมูลหรือข้อเท็จจริง";
    document.getElementById(hostId).replaceChildren(
      title,
      section("ผลคำวินิจฉัย", global.Activity102.appealRulingText(kase)),
      section("เหตุผลประกอบคำวินิจฉัย", kase.l2AppealRulingReason),
    );
  }

  /* ผู้รับผิดชอบสำนวนที่ธุรการมอบหมายไว้ตอนรับอุทธรณ์ */
  function caseOwnerOf(kase) {
    return kase.l2AppealCaseOwner || global.ECMIS102.signerLabel("original_officer");
  }

  global.ECMISAppeal = {
    addDays: addDays, addWorkingDays: addWorkingDays, showDate: showDate, checkText: checkText,
    renderHistory: renderHistory, renderRuling: renderRuling, caseOwnerOf: caseOwnerOf,
  };
})(typeof window !== "undefined" ? window : globalThis);
