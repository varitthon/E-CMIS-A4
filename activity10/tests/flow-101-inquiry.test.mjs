/* หน่วยทดสอบ — เส้นทางความเห็นพนักงานอัยการหลังส่งหนังสือ และสายคำสั่งไต่สวนเพิ่มเติม (2026-12-25)
   รัน: node tests/flow-101-inquiry.test.mjs */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const read = (p) => readFileSync(ROOT + p, "utf8");
const store = {};
globalThis.localStorage = {
  getItem: (k) => store[k] ?? null,
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: (k) => { delete store[k]; },
};
globalThis.window = globalThis;
globalThis.ECMIS = {
  ROLES: ["exec_admin", "assist_sg", "deputy_sg", "secgen", "admin_legal", "chairman"].map((id) => ({ id, name: id, title: id })),
};
["assets/ecmis-activity10.js", "assets/ecmis-exec-route.js", "assets/ecmis-10-1-inquiry.js", "assets/ecmis-10-1-closing.js"].forEach((f) => new Function(read(f))());
const A = globalThis.Activity10;
const I = globalThis.ECMISInquiry;
const E = globalThis.ECMISExec;
const S = I.STATUS;
const LAWYER = "นายณัฐพล บัวทุม (นิติกรชำนาญการพิเศษ)";

let passed = 0;
const t = (name, fn) => { fn(); passed += 1; console.log("  ok " + name); };
const at = (status) => A.getCases().find((c) => c.statusCode === status);
const byId = (id) => A.getCases().find((c) => c.id === id);
const reset = () => A.resetData();
const intake = (id, orderType) =>
  A.submitLegalAdminOAGVerdictIntake(id, { oagOrderType: orderType, oagVerdictNo: "อส 1/2569", oagVerdictSummary: "สรุป", oagReceiveNo: "2569/1" });
const assignOfficer = (id) => {
  A.submitLegalDirectorOAGVerdictReview(id, {});
  return A.submitGroupDirectorOAGVerdictReview(id, { assignedOfficer: LAWYER });
};
const LETTER = { unit: "สำนักงาน ป.ป.ท. เขต 1", subject: "ขอให้ไต่สวนเพิ่มเติม", issues: "สอบพยาน", dueDate: "2027-01-30" };

