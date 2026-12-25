/* ECMIS — สายคำสั่งไต่สวนเพิ่มเติมของพนักงานอัยการ (2026-12-25)
   ผัง: นิติกรร่างหนังสือ → ผอ.กลุ่มงานตรวจ → ผอ.กองลงนาม → ธุรการออกเลขส่ง
        → ผู้รับผิดชอบสำนวนไต่สวนและส่งเอกสารให้อัยการสูงสุด → รอคำสั่งหรือคำวินิจฉัย (หน้า 19)
   ผอ.กลุ่มงานและ ผอ.กอง ส่งกลับนิติกรผู้ร่างพร้อมเหตุผล
   ข้อมูลรอบปัจจุบัน = case.inquiry · รอบที่ส่งอัยการแล้ว = case.inquiryRounds[]
   จุดเริ่ม: Activity10.submitGroupDirectorOAGVerdictReview (เมื่อ case.oagOrderType = ADDITIONAL_INQUIRY)
   ต้องโหลดหลัง ecmis-activity10.js */
(function (global) {
  "use strict";
  if (global.ECMISInquiry) return;

  const LETTER = "PENDING_OFFICER_INQUIRY_LETTER";
  const GROUP = "PENDING_GROUP_INQUIRY_REVIEW";
  const DIRECTOR = "PENDING_DIRECTOR_INQUIRY_SIGN";
  const DISPATCH = "PENDING_INQUIRY_DISPATCH";
  const OWNER = "PENDING_CASE_OWNER_INQUIRY";
  const WAITING = "DISPATCHED_TO_PROSECUTOR";

  /* action = ข้อความกำกับปุ่มดำเนินการในรายการงาน */
  const STEPS = {
    [LETTER]: { page: "23-officer-inquiry-letter.html", role: "legal_officer", step: 23, action: "ร่างหนังสือถึงกอง/สำนักที่ต้องไต่สวนเพิ่มเติม" },
    [GROUP]: { page: "24-group-director-inquiry-review.html", role: "group_director", step: 24, action: "ตรวจร่างหนังสือไต่สวนเพิ่มเติม" },
    [DIRECTOR]: { page: "25-legal-director-inquiry-sign.html", role: "dir_legal", step: 25, action: "พิจารณาลงนามหนังสือไต่สวนเพิ่มเติม" },
    [DISPATCH]: { page: "26-legal-admin-inquiry-dispatch.html", role: "admin_legal", step: 26, action: "ออกเลขส่งหนังสือไต่สวนเพิ่มเติม" },
    [OWNER]: { page: "27-case-owner-additional-inquiry.html", role: "original_officer", step: 27, action: "ไต่สวนเพิ่มเติมและส่งเอกสารให้อัยการสูงสุด" },
  };

  const HOLDERS = {
    group_director: "นายอานนท์ ชินประชา (ผู้อำนวยการกลุ่มงานความเห็นแย้ง)",
    dir_legal: "นายนภัส สอนดี (ผู้อำนวยการกองกฎหมาย)",
    admin_legal: "นางกานดา รักษ์ธรรม (เจ้าหน้าที่ธุรการกองกฎหมาย)",
    original_officer: "นายสมชาย ใจซื่อ (ผู้รับผิดชอบสำนวนไต่สวน)",
  };

  function A() {
    return global.Activity10;
  }

  function today() {
    return new Date().toLocaleDateString("sv-SE");
  }

  function stepOf(caseObj) {
    return (caseObj && STEPS[caseObj.statusCode]) || null;
  }

  /* ขั้นที่บทบาทนี้ทำได้ — ไม่ใช่งานของบทบาทนี้ = null */
  function actionFor(caseObj, roleId) {
    const step = stepOf(caseObj);
    return step && step.role === roleId ? step : null;
  }

  function requireAt(id, statusCode) {
    const c = A().getCases().find(function (x) { return x.id === id; });
    if (!c || c.statusCode !== statusCode) throw new Error("สำนวนนี้ไม่ได้อยู่ในขั้นตอนนี้แล้ว");
    return c;
  }

  function moveTo(c, statusCode, inquiry, extra) {
    const step = STEPS[statusCode];
    const holder = step.role === "legal_officer" ? A().caseOwnerOf(c) : HOLDERS[step.role];
    return A().updateCase(c.id, Object.assign({
      statusCode: statusCode,
      status: step.action,
      assignedRole: step.role,
      officer: holder,
      caseOwner: A().caseOwnerOf(c),
      workflowStep: step.step,
      inquiry: Object.assign({}, c.inquiry, inquiry),
    }, extra));
  }

  function returnToDrafter(c, by, reason) {
    if (!String(reason || "").trim()) throw new Error("กรุณาระบุเหตุผลที่ส่งกลับ");
    return moveTo(c, LETTER, { group: null, director: null }, A().sendBackPatch(by, reason, LETTER));
  }

  /* data = { unit, subject, issues, dueDate, notes, file } */
  function submitLetter(id, data) {
    const c = requireAt(id, LETTER);
    ["unit", "subject", "issues", "dueDate"].forEach(function (key) {
      if (!String(data[key] || "").trim()) throw new Error("ข้อมูลร่างหนังสือไม่ครบถ้วน");
    });
    return moveTo(c, GROUP, Object.assign({}, data, { draftedDate: today() }));
  }

  /* data = { approve, notes, reason } */
  function submitGroupReview(id, data) {
    const c = requireAt(id, GROUP);
    if (!data.approve) return returnToDrafter(c, "ผอ.กลุ่มงานความเห็นแย้ง", data.reason);
    return moveTo(c, DIRECTOR, { group: { notes: data.notes || "", date: today() } });
  }

  /* data = { approve, notes, reason, signature } */
  function submitDirectorSign(id, data) {
    const c = requireAt(id, DIRECTOR);
    if (!data.approve) return returnToDrafter(c, "ผอ.กองกฎหมาย", data.reason);
    return moveTo(c, DISPATCH, { director: { notes: data.notes || "", date: today(), signature: data.signature || null } });
  }

  /* data = { dispatchNo, dispatchDate, notes } */
  function submitDispatch(id, data) {
    const c = requireAt(id, DISPATCH);
    if (!data.dispatchNo || !data.dispatchDate) throw new Error("กรุณาระบุเลขที่หนังสือส่งและวันที่");
    return moveTo(c, OWNER, { dispatchNo: data.dispatchNo, dispatchDate: data.dispatchDate, dispatchNotes: data.notes || "" });
  }

  /* data = { summary, finishedDate, files[], sentNo, sentDate, sentMethod, sentRef, evidence, notes }
     ส่งแล้วรอผลที่ธุรการกองกฎหมาย รอบนี้เก็บเป็นประวัติ */
  function submitResult(id, data) {
    const c = requireAt(id, OWNER);
    if (!data.summary || !data.sentNo || !data.sentDate) throw new Error("ข้อมูลผลการไต่สวนเพิ่มเติมไม่ครบถ้วน");
    const finished = Object.assign({}, c.inquiry, { result: Object.assign({}, data, { recordedDate: today() }) });
    return A().updateCase(id, {
      statusCode: WAITING,
      status: "ส่งเอกสารไต่สวนเพิ่มเติมแล้ว รอผลจากอัยการสูงสุด",
      assignedRole: "admin_legal",
      officer: HOLDERS.admin_legal,
      workflowStep: 18,
      inquiry: finished,
      inquiryRounds: (c.inquiryRounds || []).concat(finished),
    });
  }

  global.ECMISInquiry = {
    STATUS: { LETTER: LETTER, GROUP: GROUP, DIRECTOR: DIRECTOR, DISPATCH: DISPATCH, OWNER: OWNER, WAITING: WAITING },
    STEPS: STEPS,
    HOLDERS: HOLDERS,
    stepOf: stepOf,
    actionFor: actionFor,
    submitLetter: submitLetter,
    submitGroupReview: submitGroupReview,
    submitDirectorSign: submitDirectorSign,
    submitDispatch: submitDispatch,
    submitResult: submitResult,
  };
})(typeof window !== "undefined" ? window : globalThis);
