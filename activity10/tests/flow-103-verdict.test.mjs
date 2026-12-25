/* หน่วยทดสอบ — คำพิพากษา แก้อุทธรณ์ อุทธรณ์คำพิพากษา เรื่องเพิ่มเติม และการลงนามมอบหมายก่อนรับหมาย (2026-12-25)
   รัน: node tests/flow-103-verdict.test.mjs */
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const read = (p) => readFileSync(ROOT + p, "utf8");
const store = {};
globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
globalThis.window = globalThis;
globalThis.document = { readyState: "loading", addEventListener() {}, getElementById: () => null, querySelectorAll: () => [], querySelector: () => null };
globalThis.location = { search: "", pathname: "" };
globalThis.ECMIS = { ROLES: ["case_group_director", "dir_legal", "case_legal_officer"].map((id) => ({ id, name: id, title: id })) };
["ecmis-activity10", "ecmis-10-3", "ecmis-10-3-additional", "ecmis-10-3-intake"].forEach((f) => new Function(read("assets/" + f + ".js"))());
const A = globalThis.Activity10;
const A3 = globalThis.Activity103;
const ADD = globalThis.ECMIS103Additional;
const IN = globalThis.ECMIS103Intake;
let passed = 0;
const t = (name, fn) => { fn(); passed += 1; console.log("  ok " + name); };
const LAWYER = "นิติกร ก";
const migrate = (c) => A.migrateRemovedDirectorSteps([c]).cases[0];
const REMOVED = ["05-group-director-approve", "18-group-director-assign1", "22-group-director-review-appeal", "23-legal-director-sign-appeal", "24-legal-admin-dispatch", "25-lawyer-send-appeal", "26-group-director-board-approve", "27-legal-director-board-approve"].map((p) => "10-3v-" + p + ".html");

