/* ECMIS — แฟ้มและชื่อเอกสารตอนออกเลขสารบรรณ (2026-12-24)
   ใส่ data-doc-file="send" (เลขส่ง) หรือ "receive" (เลขรับ) ที่ช่องเลข — ใช้คู่กับปุ่มออกเลขของหน้าเดิมได้ทุกแบบ
     data-doc-file-folder="..."  แฟ้มตั้งต้น (ไม่ใส่ = แฟ้มแรกในรายการ)
     data-doc-file-name="..."    ชื่อเอกสารตั้งต้น — เปลี่ยนภายหลังได้ด้วย setDefaults
     data-doc-file-to="<id>"     ช่องผู้รับของหน้า ใช้เป็นค่าตั้งต้นของ "ส่งไปที่"
     data-doc-file-to-text="..." ผู้รับตั้งต้น เมื่อหน้าไม่มีช่องผู้รับ
   ใต้ช่องเลขแสดงบรรทัดสรุป + ปุ่ม "แก้ไข" กดออกเลขได้ทันทีด้วยค่าตั้งต้น

   ECMISDocFile.read(inputId)           → { kind, folder, name, to?, no }
   ECMISDocFile.commit(inputId, caseId) บันทึกลง case.docFiling[inputId]
   ECMISDocFile.commitAll(caseId, step) บันทึกทุกช่องของหน้า (Activity102/103.advance เรียกให้แล้ว)
   ชื่อแฟ้มตามตารางตรวจโครงหัวข้อ Process บทที่ 2 (v7) — รหัสแฟ้มจริง (bucket_id) รอผู้ดูแลระบบสารบรรณ */
