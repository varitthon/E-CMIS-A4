/* ECMIS — หน้ารับเรื่อง หมวดคดีปกครอง: การลงนามมอบหมายกองกฎหมายก่อนรับหมาย (2026-12-25)
   ผัง: สารบรรณกลางรับ → ประธานฯ / เลขาธิการฯ / ผอ.กองกฎหมาย ลงนามมอบหมายกองกฎหมาย → ธุรการกองกฎหมายออกเลขรับ
   ประธานฯ และเลขาธิการฯ ลงนามในเอกสารตัวจริง ธุรการจึงแนบสำเนา · ธุรการเป็นผู้เลือกผู้ลงนาม
   บันทึกลงสำนวน: l3AssignSignerRole, l3AssignSignerName, l3AssignSignedDate, l3AssignScanFiles */
(function (global) {
  "use strict";
  if (global.ECMIS103Intake) return;

  const SIGNERS = {
    chairman: { label: "ประธานกรรมการ ป.ป.ท.", paper: true },
    secgen: { label: "เลขาธิการคณะกรรมการ ป.ป.ท.", paper: true },
    dir_legal: { label: "ผู้อำนวยการกองกฎหมาย", paper: false },
  };
  const STAR = ' <span style="color: #dc2626">*</span>';
  const byId = function (id) { return document.getElementById(id); };

  function html() {
    const options = Object.keys(SIGNERS).map(function (k) { return '<option value="' + k + '">' + SIGNERS[k].label + "</option>"; }).join("");
    return (
      '<div class="form-grid-2">' +
      '<div class="form-group"><label for="in_assignSigner">ผู้ลงนามมอบหมายกองกฎหมาย' + STAR + "</label>" +
      '<select id="in_assignSigner" class="form-control"><option value="">-- เลือกผู้ลงนาม --</option>' + options + "</select></div>" +
      '<div class="form-group"><label for="in_assignSignedDate">วันที่ลงนามมอบหมาย' + STAR + "</label>" +
      '<input type="date" id="in_assignSignedDate" class="form-control" /></div></div>' +
      '<div class="form-group" id="grp_assignScan" style="display: none"><label for="in_assignScan">สำเนาเอกสารตัวจริงที่ลงนามแล้ว' + STAR + "</label>" +
      '<div class="upload-box"><input type="file" id="in_assignScan" accept=".pdf,.png,.jpg,.jpeg" /></div></div>'
    );
  }

  function needsScan(role) { return !!(SIGNERS[role] && SIGNERS[role].paper); }

  function mount(hostId) {
    const host = byId(hostId);
    if (!host) return;
    host.innerHTML = html();
    byId("in_assignSigner").addEventListener("change", function (e) {
      byId("grp_assignScan").style.display = needsScan(e.target.value) ? "" : "none";
    });
  }

  /* คืน { id, message } ของช่องแรกที่ยังไม่ครบ หรือ null */
  function firstMissing(v) {
    if (!SIGNERS[v.l3AssignSignerRole]) return { id: "in_assignSigner", message: "กรุณาเลือกผู้ลงนามมอบหมายกองกฎหมาย" };
    if (!v.l3AssignSignedDate) return { id: "in_assignSignedDate", message: "กรุณาระบุวันที่ลงนามมอบหมาย" };
    if (needsScan(v.l3AssignSignerRole) && !v.l3AssignScanFiles.length) return { id: "in_assignScan", message: "กรุณาแนบสำเนาเอกสารตัวจริงที่ลงนามแล้ว" };
    return null;
  }

  function values() {
    const role = (byId("in_assignSigner") || {}).value || "";
    const files = (byId("in_assignScan") || {}).files || [];
    return {
      l3AssignSignerRole: role,
      l3AssignSignerName: SIGNERS[role] ? SIGNERS[role].label : "",
      l3AssignSignedDate: (byId("in_assignSignedDate") || {}).value || "",
      l3AssignScanFiles: needsScan(role) ? Array.from(files).map(function (f) { return f.name; }) : [],
    };
  }

  function validate() {
    const missing = firstMissing(values());
    if (!missing) return true;
    global.Swal.fire({ icon: "warning", title: "ข้อมูลไม่ครบถ้วน", text: missing.message, confirmButtonColor: "#1e3a8a" });
    const el = byId(missing.id + "_th") || byId(missing.id);
    if (el) el.focus();
    return false;
  }

  global.ECMIS103Intake = { SIGNERS: SIGNERS, mount: mount, values: values, validate: validate, firstMissing: firstMissing };
  if (typeof document !== "undefined" && byId("assignSignHost")) mount("assignSignHost");
})(window);
