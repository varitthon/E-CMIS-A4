/* ECMIS — ส่วนที่ใช้ร่วมกันของหน้าสายคำสั่งไต่สวนเพิ่มเติม (หน้า 23–27) (2026-12-25)
   ต้องโหลดหลัง ecmis-10-2.js และ ecmis-10-1-inquiry.js
   ECMISInquiryPage.open(statusCode) → สำนวนของขั้นนี้ (ไม่มี = แสดงกล่องไม่มีเรื่อง คืน null) */
(function (global) {
  "use strict";
  if (global.ECMISInquiryPage) return;

  const NAVY = "#1e3a8a";

  function byId(id) {
    return document.getElementById(id);
  }

  function warn(title, text, fieldId) {
    return Swal.fire({ icon: "warning", title: title, text: text, confirmButtonColor: NAVY }).then(function () {
      if (fieldId && byId(fieldId)) byId(fieldId).focus();
    });
  }

  function done(title, text) {
    return Swal.fire({ icon: "success", title: title, text: text, timer: 1800, showConfirmButton: false }).then(ECMIS102.goInbox);
  }

  function valueOf(id) {
    return byId(id).value.trim();
  }

  function todayISO() {
    return new Date().toLocaleDateString("sv-SE");
  }

  function dateText(value) {
    return (value && Activity10.formatDisplayDate(value)) || "-";
  }

  /* ไม่ระบุสำนวน = เปิดเรื่องแรกที่รออยู่ในขั้นนี้ */
  function findCase(statusCode) {
    const id = new URLSearchParams(global.location.search).get("id");
    const cases = Activity10.getCases();
    return cases.find(function (c) { return c.statusCode === statusCode && (!id || c.id === id); }) || null;
  }

  /* กล่องอ่านอย่างเดียว: rows = [[ป้าย, ข้อความ, เต็มแถว?]] */
  function fillRows(hostId, rows) {
    const host = byId(hostId);
    if (!host) return;
    host.replaceChildren.apply(host, rows.map(function (row) {
      const group = document.createElement("div");
      const label = document.createElement("label");
      const box = document.createElement("div");
      group.className = "form-group";
      if (row[2]) group.style.gridColumn = "1 / -1";
      label.textContent = row[0];
      box.className = "read-box";
      box.style.whiteSpace = "pre-line";
      box.textContent = row[1] || "-";
      group.append(label, box);
      return group;
    }));
  }

  function fillOrder(c) {
    fillRows("orderRows", [
      ["เลขที่สำนวน", c.lawReceiveNo || c.id],
      ["ผู้รับผิดชอบสำนวน (นิติกร)", Activity10.caseOwnerOf(c)],
      ["เรื่อง", c.title, true],
      ["เลขที่คำสั่ง", c.oagVerdictNo],
      ["วันที่รับคำสั่ง", dateText(c.oagVerdictReceiveDate)],
      ["รายละเอียดที่ให้ไต่สวนเพิ่มเติม", c.oagVerdictSummary, true],
      ["ข้อสั่งการของ ผอ.กองกฎหมาย", c.directorOagVerdictNotes, true],
      ["ข้อสั่งการของ ผอ.กลุ่มงาน", c.groupDirectorOagVerdictNotes, true],
    ]);
  }

  function letterRows(q) {
    const rows = [
      ["ถึงกอง/สำนัก", q.unit],
      ["กำหนดส่งผลการไต่สวน", dateText(q.dueDate)],
      ["เรื่อง", q.subject, true],
      ["ประเด็นที่ต้องไต่สวนเพิ่มเติม", q.issues, true],
      ["หมายเหตุของนิติกร", q.notes, true],
    ];
    if (q.group) rows.push(["ความเห็นของ ผอ.กลุ่มงาน", q.group.notes, true]);
    if (q.director) rows.push(["ความเห็นของ ผอ.กองกฎหมาย", q.director.notes, true]);
    if (q.dispatchNo) rows.push(["เลขที่หนังสือส่ง", q.dispatchNo], ["วันที่ส่ง", dateText(q.dispatchDate)]);
    return rows;
  }

  /* รอบก่อนหน้าที่ส่งเอกสารให้อัยการแล้ว */
  function fillRounds(c) {
    const card = byId("roundsCard");
    const rounds = c.inquiryRounds || [];
    if (!card) return;
    if (!rounds.length) return (card.closest("details.prev-step") || card).remove();
    fillRows("roundsRows", rounds.map(function (r) {
      return ["รอบที่ " + r.round, "ส่งถึงอัยการสูงสุด เลขที่ " + r.result.sentNo + " วันที่ " + dateText(r.result.sentDate) + "\n" + r.result.summary, true];
    }));
  }

  function open(statusCode) {
    const step = ECMISInquiry.STEPS[statusCode];
    ECMIS102.initUserProfile();
    const c = findCase(statusCode);
    if (!c) {
      byId("noCaseNotice").classList.remove("d-none");
      byId("pageBody").classList.add("d-none");
      return null;
    }
    fillOrder(c);
    fillRows("letterRows", letterRows(c.inquiry || {}));
    fillRounds(c);
    const role = ECMIS.ROLES.find(function (r) { return r.id === step.role; });
    ECMIS102.guardRole(step.role, role.title);
    return c;
  }

  /* บันทึกแล้วแจ้งผล — ข้อผิดพลาดจากเส้นทาง (เช่น ผ่านขั้นนี้ไปแล้ว) แสดงให้ผู้ใช้เห็น */
  function save(action, title, text) {
    try {
      action();
      done(title, text);
      return true;
    } catch (e) {
      warn("บันทึกไม่สำเร็จ", e.message);
      return false;
    }
  }

  /* ต้องกรอกครบ: fields = [[id, ชื่อช่อง]] */
  function isFilled(fields) {
    const missing = fields.find(function (f) { return !valueOf(f[0]); });
    if (missing) warn("ข้อมูลไม่ครบถ้วน", "กรุณาระบุ" + missing[1], missing[0]);
    return !missing;
  }

  function toggleTheme() {
    const isDark = document.body.classList.toggle("dark-mode");
    byId("themeBtn").innerHTML = '<i class="fa-solid ' + (isDark ? "fa-sun" : "fa-moon") + '" aria-hidden="true"></i>';
    localStorage.setItem("ecmis_theme", isDark ? "dark" : "light");
  }

  function changeFontSize(direction) {
    const size = parseFloat(global.getComputedStyle(document.body).fontSize);
    document.body.style.fontSize = direction === 0 ? "14px" : size + direction + "px";
  }

  document.addEventListener("click", function (e) {
    const menu = byId("profileDropdown");
    if (menu && !menu.contains(e.target)) menu.classList.remove("show");
  });

  global.toggleTheme = toggleTheme;
  global.changeFontSize = changeFontSize;
  global.ECMISInquiryPage = {
    open: open, fillRows: fillRows, warn: warn, valueOf: valueOf, todayISO: todayISO, save: save, isFilled: isFilled,
  };
})(window);
