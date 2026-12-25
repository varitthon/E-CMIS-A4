/* หน่วยทดสอบ — สองสายลงนามของคดีปกครอง และการส่งกลับผู้ร่าง (2026-12-25)
   รัน: node tests/flow-103-sign.test.mjs */
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const read = (p) => readFileSync(ROOT + p, "utf8");
const store = {};
globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
globalThis.window = globalThis;
globalThis.ECMIS = { ROLES: ["exec_admin", "assist_sg", "deputy_sg", "secgen", "chairman", "admin_legal", "case_legal_officer"].map((id) => ({ id, name: id, title: id })) };
["assets/ecmis-activity10.js", "assets/ecmis-10-3.js", "assets/ecmis-10-3-sign.js"].forEach((f) => new Function(read(f))());
const A = globalThis.Activity10;
const A3 = globalThis.Activity103;
const S = globalThis.ECMIS103Sign;
let passed = 0;
const t = (name, fn) => { fn(); passed += 1; console.log("  ok " + name); };
const get = (id) => A.getCases().find((c) => c.id === id);
const RECEIPT = { receiveNo: "2569/1", receiveDate: "2026-12-25" };
const paper = (docKey) => ({ [docKey]: { signedDate: "25 ธ.ค. 2569", scanFiles: ["a.pdf"] } });
const start = (id, code, signers) => {
  A.addCase({ id, title: "ทดสอบ", category: "10.3", officer: "นิติกร ก", statusCode: "X" });
  A3.advance(id, code, S.startPatch(signers));
};

t("ออกเลขบันทึกข้อความแล้วแยกสองสาย ยังไม่ออกเลขหนังสือถึงพนักงานอัยการ", () => {
  start("s1", "L3-26", { answer: "chairman", letter: "deputy_sg" });
  const c = get("s1");
  assert.deepEqual([c.statusCode, c.assignedRole, c.officer], ["L3_PENDING_ANSWER_SIGN", "exec_admin", "นิติกร ก"]);
  assert.equal(c.l3AnswerExternalDocNo, undefined);
  assert.deepEqual(S.actionsFor(c, "exec_admin"), ["answer", "letter"]);
  assert.deepEqual(S.actionsFor(c, "deputy_sg"), []);
  assert.ok(!S.isInvolved(c, "deputy_sg"), "ผู้บริหารยังไม่เห็นก่อนธุรการผู้บริหารรับ");
});
t("สายหนังสือ: รับ → ผู้บริหารที่เลือกลงนาม ออกเลขทันที แต่ยังรอคำให้การ", () => {
  S.receive("s1", "letter", RECEIPT);
  assert.deepEqual(S.actionsFor(get("s1"), "deputy_sg"), ["letter"]);
  assert.deepEqual(S.actionsFor(get("s1"), "assist_sg"), []);
  const r = S.signLetter("s1", { signature: "img" });
  const c = get("s1");
  assert.match(c.l3AnswerExternalDocNo, /^ปป 0001\/\d{4}$/);
  assert.deepEqual([r.done, r.waiting, c.statusCode, c.status], [false, ["answer"], "L3_PENDING_ANSWER_SIGN", "รอลงนามคำให้การ"]);
});
t("สายคำให้การ: ต้องรับก่อน มีวันที่และสำเนา ครบสองสายจึงส่งนิติกร", () => {
  assert.throws(() => S.recordPaper("s1", "answer", paper("answer")));
  S.receive("s1", "answer", RECEIPT);
  assert.throws(() => S.recordPaper("s1", "answer", { answer: { signedDate: "", scanFiles: [] } }));
  assert.equal(S.recordPaper("s1", "answer", paper("answer")).done, true);
  const c = get("s1");
  assert.deepEqual([c.statusCode, c.assignedRole, c.officer], ["L3_PENDING_LAWYER_COLLECT_DOCS", "case_legal_officer", "นิติกร ก"]);
  assert.ok(c.l3WetSign.answer);
  assert.deepEqual(S.pendingKeys(c), []);
  assert.throws(() => S.signLetter("s1", {}), "ลงนามซ้ำไม่ได้");
});
t("สลับลำดับ: คำให้การครบก่อน หนังสือลงนามทีหลังก็เดินต่อ", () => {
  start("s2", "L3-26", { answer: "secgen", letter: "secgen" });
  S.receive("s2", "answer", RECEIPT);
  assert.equal(S.recordPaper("s2", "answer", paper("answer")).done, false);
  S.receive("s2", "letter", RECEIPT);
  assert.equal(S.signLetter("s2", { signature: "x" }).done, true);
  assert.equal(get("s2").statusCode, "L3_PENDING_LAWYER_COLLECT_DOCS");
});
t("ผู้ลงนามที่ผังไม่กำหนดเลือกไม่ได้", () => {
  assert.throws(() => S.startPatch({ answer: "deputy_sg", letter: "secgen" }));
  assert.throws(() => S.startPatch({ answer: "chairman", letter: "chairman" }));
});
t("คำชี้แจงคัดค้าน: ใช้สายเดียวกัน แล้วส่งนิติกรยื่นศาล", () => {
  start("s3", "LAW0097C", { statement: "secgen" });
  assert.equal(get("s3").statusCode, "L3B_PENDING_STATEMENT_SIGN");
  S.receive("s3", "statement", RECEIPT);
  S.recordPaper("s3", "statement", paper("stayObjection"));
  assert.deepEqual([get("s3").statusCode, get("s3").assignedRole], ["L3B_PENDING_LAWYER_DISPATCH", "case_legal_officer"]);
});
t("สำนวนค้างหน้าเลขาธิการตรวจร่างเดิม ย้ายเข้าสายลงนาม", () => {
  const { cases } = A.migrateRemovedDirectorSteps([{ id: "m", statusCode: "L3B_PENDING_SECGEN_REVIEW", assignedRole: "secgen", officer: "นิติกร ก" }]);
  assert.deepEqual([cases[0].statusCode, cases[0].assignedRole, cases[0].officer], ["L3B_PENDING_STATEMENT_SIGN", "exec_admin", "นิติกร ก"]);
  assert.deepEqual(S.actionsFor(cases[0], "exec_admin"), ["statement"]);
});
t("ส่งกลับสายทุเลาไปผู้ร่างเท่านั้น", () => {
  assert.deepEqual(Object.keys(A3.STAY_SENDBACK), ["LAWYER"]);
  assert.deepEqual(Object.keys(A3.COURT_ORDER_SENDBACK), ["LAWYER"]);
});
t("ทุกหน้าในเส้นทางมีไฟล์จริง", () => {
  const pages = [...new Set(Object.values(A3.ROUTES))].concat(S.ADMIN_PAGE, S.SIGN_PAGE);
  assert.deepEqual(pages.filter((p) => !existsSync(ROOT + p)), []);
});
console.log(passed + " passed");