(function (global) {
  "use strict";
  if (global.ECMISDocFile) return;

  const FOLDERS = {
    send: ["แฟ้มทะเบียนส่ง (สำนวนคดี) กกม. ทะเบียนส่ง", "แฟ้มทะเบียนส่ง (ลับ) กกม. ทะเบียนส่ง"],
    receive: ["แฟ้มทะเบียนรับ (สำนวนคดี) กกม. ทะเบียนรับ", "แฟ้มทะเบียนรับ (ลับ) กกม. ทะเบียนรับ"],
  };
  const FOLDER_LABEL = { send: "แฟ้ม", receive: "แฟ้มปลายทาง" };
  const NAME_MAX = 200;
  const states = new Map(); /* inputId → { kind, defaults, edits, render } */

  /* --------------------------------------------------------------- ค่าที่ใช้ (ไม่แตะ DOM) */
  function clean(value) {
    return String(value == null ? "" : value).replace(/\s+/g, " ").trim().slice(0, NAME_MAX);
  }

  function pickFolder(kind, wanted, fallback) {
    const list = FOLDERS[kind];
    if (list.indexOf(wanted) >= 0) return wanted;
    return list.indexOf(fallback) >= 0 ? fallback : list[0];
  }

  /* ค่าที่ผู้ใช้แก้ → ค่าตั้งต้น → แฟ้มแรกในรายการ */
  function resolve(kind, defaults, edits) {
    const d = defaults || {};
    const e = edits || {};
    const out = {
      kind: kind,
      folder: pickFolder(kind, e.folder, d.folder),
      name: clean(e.name) || clean(d.name),
    };
    return kind === "send" ? Object.assign(out, { to: clean(e.to) || clean(d.to) }) : out;
  }

  function summaryText(kind, filing) {
    return [
      [FOLDER_LABEL[kind], filing.folder],
      ["ชื่อเอกสาร", filing.name],
      ["ส่งถึง", kind === "send" ? filing.to : ""],
    ]
      .filter(function (p) { return p[1]; })
      .map(function (p) { return p[0] + ": " + p[1]; })
      .join(" · ");
  }

  function save(caseId, inputId, filing) {
    const A = global.Activity10;
    const kase = A && A.getCaseById(caseId);
    if (!kase) return;
    const next = {};
    next[inputId] = filing;
    A.updateCase(caseId, { docFiling: Object.assign({}, kase.docFiling || {}, next) });
  }

  /* --------------------------------------------------------------- หน้าจอ */
  function node(tag, className, text) {
    const n = document.createElement(tag);
    if (className) n.className = className;
    if (text != null) n.textContent = text;
    return n;
  }

  function field(id, labelText, control) {
    const wrap = node("div", "df-field");
    const label = node("label", "", labelText);
    label.htmlFor = id;
    control.id = id;
    control.classList.add("form-control");
    wrap.appendChild(label);
    wrap.appendChild(control);
    return wrap;
  }

  function textControl(value) {
    const input = node("input");
    input.type = "text";
    input.maxLength = NAME_MAX;
    input.value = value || "";
    return input;
  }

  function folderControl(kind, value) {
    const select = node("select");
    FOLDERS[kind].forEach(function (name) {
      const o = node("option", "", name);
      o.value = name;
      o.selected = name === value;
      select.appendChild(o);
    });
    return select;
  }

  function recipientOf(input) {
    return input.dataset.docFileTo ? document.getElementById(input.dataset.docFileTo) : null;
  }

  /* ช่องเลือกที่เก็บรหัสไว้ใน value — แสดงข้อความของตัวเลือกแทน */
  function recipientText(el) {
    if (!el || !el.value) return "";
    if (el.tagName !== "SELECT") return el.value;
    const option = el.options[el.selectedIndex];
    return option ? option.textContent : "";
  }

  function defaultsOf(input) {
    return {
      folder: input.dataset.docFileFolder,
      name: input.dataset.docFileName,
      to: recipientText(recipientOf(input)) || input.dataset.docFileToText,
    };
  }

  function buildForm(state, inputId, onDone) {
    const now = resolve(state.kind, state.defaults(), state.edits);
    const form = node("div", "df-form");
    const folder = folderControl(state.kind, now.folder);
    const name = textControl(now.name);
    const to = state.kind === "send" ? textControl(now.to) : null;
    form.appendChild(field(inputId + "_dfFolder", FOLDER_LABEL[state.kind], folder));
    form.appendChild(field(inputId + "_dfName", "ชื่อเอกสาร", name));
    if (to) form.appendChild(field(inputId + "_dfTo", "ส่งถึง", to));
    const done = node("button", "btn btn-secondary df-done", "ตกลง");
    done.type = "button";
    done.addEventListener("click", function () {
      onDone({ folder: folder.value, name: name.value, to: to ? to.value : "" });
    });
    form.appendChild(done);
    return form;
  }

  function buildBox(input) {
    const box = node("div", "df-box");
    const line = node("div", "df-line");
    const text = node("span", "df-text");
    const edit = node("button", "df-edit", "แก้ไข");
    edit.type = "button";
    edit.setAttribute("aria-expanded", "false");
    line.appendChild(text);
    line.appendChild(edit);
    box.appendChild(line);
    (input.closest(".form-group") || input.parentNode).appendChild(box);
    return { box: box, text: text, edit: edit };
  }

  function attach(input) {
    const kind = input.dataset.docFile;
    if (!input.id || !FOLDERS[kind] || states.has(input.id)) return;
    const ui = buildBox(input);
    const state = { kind: kind, edits: {}, defaults: function () { return defaultsOf(input); } };
    state.render = function () {
      ui.text.textContent = summaryText(kind, resolve(kind, state.defaults(), state.edits));
    };

    let form = null;
    const closeForm = function () {
      if (form) form.remove();
      form = null;
      ui.edit.setAttribute("aria-expanded", "false");
    };
    ui.edit.addEventListener("click", function () {
      if (form) {
        closeForm();
        return;
      }
      form = buildForm(state, input.id, function (values) {
        state.edits = values;
        state.render();
        closeForm();
        ui.edit.focus();
      });
      ui.box.appendChild(form);
      ui.edit.setAttribute("aria-expanded", "true");
      form.querySelector("select").focus();
    });

    const toEl = recipientOf(input);
    if (toEl) toEl.addEventListener("change", state.render);
    states.set(input.id, state);
    state.render();
  }

  function attachAll() {
    document.querySelectorAll("input[data-doc-file]").forEach(attach);
  }

  /* เปลี่ยนแฟ้ม/ชื่อเอกสารตั้งต้นตามข้อมูลสำนวน (ค่าที่ผู้ใช้แก้ไว้แล้วไม่ถูกทับ) */
  function setDefaults(inputId, defaults) {
    const input = document.getElementById(inputId);
    if (!input) return;
    if (defaults.folder != null) input.dataset.docFileFolder = defaults.folder;
    if (defaults.name != null) input.dataset.docFileName = defaults.name;
    attach(input);
    const state = states.get(inputId);
    if (state) state.render();
  }

  function read(inputId) {
    const state = states.get(inputId);
    const input = document.getElementById(inputId);
    if (!state || !input) return null;
    return Object.assign(resolve(state.kind, state.defaults(), state.edits), { no: clean(input.value) });
  }

  function commit(inputId, caseId) {
    const filing = read(inputId);
    if (filing && filing.no) save(caseId, inputId, filing);
  }

  /* step นำหน้าชื่อช่อง กันเลขของต่างขั้นตอนที่ใช้ id ช่องเดียวกันทับกัน */
  function commitAll(caseId, step) {
    states.forEach(function (state, inputId) {
      const filing = read(inputId);
      if (filing && filing.no) save(caseId, step ? step + ":" + inputId : inputId, filing);
    });
  }

  global.ECMISDocFile = {
    FOLDERS: FOLDERS,
    resolve: resolve,
    summaryText: summaryText,
    save: save,
    setDefaults: setDefaults,
    read: read,
    commit: commit,
    commitAll: commitAll,
    attachAll: attachAll,
  };

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", attachAll);
    else attachAll();
  }
})(typeof window !== "undefined" ? window : globalThis);
