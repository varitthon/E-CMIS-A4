/* หน่วยทดสอบ — ส่งกลับแก้ไขหนังสือความเห็น (หน้า 14 ผอ.กลุ่มงาน / หน้า 15 ผอ.กองกฎหมาย)
   ผังรอบ 24-12-2026: ทุกจุดส่งกลับผู้ร่าง (นิติกร หน้า 13)
   Run: node activity10/tests/send-back-101.test.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";

const store = {};
globalThis.localStorage = {
  getItem: (k) => (k in store ? store[k] : null),
  setItem: (k, v) => {
    store[k] = String(v);
  },
  removeItem: (k) => {
    delete store[k];
  },
};
const read = (p) => fs.readFileSync(new URL(p, import.meta.url), "utf8");
const sandbox = { localStorage: globalThis.localStorage };
new Function("window", read("../assets/ecmis-activity10.js"))(sandbox);
const A = sandbox.Activity10;

let passed = 0;
const t = (name, fn) => {
  fn();
  passed++;
  console.log("  ✓ " + name);
};

const caseAt = (statusCode) => {
  const id = A.getCases()[0].id;
  A.updateCase(id, {
    statusCode,
    officer: "นายณัฐพล บัวทุม (นิติกรชำนาญการพิเศษ)",
    finalDocSummary: "ร่างฉบับแรก",
    lastSendBack: null,
  });
  return id;
};
const assertReturned = (item, by, reason) => {
  assert.equal(item.statusCode, "PENDING_OFFICER_FINAL_DOC");
  assert.equal(item.assignedRole, "legal_officer");
  assert.equal(item.lastSendBack.by, by);
  assert.equal(item.lastSendBack.reason, reason);
  assert.equal(item.lastSendBack.toStatusCode, "PENDING_OFFICER_FINAL_DOC");
  assert.equal(item.finalDocSummary, "ร่างฉบับแรก", "ร่างเดิมไม่หาย");
};

console.log("หน้า 14 ผอ.กลุ่มงานความเห็นแย้ง");
t("เห็นชอบ → ผอ.กองกฎหมาย", () => {
  const id = caseAt("PENDING_GROUP_FINAL_REVIEW");
  const item = A.submitGroupDirectorFinalReview(id, { decision: "APPROVE", notes: "ok" });
  assert.equal(item.statusCode, "PENDING_DIRECTOR_FINAL_REVIEW");
  assert.equal(item.assignedRole, "dir_legal");
});
t("ส่งกลับ → นิติกร หน้า 13 พร้อมเหตุผล และไม่เหลือผลเห็นชอบเดิม", () => {
  const id = caseAt("PENDING_GROUP_FINAL_REVIEW");
  const item = A.submitGroupDirectorFinalReview(id, { decision: "RETURN", notes: "แก้ย่อหน้า 2", signature: "x" });
  assertReturned(item, "ผอ.กลุ่มงานความเห็นแย้ง", "แก้ย่อหน้า 2");
  assert.equal(item.groupDirectorFinalReviewedDate, null);
  assert.equal(item.groupDirectorFinalReviewSignature, null);
});

console.log("หน้า 15 ผอ.กองกฎหมาย");
t("เห็นชอบ → ธุรการออกเลขส่ง", () => {
  const id = caseAt("PENDING_DIRECTOR_FINAL_REVIEW");
  const item = A.submitLegalDirectorFinalReview(id, { decision: "APPROVE" });
  assert.equal(item.statusCode, "PENDING_FINAL_DISPATCH_ROUND2");
  assert.equal(item.assignedRole, "admin_legal");
});
t("ส่งกลับ → นิติกร หน้า 13 และล้างผลตรวจทั้ง ผอ.กลุ่มงานและ ผอ.กอง", () => {
  const id = caseAt("PENDING_GROUP_FINAL_REVIEW");
  A.submitGroupDirectorFinalReview(id, { decision: "APPROVE", signature: "g" });
  const item = A.submitLegalDirectorFinalReview(id, { decision: "RETURN", notes: "แก้ข้อกฎหมาย", signature: "d" });
  assertReturned(item, "ผอ.กองกฎหมาย", "แก้ข้อกฎหมาย");
  assert.equal(item.groupDirectorFinalReviewedDate, null);
  assert.equal(item.groupDirectorFinalReviewSignature, null);
  assert.equal(item.legalDirectorFinalReviewedDate, null);
  assert.equal(item.legalDirectorFinalReviewSignature, null);
});
t("แก้แล้วเสนอใหม่ → แถบส่งกลับหาย (สถานะไม่ตรง toStatusCode)", () => {
  const id = caseAt("PENDING_GROUP_FINAL_REVIEW");
  A.submitGroupDirectorFinalReview(id, { decision: "RETURN", notes: "แก้" });
  const item = A.submitOfficerFinalDoc(id, { summary: "ร่างฉบับแก้" });
  assert.equal(item.statusCode, "PENDING_GROUP_FINAL_REVIEW");
  assert.notEqual(item.lastSendBack.toStatusCode, item.statusCode);
});

console.log("หน้าเว็บส่งผลการตัดสินใจให้ฟังก์ชัน");
t("หน้า 14 และ 15 ส่ง decision", () => {
  ["14-group-director-final-review.html", "15-legal-director-final-review.html"].forEach((p) =>
    assert.match(read("../" + p), /decision: isApprove \? "APPROVE" : "RETURN"/, p),
  );
});
t("หน้า 15 ไม่บอกว่าส่งกลับกลุ่มงาน", () => {
  assert.doesNotMatch(read("../15-legal-director-final-review.html"), /ส่งกลับให้กลุ่มงานความเห็นแย้ง/);
});

console.log(`\n${passed} passed`);
