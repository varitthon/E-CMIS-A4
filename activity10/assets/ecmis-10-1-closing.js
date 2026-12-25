/* ECMIS — รับเรื่องหลังแจ้งผลคำวินิจฉัยชี้ขาด (2026-12-25)
   ผัง: ส่งถึงใคร ? → กองบริหารคดี: รับเรื่อง → บันทึกคำพิพากษา → เก็บเข้าสำนวน
                     → ผู้รับผิดชอบสำนวน: บันทึกและเก็บเข้าสำนวน
   สองทางเดินคู่กันหลังปิดเรื่อง สถานะสำนวนไม่เปลี่ยน ผลเก็บที่ case.closingReceipts[key]
   ต้องโหลดหลัง ecmis-activity10.js */
(function (global) {
  "use strict";
  if (global.ECMISClosing) return;

  const PAGE = "28-case-closing-receive.html";
  const RECEIVERS = {
    case_bureau_admin: {
      key: "bureau", role: "case_bureau_admin", page: PAGE, action: "รับเรื่องจากกองกฎหมาย", needsNo: true,
      heading: "รับเรื่องของกองบริหารคดี", next: "กลุ่มงานบริหารติดตามคดีบันทึกคำพิพากษาได้ที่สารบบคำวินิจฉัย/คำพิพากษา",
    },
    original_officer: {
      key: "owner", role: "original_officer", page: PAGE, action: "บันทึกและเก็บเข้าสำนวน", needsNo: false,
      heading: "บันทึกและเก็บเข้าสำนวน", next: "เก็บคำวินิจฉัยชี้ขาดเข้าสำนวนแล้ว",
    },
  };

  function isNotified(c) {
    return !!c && c.statusCode === "COMPLETED_OAG_RESOLVED" && !!c.caseClosedNotifyDocNo;
  }

  function receiptOf(c, roleId) {
    const r = RECEIVERS[roleId];
    return (r && c && c.closingReceipts && c.closingReceipts[r.key]) || null;
  }

  /* เห็นในรายการงานทั้งก่อนและหลังรับเรื่อง */
  function isInvolved(c, roleId) {
    return !!RECEIVERS[roleId] && isNotified(c);
  }

  /* ขั้นที่บทบาทนี้ยังต้องทำ — ไม่มี = null */
  function actionFor(c, roleId) {
    return isInvolved(c, roleId) && !receiptOf(c, roleId) ? RECEIVERS[roleId] : null;
  }

  /* data = { no, date, notes, by } */
  function submit(id, roleId, data) {
    const A = global.Activity10;
    const c = A.getCases().find(function (x) { return x.id === id; });
    const step = actionFor(c, roleId);
    if (!step) throw new Error("สำนวนนี้บันทึกรับเรื่องแล้ว หรือไม่ได้อยู่ในขั้นตอนนี้");
    if (step.needsNo && !data.no) throw new Error("กรุณาระบุเลขรับ");
    if (!data.date) throw new Error("กรุณาระบุวันที่");
    const receipts = Object.assign({}, c.closingReceipts, { [step.key]: Object.assign({}, data) });
    return A.updateCase(id, { closingReceipts: receipts });
  }

  global.ECMISClosing = { RECEIVERS: RECEIVERS, isInvolved: isInvolved, receiptOf: receiptOf, actionFor: actionFor, submit: submit };
})(typeof window !== "undefined" ? window : globalThis);