t("หน้าที่ตัดไม่อยู่ในเส้นทาง แต่ไฟล์ยังอยู่และส่งต่อพร้อมรหัสสำนวน", () => {
  const pages = Object.values(A3.ROUTES).concat(Object.values(A3.VIEW_ROUTES), A3.ALL_STEPS ? A3.ALL_STEPS.map((s) => s.page) : []);
  REMOVED.forEach((p) => {
    assert.ok(!pages.includes(p), p);
    const target = read(p).match(/location\.replace\("([^"]+)" \+ window\.location\.search/);
    assert.ok(target && existsSync(ROOT + target[1]), p);
  });
});
t("นิติกรวิเคราะห์คำพิพากษา → ผอ.กองกฎหมายโดยตรง", () => {
  assert.equal(A3.stepByCode("LAW0123").statusCode, "L3V_PENDING_DIRECTOR_DECIDE");
  assert.equal(A3.stepByCode("LAW0123").nextRole, "dir_legal");
});
t("ความเห็นควรอุทธรณ์: นิติกร → ผอ.กลุ่มงาน → ผอ.กอง → อุทธรณ์ / ไม่อุทธรณ์", () => {
  const B = A3.APPEAL_CONSIDER_BRANCHES;
  assert.deepEqual(["L8_PENDING_LAWYER_REGISTER", "L8_PENDING_GROUP_APPROVE1", "L8_PENDING_DIRECTOR_CONSIDER", B.APPEAL.statusCode, B.BOARD.statusCode].map((s) => A3.ROUTES[s].slice(6, 8)), ["19", "20", "21", "32", "28"]);
  assert.equal(A.EXEC_POINT_BY_STATUS.L9_PROPOSED_TO_BOARD, "VERDICT_TO_BOARD");
});
t("ส่งกลับ → นิติกรของสำนวน พร้อมเหตุผล", () => {
  A.saveCases(A.getCases().concat([{ id: "v1", category: "10.3", l3CaseType: "verdict", statusCode: "L9A_PENDING_DIRECTOR_SIGN", l8GroupAssignTarget: LAWYER }]));
  A3.sendBackToLawyer(A.getCases().find((c) => c.id === "v1"), "LAW0158B", { by: "ผอ.กองกฎหมาย", reason: "แก้ข้อ 2", status: "แก้ไข", statusCode: "L9A_PENDING_LAWYER_DRAFT" });
  const c = A.getCases().find((x) => x.id === "v1");
  assert.deepEqual([c.statusCode, c.assignedRole, c.officer, c.lastSendBack.reason, c.lastSendBack.toStatusCode], ["L9A_PENDING_LAWYER_DRAFT", "case_legal_officer", LAWYER, "แก้ข้อ 2", "L9A_PENDING_LAWYER_DRAFT"]);
});
t("ย้ายสำนวนค้างชุดคำอุทธรณ์เดิม คงเลขหนังสือ และไม่แก้ object เดิม", () => {
  const old = Object.freeze({ id: "v2", statusCode: "L10_SENT_TO_PROSECUTOR", assignedRole: "case_legal_officer", officer: LAWYER, l10ExternalDocNo: "ปป 0002/9", l10SentDate: "2026-12-01" });
  const c = migrate(old);
  assert.deepEqual([c.statusCode, c.l9aExternalDocNo, c.l9aSentDate, c.officer], ["L9A_SENT_TO_PROSECUTOR", "ปป 0002/9", "2026-12-01", LAWYER]);
});
t("ย้ายสำนวนค้างที่ขั้นที่ตัด ไปผู้รับงานตามผัง", () => {
  const to = (statusCode) => { const c = migrate({ id: "v3", statusCode, l8GroupAssignTarget: LAWYER }); return [c.statusCode, c.assignedRole, c.officer === LAWYER]; };
  assert.deepEqual(to("L3V_PENDING_GROUP_APPROVE"), ["L3V_PENDING_DIRECTOR_DECIDE", "dir_legal", false]);
  assert.deepEqual(to("L8_PENDING_GROUP_ASSIGN1"), ["L8_PENDING_LAWYER_REGISTER", "case_legal_officer", true]);
  assert.deepEqual(to("L8_TO_APPEAL_DRAFT"), ["L9A_PENDING_LAWYER_DRAFT", "case_legal_officer", true]);
  assert.deepEqual(to("L9_PENDING_DIRECTOR_APPROVE"), ["L8_PENDING_DIRECTOR_CONSIDER", "dir_legal", false]);
});
t("เรื่องเพิ่มเติม: ผอ.กลุ่มงาน → ผอ.กอง → ส่ง และส่งกลับผู้ร่างได้ทั้งสองขั้น", () => {
  const item = (status) => ({ id: "a1", type: "EXPLAIN_MORE", status });
  const now = () => ADD.getItem(A.getCases().find((c) => c.id === "v4"), "a1");
  A.saveCases(A.getCases().concat([{ id: "v4", category: "10.3", statusCode: "L3_AWAITING_JUDGMENT", l3AdditionalItems: [item("GROUP_REVIEW")] }]));
  assert.throws(() => ADD.review("v4", "a1", "RETURN", ""), /เหตุผล/);
  ADD.review("v4", "a1", "APPROVE", "");
  assert.deepEqual([now().status, ADD.ownerOf(now())], ["DIRECTOR_REVIEW", "dir_legal"]);
  ADD.review("v4", "a1", "RETURN", "ขาดเอกสาร");
  assert.deepEqual([now().status, ADD.ownerOf(now()), now().sendBack.reason, now().sendBack.by], ["DRAFTING", "case_legal_officer", "ขาดเอกสาร", "ผอ.กองกฎหมาย"]);
  ADD.saveItem("v4", item("DIRECTOR_REVIEW"));
  ADD.review("v4", "a1", "APPROVE", "");
  assert.equal(now().status, "APPROVED");
});
t("ลงนามมอบหมายก่อนรับหมาย: ต้องเลือกผู้ลงนาม วันที่ และแนบสำเนาเมื่อเป็นเอกสารตัวจริง", () => {
  const v = (role, date, files) => ({ l3AssignSignerRole: role, l3AssignSignedDate: date, l3AssignScanFiles: files });
  assert.equal(IN.firstMissing(v("", "", [])).id, "in_assignSigner");
  assert.equal(IN.firstMissing(v("chairman", "", [])).id, "in_assignSignedDate");
  assert.equal(IN.firstMissing(v("secgen", "2026-12-25", [])).id, "in_assignScan");
  assert.equal(IN.firstMissing(v("chairman", "2026-12-25", ["a.pdf"])), null);
  assert.equal(IN.firstMissing(v("dir_legal", "2026-12-25", [])), null);
});
console.log(passed + " ผ่าน");
