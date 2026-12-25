/**
 * E-CMIS กิจกรรมที่ 10.2 — คำขอเปิดเผยข้อมูลข่าวสาร (มติคณะอนุกรรมการกลั่นกรอง)
 * Shared runtime for the 10-2-*.html step pages.
 *
 * ครอบคลุมคำขอเปิดเผยข้อมูลข่าวสารและอุทธรณ์คำสั่งไม่เปิดเผย ตามผัง userflow V1.0.26
 * (10.2-1 ถึง 10.2-4). Everything the step pages have
 * in common lives here instead of being copy-pasted per page the way the 10.1
 * pages do it: the workflow table, signature routing, the signature pad modal
 * and the Thai speech-to-text button.
 *
 * Depends on: ecmis-app.js (ECMIS.ROLES), ecmis-activity10.js (Activity10 store),
 * SweetAlert2, Bootstrap 5 CSS (signature modal layout only).
 */
(function (global) {
  "use strict";

  /* ------------------------------------------------------------------ FLOW
     หนึ่งแถวต่อหนึ่งขั้นตอน ตามผัง userflow V1.0.26 (คำขอ 10.2-1 ถึง 10.2-3 และอุทธรณ์ 10.2-4)
       waits              สถานะที่รอให้หน้านี้ดำเนินการ — ROUTES สร้างจากช่องนี้ทั้งหมด ไม่ขึ้นกับลำดับแถว
                          และไม่ต้องเติม/ลบด้วยมืออีก (ตัวแรก = สถานะหลักของขั้น)
       status/statusCode  สถานะปลายทางตามปกติเมื่อหน้านี้บันทึกแล้ว (หน้าที่มีทางแยกส่งค่าอื่นทับใน patch)
       part               1 = แถบขั้นตอนช่วงพิจารณาคำขอ, 2 = ช่วงหลังเสนอผู้บริหาร, 3 = อุทธรณ์
       needsAgenda        มีเฉพาะคำขอที่บรรจุวาระ · caseState / intakeChannel มีเฉพาะสำนวนที่ค่าตรงกัน
     หน้าที่ตัดออก 2026-12-25 (ไฟล์เดิมส่งต่อไปหน้าที่แทน): ผอ.กลุ่มตรวจประเด็น, ธุรการรับทราบมติ,
     หนังสือแจ้งผลชุดไม่อนุญาต/ชุดคดีแล้วเสร็จ และ ผอ.กลุ่มตรวจหนังสือแจ้งผล
     (สำนวนที่ค้างสถานะเดิมย้ายใน migrateRemovedDirectorSteps ของ ecmis-activity10.js) */
  const ROLE_SECRETARIAT = "ฝ่ายเลขานุการคณะอนุกรรมการพิจารณากลั่นกรองการเปิดเผยข้อมูลข่าวสาร";
  const ROLE_APPEAL_SECRETARIAT = "ฝ่ายเลขานุการคณะอนุกรรมการวินิจฉัยอุทธรณ์";
  const STEPS = [
    /* ------------------------------------------- 10.2-1 รับและพิจารณาคำขอ */
    {
      code: "LAW0037",
      seq: 6,
      part: 1,
      page: "02-board-intake.html",
      role: "admin_legal",
      roleTitle: "เจ้าหน้าที่ธุรการกองกฎหมาย",
      waits: [],
      status: "ผอ.กองกฎหมายมอบหมายฝ่ายเลขานุการฯ",
      statusCode: "L2_PENDING_DIRECTOR_ASSIGN",
      label: "ธุรการกองกฎหมาย ออกเลขรับและลงทะเบียนรับเรื่อง",
      stepName: "ธุรการ ลงทะเบียนรับเรื่อง",
    },
    {
      code: "LAW0038",
      seq: 7,
      part: 1,
      page: "10-2-01-legal-director-assign.html",
      role: "dir_legal",
      roleTitle: "ผู้อำนวยการกองกฎหมาย",
      waits: ["L2_PENDING_DIRECTOR_ASSIGN"],
      status: "ฝ่ายเลขานุการฯ ตรวจสอบและทำความเห็น",
      statusCode: "L2_PENDING_SECRETARIAT_OPINION",
      label: "ผอ.กองกฎหมาย มอบหมายฝ่ายเลขานุการฯ",
      stepName: "ผอ.กอง มอบหมาย",
    },
    {
      code: "LAW0040",
      seq: 9,
      part: 1,
      page: "10-2-03-secretariat-opinion.html",
      role: "sub_secretariat",
      roleTitle: ROLE_SECRETARIAT,
      waits: ["L2_PENDING_SECRETARIAT_OPINION"],
      /* บรรจุวาระ → รอบันทึกมติ (10-2-06); ไม่บรรจุวาระ → หน้านี้ส่ง L2_PENDING_NOTICE_DRAFT เอง */
      status: "ฝ่ายเลขานุการฯ บันทึกมติที่ประชุมคณะอนุกรรมการฯ",
      statusCode: "L2_PENDING_SUBCOMMITTEE",
      label: "ฝ่ายเลขานุการฯ ตรวจสอบและทำความเห็น (บรรจุวาระ หรือไม่บรรจุวาระ)",
      stepName: "เลขานุการฯ ทำความเห็น/บรรจุวาระ",
    },
    {
      code: "LAW0044",
      seq: 13,
      part: 1,
      page: "10-2-06-subcommittee-resolution.html",
      role: "sub_secretariat",
      roleTitle: ROLE_SECRETARIAT,
      waits: ["L2_PENDING_SUBCOMMITTEE"],
      status: "ผอ.กองกฎหมายพิจารณาลงนามบันทึกผลมติ",
      statusCode: "L2_PENDING_DIRLEGAL_OPINION",
      label: "ฝ่ายเลขานุการฯ บันทึกมติที่ประชุมคณะอนุกรรมการฯ และจัดทำบันทึกผลมติเสนอเลขาธิการ",
      stepName: "เลขานุการฯ บันทึกมติ+บันทึกผลมติ",
      needsAgenda: true,
    },
    {
      code: "LAW0045.1",
      seq: 15,
      part: 1,
      page: "10-2-08-legal-director-propose.html",
      role: "dir_legal",
      roleTitle: "ผู้อำนวยการกองกฎหมาย",
      waits: ["L2_PENDING_DIRLEGAL_OPINION"],
      status: "ธุรการกองกฎหมายออกเลขส่งและเสนอรองเลขาธิการ",
      statusCode: "L2_PENDING_DISPATCH",
      label: "ผอ.กองกฎหมาย พิจารณาลงนามบันทึกผลมติ (ให้ความเห็นข้อ ๕)",
      stepName: "ผอ.กอง ลงนามบันทึกผลมติ",
      needsAgenda: true,
    },
    {
      code: "L2-DISPATCH",
      seq: 16,
      part: 1,
      page: "10-2-09-legal-admin-dispatch.html",
      role: "admin_legal",
      roleTitle: "เจ้าหน้าที่ธุรการกองกฎหมาย",
      waits: ["L2_PENDING_DISPATCH"],
      /* ธุรการผู้บริหารรับเรื่องก่อน (จุดเสนอ DISCLOSURE_TO_SECGEN ของ ecmis-exec-route.js) */
      status: "รองเลขาธิการพิจารณามีความเห็นและเสนอเลขาธิการ",
      statusCode: "L2_PENDING_DEPUTY_SG_OPINION",
      label: "ธุรการกองกฎหมาย ออกเลขส่งและเสนอรองเลขาธิการ",
      stepName: "ธุรการ ออกเลขส่ง",
      needsAgenda: true,
    },
    {
      code: "L2-DEPUTY-SG-OPINION",
      seq: 17,
      part: 2,
      page: "10-2-32-deputy-sg-opinion-sign.html",
      role: "deputy_sg",
      roleTitle: "รองเลขาธิการ ป.ป.ท. ผู้ดูแลกองกฎหมาย",
      waits: ["L2_PENDING_DEPUTY_SG_OPINION"],
      status: "เลขาธิการพิจารณาให้ความเห็นชอบ",
      statusCode: "L2_PENDING_SECGEN_OPINION",
      label: "รองเลขาธิการ พิจารณามีความเห็น (ข้อ ๖) และเสนอเลขาธิการ",
      stepName: "รองเลขาธิการ มีความเห็นและเสนอเลขาธิการ",
      needsAgenda: true,
    },
    {
      code: "L2-SECGEN-OPINION",
      seq: 18,
      part: 2,
      page: "10-2-31-secgen-opinion-sign.html",
      role: "secgen",
      roleTitle: "เลขาธิการ คณะกรรมการ ป.ป.ท. ผู้ดูแลกองกฎหมาย",
      waits: ["L2_PENDING_SECGEN_OPINION"],
      status: "ฝ่ายเลขานุการฯ ตรวจสถานะคดีและดำเนินการตามมติ",
      statusCode: "L2_SECGEN_RESOLVED",
      label: "เลขาธิการ ให้ความเห็นชอบ (ข้อ ๗)",
      stepName: "เลขาธิการ ให้ความเห็นชอบ",
      needsAgenda: true,
    },

    /* ---------- 10.2-2 เสนอคณะกรรมการ ป.ป.ท. เฉพาะคดีที่ยังไม่แล้วเสร็จ
       แยกตามสถานะคดีอย่างเดียว ไม่แยกตามมติ (มติไม่อนุญาตก็เข้าคณะกรรมการ ป.ป.ท.)
       ทางแยก "คดีแล้วเสร็จ ?" อยู่ที่หน้า 10-2-25 — แล้วเสร็จ: ส่ง L2_PENDING_NOTICE_DRAFT เอง */
    {
      code: "L2-COMMITTEE-MEMO-DRAFT",
      seq: 28,
      part: 2,
      page: "10-2-25-secretariat-committee-memo-draft.html",
      role: "sub_secretariat",
      roleTitle: ROLE_SECRETARIAT,
      waits: ["L2_SECGEN_RESOLVED", "L2_PENDING_COMMITTEE_MEMO_DRAFT"],
      status: "ผอ.กลุ่มงานความเห็นแย้งตรวจร่างหนังสือ",
      statusCode: "L2_PENDING_COMMITTEE_DIRECTOR_OPINION",
      label: "ฝ่ายเลขานุการฯ ตรวจสถานะคดี และทำเรื่องเสนอคณะกรรมการ ป.ป.ท. (คดียังไม่แล้วเสร็จ)",
      stepName: "เลขานุการฯ ทำเรื่องเสนอคณะกรรมการ ป.ป.ท.",
      needsAgenda: true,
      caseState: ["INVESTIGATING"],
    },
    {
      code: "L2-COMMITTEE-GROUP-APPROVE",
      seq: 29,
      part: 2,
      page: "10-2-27-group-director-committee-approve.html",
      role: "group_director",
      roleTitle: "ผู้อำนวยการกลุ่มงานความเห็นแย้ง",
      waits: ["L2_PENDING_COMMITTEE_DIRECTOR_OPINION"],
      status: "ผอ.กองกฎหมายพิจารณาลงนาม",
      statusCode: "L2_PENDING_COMMITTEE_DIRECTOR_OPINION_APPROVED",
      label: "ผอ.กลุ่มงานความเห็นแย้ง ตรวจร่างหนังสือ",
      stepName: "ผอ.กลุ่มงาน ตรวจร่างหนังสือ",
      needsAgenda: true,
      caseState: ["INVESTIGATING"],
    },
    {
      code: "L2-COMMITTEE-DIRECTOR-OPINION",
      seq: 30,
      part: 2,
      page: "10-2-26-legal-director-committee-opinion.html",
      role: "dir_legal",
      roleTitle: "ผู้อำนวยการกองกฎหมาย",
      waits: ["L2_PENDING_COMMITTEE_DIRECTOR_OPINION_APPROVED"],
      status: "ธุรการกองกฎหมายออกเลขส่งและเสนอคณะกรรมการ ป.ป.ท.",
      statusCode: "L2_PENDING_COMMITTEE_DISPATCH",
      label: "ผอ.กองกฎหมาย พิจารณาลงนาม",
      stepName: "ผอ.กอง พิจารณาลงนาม",
      needsAgenda: true,
      caseState: ["INVESTIGATING"],
    },
    {
      code: "L2-COMMITTEE-DISPATCH",
      seq: 32,
      part: 2,
      page: "10-2-29-legal-admin-committee-dispatch.html",
      role: "admin_legal",
      roleTitle: "เจ้าหน้าที่ธุรการกองกฎหมาย",
      waits: ["L2_PENDING_COMMITTEE_DISPATCH"],
      /* ธุรการผู้บริหารรับเรื่อง → ผู้บริหารผู้ใดผู้หนึ่งเสนอ (จุดเสนอ DISCLOSURE_TO_BOARD) → รอมติ */
      status: "รอมติคณะกรรมการ ป.ป.ท.",
      statusCode: "L2_READY_FOR_BOARD_ROUND2",
      label: "ธุรการกองกฎหมาย ออกเลขส่งและเสนอคณะกรรมการ ป.ป.ท.",
      stepName: "ธุรการ ออกเลขส่งเสนอคณะกรรมการ ป.ป.ท.",
      needsAgenda: true,
      caseState: ["INVESTIGATING"],
    },
    {
      code: "L2-RECEIVE-BOARD-ROUND2",
      seq: 33,
      part: 2,
      page: "10-2-30-legal-admin-receive-board-round2.html",
      role: "sub_secretariat",
      roleTitle: ROLE_SECRETARIAT,
      waits: ["L2_READY_FOR_BOARD_ROUND2", "L2_BOARD_RESOLVED_ROUND2"],
      status: "ฝ่ายเลขานุการฯ ทำหนังสือแจ้งมติ",
      statusCode: "L2_PENDING_NOTICE_DRAFT",
      label: "ฝ่ายเลขานุการฯ บันทึกผลมติคณะกรรมการ ป.ป.ท.",
      stepName: "เลขานุการฯ บันทึกผลมติคณะกรรมการ ป.ป.ท.",
      needsAgenda: true,
      caseState: ["INVESTIGATING"],
    },

    /* ---------- 10.2-3 แจ้งผลการพิจารณา — ชุดเดียว ใช้กับทุกมติ ทุกสถานะคดี และกรณีไม่บรรจุวาระ */
    {
      code: "L2-NOTICE-DRAFT",
      seq: 34,
      part: 2,
      page: "10-2-11-secretariat-disclose-partial-notice-draft.html",
      role: "sub_secretariat",
      roleTitle: ROLE_SECRETARIAT,
      waits: ["L2_PENDING_NOTICE_DRAFT"],
      status: "ผอ.กองกฎหมายพิจารณาลงนามหนังสือแจ้งมติ/ข้อหารือ",
      statusCode: "L2_PENDING_NOTICE_SIGN",
      label: "ฝ่ายเลขานุการฯ ทำหนังสือแจ้งมติ หรือทำบันทึกตอบข้อหารือ",
      stepName: "เลขานุการฯ ทำหนังสือแจ้งมติ",
    },
    {
      code: "L2-NOTICE-SIGN",
      seq: 35,
      part: 2,
      page: "10-2-13-legal-director-disclose-partial-notice-sign.html",
      role: "dir_legal",
      roleTitle: "ผู้อำนวยการกองกฎหมาย",
      waits: ["L2_PENDING_NOTICE_SIGN"],
      status: "ธุรการกองกฎหมายออกเลขส่งและส่งสำนัก/กองที่ส่งคำร้อง",
      statusCode: "L2_PENDING_NOTICE_DISPATCH",
      label: "ผอ.กองกฎหมาย พิจารณาลงนามหนังสือแจ้งมติ/ข้อหารือ",
      stepName: "ผอ.กอง ลงนามหนังสือแจ้งมติ",
    },
    {
      code: "L2-NOTICE-DISPATCH",
      seq: 36,
      part: 2,
      page: "10-2-14-legal-admin-disclose-partial-notice-dispatch.html",
      role: "admin_legal",
      roleTitle: "เจ้าหน้าที่ธุรการกองกฎหมาย",
      waits: ["L2_PENDING_NOTICE_DISPATCH"],
      status: "ธุรการสำนัก/กองรับผลและส่งหนังสือแจ้งผู้ยื่นคำขอ",
      statusCode: "L2_PENDING_UNIT_NOTIFY",
      label: "ธุรการกองกฎหมาย ออกเลขส่ง และส่งสำนัก/กองที่ส่งคำร้อง",
      stepName: "ธุรการ ส่งสำนัก/กอง",
    },
    {
      code: "L2-UNIT-NOTIFY",
      seq: 37,
      part: 2,
      page: "10-2-38-unit-admin-notify.html",
      role: "unit_admin",
      roleTitle: "เจ้าหน้าที่ธุรการสำนัก/กองผู้รับผิดชอบสำนวน",
      waits: ["L2_PENDING_UNIT_NOTIFY"],
      status: "สิ้นสุด — ส่งหนังสือแจ้งผู้ยื่นคำขอแล้ว",
      statusCode: "L2_CASE_CLOSED_NOTICE_SENT",
      label: "ธุรการสำนัก/กอง รับผล ออกเลขส่ง และจัดส่งหนังสือถึงผู้ยื่นคำขอ",
      stepName: "ธุรการสำนัก/กอง แจ้งผู้ยื่นคำขอ",
    },

    /* ---------- 10.2-4 อุทธรณ์คำสั่งไม่เปิดเผย — เริ่มเมื่อผู้ยื่นคำขอยื่นอุทธรณ์ (ดู canFileAppeal) */
    {
      code: "L2-APPEAL-INTAKE-DISTRICT",
      seq: 39,
      part: 3,
      page: "10-2-appeal-01b-district-intake.html",
      role: "district_admin",
      roleTitle: "เจ้าหน้าที่หน่วยงานในสังกัด",
      waits: ["L2_PENDING_APPEAL_INTAKE_DISTRICT"],
      status: "ธุรการกองบริหารคดีออกเลขรับและรับอุทธรณ์",
      statusCode: "L2_PENDING_APPEAL_INTAKE",
      label: "หน่วยงานในสังกัด รับอุทธรณ์และส่งต่อสำนักงาน ป.ป.ท. (ส่วนกลาง)",
      stepName: "หน่วยงานในสังกัด รับและส่งต่อ",
      intakeChannel: ["DISTRICT"],
    },
    {
      code: "L2-APPEAL-INTAKE",
      seq: 40,
      part: 3,
      page: "10-2-appeal-01-legal-admin-intake.html",
      role: "case_bureau_admin",
      roleTitle: "ธุรการกองบริหารคดี",
      waits: ["L2_PENDING_APPEAL_INTAKE"],
      status: "ผู้รับผิดชอบสำนวนแจ้งรับอุทธรณ์และตรวจอุทธรณ์",
      statusCode: "L2_PENDING_CASE_OWNER_APPEAL_OPINION",
      label: "ธุรการกองบริหารคดี ออกเลขรับและรับอุทธรณ์",
      stepName: "ธุรการ กบค. รับอุทธรณ์",
    },
    {
      code: "L2-APPEAL-CASE-OWNER-OPINION",
      seq: 42,
      part: 3,
      page: "10-2-appeal-04-case-owner-opinion.html",
      role: "original_officer",
      roleTitle: "ผู้รับผิดชอบสำนวน",
      waits: ["L2_PENDING_CASE_OWNER_APPEAL_OPINION"],
      status: "ฝ่ายเลขานุการฯ รับเรื่องและเสนอคณะอนุกรรมการฯ",
      statusCode: "L2_PENDING_APPEAL_SECRETARIAT_RECEIVE",
      label: "ผู้รับผิดชอบสำนวน แจ้งหนังสือรับอุทธรณ์และตรวจอุทธรณ์",
      stepName: "ผู้รับผิดชอบสำนวน ตรวจอุทธรณ์",
    },
    {
      code: "L2-APPEAL-SECRETARIAT-RECEIVE",
      seq: 43,
      part: 3,
      page: "10-2-appeal-05-secretariat-receive.html",
      role: "appeal_subcommittee_secretariat",
      roleTitle: ROLE_APPEAL_SECRETARIAT,
      waits: ["L2_PENDING_APPEAL_SECRETARIAT_RECEIVE"],
      status: "คณะอนุกรรมการวินิจฉัยอุทธรณ์พิจารณาและมีคำวินิจฉัย",
      statusCode: "L2_PENDING_APPEAL_RULING",
      label: "ฝ่ายเลขานุการฯ รับเรื่อง เสนอคณะอนุกรรมการวินิจฉัยอุทธรณ์",
      stepName: "เลขานุการฯ รับเรื่องเสนออนุฯ",
    },
    {
      code: "L2-APPEAL-RULING",
      seq: 44,
      part: 3,
      page: "10-2-appeal-06-subcommittee-ruling.html",
      role: "appeal_ruling_subcommittee",
      roleTitle: "คณะอนุกรรมการวินิจฉัยอุทธรณ์คำสั่งไม่เปิดเผยข้อมูลหรือข้อเท็จจริง",
      waits: ["L2_PENDING_APPEAL_RULING"],
      status: "ฝ่ายเลขานุการฯ ทำเรื่องเสนอคณะกรรมการ ป.ป.ท.",
      statusCode: "L2_PENDING_APPEAL_MEMO",
      label: "คณะอนุกรรมการวินิจฉัยอุทธรณ์ พิจารณาและมีคำวินิจฉัย",
      stepName: "คณะอนุกรรมการฯ มีคำวินิจฉัย",
    },
    {
      code: "L2-APPEAL-SECRETARIAT-MEMO",
      seq: 45,
      part: 3,
      page: "10-2-appeal-07-secretariat-memo.html",
      role: "appeal_subcommittee_secretariat",
      roleTitle: ROLE_APPEAL_SECRETARIAT,
      waits: ["L2_PENDING_APPEAL_MEMO"],
      status: "ผอ.กองบริหารคดีพิจารณาลงนาม",
      statusCode: "L2_PENDING_BUREAU_DIRECTOR_BOARD_PROPOSE",
      label: "ฝ่ายเลขานุการฯ ทำเรื่องเสนอคณะกรรมการ ป.ป.ท.",
      stepName: "เลขานุการฯ ทำเรื่องเสนอ",
    },
    {
      code: "L2-APPEAL-BOARD-PROPOSE",
      seq: 48,
      part: 3,
      page: "10-2-appeal-09-case-bureau-director-board-propose.html",
      role: "case_bureau_director",
      roleTitle: "ผู้อำนวยการกองบริหารคดี",
      waits: ["L2_PENDING_BUREAU_DIRECTOR_BOARD_PROPOSE"],
      status: "ฝ่ายเลขานุการฯ ออกเลขส่งและเสนอรองเลขาธิการ",
      statusCode: "L2_PENDING_APPEAL_DISPATCH",
      label: "ผอ.กองบริหารคดี พิจารณาลงนาม",
      stepName: "ผอ.กบค. พิจารณาลงนาม",
    },
    {
      code: "L2-APPEAL-DISPATCH",
      seq: 49,
      part: 3,
      page: "10-2-appeal-10-secretariat-dispatch.html",
      role: "appeal_subcommittee_secretariat",
      roleTitle: ROLE_APPEAL_SECRETARIAT,
      waits: ["L2_PENDING_APPEAL_DISPATCH"],
      /* ธุรการผู้บริหารรับเรื่อง → รองเลขาธิการ → เลขาธิการ (จุดเสนอ APPEAL_TO_BOARD) → รอมติ
         สถานะนี้ไม่มีหน้ารับช่วง — บันทึกมติผ่านจุดเชื่อม B4 ของ ecmis-act7-bypass.js */
      status: "รอมติคณะกรรมการ ป.ป.ท. ต่อคำอุทธรณ์",
      statusCode: "L2_APPEAL_SUBMITTED_TO_BOARD",
      label: "ฝ่ายเลขานุการฯ ออกเลขส่งและเสนอรองเลขาธิการ",
      stepName: "เลขานุการฯ ออกเลขส่ง",
    },
    {
      code: "L2-APPEAL-NOTICE-DRAFT-2",
      seq: 51,
      part: 3,
      page: "10-2-appeal-12-tracking-secretary-notice-draft.html",
      role: "case_tracking_secretary",
      roleTitle: "เลขานุการกลุ่มงานบริหารติดตามคดี",
      waits: ["L2_PENDING_APPEAL_NOTICE_DRAFT"],
      status: "ผู้รับผิดชอบสำนวนแจ้งคำวินิจฉัยถึงผู้อุทธรณ์",
      statusCode: "L2_PENDING_APPEAL_CASE_OWNER_NOTIFY",
      label: "เลขานุการกลุ่มงานบริหารติดตามคดี ร่างหนังสือแจ้งผลและแจ้งคำวินิจฉัยถึงผู้รับผิดชอบสำนวน",
      stepName: "เลขานุการติดตามคดี ร่างหนังสือแจ้งผล",
    },
    {
      code: "L2-APPEAL-CASE-OWNER-NOTIFY",
      seq: 52,
      part: 3,
      page: "10-2-appeal-13-case-owner-notify-appellant.html",
      role: "original_officer",
      roleTitle: "ผู้รับผิดชอบสำนวน",
      waits: ["L2_PENDING_APPEAL_CASE_OWNER_NOTIFY"],
      status: "สิ้นสุด — แจ้งผลผู้อุทธรณ์แล้ว",
      statusCode: "L2_APPEAL_CASE_CLOSED_NOTIFIED",
      label: "ผู้รับผิดชอบสำนวน แจ้งคำวินิจฉัยถึงผู้อุทธรณ์",
      stepName: "ผู้รับผิดชอบสำนวน แจ้งผู้อุทธรณ์",
    },
  ];

  /* สถานะที่รอ → หน้าที่ดำเนินการ */
  const ROUTES = STEPS.reduce(function (acc, step) {
    step.waits.forEach(function (code) { acc[code] = step.page; });
    return acc;
  }, {});

  function stepByCode(code) {
    return STEPS.find(function (s) { return s.code === code; }) || null;
  }

  function stepByPage(page) {
    return STEPS.find(function (s) { return s.page === page; }) || null;
  }

  /* สถานะหลักที่ขั้นนี้รออยู่ — หน้าใช้หาสำนวนเมื่อเปิดโดยไม่ระบุ ?id= */
  function waitCodeOf(stepCode) {
    const step = stepByCode(stepCode);
    return (step && step.waits[0]) || "";
  }

  /* สำนวนที่อยู่ในสายอุทธรณ์ — ทุกสถานะที่ขั้นอุทธรณ์รอหรือเขียนออก */
  const APPEAL_STATUS_CODES = STEPS.filter(function (s) { return s.part === 3; })
    .reduce(function (acc, s) { return acc.concat(s.waits, s.statusCode); }, [])
    .filter(function (code, i, all) { return all.indexOf(code) === i; });

  function isAppealCase(kase) {
    if (!kase) return false;
    return APPEAL_STATUS_CODES.indexOf(kase.statusCode) > -1;
  }

  /* ------------------------------------------------------- RESOLUTION TYPES
     ตัวเลือกมติของคณะอนุกรรมการพิจารณากลั่นกรองการเปิดเผยข้อมูลข่าวสาร (LAW0044) และสถานะคดี — แยกกันคนละช่อง */
  const RESOLUTION_TYPES = [
    { value: "DISCLOSE", label: "อนุญาตเปิดเผย", color: "#16a34a" },
    { value: "PARTIAL", label: "อนุญาตเปิดเผยบางส่วน", color: "#d97706" },
    { value: "DENY", label: "ไม่อนุญาตเปิดเผย", color: "#dc2626" },
    { value: "OTHER", label: "อื่นๆ", color: "#64748b" },
  ];

  const CASE_STATES = [
    { value: "CLOSED", label: "คดีเสร็จสิ้นแล้ว", color: "#1e3a8a" },
    { value: "INVESTIGATING", label: "อยู่ระหว่างไต่สวน", color: "#1e3a8a" },
  ];

  /* มติคณะกรรมการ ป.ป.ท. ต่อคำอุทธรณ์ — ตัวเลือกเดียวกับจุดเชื่อม B4 ใน ecmis-act7-bypass.js */
  const BOARD_APPEAL_RESOLUTION_TYPES = [
    { value: "NOT_ACCEPT", label: "ไม่รับไว้พิจารณา", color: "#64748b" },
    { value: "DENY", label: "ยกอุทธรณ์ (ไม่เปิดเผยข้อมูล)", color: "#dc2626" },
    { value: "DISCLOSE", label: "ให้เปิดเผยข้อมูลทั้งหมด", color: "#16a34a" },
    { value: "PARTIAL", label: "ให้เปิดเผยข้อมูลบางส่วน", color: "#d97706" },
  ];

  /* คำวินิจฉัยของคณะอนุกรรมการวินิจฉัยอุทธรณ์ (หน้า 06) และมติของคณะกรรมการที่สอดคล้องกัน */
  const APPEAL_RULING_TYPES = [
    { value: "NOT_ACCEPT", label: "ไม่รับไว้พิจารณา", color: "#64748b", board: "NOT_ACCEPT" },
    { value: "UPHOLD", label: "ยกอุทธรณ์", color: "#dc2626", board: "DENY" },
    { value: "REVERSE_FULL", label: "ให้เปิดเผยทั้งหมด", color: "#16a34a", board: "DISCLOSE" },
    { value: "REVERSE_PARTIAL", label: "ให้เปิดเผยบางส่วน", color: "#d97706", board: "PARTIAL" },
  ];
  const APPEAL_NOT_ACCEPT_REASONS = [
    { value: "NO_RIGHT", label: "ไม่มีสิทธิอุทธรณ์" },
    { value: "OVERDUE", label: "ยื่นพ้นกำหนด" },
    { value: "FINAL", label: "เคยมีมติถึงที่สุดแล้ว" },
  ];
  /* ข้อความคำวินิจฉัยของสำนวน (กรณีไม่รับไว้พิจารณา ต่อท้ายด้วยเหตุผล) */
  function appealRulingText(kase) {
    const type = kase && kase.l2AppealRulingType;
    if (!type) return "";
    const label = labelOf(APPEAL_RULING_TYPES, type);
    const reason = labelOf(APPEAL_NOT_ACCEPT_REASONS, kase.l2AppealNotAcceptReason);
    return type === "NOT_ACCEPT" && kase.l2AppealNotAcceptReason ? label + " (" + reason + ")" : label;
  }

  /* กริดปุ่มเลือกมติ/สถานะคดี — ใช้ร่วมกันทุกหน้าที่ต้องเลือกค่าเหล่านี้
     (10-2-06, 10-2-31, 10-2-32) แทนที่จะก็อปโค้ดซ้ำ handlerName คือชื่อ
     ฟังก์ชัน global ของหน้านั้นๆ ที่จะถูกเรียกตอนคลิก (เช่น "selectResolution") */
  function choiceGridHtml(list, selected, handlerName) {
    return list
      .map(
        (o) =>
          '<label class="l2-choice' +
          (o.value === selected ? " is-active" : "") +
          '" style="' +
          (o.value === selected && o.color
            ? "border-color:" + o.color + ";"
            : "") +
          ' justify-content: start;" onclick="' +
          handlerName +
          "('" +
          o.value +
          "')\">" +
          '<input type="radio" value="' +
          o.value +
          '"' +
          (o.value === selected ? " checked" : "") +
          (o.color ? ' style="accent-color:' + o.color + '"' : "") +
          " />" +
          '<span class="l2-choice-label"' +
          (o.color ? ' style="color:' + o.color + '"' : "") +
          ">" +
          o.label +
          "</span></label>",
      )
      .join("");
  }

  /* แผ่นสรุปมติ (view-only) ของสายรอบเสนอกิจกรรมที่ 7 ครั้งที่ 2 (10-2-25 ถึง
     30) — คนละชุดฟิลด์กับ ECMIS102.renderResolutionSheet ที่ใช้ในสาย Part 1
     หลัก (l2ResolutionFacts) เพราะรอบนี้ใช้ l2CommitteeSheetFacts/DataOwner
     แยกต่างหาก โครงเดียวกับ renderAttachSheet() ที่ 10-2-25 แต่อ่านค่าที่
     บันทึกแล้วจาก case แทนตัว editor สด */
  function renderCommitteeAttachSheet(kase) {
    const c = kase;
    const row = (label, value) =>
      '<div class="l2-doc-row"><span class="l2-doc-label">' + label +
      '</span><span class="l2-doc-value">' + (value || "") + "</span></div>";
    const section = (label, value) =>
      '<div class="l2-doc-section"><span class="l2-doc-label">' + label +
      '</span><div class="l2-doc-body">' + (value || "-") + "</div></div>";

    return (
      '<div class="l2-doc-title">คณะอนุกรรมการพิจารณากลั่นกรองการเปิดเผยข้อมูลข่าวสาร</div>' +
      '<div class="l2-doc-subtitle">ของคณะกรรมการ ป.ป.ท.</div>' +
      '<hr class="l2-doc-divider" />' +
      section("๑. เรื่อง", c.title) +
      section("๒. ข้อเท็จจริง", c.l2CommitteeSheetFacts) +
      section("๓. การร้องขอข้อมูลข่าวสาร", c.requestedInfo) +
      row("๔. ในคราวการประชุมครั้งที่", c.l2MeetingNo) +
      row("เมื่อวันที่", formatThaiDate(c.l2MeetingDate)) +
      section("คณะอนุกรรมการพิจารณากลั่นกรองฯ เห็นว่า", c.l2CommitteeOpinion) +
      section("มติที่ประชุม", (c.l2ResolutionTypeName || "") + " " + (c.l2ResolutionDetail || "")) +
      row("๕. ผู้รับผิดชอบข้อมูลข่าวสาร", c.l2CommitteeSheetDataOwner)
    );
  }

  /* บันทึกเสนอเลขาธิการ (view) ของสายรอบเสนอกิจกรรมที่ 7 ครั้งที่ 2 — ใช้ร่วมกัน
     ทุกหน้าตั้งแต่ 10-2-26 (26/27/29) แทนที่จะก็อปแยกแต่ละหน้า เพราะเคยเกิดบั๊ก
     มาแล้วที่ 10-2-29 ก็อปมาแล้วขาดข้อ ๑-๓ ไป — showDirLegalOpinion=true เมื่อ
     ผอ.กองกฎหมายให้ความเห็นและลงนามแล้ว (ใช้ที่ 10-2-29 เท่านั้น เพราะ 26/27 ยัง
     ไม่ถึงจุดนั้น) ตรงกับ docs/10.2 mockup/Part 1 - new 2/
     ตัวอย่างบันทึกเสนอเลขาธิการ เพื่อเข้าคณะ-2.pdf */
  function renderCommitteeMemoDoc(kase, showDirLegalOpinion) {
    const c = kase;
    const sigs = signState(c);
    const section = (label, value) =>
      '<div class="l2-doc-section"><span class="l2-doc-label">' + label +
      '</span><div class="l2-doc-body">' + (value || "") + "</div></div>";
    const sigSlot = (slot, role) => {
      const s = sigs[slot];
      const img = s && s.image
        ? '<img class="l2-sig-img" src="' + s.image + '" alt="ลายมือชื่อ" />'
        : '<div class="l2-sig-placeholder">รอลงนาม</div>';
      const when = s && s.signedAt ? '<div class="l2-sign-when">' + Activity10.formatDisplayDate(s.signedAt) + "</div>" : "";
      return '<div class="l2-sig-slot">' + img + '<div class="l2-sig-name">(ชื่อ-สกุล)</div><div class="l2-sig-role">' + role + "</div>" + when + "</div>";
    };

    let html =
      memoHeader({
        division: c.l2CommitteeMemoDivisionName, phone: c.l2CommitteeMemoDivisionPhone,
        docNo: c.l2CommitteeDispatchDocNo || c.l2CommitteeMemoDocNo,
        docDate: c.l2CommitteeDispatchDocDate ? formatThaiDate(c.l2CommitteeDispatchDocDate) : c.l2CommitteeMemoDocDate || "-",
        subject: "มติการประชุมคณะอนุกรรมการพิจารณากลั่นกรองการเปิดเผยข้อมูลข่าวสารฯ ครั้งที่ " + (c.l2MeetingNo || "......"),
        to: c.l2CommitteeMemoAddressedTo,
      }) +
      section("๑. เรื่องเดิม", c.l2CommitteeMemoBackground) +
      section("๒. ข้อเท็จจริง", "การประชุมครั้งที่ " + (c.l2MeetingNo || "......") + " เมื่อวันที่ " + (formatThaiDate(c.l2MeetingDate) || c.l2CommitteeMemoDocDate || "-") +
        " ณ ห้องประชุม " + (c.l2CommitteeMemoMeetingVenue || "") + "<br /><br />" + (c.l2CommitteeMemoResolutionText || "")) +
      section("๓. ข้อกฎหมาย ระเบียบ ประกาศ และคำสั่ง", c.l2CommitteeMemoLegalBasis) +
      section("๔. ข้อพิจารณา", c.l2CommitteeMemoConsiderations) +
      '<div class="l2-doc-signblock">' + sigSlot("committeeMemoProposer", "อนุกรรมการและเลขานุการ") + "</div>";

    if (showDirLegalOpinion) {
      html +=
        section("๕. ความเห็นผู้อำนวยการกองกฎหมาย", c.l2CommitteeDirectorOpinionText) +
        '<div class="l2-doc-signblock">' + sigSlot("committeeDirectorOpinion", "ผู้อำนวยการกองกฎหมาย") + "</div>";
    }
    return html;
  }

  /* มติคณะกรรมการ ป.ป.ท. (view) — ค่าที่บันทึกไว้ในหน้า 10-2-30 หรือผ่านจุดเชื่อม B2
     คำขอที่ไม่ได้เสนอคณะกรรมการไม่มีค่านี้ จึงคืน "" ให้ผู้เรียกซ่อนการ์ดเอง */
  function renderBoardResolutionCard(kase) {
    const c = kase;
    if (!c.l2BoardResolutionRound2Text) return "";
    const row = (label, value) =>
      '<div class="l2-doc-row"><span class="l2-doc-label">' + label +
      '</span><span class="l2-doc-value">' + (value || "") + "</span></div>";
    const section = (label, value) =>
      '<div class="l2-doc-section"><span class="l2-doc-label">' + label +
      '</span><div class="l2-doc-body">' + (value || "-") + "</div></div>";

    return (
      '<div class="l2-doc-title">มติคณะกรรมการ ป.ป.ท.</div>' +
      row("เลขที่หนังสือ/รหัสอ้างอิง", c.l2BoardApprovalRefRound2) +
      row("วันที่ได้รับแจ้งมติ", formatThaiDate(c.l2BoardApprovalDateRound2)) +
      (c.l2BoardResolutionRound2TypeName ? row("ประเภทมติ", c.l2BoardResolutionRound2TypeName) : "") +
      section("มติคณะกรรมการ ป.ป.ท.", c.l2BoardResolutionRound2Text) +
      ((c.l2BoardRound2Files || []).length ? section("เอกสารแนบ", c.l2BoardRound2Files.join(", ")) : "") +
      (c.l2ReceiveNotesRound2 ? section("หมายเหตุ", c.l2ReceiveNotesRound2) : "")
    );
  }

  /* ผลสุดท้ายของคำขอ — ถ้ามีมติคณะกรรมการ ป.ป.ท. ให้ใช้มตินั้น มิฉะนั้นใช้มติคณะอนุกรรมการที่เลขาธิการเห็นชอบ */
  function finalResolutionOf(kase) {
    const c = kase || {};
    return c.l2BoardResolutionRound2Type
      ? { type: c.l2BoardResolutionRound2Type, name: c.l2BoardResolutionRound2TypeName || "", byBoard: true }
      : { type: c.l2ResolutionType || "", name: c.l2ResolutionTypeName || "", byBoard: false };
  }

  /* คำขอที่ไม่บรรจุวาระ — แจ้งผลด้วยบันทึกตอบข้อหารือ ไม่มีมติ */
  function isConsultReply(kase) {
    return !!kase && kase.l2AgendaIncluded === false;
  }

  function noticeResultHtml(c) {
    if (isConsultReply(c)) return "";
    const result = finalResolutionOf(c);
    const meeting =
      "สำนักงาน ป.ป.ท. โดยคณะอนุกรรมการพิจารณากลั่นกรองการเปิดเผยข้อมูลข่าวสารของคณะกรรมการ ป.ป.ท. พิจารณาแล้วในการประชุมครั้งที่ " +
      (c.l2MeetingNo || "......") + " เมื่อวันที่ " + (formatThaiDate(c.l2MeetingDate) || "...............") +
      " เห็นว่า " + (c.l2CommitteeOpinion || "");
    const board = result.byBoard
      ? '<div class="l2-doc-body">คณะกรรมการ ป.ป.ท. พิจารณาแล้วมีมติ' + result.name +
        (c.l2BoardApprovalRefRound2 ? " ตามหนังสือที่ " + c.l2BoardApprovalRefRound2 : "") +
        (c.l2BoardApprovalDateRound2 ? " ลงวันที่ " + formatThaiDate(c.l2BoardApprovalDateRound2) : "") + "</div>"
      : "";
    return '<div class="l2-doc-body">' + meeting + "</div>" + board;
  }

  /* หัวบันทึกข้อความ — แบบเดียวกับ ECMIS103Docs.memo() ของงาน 10.1 และ 10.3
     ครุฑซ้าย ชื่อแบบกึ่งกลาง ที่กับวันที่อยู่บรรทัดเดียวกัน และใช้เลขไทย
     d = { division, phone, docNo, docDate, subject, to } รับข้อความธรรมดาเท่านั้น */
  const MEMO_THAI_DIGITS = "๐๑๒๓๔๕๖๗๘๙";
  const MEMO_WAIT_NO = "รอออกเลข";
  function memoText(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
      .replace(/(&[a-z]+;)|\d/g, function (m, entity) { return entity || MEMO_THAI_DIGITS[Number(m)]; });
  }
  function memoHeader(d) {
    const key = (label) => '<span class="l2-memo-key">' + label + "</span> ";
    const dot = (value) => '<span class="l2-memo-dot">' + (memoText(value) || "&nbsp;") + "</span> ";
    const line = (label, value) => '<div class="l2-memo-line">' + key(label) + dot(value) + "</div>";
    const division = [d.division, d.phone ? "โทร. " + d.phone : ""].filter(Boolean).join(" ");
    return (
      '<table class="l2-memo-head"><tr>' +
      '<td style="width:36%"><img class="l2-memo-garuda" src="garuda.png" width="57" height="57" alt="ตราครุฑ" /></td>' +
      '<td class="l2-memo-title" style="width:28%;text-align:center"><strong>บันทึกข้อความ</strong></td>' +
      '<td style="width:36%"></td></tr></table>' +
      line("ส่วนราชการ", division) +
      '<div class="l2-memo-line">' + key("ที่") + dot(d.docNo || MEMO_WAIT_NO) + key("วันที่") + dot(d.docDate) + "</div>" +
      line("เรื่อง", d.subject) +
      '<div class="l2-memo-to">เรียน&nbsp;&nbsp;' + memoText(d.to) + "</div>"
    );
  }

  /* หนังสือแจ้งมติ / บันทึกตอบข้อหารือ (view) ถึงสำนัก/กองที่ส่งคำร้อง — ใช้ร่วมกันหน้า 11, 13 และ 14
     เลขที่และวันที่ออกในหน้า 14; ไม่รวมลายเซ็นผู้อำนวยการกองกฎหมาย เพราะหน้า 13 วางเอง */
  function renderNoticeDoc(kase) {
    const c = kase;
    const consult = isConsultReply(c);
    const result = finalResolutionOf(c);
    const row = (label, value) =>
      '<div class="l2-doc-row"><span class="l2-doc-label">' + label +
      '</span><span class="l2-doc-value">' + (value || "") + "</span></div>";
    const para = (value) => '<div class="l2-doc-body">' + (value || "") + "</div>";
    const section = (label, value) =>
      '<div class="l2-doc-section"><span class="l2-doc-label" style="display: block; text-indent: 2.5em">' + label +
      '</span><div class="l2-doc-body">' + (value || "") + "</div></div>";
    const subject = consult
      ? "ตอบข้อหารือเกี่ยวกับคำขอเปิดเผยข้อมูลข่าวสาร"
      : "แจ้งมติการประชุมคณะอนุกรรมการพิจารณากลั่นกรองการเปิดเผยข้อมูลข่าวสารฯ" + (c.l2MeetingNo ? " ครั้งที่ " + c.l2MeetingNo : "");
    const owner = result.byBoard
      ? "คณะกรรมการ ป.ป.ท."
      : "คณะอนุกรรมการพิจารณากลั่นกรองการเปิดเผยข้อมูลข่าวสารของคณะกรรมการ ป.ป.ท.";

    return (
      memoHeader({
        division: c.l2DivisionName, phone: c.l2DivisionPhone, docNo: c.l2NoticeDocNo,
        docDate: formatThaiDate(c.l2NoticeDocDate), subject: subject, to: c.l2NoticeRecipient,
      }) +
      para("ตามที่ " + (c.requesterName || "ผู้ยื่นคำขอ") + " ได้ยื่นคำขอเปิดเผยข้อมูลข่าวสาร เรื่อง " + (c.title || "") + " นั้น") +
      noticeResultHtml(c) +
      (consult
        ? section("ความเห็น", c.l2NoticeBody)
        : section("มติที่ประชุม", owner + " มีมติ" + result.name + " ดังนี้<br />" + (c.l2NoticeBody || ""))) +
      (result.type === "PARTIAL" && c.l2NoticeAppointmentDate
        ? row("นัดหมายตรวจดู/คัดถ่ายเอกสาร", formatThaiDate(c.l2NoticeAppointmentDate))
        : "") +
      para("ทั้งนี้ ฝ่ายเลขานุการ คณะอนุกรรมการพิจารณากลั่นกรองฯ ขอส่งคืนต้นฉบับเอกสารมาพร้อมหนังสือฉบับนี้ เพื่อดำเนินการในส่วนที่เกี่ยวข้องต่อไป") +
      para("จึงเรียนมาเพื่อโปรดทราบและพิจารณาดำเนินการ")
    );
  }

  function labelOf(list, value) {
    const hit = list.find(function (x) { return x.value === value; });
    return hit ? hit.label : "-";
  }

  function colorOf(list, value) {
    const hit = list.find(function (x) { return x.value === value; });
    return (hit && hit.color) || "#64748b";
  }

  /* ------------------------------------------------------------ SIGN CHAIN
     บันทึกเสนอเลขาธิการฯ (Part 1-A) — โครงสร้างตามต้นฉบับจริง
     docs/10.2 mockup/Part 2 - new 1/มติการประชุมอนุกรรมการฯ ที่นำเสนอเลขาธิก.docx:
     หน้า 1 ลงท้ายด้วยลายเซ็นผู้เสนอเรื่อง ("อนุกรรมการและเลขานุการ คณะอนุกรรมการ
     พิจารณากลั่นกรองฯ" — ฝ่ายเลขานุการฯ ผู้จัดทำบันทึกเอง ไม่ใช่ ผอ.กองกฎหมาย)
     หน้า 2 มี 3 บล็อกความเห็น+ลายเซ็นเรียงกัน: ๕.ผอ.กองกฎหมาย → ๖.รองเลขาธิการ
     คณะกรรมการ ป.ป.ท. → ๗.เลขาธิการคณะกรรมการ ป.ป.ท. ครบทั้ง 3 ข้อทุกคำขอ
     SIGN_CHAIN นี้ใช้กับหน้า 10-2-08/09 ส่วนข้อ ๖/๗ เรนเดอร์ใน renderMemoDocument() */
  const SIGN_CHAIN = [
    {
      slot: "proposer",
      role: "sub_secretariat",
      title: "ผู้เสนอเรื่อง",
      position: "อนุกรรมการและเลขานุการ คณะอนุกรรมการพิจารณากลั่นกรองฯ",
      certId: "PACC-SUBSEC-2569-102",
    },
    {
      slot: "dirLegalOpinion",
      role: "dir_legal",
      title: "๕. ความเห็นผู้อำนวยการกองกฎหมาย",
      position: "ผู้อำนวยการกองกฎหมาย",
      certId: "PACC-DIRLEGAL-2569-102",
    },
  ];

  function signState(kase) {
    return (kase && kase.l2Signatures) || {};
  }

  function isSigned(kase, slot) {
    const sig = signState(kase)[slot];
    return !!(sig && sig.image);
  }

  /* แถบสถานะสายการลงนาม แสดงบนหัวเอกสารของทุกหน้าที่เกี่ยวกับการลงนาม */
  function renderSignChain(kase, activeSlot) {
    const sigs = signState(kase);
    const items = SIGN_CHAIN.map(function (link) {
      const done = isSigned(kase, link.slot);
      const active = !done && link.slot === activeSlot;
      const icon = done
        ? '<i class="fa-solid fa-circle-check"></i>'
        : active
          ? '<i class="fa-regular fa-clock"></i>'
          : '<i class="fa-regular fa-square"></i>';
      const state = done ? "ลงนามแล้ว" : active ? "รอลงนาม" : "ยังไม่ถึงคิว";
      const color = done ? "#16a34a" : active ? "#d97706" : "#94a3b8";
      const when =
        done && sigs[link.slot].signedAt
          ? '<div class="l2-sign-when">' + Activity10.formatDisplayDate(sigs[link.slot].signedAt) + "</div>"
          : "";
      return (
        '<div class="l2-sign-node" style="border-color:' + color + '">' +
        '<div class="l2-sign-ico" style="color:' + color + '">' + icon + "</div>" +
        '<div class="l2-sign-meta">' +
        '<div class="l2-sign-title">' + link.title + "</div>" +
        '<div class="l2-sign-pos">' + link.position + "</div>" +
        '<div class="l2-sign-state" style="color:' + color + '">' + state + "</div>" +
        when +
        "</div></div>"
      );
    });
    return '<div class="l2-sign-chain">' + items.join("") + "</div>";
  }

  /* ------------------------------------------------------------ MEMO DOCUMENT
     บันทึกเสนอเลขาธิการฯ (Part 1) เต็มรูปแบบ 2 หน้า ตามต้นฉบับจริง docs/10.2
     mockup/Part 2 - new 1/มติการประชุมอนุกรรมการฯ ที่นำเสนอเลขาธิก.docx — ใช้
     ร่วมกันทุกหน้าที่แสดงบันทึกผลมติ (10-2-08, 09, 31, 32) ข้อ ๖ (รองเลขาธิการ) และ
     ข้อ ๗ (เลขาธิการ) เป็นคนละขั้นที่ต้องผ่านทั้งคู่ จึงแสดงทั้งสองช่องเสมอ */
  function renderMemoDocument(kase) {
    const c = kase;
    const sigs = signState(c);
    const section = (label, value) =>
      '<div class="l2-doc-section"><span class="l2-doc-label">' + label +
      '</span><div class="l2-doc-body">' + (value || "-") + "</div></div>";
    const sigBlock = (slot, position) => {
      const s = sigs[slot];
      const img = s && s.image
        ? '<img class="l2-sig-img" src="' + s.image + '" alt="ลายมือชื่อ" />'
        : '<div class="l2-sig-placeholder">รอลงนาม</div>';
      const when = s && s.signedAt ? '<div class="l2-sign-when">' + Activity10.formatDisplayDate(s.signedAt) + "</div>" : "";
      return (
        '<div class="l2-sig-slot">' + img +
        '<div class="l2-sig-name">(ชื่อ-สกุล)</div>' +
        '<div class="l2-sig-role">' + position + "</div>" + when + "</div>"
      );
    };

    let html =
      memoHeader({
        division: c.l2DivisionName, phone: c.l2DivisionPhone, docNo: c.l2InternalDocNo,
        docDate: formatThaiDate(c.l2DocDate), subject: c.l2Subject, to: c.l2AddressedTo,
      }) +
      section("๑. เรื่องเดิม", c.l2Background) +
      section(
        "๒. ข้อเท็จจริง",
        "คณะอนุกรรมการพิจารณากลั่นกรองการเปิดเผยข้อมูลข่าวสารของคณะกรรมการ ป.ป.ท. ได้ดำเนินการประชุมครั้งที่ " +
          (c.l2MeetingNo || "...") +
          " เมื่อวัน" +
          (formatThaiDate(c.l2MeetingDate) || "...") +
          " ณ ห้องประชุม" +
          (c.l2MeetingVenue || "...") +
          " เรียบร้อยแล้ว จากการประชุมคณะอนุกรรมการพิจารณากลั่นกรองฯ ได้มีมติที่ประชุม ดังนี้<br/>" +
          (c.l2Facts || "-"),
      ) +
      section("๓. ข้อกฎหมาย ระเบียบ ประกาศ และคำสั่ง", c.l2LegalBasis) +
      section("๔. ข้อพิจารณา", c.l2Considerations) +
      '<div class="l2-doc-section"><div class="l2-doc-body">จึงเรียนมาเพื่อโปรดพิจารณา</div></div>' +
      '<div class="l2-doc-signblock">' +
      sigBlock("proposer", "อนุกรรมการและเลขานุการ คณะอนุกรรมการพิจารณากลั่นกรองฯ") +
      "</div>" +
      '<hr class="l2-doc-divider" />' +
      '<div class="l2-doc-subtitle">-2-</div>' +
      section("๕. ความเห็นผู้อำนวยการกองกฎหมาย", c.l2DirLegalOpinion) +
      '<div class="l2-doc-signblock">' +
      sigBlock("dirLegalOpinion", "ผู้อำนวยการกองกฎหมาย") +
      "</div>";

    html +=
      section("๖. ความเห็นรองเลขาธิการคณะกรรมการ ป.ป.ท.", c.l2DeputySgOpinion) +
      '<div class="l2-doc-signblock">' +
      sigBlock("deputySgOpinion", "รองเลขาธิการคณะกรรมการ ป.ป.ท.") +
      "</div>" +
      section("๗. ความเห็นเลขาธิการคณะกรรมการ ป.ป.ท.", c.l2SecgenOpinion) +
      '<div class="l2-doc-signblock">' +
      sigBlock("secgenOpinion", "เลขาธิการคณะกรรมการ ป.ป.ท.") +
      "</div>";
    return html;
  }

  /* ------------------------------------------------------- RESOLUTION SHEET
     แผ่นสรุปมติคณะอนุกรรมการพิจารณากลั่นกรองฯ ตามต้นฉบับจริง docs/10.2 mockup/
     Part 1 - new 2/ตัวอย่างมติคณะอนุกรรมการกลั่นกรอง ที่นำเ.docx (9 ฟิลด์ ไม่มี
     ส่วนหัวราชการ ไม่มีบล็อกลายเซ็น) — ใช้ร่วมกันทุกหน้าที่เคยก็อปโค้ดซ้ำ
     (10-2-07 ถึง 10-2-10) ๒.ข้อเท็จจริง (facts) เป็นคนละฟิลด์กับ "คณะอนุกรรมการฯ
     เห็นว่า" (committee_opinion) — เดิมโค้ดใช้ l2CommitteeOpinion ซ้ำทั้งสองช่อง
     ผิดจากต้นฉบับ จึงเพิ่มฟิลด์ l2ResolutionFacts แยกต่างหาก */
  function renderResolutionSheet(kase) {
    const c = kase;
    const row = (label, value) =>
      '<div class="l2-doc-row"><span class="l2-doc-label">' + label +
      '</span><span class="l2-doc-value">' + (value || "") + "</span></div>";
    const section = (label, value) =>
      '<div class="l2-doc-section"><span class="l2-doc-label">' + label +
      '</span><div class="l2-doc-body">' + (value || "-") + "</div></div>";

    return (
      '<div class="l2-doc-title">คณะอนุกรรมการพิจารณากลั่นกรองการเปิดเผยข้อมูลข่าวสาร</div>' +
      '<div class="l2-doc-subtitle">ของคณะกรรมการ ป.ป.ท.</div>' +
      '<hr class="l2-doc-divider" />' +
      section("๑. เรื่อง", c.title) +
      section("๒. ข้อเท็จจริง", c.l2ResolutionFacts) +
      section("๓. การร้องขอข้อมูลข่าวสาร", c.requestedInfo) +
      row("๔. ในคราวการประชุมครั้งที่", c.l2MeetingNo) +
      row("เมื่อวันที่", formatThaiDate(c.l2MeetingDate)) +
      section("คณะอนุกรรมการพิจารณากลั่นกรองฯ เห็นว่า", c.l2CommitteeOpinion) +
      section(
        "มติที่ประชุม",
        (c.l2ResolutionTypeName || "") + " — " + (c.l2ResolutionDetail || ""),
      ) +
      /* 10.2.7.1 เอกสารแนบที่เก็บไว้กับมติ (เฉพาะที่มี) */
      ((c.l2SubcommitteeFiles || []).length
        ? section("เอกสารแนบมติคณะอนุกรรมการฯ", c.l2SubcommitteeFiles.join(", "))
        : "") +
      ((c.l2SecgenFiles || []).length
        ? section("เอกสารแนบความเห็นเลขาธิการ ป.ป.ท.", c.l2SecgenFiles.join(", "))
        : "") +
      row(
        "๕. ผู้รับผิดชอบข้อมูลข่าวสาร",
        c.l2DataOwner || "กองกฎหมาย สำนักงาน ป.ป.ท.",
      )
    );
  }

  /* ------------------------------------------------------------ THAI DATES */
  const TH_MONTHS = [
    "มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
    "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม",
  ];

  function formatThaiDate(d) {
    const dt = d instanceof Date ? d : new Date(d);
    if (isNaN(dt.getTime())) return "-";
    return dt.getDate() + " " + TH_MONTHS[dt.getMonth()] + " " + (dt.getFullYear() + 543);
  }

  function formatThaiDateTime(d) {
    const dt = d instanceof Date ? d : new Date(d);
    if (isNaN(dt.getTime())) return "-";
    const hh = String(dt.getHours()).padStart(2, "0");
    const mm = String(dt.getMinutes()).padStart(2, "0");
    return formatThaiDate(dt) + " เวลา " + hh + ":" + mm + " น.";
  }

  /* --------------------------------------------------------------- STORE */
  const Activity102 = {
    STEPS: STEPS,
    ROUTES: ROUTES,
    RESOLUTION_TYPES: RESOLUTION_TYPES,
    CASE_STATES: CASE_STATES,
    BOARD_APPEAL_RESOLUTION_TYPES: BOARD_APPEAL_RESOLUTION_TYPES,
    APPEAL_RULING_TYPES: APPEAL_RULING_TYPES,
    APPEAL_NOT_ACCEPT_REASONS: APPEAL_NOT_ACCEPT_REASONS,
    appealRulingText: appealRulingText,
    finalResolutionOf: finalResolutionOf,
    isConsultReply: isConsultReply,
    waitCodeOf: waitCodeOf,
    isAppealCase: isAppealCase,
    SIGN_CHAIN: SIGN_CHAIN,
    stepByCode: stepByCode,
    stepByPage: stepByPage,
    labelOf: labelOf,
    colorOf: colorOf,
    isSigned: isSigned,
    signState: signState,
    renderSignChain: renderSignChain,

    /* คำร้อง/อุทธรณ์ของกิจกรรม 10.2 (หมวดหมู่ขึ้นต้นด้วย "10.2")
       01-work-inbox.html remaps store rows into its own shape, where the
       category lands on `type` (and the untouched record on `raw`), so accept
       any of the three rather than only the store's own field name. */
    isDisclosureCase: function (kase) {
      if (!kase) return false;
      const cat =
        kase.category || kase.type || (kase.raw && kase.raw.category) || "";
      return String(cat).indexOf("10.2") === 0;
    },

    /* ================= TOR 10.2 (P5) — ต้นทาง/กำหนดเวลา/อุทธรณ์/สิทธิ์เข้าถึง =================
       ฟิลด์ทั้งหมดในเคสแมปกับคอลัมน์ที่มีอยู่แล้ว (ไม่เพิ่มตาราง) ดู docs/tor10-p1-db-flow-changes.md §4 */

    /* ครบกำหนดดำเนินการ = วันที่รับ + 15 วัน (คำขอ) / + 30 วัน (อุทธรณ์ 10.2.2)
       รับ ISO ค.ศ. หรือ พ.ศ. คืน ISO ค.ศ. (ว่างถ้ารูปแบบไม่ถูกต้อง)
       DB: tldr_due_date / tldap_due_date */
    computeDueDate: function (receivedISO, category) {
      const m = String(receivedISO || "").match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
      if (!m) return "";
      let year = parseInt(m[1], 10);
      if (year > 2500) year -= 543;
      const days = category === "10.2.2" ? 30 : 15;
      const d = new Date(Date.UTC(year, parseInt(m[2], 10) - 1, parseInt(m[3], 10) + days));
      if (isNaN(d.getTime())) return "";
      return d.toISOString().split("T")[0];
    },

    /* โซนต้นทาง: ส่วนกลาง หรือ เขต 1–9 */
    SOURCE_ZONES: [{ value: "CENTRAL", label: "ส่วนกลาง" }].concat(
      [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) {
        return { value: "R" + n, label: "สำนักงาน ป.ป.ท. เขต " + n };
      }),
    ),

    /* หน่วยงานที่เสนอ (10.2.1.2(2)) — เขต: ชื่อเขต (tcz_id) · ส่วนกลาง: ชื่อหน่วย (tldr_channel_other) */
    sourceUnitName: function (src) {
      const s = src || {};
      const zone = String(s.zone || "");
      const rm = zone.match(/^R(\d)$/);
      if (rm) return "สำนักงาน ป.ป.ท. เขต " + rm[1];
      if (zone !== "CENTRAL") return "";
      return s.unit === "OTHER" ? String(s.unitOther || "").trim() : String(s.unit || "").trim();
    },
    sourceUnitLabel: function (src) {
      const s = src || {};
      const name = Activity102.sourceUnitName(s);
      if (String(s.zone || "") === "CENTRAL") return name ? "ส่วนกลาง: " + name : "ส่วนกลาง";
      return name;
    },

    /* ฟิลด์ต้นทาง/วันที่รับ/ครบกำหนดที่ intake 10.2 เขียนลงเคส
       วันที่รับใช้ค่าที่กรอก (ไม่ใช่วันนี้) เพื่อให้ SLA นับจากวันที่รับจริง */
    buildIntakeSourcePatch: function (f) {
      const src = f || {};
      const received = String(src.receivedDate || "").trim();
      const due = String(src.dueDate || "").trim() || Activity102.computeDueDate(received, src.category);
      return {
        sourceZone: src.zone || "",
        sourceUnit: Activity102.sourceUnitName(src),
        source: Activity102.sourceUnitLabel(src),
        requestReceivedDate: received,
        dateReceived: received,
        dueDate: due,
      };
    },

    /* คำขอที่ส่งผลถึงสำนัก/กองผู้รับผิดชอบสำนวนแล้ว (10-2-38)
       สำนวนตัวอย่างเดิมที่ปิดก่อนมีขั้นนี้ (L2_CASE_CLOSED* ที่ยังไม่มี l2UnitNotice) ยังบันทึกการส่งได้ */
    isUnitNoticeCase: function (kase) {
      const code = String((kase && kase.statusCode) || "");
      return !!kase && Activity102.isDisclosureCase(kase) && !isAppealCase(kase) &&
        (code === "L2_PENDING_UNIT_NOTIFY" || code.indexOf("L2_CASE_CLOSED") === 0);
    },
    canUnitNotify: function (kase) {
      return Activity102.isUnitNoticeCase(kase) && !kase.l2UnitNotice;
    },
    /* สำนัก/กองที่ส่งคำร้อง ซึ่งเป็นผู้แจ้งผู้ยื่นคำขอ */
    noticeUnitOf: function (kase) {
      const c = kase || {};
      return c.l2NoticeAssignedDept || c.l2DenyAssignedDept || c.l2CloseAssignedDept || c.sourceUnit || "";
    },

    /* ยื่นอุทธรณ์ (10.2.1.1(2)) — คำขอที่จบด้วย DENY/PARTIAL และปิดสำนวนแล้ว */
    canFileAppeal: function (kase) {
      if (!kase || !Activity102.isDisclosureCase(kase)) return false;
      if (String(kase.category || "") === "10.2.2") return false;
      const result = finalResolutionOf(kase).type;
      if (result !== "DENY" && result !== "PARTIAL") return false;
      if (isAppealCase(kase) || kase.l2AppealFiledAt) return false;
      return String(kase.statusCode || "").indexOf("L2_CASE_CLOSED") === 0;
    },
    buildAppealIntakePatch: function (kase, f, by, when) {
      if (!Activity102.canFileAppeal(kase)) return null;
      const src = f || {};
      const clean = function (v) { return String(v == null ? "" : v).trim(); };
      /* ยื่นที่ใด: หน่วยงานในสังกัดรับแล้วส่งต่อส่วนกลาง · ส่วนกลางเข้าธุรการกองบริหารคดี */
      const place = by === "district_admin"
        ? { status: "หน่วยงานในสังกัดรับอุทธรณ์", statusCode: "L2_PENDING_APPEAL_INTAKE_DISTRICT", assignedRole: "district_admin", officer: "นายกิตติพงษ์ ดูแลเขต" }
        : { status: "ธุรการกองบริหารคดีออกเลขรับและรับอุทธรณ์", statusCode: "L2_PENDING_APPEAL_INTAKE", assignedRole: "case_bureau_admin", officer: "นางนิชาดา ธุรการกิจ" };
      return {
        status: place.status,
        statusCode: place.statusCode,
        statusBadge: "bg-primary text-white",
        assignedRole: place.assignedRole,
        officer: place.officer,
        l2AppellantName: clean(src.appellantName) || clean(kase.requesterName),
        l2AppellantAgency: clean(src.appellantAgency),
        l2AppealFiledFromStatus: kase.statusCode,
        l2AppealFiledBy: by || "",
        l2AppealFiledAt: when || new Date().toISOString(),
      };
    },
    fileAppeal: function (caseId, f, by) {
      const kase = Activity10.getCaseById(caseId);
      if (!kase || kase.id !== caseId) return null;
      const patch = Activity102.buildAppealIntakePatch(kase, f, by);
      return patch ? Activity10.updateCase(caseId, patch) : null;
    },

    /* ประเภทมติ + ข้อความ (10.2.5) — ใช้ชนิดเดียวกับคณะอนุกรรมการ (RESOLUTION_TYPES)
       DB: *_resolution_type_id (RESOLUTION_TYPE) + รายละเอียดเป็นข้อความ */
    buildDecisionPatch: function (d) {
      const src = d || {};
      const type = RESOLUTION_TYPES.find(function (r) { return r.value === src.type; });
      if (!type) return null;
      return { type: type.value, typeName: type.label, text: String(src.text || "").trim() };
    },

    /* ---- 10.2.7.3 สิทธิ์การมองเห็นตามกติกา (ไม่มีตารางรายเรื่อง) ----
       all    : เห็นทุกเรื่องและเอกสารลับ
       byStep : เห็นเรื่องที่มอบหมายถึงตน หรือที่เดินถึงขั้นของตนแล้ว
       byUnit : เห็นเฉพาะเรื่องที่หน่วยตนเป็นผู้เสนอ (sourceUnit) หรือมอบหมายถึงตน
       บทบาทที่ไม่อยู่ในรายการ = คงพฤติกรรมเดิม (เห็นได้) เพื่อไม่ให้ demo เดิมเสีย
       ⚠️ ต้องให้ ป.ป.ท. ยืนยันกติกา */
    VISIBILITY_RULES: {
      /* ผอ.กอง / ผอ.กลุ่ม ทุกสายงานเห็นทุกเรื่อง (Menu-Role Matrix v1.0) */
      all: [
        "admin_legal",
        "dir_legal",
        "group_director",
        "case_group_director",
        "case_bureau_director",
      ],
      byStep: ["sub_secretariat", "subcommittee_screen", "secgen", "deputy_sg"],
      byUnit: ["district_admin"],
      confidentialRoles: ["admin_legal", "dir_legal", "group_director"],
      aliases: {
        "Kanda.R": "admin_legal",
        "Napas.S": "dir_legal",
        "Arnon.C": "group_director",
        "Surapong.W": "deputy_sg",
        "Pimchanok.T": "sub_secretariat",
        "Kitti.P": "subcommittee_screen",
        "Apichat.S": "secgen",
      },
    },
    normalizeRole102: function (roleId) {
      return Activity102.VISIBILITY_RULES.aliases[roleId] || roleId;
    },
    /* ลำดับขั้น (seq) ของสำนวน — ใช้ l2StepSeq ถ้ามี ไม่มี (เช่น seed ตัวอย่าง) ให้หาจาก
       statusCode: seq สูงสุดระหว่าง (ก) ขั้นที่ผลิตสถานะนี้ใน STEPS (ข) ขั้นที่หน้าถัดไป
       ตาม ROUTES รับช่วง (ขั้นที่ "ค้างอยู่") ไม่พบทั้งสองทาง = null */
    stepSeqOfCase: function (kase) {
      if (!kase) return null;
      if (typeof kase.l2StepSeq === "number") return kase.l2StepSeq;
      const seqs = STEPS.filter(function (s) { return s.statusCode === kase.statusCode; })
        .map(function (s) { return s.seq; });
      const pending = ROUTES[kase.statusCode] ? stepByPage(ROUTES[kase.statusCode]) : null;
      if (pending) seqs.push(pending.seq);
      return seqs.length ? Math.max.apply(null, seqs) : null;
    },
    canView102: function (kase, roleId, unit) {
      if (!kase || !Activity102.isDisclosureCase(kase)) return true;
      const rules = Activity102.VISIBILITY_RULES;
      const role = Activity102.normalizeRole102(roleId);
      if (rules.all.indexOf(role) > -1) return true;
      const assigned = kase.assignedRole === role || kase.assignedRole === roleId;
      if (rules.byStep.indexOf(role) > -1) {
        if (assigned) return true;
        const seqs = STEPS.filter(function (s) { return s.role === role; }).map(function (s) { return s.seq; });
        const first = seqs.length ? Math.min.apply(null, seqs) : Infinity;
        const seq = Activity102.stepSeqOfCase(kase);
        return seq !== null && seq >= first;
      }
      if (rules.byUnit.indexOf(role) > -1) {
        if (!kase.sourceUnit || assigned) return true;
        return global.Activity10.unitsEqual(kase.sourceUnit, unit);
      }
      return true;
    },
    /* ตัดสินสิทธิ์เปิดหน้า 10.2 ด้วย URL ตรง (10.2.7.3) — คืน {allowed, logEntry}
       ถ้าปฏิเสธจะมี logEntry (action = DENIED_OPEN) ให้บันทึกลง l2AccessLog */
    pageAccessDecision: function (kase, roleId, unit, ctx) {
      if (Activity102.canView102(kase, roleId, unit)) return { allowed: true, logEntry: null };
      const c = ctx || {};
      return {
        allowed: false,
        logEntry: {
          action: "DENIED_OPEN",
          roleId: roleId,
          unit: unit || "",
          who: c.who || "",
          page: c.page || "",
        },
      };
    },

    /* 10.2 ส่งหนังสือให้หน่วยงานภายใน → เพิ่มลง internalNotices[] ของสำนวน
       (ให้ปรากฏใน buildAlerts ชนิด notice และมุมมอง "หนังสือแจ้งจากหน่วยงานอื่น")
       DB: tbl_law_criminal_dispatch_recipient (type 9) — ไม่เพิ่มคอลัมน์ใหม่
       คืน patch {internalNotices} หรือ null เมื่อขั้นนั้นไม่ได้ส่งหน่วยภายใน/ไม่มีหน่วยปลายทาง */
    DISPATCH_NOTICE_STEPS: {
      "L2-NOTICE-DISPATCH": {
        unit: "l2NoticeAssignedDept", date: "l2NoticeDocDate", detail: "l2NoticeDispatchNotes",
        docNo: "l2NoticeDocNo", subject: "แจ้งผลการพิจารณาคำขอเปิดเผยข้อมูลข่าวสาร",
      },
    },
    buildDispatchNoticePatch: function (kase, stepCode, patch, by, when) {
      const map = Activity102.DISPATCH_NOTICE_STEPS[stepCode];
      if (!map || !kase) return null;
      const src = patch || {};
      const unit = String(src[map.unit] || "").trim();
      if (!unit) return null;
      const title = String(kase.title || "").trim();
      return global.Activity10.buildInternalNoticePatch(
        kase,
        {
          units: [unit],
          docNo: src[map.docNo] || kase[map.docNo] || kase.l2InternalDocNo || "",
          date: src[map.date] || "",
          subject: map.subject + (title ? " — " + title : ""),
          detail: src[map.detail] || "",
        },
        by,
        when,
      );
    },
    canOpenFile102: function (kase, fileName, roleId, unit) {
      if (!Activity102.canView102(kase, roleId, unit)) return false;
      const conf = (kase && kase.l2ConfidentialFiles) || [];
      if (conf.indexOf(fileName) < 0) return true;
      return Activity102.VISIBILITY_RULES.confidentialRoles.indexOf(Activity102.normalizeRole102(roleId)) > -1;
    },
    /* บันทึกการเปิดดู → tbl_law_disclosure_access_log */
    buildAccessLogPatch: function (kase, entry, when) {
      const prev = (kase && kase.l2AccessLog) || [];
      const e = Object.assign({}, entry || {}, { at: when || new Date().toISOString() });
      return { l2AccessLog: prev.concat([e]) };
    },
    logAccess: function (caseId, entry) {
      const kase = Activity10.getCaseById(caseId);
      if (!kase || kase.id !== caseId) return null;
      return Activity10.updateCase(caseId, Activity102.buildAccessLogPatch(kase, entry));
    },

    /* Activity10.getCaseById() falls back to cases[0] when the id is unknown,
       which would silently open a 10.1 case here. Filter to 10.2 first. */
    getCase: function (caseId, fallbackStatusCode) {
      const all = (Activity10.getCases && Activity10.getCases()) || [];
      const pool = all.filter(Activity102.isDisclosureCase);
      const exact = caseId && pool.find(function (c) { return c.id === caseId; });
      const found =
        exact ||
        pool.find(function (c) { return c.statusCode === fallbackStatusCode; }) ||
        pool[0] ||
        null;
      lastLoadedCase = found; /* ให้ autoInitPage ใช้เคสเดียวกับที่หน้ากำลังเปิด */
      return found;
    },

    /* เดินงานไปขั้นถัดไปตามตาราง STEPS — ใช้ร่วมกันทุกหน้า */
    advance: function (caseId, stepCode, patch) {
      const step = stepByCode(stepCode);
      if (!step) return null;
      if (global.ECMISDocFile) global.ECMISDocFile.commitAll(caseId, stepCode); /* แฟ้ม/ชื่อเอกสารของเลขที่ออกในหน้านี้ */
      const next = Object.assign(
        {
          status: step.status,
          statusCode: step.statusCode,
          statusBadge: "bg-primary text-white",
          l2Step: step.code,
          l2StepSeq: step.seq,
        },
        patch || {},
      );
      /* 10.2 ส่งหนังสือให้หน่วยงานภายใน → ลง internalNotices[] ด้วย (ไม่ต้องแก้ทุกหน้า) */
      const kase = Activity10.findCaseById(caseId);
      const notice = Activity102.buildDispatchNoticePatch(kase, stepCode, next, currentRoleName());
      return Activity10.updateCase(caseId, notice ? Object.assign(next, notice) : next);
    },

    /* บันทึกลายเซ็นลงช่องของบทบาทที่กำลังลงนามอยู่ */
    sign: function (caseId, slot, imageDataUrl, extra) {
      const kase = Activity10.getCaseById(caseId);
      if (!kase) return null;
      const sigs = Object.assign({}, kase.l2Signatures || {});
      sigs[slot] = Object.assign(
        { image: imageDataUrl, signedAt: formatThaiDateTime(new Date()) },
        extra || {},
      );
      return Activity10.updateCase(caseId, { l2Signatures: sigs });
    },

    /* ล้างลายเซ็นของ slot ที่ระบุ — ใช้ตอน "ส่งกลับ" คำร้องไปขั้นก่อนหน้า เพื่อ
       บังคับให้ขั้นนั้นพิจารณาและลงนามใหม่ ไม่ให้ลายเซ็นเดิมค้างอยู่กับเอกสารที่
       ถูกส่งกลับมาแก้ไขแล้ว */
    unsign: function (caseId, slot) {
      const kase = Activity10.getCaseById(caseId);
      if (!kase) return null;
      const sigs = Object.assign({}, kase.l2Signatures || {});
      delete sigs[slot];
      return Activity10.updateCase(caseId, { l2Signatures: sigs });
    },

    /* ออกเลขหนังสือส่งภายใน (LAW0046) — ไม่มีหน้าแยก ผูกกับปุ่มส่งของหน้า 07 */
    issueInternalDocNo: function (caseId) {
      const kase = Activity10.getCaseById(caseId);
      if (kase && kase.l2InternalDocNo) return kase.l2InternalDocNo;
      const seq = String(4400 + Math.floor(Math.random() * 500)).padStart(4, "0");
      const docNo = "ปป 0002/" + seq;
      Activity10.updateCase(caseId, {
        l2InternalDocNo: docNo,
        l2InternalDocDate: formatThaiDate(new Date()),
      });
      return docNo;
    },

    /* ออกเลขหนังสือส่งภายในของเอกสารฉบับอื่น (LAW0051/055/061/068) — เอกสาร
       Part 2 แต่ละฉบับ (หนังสือแจ้งมติเปิดเผย/บางส่วน, บันทึกมติไม่อนุญาต,
       หนังสือแจ้งมติไม่อนุญาต) เป็นคนละฉบับกับบันทึกเสนอเลขาธิการของ Part 1
       จึงต้องมีเลขที่หนังสือของตัวเอง เก็บคนละฟิลด์ (docField) ทำหน้าที่เดียว
       กับ issueInternalDocNo แต่รับชื่อฟิลด์เป็นพารามิเตอร์แทนที่จะฮาร์ดโค้ด */
    issueDocNo: function (caseId, docField, dateField) {
      const kase = Activity10.getCaseById(caseId);
      if (kase && kase[docField]) return kase[docField];
      const seq = String(4400 + Math.floor(Math.random() * 500)).padStart(4, "0");
      const docNo = "ปป 0002/" + seq;
      const patch = {};
      patch[docField] = docNo;
      patch[dateField] = formatThaiDate(new Date());
      Activity10.updateCase(caseId, patch);
      return docNo;
    },
  };

  /* ---------------------------------------------------------- USER PROFILE */
  /* เคสล่าสุดที่หน้านี้โหลดผ่าน Activity102.getCase (ใช้โดย autoInitPage) */
  let lastLoadedCase = null;

  function currentRoleName() {
    const r = currentRole();
    return r ? r.name : "";
  }

  function currentRoleId() {
    return sessionStorage.getItem("ecmis_role") || "admin_legal";
  }

  function currentRole() {
    const roles = (global.ECMIS && global.ECMIS.ROLES) || [];
    const id = currentRoleId();
    return roles.find(function (r) { return r.id === id || r.login === id; }) || null;
  }

  /* "นายนภัส สอนดี (ผู้อำนวยการกองกฎหมาย)" — ใช้ในกล่องยืนยันและใต้ลายเซ็น */
  function signerLabel(roleId) {
    const roles = (global.ECMIS && global.ECMIS.ROLES) || [];
    const r = roles.find(function (x) { return x.id === roleId; });
    return r ? r.name + " (" + r.title + ")" : "-";
  }

  /* ------------------------------------------------------- SIGNATURE MODAL
     โครงเดียวกับหน้า 06/07/08/14/15/22 ของกิจกรรม 10.1 แต่เก็บสำเนาเดียว */
  let sigPadCtx = null;
  let sigPadDrawing = false;
  let sigPadHasDrawing = false;
  let sigMode = "hand";

  function getSigPadPos(canvas, evt) {
    const rect = canvas.getBoundingClientRect();
    const clientX = evt.touches ? evt.touches[0].clientX : evt.clientX;
    const clientY = evt.touches ? evt.touches[0].clientY : evt.clientY;
    return {
      x: (clientX - rect.left) * (canvas.width / rect.width),
      y: (clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  function selectSignatureMode(mode) {
    sigMode = mode;
    const cardHand = document.getElementById("swal-card-hand");
    const cardCert = document.getElementById("swal-card-cert");
    const badge = document.getElementById("swal-sig-mode-badge");
    const boxCanvas = document.getElementById("swal-box-canvas");
    const boxCert = document.getElementById("swal-box-cert");
    if (cardHand) cardHand.classList.toggle("is-active", mode === "hand");
    if (cardCert) cardCert.classList.toggle("is-active", mode === "cert");
    if (badge) {
      badge.innerHTML =
        mode === "hand"
          ? '<i class="fa-solid fa-check me-1"></i> ลงลายมือชื่อ'
          : '<i class="fa-solid fa-check me-1"></i> ลายมือชื่อดิจิทัล';
    }
    if (boxCanvas) boxCanvas.classList.toggle("is-visible", mode === "hand");
    if (boxCert) boxCert.classList.toggle("is-visible", mode === "cert");
  }

  function clearSignaturePad() {
    const canvas = document.getElementById("swal-sig-canvas");
    if (!canvas || !sigPadCtx) return;
    sigPadCtx.clearRect(0, 0, canvas.width, canvas.height);
    sigPadHasDrawing = false;
  }

  function bindSignaturePad() {
    const canvas = document.getElementById("swal-sig-canvas");
    if (!canvas) return;
    sigPadCtx = canvas.getContext("2d");
    sigPadCtx.lineWidth = 2.4;
    sigPadCtx.lineCap = "round";
    sigPadCtx.strokeStyle = "#0F172A";
    sigPadHasDrawing = false;
    sigPadDrawing = false;
    sigMode = "hand";

    const startDraw = function (evt) {
      evt.preventDefault();
      sigPadDrawing = true;
      const pos = getSigPadPos(canvas, evt);
      sigPadCtx.beginPath();
      sigPadCtx.moveTo(pos.x, pos.y);
    };
    const moveDraw = function (evt) {
      if (!sigPadDrawing) return;
      evt.preventDefault();
      const pos = getSigPadPos(canvas, evt);
      sigPadCtx.lineTo(pos.x, pos.y);
      sigPadCtx.stroke();
      sigPadHasDrawing = true;
    };
    const endDraw = function () { sigPadDrawing = false; };

    canvas.addEventListener("mousedown", startDraw);
    canvas.addEventListener("mousemove", moveDraw);
    window.addEventListener("mouseup", endDraw);
    canvas.addEventListener("touchstart", startDraw, { passive: false });
    canvas.addEventListener("touchmove", moveDraw, { passive: false });
    canvas.addEventListener("touchend", endDraw);

    const clearBtn = document.getElementById("swal-sig-clear");
    if (clearBtn) clearBtn.addEventListener("click", clearSignaturePad);
    const cardHand = document.getElementById("swal-card-hand");
    const cardCert = document.getElementById("swal-card-cert");
    if (cardHand) cardHand.addEventListener("click", function () { selectSignatureMode("hand"); });
    if (cardCert) cardCert.addEventListener("click", function () { selectSignatureMode("cert"); });
  }

  function generateCertificateStampImage(signerFull, certId) {
    const canvas = document.createElement("canvas");
    canvas.width = 440;
    canvas.height = 180;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ECFDF5";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "#A7F3D0";
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, canvas.width - 2, canvas.height - 2);
    ctx.fillStyle = "#065F46";
    ctx.font = "bold 16px sans-serif";
    ctx.fillText("ลงนามด้วยใบรับรองอิเล็กทรอนิกส์", 20, 40);
    ctx.font = "13px sans-serif";
    ctx.fillText("Certificate: " + certId, 20, 68);
    const parenIdx = signerFull.indexOf("(");
    const namePart = parenIdx > -1 ? signerFull.slice(0, parenIdx).trim() : signerFull;
    const rolePart = parenIdx > -1 ? signerFull.slice(parenIdx).trim() : "";
    ctx.font = "bold 14px sans-serif";
    ctx.fillText(namePart, 20, 100);
    ctx.font = "12px sans-serif";
    ctx.fillText(rolePart, 20, 122);
    ctx.font = "11px sans-serif";
    ctx.fillStyle = "#16A34A";
    ctx.fillText(new Date().toLocaleString("th-TH"), 20, 150);
    return canvas.toDataURL("image/png");
  }

  function openSignatureModal(opts, onConfirm) {
    const cfg = opts || {};
    const title = cfg.title || "ยืนยันการลงนามอิเล็กทรอนิกส์";
    const signerFull = cfg.signer || signerLabel(currentRoleId());
    const certId = cfg.certId || "PACC-2569-102";

    Swal.fire({
      width: "720px",
      html:
        '<div class="text-start emd-body">' +
        '<div class="d-flex align-items-center gap-2 mb-3 pb-2 border-bottom">' +
        '<i class="fa-solid fa-pen-nib text-primary fa-lg"></i>' +
        '<h5 class="m-0 fw-bold emd-sig-title">' + title + "</h5>" +
        "</div>" +
        '<div class="p-3 mb-3 rounded-3 d-flex align-items-center gap-2 emd-sig-signer">' +
        '<i class="fa-solid fa-user me-1"></i>' +
        "<span>ผู้ลงนามคือ <strong>" + signerFull + "</strong></span>" +
        "</div>" +
        '<div class="d-flex align-items-center justify-content-between mb-2">' +
        "<div>" +
        '<div class="fw-bold emd-sig-label">เลือกวิธีลงนาม <span class="text-danger">*</span></div>' +
        '<div class="text-muted emd-fs-sm">เลือกได้เพียง 1 วิธีต่อการลงนามหนึ่งครั้ง</div>' +
        "</div>" +
        '<div id="swal-sig-mode-badge" class="badge rounded-pill bg-light text-primary border px-2 py-1 emd-fs-sm">' +
        '<i class="fa-solid fa-check me-1"></i> ลงลายมือชื่อ</div>' +
        "</div>" +
        '<div class="row g-3 mb-3">' +
        '<div class="col-6">' +
        '<div id="swal-card-hand" class="p-3 rounded-3 border d-flex gap-3 align-items-start h-100 emd-sig-card is-active">' +
        '<div class="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0 emd-sig-ico is-primary">' +
        '<i class="fa-solid fa-pen fa-lg"></i></div>' +
        '<div><div class="fw-bold text-dark emd-sig-card-title">1. ลงลายมือชื่อ</div>' +
        '<div class="text-muted emd-sig-card-desc">ใช้เมาส์หรือแผ่นสัมผัสเขียนลายมือชื่อ</div></div>' +
        "</div></div>" +
        '<div class="col-6">' +
        '<div id="swal-card-cert" class="p-3 rounded-3 border d-flex gap-3 align-items-start h-100 emd-sig-card">' +
        '<div class="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0 emd-sig-ico">' +
        '<i class="fa-solid fa-shield-halved fa-lg"></i></div>' +
        '<div><div class="fw-bold text-dark emd-sig-card-title">2. ลายมือชื่อดิจิทัล</div>' +
        '<div class="text-muted emd-sig-card-desc">ประทับลายมือชื่ออัตโนมัติด้วยใบรับรองอิเล็กทรอนิกส์ที่มีอยู่</div></div>' +
        "</div></div>" +
        "</div>" +
        '<div id="swal-box-canvas" class="border rounded-3 p-3 mb-3 bg-white emd-sig-panel is-visible">' +
        '<div class="d-flex align-items-center justify-content-between mb-2">' +
        "<div>" +
        '<div class="fw-bold emd-sig-label">ลงลายมือชื่อในกรอบด้านล่าง</div>' +
        '<div class="text-muted emd-fs-sm">กดเมาส์ค้างและลากเพื่อเขียน หรือใช้นิ้วบนอุปกรณ์ระบบสัมผัส</div>' +
        "</div>" +
        '<button type="button" class="btn btn-sm btn-outline-secondary border px-2 py-1 rounded-2 emd-fs-sm" id="swal-sig-clear">' +
        '<i class="fa-solid fa-eraser me-1"></i> ล้างลายมือชื่อ</button>' +
        "</div>" +
        '<div class="sig-canvas-wrapper emd-sig-pad">' +
        '<canvas id="swal-sig-canvas" width="640" height="170" class="emd-sig-canvas"></canvas>' +
        "</div></div>" +
        '<div id="swal-box-cert" class="p-3 rounded-3 emd-sig-panel emd-sig-cert">' +
        '<div class="d-flex align-items-center gap-2 mb-1">' +
        '<i class="fa-solid fa-circle-check text-success fa-lg"></i>' +
        "<strong>Certificate: " + certId + "</strong></div>" +
        "<div>ผู้ถือใบรับรอง: <strong>" + signerFull + "</strong></div>" +
        '<div class="mt-1 text-success emd-fs-sm">ระบบจะประทับลายมือชื่ออิเล็กทรอนิกส์ลงในเอกสารโดยอัตโนมัติ</div>' +
        "</div></div>",
      showCancelButton: true,
      confirmButtonText: '<i class="fa-solid fa-pen me-1"></i> ลงนาม',
      cancelButtonText: "ยกเลิก",
      confirmButtonColor: "#16A34A",
      cancelButtonColor: "#7C8CA3",
      allowOutsideClick: false,
      didOpen: bindSignaturePad,
      preConfirm: function () {
        if (sigMode === "hand") {
          if (!sigPadHasDrawing) {
            Swal.showValidationMessage("กรุณาลงลายมือชื่อในกรอบก่อนยืนยันการลงนาม");
            return false;
          }
          return document.getElementById("swal-sig-canvas").toDataURL("image/png");
        }
        return generateCertificateStampImage(signerFull, certId);
      },
    }).then(function (result) {
      if (result.isConfirmed && typeof onConfirm === "function") {
        onConfirm(result.value, sigMode);
      }
    });
  }

  /* --------------------------------------------------------- SPEECH TO TEXT
     ปุ่มไมค์ท้าย label ของทุก textarea — สำเนาเดียวใช้ร่วมกันทุกหน้า 10.2 */
  let activeRecognition = null;
  let isRecording = false;

  function stopRecordingUI(btnEl) {
    if (btnEl) {
      btnEl.classList.remove("recording");
      btnEl.title = "บันทึกข้อความด้วยเสียง";
    }
    isRecording = false;
  }

  /* --------------------------------------------------------- RICH TEXT (Tiptap)
     ตัวช่วยแปลง <div> ให้เป็น Tiptap editor แบบขั้นต่ำ (ตัวหนา/ตัวเอียง/บูลเลต/เลข)
     ใช้เฉพาะฟิลด์ที่ป้อนเข้าตัวอย่างเอกสารสดของ 10-2-06 และ 10-2-07 โปรเจกต์นี้ไม่มี
     bundler จึงโหลด Tiptap เป็น ES module จาก CDN ผ่าน dynamic import() (ใช้ได้ใน
     classic script เช่นกัน ไม่ต้องเปลี่ยนหน้าเป็น type="module") แล้ว cache ไว้ครั้งเดียว */
  let editorModulesPromise = null;
  function loadEditorModules() {
    if (!editorModulesPromise) {
      editorModulesPromise = Promise.all([
        import("https://esm.sh/@tiptap/core@2.9.1"),
        import("https://esm.sh/@tiptap/starter-kit@2.9.1"),
        import("https://esm.sh/@tiptap/extension-placeholder@2.9.1"),
      ]);
    }
    return editorModulesPromise;
  }

  const richEditors = new Map();

  /* opts: { placeholder, initialHTML, toolbarId, onUpdate(editor) } */
  function mountEditor(containerId, opts) {
    const cfg = opts || {};
    const el = document.getElementById(containerId);
    if (!el) return Promise.resolve(null);
    el.classList.add("l2-tiptap");

    return loadEditorModules().then(function (mods) {
      const Core = mods[0];
      const StarterKit = mods[1].default || mods[1].StarterKit;
      const Placeholder = mods[2].default || mods[2].Placeholder;

      const editor = new Core.Editor({
        element: el,
        extensions: [
          StarterKit.configure({
            heading: false,
            codeBlock: false,
            blockquote: false,
            horizontalRule: false,
          }),
          Placeholder.configure({ placeholder: cfg.placeholder || "" }),
        ],
        content: cfg.initialHTML || "",
        onUpdate: function () {
          if (cfg.onUpdate) cfg.onUpdate(editor);
        },
      });

      richEditors.set(containerId, editor);
      if (cfg.toolbarId) bindEditorToolbar(cfg.toolbarId, editor);
      return editor;
    });
  }

  function bindEditorToolbar(toolbarId, editor) {
    const bar = document.getElementById(toolbarId);
    if (!bar) return;
    const buttons = bar.querySelectorAll("[data-cmd]");
    const refresh = function () {
      buttons.forEach(function (btn) {
        btn.classList.toggle("is-active", editor.isActive(btn.getAttribute("data-cmd")));
      });
    };
    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        const cmd = btn.getAttribute("data-cmd");
        const chain = editor.chain().focus();
        if (cmd === "bold") chain.toggleBold().run();
        else if (cmd === "italic") chain.toggleItalic().run();
        else if (cmd === "bulletList") chain.toggleBulletList().run();
        else if (cmd === "orderedList") chain.toggleOrderedList().run();
        refresh();
      });
    });
    editor.on("selectionUpdate", refresh);
    editor.on("transaction", refresh);
    refresh();
  }

  function getEditorText(containerId) {
    const editor = richEditors.get(containerId);
    return editor ? editor.getText().trim() : "";
  }

  function getEditorHTML(containerId) {
    const editor = richEditors.get(containerId);
    return editor ? editor.getHTML() : "";
  }

  function toggleSpeechToText(targetId, btnEl) {
    const inputEl = document.getElementById(targetId);
    if (!inputEl) return;

    const SpeechRecognition = global.SpeechRecognition || global.webkitSpeechRecognition;

    if (isRecording) {
      if (activeRecognition) {
        try { activeRecognition.stop(); } catch (e) { /* already stopped */ }
      }
      stopRecordingUI(btnEl);
      return;
    }

    if (!SpeechRecognition) {
      Swal.fire({
        icon: "info",
        title: "บันทึกข้อความด้วยเสียง",
        text: "เบราว์เซอร์นี้ไม่รองรับการบันทึกข้อความด้วยเสียง กรุณาใช้งานผ่าน Google Chrome หรือ Microsoft Edge",
        confirmButtonColor: "#1e3a8a",
      });
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = "th-TH";
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.continuous = false;

      recognition.onstart = function () {
        isRecording = true;
        activeRecognition = recognition;
        if (btnEl) {
          btnEl.classList.add("recording");
          btnEl.title = "กำลังรับเสียง เลือกอีกครั้งเพื่อหยุด";
        }
        Swal.mixin({
          toast: true,
          position: "top-end",
          showConfirmButton: false,
          timer: 3000,
          timerProgressBar: true,
        }).fire({ icon: "info", title: "กำลังรับเสียงภาษาไทย กรุณาพูดข้อความ" });
      };

      recognition.onresult = function (event) {
        const transcript = event.results[0][0].transcript;
        if (!transcript) return;
        const editor = richEditors.get(targetId);
        if (editor) {
          /* ฟิลด์ที่เป็น Tiptap editor — แทรกคำที่พูดตรงตำแหน่งเคอร์เซอร์ */
          editor.chain().focus().insertContent(transcript + " ").run();
        } else {
          const currentVal = inputEl.value ? inputEl.value.trim() : "";
          inputEl.value = currentVal ? currentVal + " " + transcript : transcript;
          inputEl.dispatchEvent(new Event("input", { bubbles: true }));
        }
      };

      recognition.onerror = function (event) {
        console.error("Speech recognition error:", event.error);
        stopRecordingUI(btnEl);
      };

      recognition.onend = function () { stopRecordingUI(btnEl); };

      recognition.start();
    } catch (err) {
      console.error("Recognition start error:", err);
      stopRecordingUI(btnEl);
    }
  }

  /* ---------------------------------------------------------- PAGE HELPERS */
  function setText(id, text) {
    const el = document.getElementById(id);
    if (!el) return;
    /* ช่องเลขที่หนังสือที่เป็น input (ปุ่มออกเลข ecmis-doc-no.js) — ใส่ค่าแทนข้อความ */
    if (el.tagName === "INPUT") {
      el.value = text == null || text === "-" ? "" : text;
      return;
    }
    el.textContent = text == null || text === "" ? "-" : text;
  }

  /* เอกสารแนบประกอบคำร้อง — แนบไว้ตั้งแต่ 02-board-intake.html (attachmentFileNames)
     เก็บแค่ชื่อไฟล์ ไม่มีไบต์ไฟล์จริงให้ดาวน์โหลด (mockup ไม่มี backend เก็บไฟล์)
     ใช้ร่วมกันทุกหน้า 10-2-xx ผ่าน populateCommon() */
  function renderAttachments(containerId, fileNames) {
    const el = document.getElementById(containerId);
    if (!el) return;
    const files = fileNames || [];
    if (!files.length) {
      el.innerHTML = '<div class="read-box l2-optional">ไม่มีเอกสาร</div>';
      return;
    }
    el.innerHTML = files
      .map(function (name) {
        const safeName = String(name).replace(/'/g, "\\'");
        return (
          '<div class="l2-attachment-row">' +
          '<div class="l2-attachment-name"><i class="fa-solid fa-paperclip me-2"></i>' +
          name +
          "</div>" +
          '<button type="button" class="btn btn-secondary" style="height: 28px; padding: 0 10px; font-size: 0.8em" onclick="ECMIS102.mockOpenFile(\'' +
          safeName +
          "')\">" +
          '<i class="fa-solid fa-download me-1"></i>ดาวน์โหลด</button>' +
          "</div>"
        );
      })
      .join("");
  }

  /* การ์ด "ข้อมูลคำร้องเดิม" (มติชี้มูล/ร่างเสนอบอร์ด/บอร์ดตอบกลับ + มติกิจกรรมที่ 7
     ครั้งอื่น + เอกสารแนบทั้งหมดของสำนวนเดิม) — เดิมมีแค่ appeal-01 ผู้ใช้ขอให้ทุกหน้า
     ในสาย Flow อุทธรณ์เห็นประวัติสำนวนเดิมนี้เหมือนกันหมด จึงย้ายมาเป็นฟังก์ชันร่วม
     ใช้กับ populate() ของทุกหน้า appeal-0X */
  function renderOtherBoardResolutions(containerId, groupId, list) {
    const el = document.getElementById(containerId);
    const group = document.getElementById(groupId);
    if (!el || !group) return;
    if (!list || !list.length) {
      group.classList.add("d-none");
      return;
    }
    group.classList.remove("d-none");
    el.innerHTML = list
      .map(function (r) {
        return (
          '<div class="l2-note l2-note-info" style="margin-bottom: 8px">' +
          "<i class=\"fa-solid fa-gavel\"></i><div>" +
          "<strong>" + (r.activity || "-") + "</strong> — " + Activity10.formatDisplayDate(r.date) + "<br />" +
          (r.resolution || "-") +
          (r.detail ? '<div style="margin-top: 4px; opacity: 0.85">' + r.detail + "</div>" : "") +
          "</div></div>"
        );
      })
      .join("");
  }

  /* กรณีคำร้องถูกสร้างเองระหว่างทดสอบ (A1 → DENY → H3) จะไม่มี attachmentFileNames /
     l2OtherBoardResolutions ที่ hardcode ไว้เฉพาะคำร้องตัวอย่าง — สร้างข้อมูลจำลองที่
     สมเหตุสมผลให้ทุกคำร้องแทนที่จะโชว์ "-" เปล่า ๆ */
  function fallbackAttachments() {
    return ["คำขอเปิดเผยข้อมูล.pdf", "หนังสืออุทธรณ์.pdf"];
  }

  function fallbackOtherBoardResolutions(kase) {
    return [
      {
        activity: "การประชุมคณะกรรมการ ป.ป.ท. — พิจารณาสำนวนไต่สวนหลัก",
        date: (kase && kase.l2DenyAssignDate) || new Date().toISOString().split("T")[0],
        resolution: "รับทราบและให้ดำเนินการไต่สวนตามระเบียบต่อไป",
        detail: "คณะกรรมการ ป.ป.ท. มีมติต่อสำนวน " + ((kase && kase.relatedCaseNo) || "-") + " ไว้อ้างอิงประกอบการพิจารณาอุทธรณ์",
      },
    ];
  }

  /* เรนเดอร์ทุกฟิลด์ของการ์ด "ข้อมูลคำร้องเดิม" ในหน้าเดียว — หน้าเรียกต้องมี read-box
     ไอดีตรงกับที่ appeal-01 ใช้: f_relatedCaseNo, f_originalOfficer, f_originalOfficerOrg,
     f_resolutionScreening, f_resolutionBoardDraft, f_resolutionBoardReply,
     f_otherBoardResolutions (+ group id "otherBoardResolutionsGroup"), f_origAttachments */
  function renderOriginalCaseCard(kase) {
    const c = kase;
    const setText = function (id, val) {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };
    setText("f_relatedCaseNo", c.relatedRequestNo || c.relatedCaseNo || "-");
    setText("f_originalOfficer", c.l2OriginalCaseOfficer || "-");
    setText("f_originalOfficerOrg", c.l2OriginalCaseOfficerOrg || "-");
    setText(
      "f_resolutionScreening",
      c.l2ResolutionAtScreening ? c.l2ResolutionAtScreening + (c.l2ResolutionAtScreeningDetail ? " — " + c.l2ResolutionAtScreeningDetail : "") : "-",
    );
    setText(
      "f_resolutionBoardDraft",
      c.l2ResolutionAtBoardDraft ? c.l2ResolutionAtBoardDraft + (c.l2ResolutionAtBoardDraftDetail ? " — " + c.l2ResolutionAtBoardDraftDetail : "") : "-",
    );
    setText(
      "f_resolutionBoardReply",
      c.l2ResolutionAtBoardReply ? c.l2ResolutionAtBoardReply + (c.l2ResolutionAtBoardReplyDetail ? " — " + c.l2ResolutionAtBoardReplyDetail : "") : "-",
    );
    renderOtherBoardResolutions("f_otherBoardResolutions", "otherBoardResolutionsGroup", c.l2OtherBoardResolutions || fallbackOtherBoardResolutions(c));
    renderAttachments("f_origAttachments", c.attachmentFileNames && c.attachmentFileNames.length ? c.attachmentFileNames : fallbackAttachments());
  }

  /* แสดงลายเซ็นของขั้นตอนก่อนหน้าทั้งหมด (Flow 4 อุทธรณ์) — slots คือ
     [{slot, title}] เรียงตามลำดับที่ลงนามจริง ใช้ร่วมกันตั้งแต่หน้า
     10-2-appeal-03 เป็นต้นไป (10-2-appeal-01 เป็นแค่ธุรการบันทึกรับเรื่อง
     ไม่มีลายเซ็น จึงยังไม่มีอะไรให้แสดงที่ 10-2-appeal-02) */
  function renderSignatureList(containerId, kase, slots) {
    const el = document.getElementById(containerId);
    if (!el || !slots || !slots.length) return;
    const sigs = signState(kase);
    el.innerHTML = slots
      .map(function (s) {
        const sig = sigs[s.slot];
        const img =
          sig && sig.image
            ? '<img class="l2-sig-img" src="' + sig.image + '" alt="ลายมือชื่อ" />'
            : '<div class="l2-sig-placeholder">รอลงนาม</div>';
        const when =
          sig && sig.signedAt
            ? '<div class="l2-sign-when">' + Activity10.formatDisplayDate(sig.signedAt) + "</div>"
            : "";
        return (
          '<div class="l2-sig-slot">' +
          img +
          '<div class="l2-sig-role">' +
          s.title +
          "</div>" +
          when +
          "</div>"
        );
      })
      .join("");
  }

  /* เปิด/ดาวน์โหลดไฟล์จริงไม่ได้ในmockup นี้ — แสดง toast แทน (ใช้แบบเดียวกับ
     07-group-director-approval.html ที่มีปุ่ม "ดาวน์โหลดร่าง" อยู่แล้ว) */
  /* TOR 10.2.7.3 — ตรวจสิทธิ์ตามกติกา (Activity102.canOpenFile102) ก่อนเปิดไฟล์
     แล้วบันทึกการเปิดดูลง l2AccessLog (→ tbl_law_disclosure_access_log)
     เคสที่กำลังเปิดอยู่มาจาก renderCaseMeta() ถ้าไม่มีให้ใช้ ?id= ของหน้า */
  let activeCase = null;

  function currentUnit() {
    const r = currentRole();
    return r ? r.org || r.group || "" : "";
  }

  function resolveActiveCase() {
    if (activeCase) return activeCase;
    const id = new URLSearchParams(global.location.search).get("id");
    return id ? Activity102.getCase(id) : null;
  }

  function mockOpenFile(name) {
    const kase = resolveActiveCase();
    const roleId = currentRoleId();
    if (kase && !Activity102.canOpenFile102(kase, name, roleId, currentUnit())) {
      Swal.fire({
        icon: "error",
        title: "ไม่มีสิทธิ์",
        text: "บทบาทหรือหน่วยงานของท่านไม่มีสิทธิ์เปิดเอกสารนี้ตามกติกาการเปิดเผยข้อมูล",
        confirmButtonColor: "#1e3a8a",
      });
      return;
    }
    if (kase) {
      Activity102.logAccess(kase.id, {
        action: "OPEN_FILE",
        file: name,
        roleId: roleId,
        unit: currentUnit(),
        who: signerLabel(roleId),
      });
    }
    Swal.fire({
      icon: "info",
      title: "เปิดไฟล์ " + name + "...",
      timer: 1200,
      showConfirmButton: false,
    });
  }

  /* แถบข้อมูลหัวเรื่อง 10.2 (10.2.1.2): วันที่รับ / ครบกำหนด / หน่วยงานที่เสนอ
     แทรกก่อนช่อง "ชื่อเรื่อง" (#f_title) ของหน้า — เรียกจาก populateCommon()
     และบันทึกการเปิดดูเรื่อง 1 ครั้งต่อเรื่องต่อ session */
  function renderCaseMeta(kase) {
    if (!kase) return;
    activeCase = kase;
    const titleEl = document.getElementById("f_title");
    const group = titleEl && titleEl.closest ? titleEl.closest(".form-group") : null;
    /* หน้าที่ไม่มี #f_title (เช่น 10-2-09, 10-2-13…37): แทรกไว้บนสุดของการ์ดข้อมูลหลัก/พื้นที่เนื้อหา */
    const host = group ? null : document.getElementById("pageBody") || document.querySelector(".content");
    if ((group && group.parentNode) || host) {
      const old = document.getElementById("l2CaseMeta");
      if (old) {
        const oldBox = old.parentNode && old.parentNode.classList.contains("prev-step-body")
          ? old.parentNode.parentNode
          : null;
        (oldBox || old).remove();
      }
      const box = document.createElement("div");
      box.id = "l2CaseMeta";
      box.className = "form-grid-2";
      const cell = function (label, val) {
        return (
          '<div class="form-group"><label>' + label + '</label><div class="read-box">' +
          (val || "-") + "</div></div>"
        );
      };
      const unit = kase.sourceUnit
        ? Activity102.sourceUnitLabel({ zone: kase.sourceZone, unit: kase.sourceUnit })
        : kase.source || "";
      box.innerHTML =
        cell("วันที่ได้รับเรื่อง", kase.requestReceivedDate || kase.dateReceived) +
        cell("ครบกำหนดดำเนินการ", kase.dueDate) +
        cell("หน่วยงานที่เสนอ", unit || kase.source);
      if (group) {
        group.parentNode.insertBefore(box, group);
      } else {
        box.className = "form-card";
        box.setAttribute("data-prev-step", "ข้อมูลการรับเรื่อง (วันที่รับ · ครบกำหนด · หน่วยงานที่เสนอ)");
        box.innerHTML = '<div class="form-card-body"><div class="form-grid-2">' + box.innerHTML + "</div></div>";
        host.insertBefore(box, host.firstChild);
      }
    }
    if (!enforcePageAccess(kase)) return;
    try {
      const key = "l2view_" + kase.id;
      if (!sessionStorage.getItem(key)) {
        sessionStorage.setItem(key, "1");
        const roleId = currentRoleId();
        Activity102.logAccess(kase.id, {
          action: "VIEW",
          roleId: roleId,
          unit: currentUnit(),
          who: signerLabel(roleId),
        });
      }
    } catch (e) {
      /* sessionStorage ใช้ไม่ได้ → ข้ามการบันทึกเปิดดู */
    }
  }

  /* TOR 10.2.7.3 — บล็อกการเปิดหน้า 10.2 ด้วย URL ตรงเมื่อบทบาทไม่มีสิทธิ์เห็นเรื่อง
     (Activity102.canView102): บันทึก l2AccessLog (DENIED_OPEN) แล้วแจ้งและส่งกลับหน้าคิวงาน
     ตรวจเฉพาะเมื่อ URL ระบุ ?id= (กันเดโมที่เปิดหน้าตรง ๆ โดยไม่ระบุเรื่อง) */
  let accessDenied = false;
  function enforcePageAccess(kase) {
    if (accessDenied) return false;
    if (!kase || !new URLSearchParams(global.location.search).get("id")) return true;
    const roleId = currentRoleId();
    const page = String(global.location.pathname || "").split("/").pop();
    const d = Activity102.pageAccessDecision(kase, roleId, currentUnit(), {
      page: page,
      who: signerLabel(roleId),
    });
    if (d.allowed) return true;
    accessDenied = true;
    try {
      Activity102.logAccess(kase.id, d.logEntry);
    } catch (e) {
      /* บันทึก log ไม่ได้ → ยังคงบล็อกการเข้าถึง */
    }
    const body = document.getElementById("pageBody");
    if (body) body.classList.add("d-none");
    Swal.fire({
      icon: "error",
      title: "ไม่มีสิทธิ์เข้าถึง",
      text: "บทบาทหรือหน่วยงานของท่านไม่มีสิทธิ์เปิดเรื่องนี้ตามกติกาการเปิดเผยข้อมูล",
      confirmButtonColor: "#1e3a8a",
      allowOutsideClick: false,
    }).then(goInbox);
    return false;
  }

  /* เรียกครั้งเดียวจาก initUserProfile() ที่ทุกหน้า 10-2-xx ใช้อยู่แล้ว — รอให้สคริปต์ของหน้าโหลดเคส
     (Activity102.getCase) เสร็จก่อน แล้วใส่แถบหัวเรื่อง (ถ้าหน้ายังไม่ได้เรียก renderCaseMeta) และตรวจสิทธิ์ */
  let autoInitScheduled = false;
  function autoInitPage() {
    if (autoInitScheduled) return;
    autoInitScheduled = true;
    setTimeout(function () {
      const kase = lastLoadedCase;
      if (!kase || !document.getElementById("pageBody")) return;
      if (document.getElementById("l2CaseMeta")) enforcePageAccess(kase);
      else renderCaseMeta(kase);
    }, 0);
  }

  /* TOR 10.2.6 — เติมรายการ "สำนักงาน ป.ป.ท. เขต 1–9" จากรายการหน่วยกลาง
     (Activity10.INTERNAL_UNITS) ลง select ที่มี option ว่างเป็นจุดยึด [data-region-anchor] */
  function fillRegionOptions(selectId) {
    const sel = document.getElementById(selectId);
    if (!sel || !global.Activity10) return;
    const anchor = sel.querySelector("[data-region-anchor]");
    const regions = global.Activity10.INTERNAL_UNITS.filter(function (u) {
      return u.indexOf("สำนักงาน ป.ป.ท. เขต") === 0;
    });
    const html = regions
      .map(function (u) { return '<option value="' + u + '">' + u + "</option>"; })
      .join("");
    if (anchor) anchor.insertAdjacentHTML("afterend", html);
    if (anchor) anchor.remove();
  }

  /* ชื่อไฟล์จาก <input type=file multiple> + แสดงรายการ (mockup เก็บแค่ชื่อไฟล์) */
  function fileNamesOf(inputId) {
    const el = document.getElementById(inputId);
    return el && el.files ? Array.from(el.files).map(function (f) { return f.name; }) : [];
  }

  function renderFileNames(inputId, listId) {
    const el = document.getElementById(listId);
    if (!el) return;
    el.innerHTML = fileNamesOf(inputId)
      .map(function (n) {
        return '<div class="l2-attachment-row"><div class="l2-attachment-name"><i class="fa-solid fa-paperclip me-2"></i>' + n + "</div></div>";
      })
      .join("");
  }

  function setHtml(id, html) {
    const el = document.getElementById(id);
    if (el) el.innerHTML = html;
  }

  /* ------------------------------------------------------ DOC PREVIEW VIEWER
     ตัวช่วยของแถบเครื่องมือ "ตัวอย่างเอกสารสด" (.l2-doc-viewer) บน 10-2-06/07
     — ซูม, สลับปุ่มดูทีละหน้า/ต่อเนื่อง (เอกสารสั้น จึงมีหน้าเดียวเสมอ ปุ่มนี้
     เป็นภาพลักษณ์เท่านั้น), เลื่อนโฟกัสไปฟอร์ม, ส่งออก DOCX จริงฝั่งไคลเอนต์ */
  const docZoomLevels = new Map();

  function zoomDoc(pageId, direction) {
    const el = document.getElementById(pageId);
    if (!el) return;
    const current = docZoomLevels.get(pageId) || 0.5;
    const next = Math.min(1.5, Math.max(0.3, current + direction * 0.1));
    docZoomLevels.set(pageId, next);
    el.style.zoom = String(next);
    const label = document.getElementById(pageId + "ZoomVal");
    if (label) label.textContent = Math.round(next * 100) + "%";
  }

  /* เริ่มต้นค่าซูมของแผงเอกสาร (เรียกครั้งเดียวตอน DOMContentLoaded) เพื่อให้
     หน้ากระดาษ A4 พอดีกับคอลัมน์ตัวอย่างที่ค่อนข้างแคบ (300–400px) */
  function initDocZoom(pageId, startZoom) {
    const el = document.getElementById(pageId);
    if (!el) return;
    const z = startZoom || 0.5;
    docZoomLevels.set(pageId, z);
    el.style.zoom = String(z);
    const label = document.getElementById(pageId + "ZoomVal");
    if (label) label.textContent = Math.round(z * 100) + "%";
  }

  function setDocViewMode(btnEl) {
    const bar = btnEl.closest(".l2-doc-viewmode");
    if (!bar) return;
    bar.querySelectorAll("button").forEach(function (b) {
      b.classList.toggle("is-active", b === btnEl);
    });
  }

  /* คลิก "แก้ไขเอกสาร" ในแผงตัวอย่าง → เลื่อนไปโฟกัสฟิลด์แรกของฟอร์มกรอกข้อมูล
     (ฟอร์มยังเป็นแหล่งข้อมูลจริงหนึ่งเดียว ตัวอย่างเอกสารอ่านอย่างเดียวเสมอ) */
  function focusFirstField(fieldId) {
    const el = document.getElementById(fieldId);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    const focusable =
      el.matches("input, textarea, select, [contenteditable]")
        ? el
        : el.querySelector("input, textarea, select, [contenteditable], .l2-choice");
    if (focusable && typeof focusable.focus === "function") {
      window.setTimeout(function () { focusable.focus(); }, 300);
    }
  }

  /* ส่งออกตัวอย่างเอกสารสดเป็นไฟล์ .docx จริงฝั่งไคลเอนต์ ผ่าน html-docx-js
     โหลดเป็น UMD <script> ธรรมดาจาก unpkg (ไม่ใช่ dynamic import ESM แบบ Tiptap
     เพราะซอร์สของไลบรารีนี้ใช้ `with` statement ซึ่ง esm.sh/esbuild แปลงเป็น
     ES module แบบ strict mode ไม่ได้ — ทดสอบแล้วได้ 500 จาก esm.sh) */
  let docxScriptPromise = null;
  function loadDocxLib() {
    if (global.htmlDocx) return Promise.resolve(global.htmlDocx);
    if (!docxScriptPromise) {
      docxScriptPromise = new Promise(function (resolve, reject) {
        const script = document.createElement("script");
        script.src = "https://unpkg.com/html-docx-js@0.3.1/dist/html-docx.js";
        script.onload = function () { resolve(global.htmlDocx); };
        script.onerror = function () { reject(new Error("โหลดไลบรารี html-docx-js ไม่สำเร็จ")); };
        document.head.appendChild(script);
      });
    }
    return docxScriptPromise;
  }

  /* รูปครุฑเป็น data URI — ไฟล์ Word อ้างไฟล์รูปในเว็บไม่ได้
     เปิดหน้าแบบ file:// เบราว์เซอร์ไม่ให้อ่านรูป จึงคืน "" แล้วส่งออกโดยไม่มีครุฑ */
  function garudaDataUrl() {
    return fetch("garuda.png")
      .then(function (res) { return res.blob(); })
      .then(function (blob) {
        return new Promise(function (resolve, reject) {
          const reader = new FileReader();
          reader.onload = function () { resolve(reader.result); };
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
      })
      .catch(function (err) {
        console.warn("อ่านรูปครุฑไม่ได้ ส่งออกโดยไม่มีรูป:", err);
        return "";
      });
  }

  function exportDocx(pageId, fileName) {
    const el = document.getElementById(pageId);
    if (!el) return;

    Swal.fire({
      title: "กำลังสร้างไฟล์ DOCX...",
      allowOutsideClick: false,
      didOpen: function () { Swal.showLoading(); },
    });

    Promise.all([loadDocxLib(), garudaDataUrl()])
      .then(function (loaded) {
        const lib = loaded[0];
        const asBlob = lib && lib.asBlob;
        if (typeof asBlob !== "function") throw new Error("html-docx-js ไม่พร้อมใช้งาน");

        const html =
          "<!DOCTYPE html><html><head><meta charset='utf-8'><style>" +
          ".l2-memo-head{width:100%}.l2-memo-title{font-size:18.5pt}.l2-memo-key{font-weight:bold;font-size:14pt}" +
          "</style></head><body>" +
          el.innerHTML.replace(/<img[^>]*src="garuda\.png"[^>]*>/g, function (img) {
            return loaded[1] ? img.replace("garuda.png", loaded[1]) : "";
          }) +
          "</body></html>";
        const blob = asBlob(html);

        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = (fileName || "เอกสาร") + ".docx";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        Swal.close();
      })
      .catch(function (err) {
        console.error("exportDocx error:", err);
        Swal.fire({
          icon: "error",
          title: "ส่งออก DOCX ไม่สำเร็จ",
          text: "กรุณาดำเนินการอีกครั้ง หรือใช้คำสั่งพิมพ์แทน",
          confirmButtonColor: "#1e3a8a",
        });
      });
  }

  /* หัวโปรไฟล์มุมขวาบน — ทุกหน้า 10.2 เรียกตอน DOMContentLoaded */
  function initUserProfile() {
    autoInitPage(); /* แถบหัวเรื่อง + ตรวจสิทธิ์เปิดหน้า 10.2 (ทุกหน้าเรียกฟังก์ชันนี้) */
    const role = currentRole();
    if (!role) return;
    const shortName = String(role.name || "")
      .replace(/^(นางสาว|นาง|นาย|พ\.ต\.ท\.)/, "")
      .trim();
    setText("userAvatar", shortName.charAt(0) || "?");
    setText("userName", role.name);
    setText("userRoleTitle", role.title);
    setText("profileCardName", role.name);
    setText("profileCardTitle", role.title);
    setText("profileCardOrg", (role.org || role.group) + " · สำนักงาน ป.ป.ท.");
  }

  /* เตือนเมื่อเปิดหน้าด้วยบทบาทที่ไม่ใช่เจ้าของขั้นตอนนั้น (ดูได้ แต่เซ็นแทนไม่ได้) */
  function guardRole(expectedRoleId, roleTitle) {
    if (currentRoleId() === expectedRoleId) return true;
    const cur = currentRole();
    Swal.fire({
      icon: "warning",
      title: "บทบาทไม่ตรงกับขั้นตอนนี้",
      html:
        '<div class="emd-summary">' +
        "<p>ขั้นตอนนี้เป็นของ <strong>" + roleTitle + "</strong></p>" +
        "<p>ขณะนี้เข้าสู่ระบบด้วยบทบาท <strong>" + (cur ? cur.title : "-") + "</strong></p>" +
        "<p>ระบบเปิดให้ดูเอกสารได้ แต่ไม่สามารถลงนามแทนบทบาทอื่นได้</p>" +
        "</div>",
      confirmButtonColor: "#1e3a8a",
      confirmButtonText: "รับทราบ",
    });
    return false;
  }

  function goInbox() {
    window.location.href = "01-work-inbox.html";
  }

  /* เติมตัวเลือกผู้รับมอบหมายจาก ECMIS.ROLES เฉพาะบทบาทที่ระบุ
     ปัจจุบันแต่ละบทบาทมีผู้ใช้คนเดียวจึงขึ้น 1 ตัวเลือก แต่ถ้าเพิ่มคน
     ในบทบาทเดียวกันเข้า registry ตัวเลือกจะเพิ่มตามเองโดยไม่ต้องแก้หน้า

     ทุกตัวเลือกอยู่ในตำแหน่งเดียวกันอยู่แล้ว จึงยกชื่อตำแหน่งไปไว้ที่
     ป้ายกำกับของ select (hintId) และให้ตัวเลือกแสดงแค่ชื่อ-สกุล */
  function fillRoleSelect(selectId, roleId, hintId) {
    const el = document.getElementById(selectId);
    if (!el) return;
    const roles = (global.ECMIS && global.ECMIS.ROLES) || [];
    const people = roles.filter(function (r) { return r.id === roleId; });
    const hint = hintId ? document.getElementById(hintId) : null;

    if (!people.length) {
      el.innerHTML = '<option value="">— ไม่พบผู้ใช้ในบทบาทนี้ —</option>';
      el.disabled = true;
      if (hint) hint.textContent = "";
      return;
    }

    el.disabled = false;
    el.innerHTML = people
      .map(function (r) {
        return (
          '<option value="' + r.login + '"' +
          ' data-name="' + r.name + '"' +
          ' data-title="' + r.title + '">' +
          r.name +
          "</option>"
        );
      })
      .join("");

    if (hint) hint.textContent = "(" + people[0].title + ")";
  }

  /* "นางสาวพิมพ์ชนก ธรรมรักษ์ (ฝ่ายเลขานุการคณะอนุกรรมการพิจารณากลั่นกรองการเปิดเผยข้อมูลข่าวสาร)" — ชื่อเต็มของ
     ตัวเลือกที่เลือกอยู่ ใช้บันทึกลง officer เพราะ option แสดงแค่ชื่อ */
  function selectedPersonLabel(selectId) {
    const el = document.getElementById(selectId);
    const opt = el && el.selectedOptions && el.selectedOptions[0];
    if (!opt) return "-";
    const name = opt.dataset.name || opt.text;
    const title = opt.dataset.title || "";
    return title ? name + " (" + title + ")" : name;
  }

  /* ขั้นตอนที่สำนวนนี้ผ่านจริง — กรองตามการบรรจุวาระ สถานะคดี และช่องทางยื่นอุทธรณ์ */
  function stepsOf(kase, parts) {
    const c = kase || {};
    const caseState = c.l2CaseState || "INVESTIGATING";
    const intakeChannel = c.l2AppealIntakeChannel || "CENTRAL";
    return STEPS.filter(function (s) {
      if (parts.indexOf(s.part) < 0) return false;
      if (s.needsAgenda && isConsultReply(c)) return false;
      if (s.caseState && s.caseState.indexOf(caseState) < 0) return false;
      return !s.intakeChannel || s.intakeChannel.indexOf(intakeChannel) > -1;
    });
  }

  /* รายการวงกลมของแถบขั้นตอน — doneAll = ผ่านครบทุกขั้นแล้ว */
  function stepItemsHtml(steps, currentCode, doneAll) {
    const curIdx = doneAll ? steps.length : steps.findIndex(function (s) { return s.code === currentCode; });
    return steps.map(function (step, i) {
      const cls = i < curIdx ? "completed" : i === curIdx ? "active" : "";
      const inner = i < curIdx ? '<i class="fa-solid fa-check"></i>' : String(i + 1);
      return (
        '<div class="step-item ' + cls + '" title="' + step.label + '">' +
        '<div class="step-circle">' + inner + "</div>" +
        '<div class="step-label">' + step.stepName + "</div>" +
        "</div>"
      );
    }).join("");
  }

  /* แถบเดียว (หน้า 10-2-01 ถึง 10-2-09) — เฉพาะช่วงพิจารณาคำขอ */
  function renderStepper(containerId, currentCode, kase) {
    const el = document.getElementById(containerId);
    if (el) el.innerHTML = stepItemsHtml(stepsOf(kase, [1]), currentCode);
  }

  /* แถบขั้นตอนแบบ 2 แถว (หน้า 10-2-11 เป็นต้นไป) — แถวบนคือช่วงพิจารณาคำขอที่ผ่านแล้ว
     แถวล่างคือช่วงหลังเสนอผู้บริหาร; หน้าอุทธรณ์ส่ง appealPartId มา จึงได้แถวที่ 3 ของตัวเอง */
  function renderStepperV2(part1ContainerId, part2ContainerId, currentCode, kase, appealPartId) {
    const el1 = document.getElementById(part1ContainerId);
    const el2 = document.getElementById(part2ContainerId);
    if (!el1 || !el2) return;
    const elAppeal = appealPartId ? document.getElementById(appealPartId) : null;
    el1.innerHTML = stepItemsHtml(stepsOf(kase, [1]), currentCode, true);
    const endNode = kase && kase.l2CaseState
      ? '<div class="step-item completed" title="สถานะคดีที่เกี่ยวข้อง">' +
        '<div class="step-circle"><i class="fa-solid fa-flag-checkered"></i></div>' +
        '<div class="step-label">สถานะคดี: ' + labelOf(CASE_STATES, kase.l2CaseState) + "</div>" +
        "</div>"
      : "";
    el2.innerHTML = stepItemsHtml(stepsOf(kase, [2]), currentCode, !!elAppeal) + endNode;
    if (elAppeal) elAppeal.innerHTML = stepItemsHtml(stepsOf(kase, [3]), currentCode);
  }

  /* พับ/กางแถบขั้นตอนก่อนอุทธรณ์ (accordion body) — ใช้ร่วมกันทุกหน้า appeal-0X */
  function toggleStepperAccordion() {
    const body = document.getElementById("stepperAccordionBody");
    const icon = document.getElementById("stepperAccordionIcon");
    if (!body) return;
    const isHidden = body.classList.toggle("d-none");
    if (icon) icon.className = isHidden ? "fa-solid fa-chevron-down" : "fa-solid fa-chevron-up";
  }

  /* แบดจ์คู่ "มติ" + "สถานะคดี" — โชว์ให้ชัดว่าคำร้องนี้เป็นสาย/สถานะไหน
     (มติล่าสุดจาก finalResolutionOf, l2CaseState จาก 10-2-06 และยืนยันที่ 10-2-25)
     คำขอที่ไม่บรรจุวาระไม่มีมติ จึงแสดงป้าย "ไม่บรรจุวาระ" แทน */
  function renderStatusBadges(containerId, kase) {
    const el = document.getElementById(containerId);
    if (!el || !kase) return;
    const resValue = finalResolutionOf(kase).type;
    const caseStateValue = kase.l2CaseState || "INVESTIGATING";
    const resLabel = labelOf(RESOLUTION_TYPES, resValue);
    const resColor = colorOf(RESOLUTION_TYPES, resValue);
    const csLabel = labelOf(CASE_STATES, caseStateValue);
    const csColor = colorOf(CASE_STATES, caseStateValue);
    const chip = (label, color) =>
      '<span class="badge" style="background:' + color + ';color:#fff">' + label + "</span>";
    const appealChip = isAppealCase(kase) ? chip("อุทธรณ์", "#7c3aed") : "";
    if (isConsultReply(kase)) {
      el.innerHTML = chip("ไม่บรรจุวาระ", "#d97706");
      return;
    }
    el.innerHTML = resValue ? appealChip + chip(resLabel, resColor) + chip(csLabel, csColor) : "";
  }

  /* เมนูข้างซ้ายของงาน 10.2 — เหลือเฉพาะลิงก์กล่องงาน "งานกฎหมายในทางคดี"
     (ไม่แสดงรายการขั้นตอนตามบทบาทแล้ว; หน้าที่ยังส่ง kase มาเป็นอาร์กิวเมนต์ที่ 3 ใช้ได้ตามเดิม) */
  function renderSidebarMenu(containerId, activePage) {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML =
      '<li' + (activePage === "01-work-inbox.html" ? ' class="active"' : "") +
      '><a href="01-work-inbox.html"><i class="fa-solid fa-scale-balanced"></i> ' +
      "<span>งานกฎหมายในทางคดี</span></a></li>";
  }

  /* -------------------------------------------------------------- EXPORTS */
  global.Activity102 = Activity102;
  global.ECMIS102 = {
    formatThaiDate: formatThaiDate,
    formatThaiDateTime: formatThaiDateTime,
    currentRoleId: currentRoleId,
    currentRole: currentRole,
    signerLabel: signerLabel,
    openSignatureModal: openSignatureModal,
    toggleSpeechToText: toggleSpeechToText,
    initUserProfile: initUserProfile,
    guardRole: guardRole,
    setText: setText,
    setHtml: setHtml,
    goInbox: goInbox,
    fillRoleSelect: fillRoleSelect,
    selectedPersonLabel: selectedPersonLabel,
    renderStepper: renderStepper,
    renderStepperV2: renderStepperV2,
    toggleStepperAccordion: toggleStepperAccordion,
    renderStatusBadges: renderStatusBadges,
    renderSidebarMenu: renderSidebarMenu,
    mountEditor: mountEditor,
    getEditorText: getEditorText,
    getEditorHTML: getEditorHTML,
    renderAttachments: renderAttachments,
    renderOriginalCaseCard: renderOriginalCaseCard,
    renderSignatureList: renderSignatureList,
    renderMemoDocument: renderMemoDocument,
    renderResolutionSheet: renderResolutionSheet,
    choiceGridHtml: choiceGridHtml,
    renderCommitteeAttachSheet: renderCommitteeAttachSheet,
    renderCommitteeMemoDoc: renderCommitteeMemoDoc,
    renderBoardResolutionCard: renderBoardResolutionCard,
    renderNoticeDoc: renderNoticeDoc,
    memoHeader: memoHeader,
    mockOpenFile: mockOpenFile,
    renderCaseMeta: renderCaseMeta,
    currentUnit: currentUnit,
    fileNamesOf: fileNamesOf,
    fillRegionOptions: fillRegionOptions,
    renderFileNames: renderFileNames,
    zoomDoc: zoomDoc,
    initDocZoom: initDocZoom,
    setDocViewMode: setDocViewMode,
    focusFirstField: focusFirstField,
    exportDocx: exportDocx,
  };

  /* หน้าเพจเรียกตรง ๆ ผ่าน onclick="toggleSpeechToText(...)" ตามแบบเดิมของ 10.1 */
  global.toggleSpeechToText = toggleSpeechToText;
})(window);