t("ทุกขั้นไต่สวนเพิ่มเติมมีหน้าจริงและสำนวนตัวอย่างของบทบาทนั้น", () => {
  reset();
  Object.keys(I.STEPS).forEach((code) => {
    assert.ok(existsSync(ROOT + I.STEPS[code].page), I.STEPS[code].page);
    assert.equal(at(code).assignedRole, I.STEPS[code].role, code);
  });
});
t("ผู้รับผิดชอบสำนวนเห็นเฉพาะงานของตน", () => {
  const c = at(S.OWNER);
  assert.ok(A.isAssignedTo(c, "original_officer", "นายสมชาย ใจซื่อ"));
  assert.ok(I.actionFor(c, "original_officer") && !I.actionFor(c, "legal_officer"));
});
["เห็นชอบตามคำสั่งไม่ฟ้องของพนักงานอัยการ", "เห็นควรทำความเห็นแย้งคำสั่งไม่ฟ้องของพนักงานอัยการ"].forEach((opinion) =>
  t("ส่งหนังสือแล้วรอผลที่ธุรการ ไม่จบเรื่อง: " + opinion.slice(0, 7), () => {
    reset();
    const id = at("PENDING_OFFICER_EXTERNAL_DISPATCH").id;
    A.updateCase(id, { finalOpinionType: opinion, dispatchRecipients: [] });
    A.getRequiredRecipients(byId(id)).forEach((r) => A.saveDispatchRecipient(id, r.key, { name: r.name, method: "hand_delivery" }));
    const c = byId(id);
    assert.deepEqual([c.statusCode, c.assignedRole, !!c.isCompleted], [S.WAITING, "admin_legal", false]);
    assert.match(A.caseOwnerOf(c), /ณัฐพล/);
    assert.equal(intake(id, "VERDICT").statusCode, "PENDING_DIRECTOR_OAG_VERDICT_REVIEW");
  }),
);
t("คำวินิจฉัยชี้ขาด → หน้า 22 → สิ้นสุด แจ้งสองที่", () => {
  reset();
  const id = at(S.WAITING).id;
  intake(id, "VERDICT");
  const c = assignOfficer(id);
  assert.deepEqual([c.statusCode, c.officer], ["PENDING_OFFICER_FINAL_NOTIFICATION", LAWYER]);
  const done = A.submitOfficerFinalCaseClosedNotification(id, { caseClosedNotifyDocNo: "ปป 0002/1" });
  assert.equal(done.statusCode, "COMPLETED_OAG_RESOLVED");
  assert.match(done.caseClosedNotifyTarget, /กองบริหารคดี/);
  assert.match(done.caseClosedNotifyCaseOwner, /ผู้รับผิดชอบสำนวน/);
});
t("หลังแจ้งผล: กองบริหารคดีและผู้รับผิดชอบสำนวนรับเรื่องแยกกัน รับซ้ำไม่ได้", () => {
  reset();
  const C = globalThis.ECMISClosing;
  const id = at("COMPLETED_OAG_RESOLVED").id;
  assert.equal(C.actionFor(byId(id), "admin_legal"), null);
  assert.throws(() => C.submit(id, "case_bureau_admin", { date: "2026-12-25" }), /เลขรับ/);
  C.submit(id, "case_bureau_admin", { no: "2569/1", date: "2026-12-25", notes: "-" });
  assert.throws(() => C.submit(id, "case_bureau_admin", { no: "2569/2", date: "2026-12-25" }), /รับเรื่องแล้ว/);
  assert.ok(C.actionFor(byId(id), "original_officer"));
  C.submit(id, "original_officer", { date: "2026-12-25" });
  assert.deepEqual([byId(id).statusCode, Object.keys(byId(id).closingReceipts)], ["COMPLETED_OAG_RESOLVED", ["bureau", "owner"]]);
});
t("คำสั่งไต่สวนเพิ่มเติม → 23–27 → กลับมารอผล แล้ววนรอบสองได้", () => {
  reset();
  const id = at(S.WAITING).id;
  [1, 2].forEach((round) => {
    const got = intake(id, "ADDITIONAL_INQUIRY");
    assert.equal(got.oagVerdictDecision, "", "คำสั่งไต่สวนยังไม่มีผลชี้ขาด");
    assert.deepEqual([assignOfficer(id).statusCode, byId(id).inquiry.round], [S.LETTER, round]);
    I.submitLetter(id, LETTER);
    I.submitGroupReview(id, { approve: true, notes: "" });
    I.submitDirectorSign(id, { approve: true, signature: "x" });
    I.submitDispatch(id, { dispatchNo: "ปป 0002/1", dispatchDate: "2026-12-25" });
    assert.equal(byId(id).statusCode, S.OWNER);
    I.submitResult(id, { summary: "ผลไต่สวน", sentNo: "ปป 1/2", sentDate: "2026-12-26" });
    const c = byId(id);
    assert.deepEqual([c.statusCode, c.assignedRole, c.inquiryRounds.length], [S.WAITING, "admin_legal", round]);
  });
  assert.equal(intake(id, "VERDICT").oagVerdictDecision, "PROSECUTE");
  assert.equal(assignOfficer(id).statusCode, "PENDING_OFFICER_FINAL_NOTIFICATION");
});
[
  [S.GROUP, "submitGroupReview", "ผอ.กลุ่มงานความเห็นแย้ง"],
  [S.DIRECTOR, "submitDirectorSign", "ผอ.กองกฎหมาย"],
].forEach(([status, fn, by]) =>
  t("ส่งกลับนิติกรผู้ร่างพร้อมเหตุผล: " + by, () => {
    reset();
    const id = at(status).id;
    assert.throws(() => I[fn](id, { approve: false, reason: " " }), /เหตุผล/);
    const c = I[fn](id, { approve: false, reason: "แก้กำหนดเวลา" });
    assert.deepEqual([c.statusCode, c.assignedRole, c.officer], [S.LETTER, "legal_officer", LAWYER]);
    assert.deepEqual([c.lastSendBack.by, c.lastSendBack.reason, c.lastSendBack.toStatusCode], [by, "แก้กำหนดเวลา", S.LETTER]);
    assert.ok(c.inquiry.issues, "ร่างเดิมไม่หาย");
    assert.equal(c.inquiry.group, null);
    I.submitLetter(id, LETTER);
    assert.notEqual(byId(id).lastSendBack.toStatusCode, byId(id).statusCode);
  }),
);
t("ทำซ้ำขั้นที่ผ่านแล้วไม่ได้ และร่างไม่ครบเสนอไม่ได้", () => {
  reset();
  const id = at(S.LETTER).id;
  assert.throws(() => I.submitLetter(id, Object.assign({}, LETTER, { issues: "" })), /ไม่ครบถ้วน/);
  I.submitLetter(id, LETTER);
  assert.throws(() => I.submitLetter(id, LETTER), /ไม่ได้อยู่ในขั้นตอนนี้/);
});
t("ความเห็นถูกส่งกลับ (หน้า 07 / 08) นิติกรเห็นเหตุผล", () => {
  reset();
  const id = at("DRAFTING_OPINION").id;
  A.updateCase(id, { statusCode: "PENDING_GROUP_REVIEW" });
  const g = A.submitGroupDirectorApproval(id, "RETURN", "เพิ่มข้อกฎหมาย");
  assert.deepEqual([g.lastSendBack.reason, g.lastSendBack.toStatusCode, g.statusCode], ["เพิ่มข้อกฎหมาย", "DRAFTING_OPINION", "DRAFTING_OPINION"]);
  A.updateCase(id, { statusCode: "PENDING_DIRECTOR_APPROVAL" });
  assert.equal(A.submitDirectorApproval(id, "RETURN", "แก้ถ้อยคำ").lastSendBack.by, "ผอ.กองกฎหมาย");
});
t("ประธานลงนามแล้วธุรการผู้บริหารออกเลขส่ง → นิติกร หน้า 18 โดยตรง (ตัดหน้า 17)", () => {
  reset();
  const id = "คดี-100004/2569";
  A.updateCase(id, { statusCode: "SUBMITTED_TO_EXEC_ROUND2" });
  E.receive(id, { receiveNo: "1", receiveDate: "2026-12-25", proposerRole: "assist_sg" });
  E.propose(id, { date: "2026-12-25" });
  const c = E.recordChairSigned(id, { dispatchNo: "ปป 0002/4600", dispatchDate: "2026-12-25", signedDate: "2026-12-25", file: "a.pdf" });
  assert.deepEqual([c.statusCode, c.assignedRole, c.externalDispatchNo], ["PENDING_OFFICER_EXTERNAL_DISPATCH", "legal_officer", "ปป 0002/4600"]);
  assert.match(byId(id).officer, /นิติพร/);
});
t("สำนวนเดิมที่ค้างหน้า 17 ย้ายไปนิติกร หน้า 18", () => {
  const moved = A.migrateRemovedDirectorSteps([{ id: "x", statusCode: "PENDING_ADMIN_SIGNED_RECEIVE", officer: "นางกานดา รักษ์ธรรม", caseOwner: LAWYER }]);
  assert.deepEqual([moved.cases[0].statusCode, moved.cases[0].officer], ["PENDING_OFFICER_EXTERNAL_DISPATCH", LAWYER]);
});
console.log(passed + " passed");
