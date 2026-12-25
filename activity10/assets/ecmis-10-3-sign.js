/* ECMIS — สายเสนอลงนามของคดีปกครอง (2026-12-25)
   ผัง: ธุรการกองกฎหมายออกเลขบันทึกข้อความเพื่อเสนอลงนาม แล้วแยกสายคู่กัน
     คำให้การ / คำชี้แจงคัดค้าน  ธุรการผู้บริหารรับ → ประธานหรือเลขาธิการลงนามในเอกสารตัวจริง → ธุรการผู้บริหารแนบสำเนา
     หนังสือถึงพนักงานอัยการ     ธุรการผู้บริหารรับ → ผู้บริหารผู้ใดผู้หนึ่งลงนามในระบบ → ออกเลขหนังสือตอนลงนาม
   สำนวนเดินต่อเมื่อครบทุกสาย ความคืบหน้าอยู่ที่ case.l3SignTracks[สาย] = { signerRole, signerName, stage, ... }
   ไม่ใช้ execRoute เพราะเส้นทางนั้นเก็บได้ทีละจุดต่อสำนวน
   ต้องโหลดหลัง ecmis-activity10.js และ ecmis-10-3.js */
(function (global) {
  "use strict";
  if (global.ECMIS103Sign) return;

  const ADMIN_ROLE = "exec_admin";
  const ADMIN_PAGE = "10-3-18-exec-admin-sign-tracks.html";
  const SIGN_PAGE = "10-3-19-executive-sign-letter.html";
  const FULL_NAME = "คณะกรรมการป้องกันและปราบปรามการทุจริตในภาครัฐ";
  const ACTING = " ปฏิบัติราชการแทน\nเลขาธิการ" + FULL_NAME;
  const POSITIONS = {
    chairman: "ประธานกรรมการป้องกันและปราบปรามการทุจริตในภาครัฐ",
    secgen: "เลขาธิการ" + FULL_NAME,
    deputy_sg: "รองเลขาธิการ" + ACTING,
    assist_sg: "ผู้ช่วยเลขาธิการ" + ACTING,
  };

  /* paper = ลงนามในเอกสารตัวจริง ธุรการผู้บริหารบันทึกผล · docKey = คีย์ใน l3WetSign */
  const TRACKS = {
    answer: { label: "คำให้การ", docKey: "answer", paper: true, signers: ["chairman", "secgen"] },
    letter: { label: "หนังสือถึงพนักงานอัยการ", docKey: "coverLetter", paper: false, signers: ["assist_sg", "deputy_sg", "secgen"] },
    statement: { label: "คำชี้แจงคัดค้านคำขอทุเลา", docKey: "stayObjection", paper: true, signers: ["chairman", "secgen"] },
  };
  /* สถานะที่รอลงนาม → สายที่ต้องครบ และรหัสขั้นที่บันทึกเมื่อครบ */
  const FLOWS = {
    L3_PENDING_ANSWER_SIGN: { tracks: ["answer", "letter"], step: "L3-27" },
    L3B_PENDING_STATEMENT_SIGN: { tracks: ["statement"], step: "LAW0097D" },
  };
  const DONE = "DONE";

  function raw(caseObj) { return (caseObj && caseObj.raw) || caseObj || null; }

  function roleOf(id) {
    const r = ((global.ECMIS && global.ECMIS.ROLES) || []).find(function (x) { return x.id === id || x.login === id; });
    return r || { id: id, name: "", title: "" };
  }

  function signerText(roleId) {
    const r = roleOf(roleId);
    return r.name + " (" + r.title.replace(/ ผู้ดูแลกองกฎหมาย$/, "") + ")";
  }

  function flowOf(caseObj) {
    const c = raw(caseObj);
    return (c && FLOWS[c.statusCode]) || null;
  }

  function newTrack(roleId) {
    return { stage: "RECEIVE", signerRole: roleId, signerName: signerText(roleId) };
  }

  /* สายของสำนวน — สำนวนที่รอลงนามแต่ยังไม่มีข้อมูลสาย ใช้ผู้ลงนามลำดับแรกของสายนั้น */
  function tracksOf(caseObj) {
    const c = raw(caseObj);
    const saved = (c && c.l3SignTracks) || {};
    const flow = flowOf(c);
    if (!flow) return saved;
    return flow.tracks.reduce(function (acc, key) {
      acc[key] = saved[key] || newTrack(TRACKS[key].signers[0]);
      return acc;
    }, {});
  }

  function actorOf(key, track) {
    if (track.stage === DONE) return null;
    return track.stage === "SIGN" && !TRACKS[key].paper ? track.signerRole : ADMIN_ROLE;
  }

  function pageOf(key, track) {
    return actorOf(key, track) === ADMIN_ROLE || !actorOf(key, track) ? ADMIN_PAGE : SIGN_PAGE;
  }

  /* สายที่บทบาทนี้ต้องดำเนินการตอนนี้ */
  function actionsFor(caseObj, roleId) {
    if (!flowOf(caseObj)) return [];
    const tracks = tracksOf(caseObj);
    const id = roleOf(roleId).id;
    return Object.keys(tracks).filter(function (key) { return actorOf(key, tracks[key]) === id; });
  }

  function pendingKeys(caseObj) {
    if (!flowOf(caseObj)) return [];
    const tracks = tracksOf(caseObj);
    return Object.keys(tracks).filter(function (key) { return tracks[key].stage !== DONE; });
  }

  /* ผู้บริหารเห็นเรื่องเมื่อธุรการผู้บริหารรับแล้วเท่านั้น */
  function isInvolved(caseObj, roleId) {
    const tracks = tracksOf(caseObj);
    const id = roleOf(roleId).id;
    return Object.keys(tracks).some(function (key) {
      if (id === ADMIN_ROLE) return true;
      return !TRACKS[key].paper && tracks[key].signerRole === id && tracks[key].stage !== "RECEIVE";
    });
  }

  function statusText(keys) {
    return "รอลงนาม" + keys.map(function (k) { return TRACKS[k].label; }).join(" และ");
  }

  /* choice = { answer: roleId, letter: roleId } → ข้อมูลเริ่มสายสำหรับหน้าที่ออกเลขบันทึกข้อความ */
  function startPatch(choice) {
    const keys = Object.keys(choice);
    const wrong = keys.find(function (k) { return !TRACKS[k] || TRACKS[k].signers.indexOf(choice[k]) < 0; });
    if (wrong) throw new Error("กรุณาเลือกผู้ลงนาม" + (TRACKS[wrong] ? TRACKS[wrong].label : ""));
    return {
      status: statusText(keys),
      assignedRole: ADMIN_ROLE,
      l3SignTracks: keys.reduce(function (acc, k) {
        acc[k] = newTrack(choice[k]);
        return acc;
      }, {}),
    };
  }

  function requireStage(caseId, key, stage) {
    const c = global.Activity10.getCases().find(function (x) { return x.id === caseId; });
    const track = c && flowOf(c) ? tracksOf(c)[key] : null;
    if (!track || track.stage !== stage) throw new Error("เรื่องนี้ไม่ได้อยู่ในขั้นตอนนี้แล้ว");
    return { kase: c, track: track };
  }

  /* บันทึกสาย แล้วเดินสำนวนต่อเมื่อครบทุกสาย */
  function saveTrack(at, key, change, extra) {
    const A3 = global.Activity103;
    const tracks = Object.assign({}, tracksOf(at.kase));
    tracks[key] = Object.assign({}, at.track, change);
    const flow = flowOf(at.kase);
    const waiting = flow.tracks.filter(function (k) { return tracks[k].stage !== DONE; });
    const patch = Object.assign({}, extra || {}, { l3SignTracks: tracks });
    if (waiting.length) {
      global.Activity10.updateCase(at.kase.id, Object.assign(patch, { status: statusText(waiting) }));
      return { waiting: waiting, done: false };
    }
    global.Activity10.updateCase(at.kase.id, patch);
    A3.sign(at.kase.id, flow.step, null);
    A3.advance(at.kase.id, flow.step, { assignedRole: "case_legal_officer" });
    return { waiting: [], done: true };
  }

  /* data = { receiveNo, receiveDate, notes } */
  function receive(caseId, key, data) {
    const at = requireStage(caseId, key, "RECEIVE");
    if (!data.receiveNo || !data.receiveDate) throw new Error("กรุณาระบุเลขรับและวันที่รับเรื่อง");
    return saveTrack(at, key, { stage: "SIGN", receiveNo: data.receiveNo, receiveDate: data.receiveDate, receiveNotes: data.notes || "" });
  }

  /* record = ผลจาก ECMISWetSign.collect() ของเอกสารในสายนี้ */
  function recordPaper(caseId, key, record) {
    const at = requireStage(caseId, key, "SIGN");
    const rec = record && record[TRACKS[key].docKey];
    if (!TRACKS[key].paper || !rec || !rec.signedDate || !(rec.scanFiles || []).length) {
      throw new Error("กรุณาระบุวันที่ลงนามและแนบสำเนาฉบับลงนาม");
    }
    return saveTrack(at, key, { stage: DONE, signedDate: rec.signedDate, scanFiles: rec.scanFiles.slice() }, {
      l3WetSign: Object.assign({}, at.kase.l3WetSign, record),
    });
  }

  /* ผู้บริหารลงนามหนังสือในระบบ ธุรการสารบรรณกลางออกเลขให้ตอนลงนาม · data = { signature, notes } */
  function signLetter(caseId, data) {
    const at = requireStage(caseId, "letter", "SIGN");
    const doc = global.Activity103.autoExternalDoc(at.kase, null);
    const signedAt = global.ECMIS103.formatThaiDateTime(new Date());
    const result = saveTrack(at, "letter", {
      stage: DONE,
      signature: data.signature || null,
      signNotes: data.notes || "",
      signedAt: signedAt,
      signedDate: global.ECMIS103.formatThaiDate(new Date()),
    }, doc);
    return Object.assign(result, { docNo: doc.l3AnswerExternalDocNo || at.kase.l3AnswerExternalDocNo });
  }

  /* ผู้ลงนามที่ใช้แสดงในเอกสาร (แทนชื่อตั้งต้นในร่าง) — null เมื่อยังไม่เลือก */
  function docSigner(caseObj, key) {
    const saved = ((raw(caseObj) || {}).l3SignTracks || {})[key];
    if (!saved || !POSITIONS[saved.signerRole]) return null;
    const sig = saved.signature ? { image: saved.signature, signedAt: saved.signedAt } : null;
    return { sig: sig, waitText: "", name: roleOf(saved.signerRole).name, position: POSITIONS[saved.signerRole] };
  }

  /* ----------------------------------------------------------------- หน้าจอ */
  const CSS =
    ".l3-sign-track{padding:14px 16px;border:1px solid var(--border-color);border-left:4px solid #d97706;border-radius:8px}" +
    ".l3-sign-track + .l3-sign-track{margin-top:12px}.l3-sign-track.is-done{border-left-color:#16a34a}" +
    ".l3-sign-track-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px;color:var(--text-title)}" +
    ".l3-sign-track-head .badge{background:#fef3c7;color:#92400e}.l3-sign-track.is-done .badge{background:#dcfce7;color:#166534}" +
    ".l3-sign-track .form-group:last-child{margin-bottom:0}" +
    ".l3-field-hint{margin-top:4px;font-size:.82em;color:#64748b}body.dark-mode .l3-field-hint{color:#94a3b8}";

  function injectStyle() {
    if (document.getElementById("l3SignStyle")) return;
    const el = document.createElement("style");
    el.id = "l3SignStyle";
    el.textContent = CSS;
    document.head.appendChild(el);
  }

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (m) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m];
    });
  }

  function stageText(key, track) {
    if (track.stage === DONE) return "ลงนามแล้ว";
    if (track.stage === "RECEIVE") return "รอธุรการผู้บริหารรับเรื่อง";
    return TRACKS[key].paper ? "รอผลการลงนามในเอกสารตัวจริง" : "รอผู้บริหารลงนาม";
  }

  function rowHtml(key, track, docNo) {
    const isDone = track.stage === DONE;
    const cell = function (label, value) {
      return '<div class="form-group"><label>' + label + '</label><div class="read-box">' + esc(value || "-") + "</div></div>";
    };
    return (
      '<div class="l3-sign-track' + (isDone ? " is-done" : "") + '" data-track="' + key + '">' +
      '<div class="l3-sign-track-head"><strong>' + esc(TRACKS[key].label) + "</strong>" +
      '<span class="badge"><i class="fa-solid ' + (isDone ? "fa-check" : "fa-hourglass-half") + ' me-1" aria-hidden="true"></i>' +
      esc(stageText(key, track)) + "</span></div>" +
      '<div class="form-grid-2">' + cell("ผู้ลงนาม", track.signerName) + cell("วันที่ลงนาม", track.signedDate) +
      cell("เลขรับของธุรการผู้บริหาร", track.receiveNo) +
      (key === "letter" ? cell("เลขที่หนังสือ", docNo) : "") + "</div>" +
      ((track.scanFiles || []).length ? '<div class="form-group"><label>สำเนาฉบับลงนาม</label><div data-track-files="' + key + '"></div></div>' : "") +
      "</div>"
    );
  }

  /* ความคืบหน้าของทุกสาย (อ่านอย่างเดียว) — คืน false เมื่อสำนวนไม่มีข้อมูลสาย */
  function renderProgress(hostId, caseObj) {
    const host = document.getElementById(hostId);
    const tracks = tracksOf(caseObj);
    const keys = Object.keys(tracks);
    if (!host || !keys.length) return false;
    injectStyle();
    const docNo = raw(caseObj).l3AnswerExternalDocNo;
    host.innerHTML = keys.map(function (k) { return rowHtml(k, tracks[k], docNo); }).join("");
    host.querySelectorAll("[data-track-files]").forEach(function (el) {
      el.id = hostId + "_" + el.dataset.trackFiles;
      global.ECMIS103.renderAttachments(el.id, tracks[el.dataset.trackFiles].scanFiles);
    });
    return true;
  }

  /* ช่องเลือกผู้ลงนามของสาย (หน้าธุรการกองกฎหมาย) */
  function fillSignerSelect(selectId, key, value) {
    const el = document.getElementById(selectId);
    if (!el) return;
    injectStyle();
    el.replaceChildren(new Option("เลือกผู้ลงนาม", ""));
    TRACKS[key].signers.forEach(function (id) { el.add(new Option(signerText(id), id)); });
    el.value = value || "";
  }

  function withSigner(model, caseObj, key) {
    const signer = docSigner(caseObj, key);
    return model && signer ? Object.assign({}, model, { signer: signer }) : model;
  }

  /* ชุดเอกสารคำให้การที่ใส่ผู้ลงนามตามสายแล้ว */
  function signedModels(caseObj) {
    const models = global.ECMIS103Docs.answerSetFromCase(caseObj);
    return Object.assign({}, models, {
      letter: withSigner(models.letter, caseObj, "letter"),
      answer: withSigner(models.answer, caseObj, "answer"),
    });
  }

  function docModel(caseObj, key) {
    if (key !== "statement") return signedModels(caseObj)[key];
    return withSigner(global.ECMISWetSign.buildPrintModels(caseObj, { sample: true }).stayObjection, caseObj, key);
  }

  function renderDoc(hostId, caseObj, key) {
    const title = TRACKS[key].label;
    const viewer = global.ECMIS103Docs.createViewer(hostId, { title: title, fileName: title + " " + (caseObj.blackCaseNo || caseObj.id) });
    if (viewer) viewer.render(docModel(caseObj, key));
  }

  /* ปุ่มในรายการงาน — คืน "" เมื่อสำนวนไม่ได้รอลงนาม */
  function inboxButton(item, roleId, eyeIcon) {
    const c = raw(item);
    if (!flowOf(c)) return "";
    const id = encodeURIComponent(c.id);
    const mine = actionsFor(c, roleId);
    if (mine.length) {
      const key = mine[0];
      const track = tracksOf(c)[key];
      const verb = track.stage === "RECEIVE" ? "รับเรื่องเสนอลงนาม" : "บันทึกการลงนาม";
      return '<a class="btn-action-primary" href="' + pageOf(key, track) + "?id=" + id + "&track=" + key +
        '" title="' + verb + " " + TRACKS[key].label + '">ดำเนินการ</a>';
    }
    const isLawyer = roleOf(roleId).id === "case_legal_officer" && c.statusCode === "L3_PENDING_ANSWER_SIGN";
    const page = isLawyer ? "10-3-23-lawyer-collect-documents.html" : ADMIN_PAGE;
    return '<a class="action-btn" href="' + page + "?id=" + id + (isLawyer ? "" : "&view=1") + '" title="ดูความคืบหน้าการลงนาม">' + eyeIcon + "</a>";
  }

  global.ECMIS103Sign = {
    ADMIN_ROLE: ADMIN_ROLE,
    ADMIN_PAGE: ADMIN_PAGE,
    SIGN_PAGE: SIGN_PAGE,
    TRACKS: TRACKS,
    FLOWS: FLOWS,
    signerText: signerText,
    flowOf: flowOf,
    tracksOf: tracksOf,
    actionsFor: actionsFor,
    pendingKeys: pendingKeys,
    isInvolved: isInvolved,
    stageText: stageText,
    startPatch: startPatch,
    receive: receive,
    recordPaper: recordPaper,
    signLetter: signLetter,
    docSigner: docSigner,
    signedModels: signedModels,
    withSigner: withSigner,
    renderProgress: renderProgress,
    fillSignerSelect: fillSignerSelect,
    renderDoc: renderDoc,
    inboxButton: inboxButton,
  };
})(typeof window !== "undefined" ? window : globalThis);
