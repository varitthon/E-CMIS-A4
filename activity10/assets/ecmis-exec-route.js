/* ECMIS — เส้นทางเสนอเรื่องผ่านธุรการผู้บริหาร (2026-12-25)
   ผัง: ธุรการผู้บริหาร รับเรื่อง → เลือกผู้เสนอ (ผู้ช่วยเลขาธิการ / รองเลขาธิการ / เลขาธิการ ผู้ใดผู้หนึ่ง) → ผู้บริหารเสนอเรื่อง
   อุทธรณ์คำสั่งไม่เปิดเผย: ธุรการผู้บริหาร → รองเลขาธิการ → เลขาธิการ เป็นลำดับ (ขั้นย่อย APPROVE)
   ความคืบหน้าอยู่ที่ case.execRoute = { point, stage, resume, proposerRole, proposerName, ... }
   ซึ่ง Activity10 เริ่มให้เองเมื่อสำนวนเข้าสถานะที่ต้องเสนอผู้บริหาร (ดู EXEC_POINT_BY_STATUS)
   หน้าที่ใช้: exec-01-admin-receive.html, exec-02-propose.html, 01-work-inbox.html
   ต้องโหลดหลัง ecmis-activity10.js */
(function (global) {
  "use strict";
  if (global.ECMISExec) return;

  const ADMIN_ROLE = "exec_admin";
  const PROPOSER_ROLES = ["assist_sg", "deputy_sg", "secgen"];
  const RECEIVE_PAGE = "exec-01-admin-receive.html";
  const PROPOSE_PAGE = "exec-02-propose.html";
  const TO_BOARD = "คณะกรรมการ ป.ป.ท.";

  /* doc = แบบเอกสารใน ecmis-step-doc-models.js · html = ชื่อฟังก์ชันของ ECMIS102 ที่คืนเอกสารสำเร็จ
     act7 = จุดรับผลมติคณะกรรมการ (ecmis-act7-bypass.js) · fixedProposer = ผังกำหนดผู้รับไว้แล้ว ไม่ต้องเลือก
     approver = ผู้ให้ความเห็นชอบต่อจากผู้เสนอ (อีกขั้นหนึ่ง) */
  const POINTS = {
    OPINION_TO_BOARD: { title: "บันทึกเสนอความเห็น", to: TO_BOARD, doc: "opinionMemo", noField: "adminDispatchNo", dateField: "adminDispatchDate" },
    LETTER_TO_CHAIR: { title: "หนังสือความเห็นตามมติ", to: "ประธานกรรมการ ป.ป.ท. ลงนาม", doc: "finalLetter", noField: "finalDispatchRound2No", dateField: "finalDispatchRound2Date" },
    DISCLOSURE_TO_SECGEN: { title: "บันทึกรายงานผลการพิจารณากลั่นกรอง", to: "เลขาธิการ ป.ป.ท.", html: "renderMemoDocument", noField: "l2InternalDocNo", dateField: "l2InternalDocDate", fixedProposer: "deputy_sg" },
    DISCLOSURE_TO_BOARD: { title: "บันทึกเสนอมติคณะอนุกรรมการ", to: TO_BOARD, html: "renderCommitteeMemoDoc", noField: "l2CommitteeDispatchDocNo", dateField: "l2CommitteeDispatchDate", act7: "B2" },
    APPEAL_TO_BOARD: { title: "บันทึกเสนอคำวินิจฉัยอุทธรณ์", to: TO_BOARD, doc: "appealBoardMemo", noField: "l2AppealBoardDispatchDocNo", dateField: "l2AppealBoardDispatchDate", fixedProposer: "deputy_sg", approver: "secgen", act7: "B4" },
    COURT_TO_BOARD: { title: "บันทึกเสนอคณะกรรมการ ป.ป.ท. เพื่อมีมติ", to: TO_BOARD, doc: "complaintBoardMemo", noField: "l3InternalDocNo", dateField: "l3InternalDocDate", proposeField: "l3ProposeTo", act7: "B3" },
    VERDICT_TO_BOARD: { title: "บันทึกเสนอการอุทธรณ์คำพิพากษา", to: TO_BOARD, doc: "verdictBoardMemo", noField: "l9InternalDocNo", dateField: "l9SentDate", proposeField: "l9ProposeTo", act7: "B5" },
  };

  function roleOf(id) {
    const r = ((global.ECMIS && global.ECMIS.ROLES) || []).find(function (x) { return x.id === id || x.login === id; });
    return r || { id: id, name: "", title: "" };
  }

  /* "ชื่อ (ตำแหน่ง)" สำหรับช่องผู้ถืองาน */
  function holderLabel(roleId) {
    const r = roleOf(roleId);
    return r.name + " (" + r.title.replace(/ ผู้ดูแลกองกฎหมาย$/, "") + ")";
  }

  function routeOf(caseObj) {
    return caseObj ? global.Activity10.execRouteOf(caseObj) : null;
  }

  function stageRole(route) {
    if (route.stage === "APPROVE") return POINTS[route.point].approver;
    return route.stage === "PROPOSE" ? route.proposerRole : ADMIN_ROLE;
  }

  function pageOf(route) {
    return route.stage === "PROPOSE" || route.stage === "APPROVE" ? PROPOSE_PAGE : RECEIVE_PAGE;
  }

  function canAct(caseObj, roleId) {
    const route = routeOf(caseObj);
    return !!route && stageRole(route) === roleOf(roleId).id;
  }

  /* สำนวนที่บทบาทนี้เห็นเพราะเส้นทางผู้บริหาร (รวมเรื่องที่ทำเสร็จแล้ว) */
  function isInvolved(caseObj, roleId) {
    const r = caseObj && caseObj.execRoute;
    if (!r) return false;
    const id = roleOf(roleId).id;
    return id === ADMIN_ROLE || r.proposerRole === id || r.approverRole === id;
  }

  function requireStage(caseId, stage) {
    const c = global.Activity10.getCaseById(caseId);
    const route = routeOf(c);
    if (!route || route.stage !== stage) throw new Error("สำนวนนี้ไม่ได้อยู่ในขั้นตอนนี้แล้ว");
    return { kase: c, route: route };
  }

  /* จบเส้นทาง: คืนสถานะและผู้ถืองานเดิมให้ขั้นถัดไปของสำนวน */
  function finishPatch(route) {
    const resume = route.resume || {};
    const patch = {};
    ["status", "statusBadge", "assignedRole", "officer"].forEach(function (k) {
      if (resume[k] !== undefined) patch[k] = resume[k];
    });
    return Object.assign(patch, { execRoute: Object.assign({}, route, { stage: "DONE" }) });
  }

  /* data = { receiveNo, receiveDate, proposerRole, notes } */
  function receive(caseId, data) {
    const at = requireStage(caseId, "RECEIVE");
    const fixed = POINTS[at.route.point].fixedProposer;
    const role = fixed || data.proposerRole;
    if (PROPOSER_ROLES.indexOf(role) < 0) throw new Error("กรุณาเลือกผู้เสนอเรื่อง");
    const route = Object.assign({}, at.route, {
      stage: "PROPOSE",
      receiveNo: data.receiveNo,
      receiveDate: data.receiveDate,
      receiveNotes: data.notes || "",
      proposerRole: role,
      proposerName: holderLabel(role),
    });
    /* ผังให้รองเลขาธิการทำความเห็นในหน้าเดิม (10-2-32) จึงไม่มีขั้นเสนอแยก */
    const isDone = !!fixed && !POINTS[route.point].approver;
    const patch = isDone ? finishPatch(route) : { execRoute: route, assignedRole: role, officer: route.proposerName };
    global.Activity10.updateCase(caseId, patch);
    return { route: route, done: isDone };
  }

  /* data = { notes, signature, date } → { next: "chair" | "approve" | "board" | "done", act7 } */
  function propose(caseId, data) {
    const A = global.Activity10;
    const at = requireStage(caseId, "PROPOSE");
    const route = Object.assign({}, at.route, {
      proposeNotes: data.notes || "",
      proposeSignature: data.signature || null,
      proposedDate: data.date,
    });
    if (route.point === "LETTER_TO_CHAIR") {
      A.updateCase(caseId, { execRoute: Object.assign({}, route, { stage: "CHAIR_SIGN" }), assignedRole: ADMIN_ROLE, officer: holderLabel(ADMIN_ROLE) });
      return { next: "chair", act7: null };
    }
    const approver = POINTS[route.point].approver;
    if (approver) {
      A.updateCase(caseId, {
        execRoute: Object.assign({}, route, { stage: "APPROVE", approverRole: approver, approverName: holderLabel(approver) }),
        assignedRole: approver,
        officer: holderLabel(approver),
      });
      return { next: "approve", act7: null };
    }
    /* หน้าขั้นถัดไปของคดีปกครองแสดงชื่อผู้เสนอจากช่องเดิม */
    const field = POINTS[route.point].proposeField;
    const shown = {};
    if (field) {
      shown[field] = route.proposerRole;
      shown[field + "Label"] = roleOf(route.proposerRole).title;
    }
    A.updateCase(caseId, Object.assign(finishPatch(route), shown));
    if (route.point === "OPINION_TO_BOARD") {
      A.signExecutiveDocRound1(caseId, data.notes, route.proposerName);
      return { next: "done", act7: null };
    }
    return { next: "board", act7: POINTS[route.point].act7 || null };
  }

  /* เลขาธิการให้ความเห็นชอบต่อจากรองเลขาธิการ — data = { notes, signature, date } */
  function approve(caseId, data) {
    const at = requireStage(caseId, "APPROVE");
    const route = Object.assign({}, at.route, {
      approveNotes: data.notes || "",
      approveSignature: data.signature || null,
      approvedDate: data.date,
    });
    global.Activity10.updateCase(caseId, finishPatch(route));
    return { next: "board", act7: POINTS[route.point].act7 || null };
  }

  /* data = { dispatchNo, dispatchDate, signedDate, file, notes } */
  function recordChairSigned(caseId, data) {
    const at = requireStage(caseId, "CHAIR_SIGN");
    global.Activity10.updateCase(caseId, finishPatch(Object.assign({}, at.route, { chairSignedDate: data.signedDate })));
    return global.Activity10.signExecutiveDocRound2(caseId, data.notes, data);
  }

  /* วางเอกสารที่เสนอในกล่อง hostId (อ่านอย่างเดียว) */
  function renderDoc(hostId, caseObj, point) {
    const info = POINTS[point];
    const host = global.document.getElementById(hostId);
    if (!host) return;
    if (info.html) {
      host.innerHTML = '<div class="l2-doc">' + global.ECMIS102[info.html](caseObj, true) + "</div>";
      if (global.ECMISSplit) global.ECMISSplit.enhance(host.parentNode, host.previousElementSibling, host);
      return;
    }
    const built = global.ECMISStepDocModels.build(info.doc, caseObj);
    global.ECMIS103Docs.createViewer(hostId, { title: built.title, fileName: built.title + " " + caseObj.id }).render(built.model);
  }

  global.ECMISExec = {
    ADMIN_ROLE: ADMIN_ROLE,
    PROPOSER_ROLES: PROPOSER_ROLES,
    POINTS: POINTS,
    roleOf: roleOf,
    holderLabel: holderLabel,
    routeOf: routeOf,
    stageRole: stageRole,
    pageOf: pageOf,
    canAct: canAct,
    isInvolved: isInvolved,
    receive: receive,
    propose: propose,
    approve: approve,
    recordChairSigned: recordChairSigned,
    renderDoc: renderDoc,
  };
})(typeof window !== "undefined" ? window : globalThis);
