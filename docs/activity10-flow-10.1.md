# กระบวนงานความเห็นพนักงานอัยการ (10.1) — บทบาท · หน้า · ขั้น · สถานะ

> ปรับ: 2026-12-25 ตามผัง userflow V1.0.26 (รูป 10.1-1 ถึง 10.1-4) · ฉบับก่อนหน้า 2026-09-24 อยู่ในประวัติ git
> path โค้ดและหน้าอ้างอิงจาก `activity10/`
> ไฟล์คู่: [activity10-flow-10.2.md](activity10-flow-10.2.md) · [activity10-flow-10.3.md](activity10-flow-10.3.md) · [activity10-flow-10.2-appeal.md](activity10-flow-10.2-appeal.md)
>
> **แหล่งข้อมูล:** `assets/ecmis-activity10.js` (การเปลี่ยนสถานะหลัก), `assets/ecmis-10-1-inquiry.js` (สายไต่สวนเพิ่มเติม), `assets/ecmis-exec-route.js` (ช่วงผู้บริหาร), `assets/ecmis-10-1-steps.js` (แถบขั้นตอน), `01-work-inbox.html` (ปุ่มดำเนินการ)
> ทุกแถวที่มีหน้าเดินผ่านหน้าจอจริงแล้ว 2026-12-25 รวมทุกจุดส่งกลับ

## บทบาท

| Code key | บทบาท |
| --- | --- |
| `admin_legal` | ธุรการกองกฎหมาย |
| `dir_legal` | ผู้อำนวยการกองกฎหมาย |
| `group_director` | ผู้อำนวยการกลุ่มงานความเห็นแย้ง |
| `legal_officer` | นิติกรผู้รับผิดชอบสำนวน |
| `exec_admin` | ธุรการผู้บริหาร |
| `assist_sg` / `deputy_sg` / `secgen` | ผู้ช่วยเลขาธิการ / รองเลขาธิการ / เลขาธิการ (ธุรการผู้บริหารเลือก 1 คนเป็นผู้เสนอ) |
| `original_officer` | ผู้รับผิดชอบสำนวน (ไต่สวนเพิ่มเติม และเก็บผลชี้ขาดเข้าสำนวน) |
| `case_bureau_admin` | ธุรการกองบริหารคดี (รับเรื่องหลังแจ้งผลชี้ขาด) |

## ผังรวม

```mermaid
flowchart LR
  P02["02 ธุรการ รับหนังสือ"] --> P04["04 ผอ.กอง มอบหมาย"] --> P05["05 ผอ.กลุ่ม มอบหมาย"] --> P06["06 นิติกร ทำความเห็น"] --> P07{"07 ผอ.กลุ่ม ตรวจ"}
  P07 -. ส่งกลับ .-> P06
  P07 --> P08{"08 ผอ.กอง ลงนาม"}
  P08 -. ส่งกลับ .-> P06
  P08 --> P09["09 ธุรการ ออกเลขส่ง"] --> E1["exec-01 ธุรการผู้บริหาร รับ"] --> E2["exec-02 ผู้บริหาร 1 คน เสนอคณะกรรมการ"] --> M(["มติคณะกรรมการ ป.ป.ท."])
  M --> P13["13 นิติกร ร่างหนังสือ"] --> P14{"14 ผอ.กลุ่ม ตรวจ"}
  P14 -. ส่งกลับ .-> P13
  P14 --> P15{"15 ผอ.กอง ลงนาม"}
  P15 -. ส่งกลับ .-> P13
  P15 --> P16["16 ธุรการ ออกเลขส่ง"] --> E3["exec-01 รับ"] --> E4["exec-02 เสนอประธาน"] --> E5["exec-01 บันทึกการลงนาม ออกเลขส่ง"] --> P18["18 นิติกร ส่งหนังสือ"]
  P18 --> P19{"19 ธุรการ รับผลจากอัยการ"}
  P19 --> P20["20 ผอ.กอง มอบหมาย"] --> P21{"21 ผอ.กลุ่ม มอบหมาย"}
  P21 -- คำวินิจฉัยชี้ขาด --> P22["22 นิติกร บันทึกผล แจ้ง 2 หน่วย"]
  P22 --> P28A["28 ธุรการกองบริหารคดี รับเรื่อง"] --> Z(["สิ้นสุด"])
  P22 --> P28B["28 ผู้รับผิดชอบสำนวน เก็บเข้าสำนวน"] --> Z
  P21 -- คำสั่งไต่สวนเพิ่มเติม --> P23["23 นิติกร ร่างหนังสือ"] --> P24{"24 ผอ.กลุ่ม ตรวจ"}
  P24 -. ส่งกลับ .-> P23
  P24 --> P25{"25 ผอ.กอง ลงนาม"}
  P25 -. ส่งกลับ .-> P23
  P25 --> P26["26 ธุรการ ออกเลขส่ง"] --> P27["27 ผู้รับผิดชอบสำนวน ไต่สวนและส่งเอกสาร"] --> P19
```

## ช่วงที่ 1 — ทำความเห็นเสนอคณะกรรมการ (รูป 10.1-1)

| หน้า | บทบาท | สถานะก่อน → หลัง | ส่งกลับ |
| --- | --- | --- | --- |
| `02-board-intake.html` | `admin_legal` | (เรื่องใหม่) → `PENDING_DIRECTOR` | — |
| `03-prosecutor-doc.html` | ดูอย่างเดียว | ไม่เปลี่ยน | — |
| `04-legal-director-review.html` | `dir_legal` | `PENDING_DIRECTOR` → `PENDING_GROUP_DIRECTOR` | — |
| `05-group-director-review.html` | `group_director` | `PENDING_GROUP_DIRECTOR` → `DRAFTING_OPINION` | — |
| `06-officer-opinion.html` | `legal_officer` | `DRAFTING_OPINION` → `PENDING_GROUP_REVIEW` | — |
| `07-group-director-approval.html` | `group_director` | `PENDING_GROUP_REVIEW` → `PENDING_DIRECTOR_APPROVAL` | `DRAFTING_OPINION` (06) |
| `08-legal-director-approval.html` | `dir_legal` | `PENDING_DIRECTOR_APPROVAL` → `PENDING_DISPATCH` | `DRAFTING_OPINION` (06) |
| `09-legal-admin-dispatch.html` | `admin_legal` | `PENDING_DISPATCH` → `PENDING_DEPUTY_SG` | — |
| `exec-01-admin-receive.html` | `exec_admin` | `PENDING_DEPUTY_SG` คงเดิม ส่งให้ผู้เสนอที่เลือก | — |
| `exec-02-propose.html` | ผู้เสนอที่เลือก | `PENDING_DEPUTY_SG` → `PENDING_OFFICER_FINAL_DOC` (พร้อมมติ) | — |

ทุกจุดส่งกลับต้องระบุเหตุผล และผู้ร่างเห็นเหตุผลนั้นเมื่อเปิดเรื่องอีกครั้ง

## ช่วงที่ 2 — หนังสือแจ้งผลตามมติ (รูป 10.1-2)

| หน้า | บทบาท | สถานะก่อน → หลัง | ส่งกลับ |
| --- | --- | --- | --- |
| `13-officer-final-doc.html` | `legal_officer` | `PENDING_OFFICER_FINAL_DOC` → `PENDING_GROUP_FINAL_REVIEW` | — |
| `14-group-director-final-review.html` | `group_director` | `PENDING_GROUP_FINAL_REVIEW` → `PENDING_DIRECTOR_FINAL_REVIEW` | `PENDING_OFFICER_FINAL_DOC` (13) |
| `15-legal-director-final-review.html` | `dir_legal` | `PENDING_DIRECTOR_FINAL_REVIEW` → `PENDING_FINAL_DISPATCH_ROUND2` | `PENDING_OFFICER_FINAL_DOC` (13) |
| `16-legal-admin-final-dispatch.html` | `admin_legal` | `PENDING_FINAL_DISPATCH_ROUND2` → `SUBMITTED_TO_EXEC_ROUND2` | — |
| `exec-01` รับ → `exec-02` เสนอประธาน | `exec_admin` → ผู้เสนอ | `SUBMITTED_TO_EXEC_ROUND2` คงเดิม | — |
| `exec-01` บันทึกการลงนามและออกเลขส่ง | `exec_admin` | `SUBMITTED_TO_EXEC_ROUND2` → `PENDING_OFFICER_EXTERNAL_DISPATCH` | — |
| `18-officer-external-dispatch.html` | `legal_officer` | `PENDING_OFFICER_EXTERNAL_DISPATCH` → `DISPATCHED_TO_PROSECUTOR` เมื่อส่งครบทุกผู้รับ | — |

- **เห็นแย้ง:** ส่งอัยการสูงสุดและพนักงานอัยการ · **เห็นชอบ:** ส่งพนักงานอัยการ
- ทั้งสองทางไปรอผลที่หน้า 19 มติเห็นชอบไม่จบเรื่องที่หน้า 18

## ช่วงที่ 3 — ผลจากอัยการ (รูป 10.1-3)

| หน้า | บทบาท | สถานะก่อน → หลัง | ส่งกลับ |
| --- | --- | --- | --- |
| `19-legal-admin-oag-verdict-intake.html` | `admin_legal` | `DISPATCHED_TO_PROSECUTOR` → `PENDING_DIRECTOR_OAG_VERDICT_REVIEW` · เลือกประเภท: คำวินิจฉัยชี้ขาด / คำสั่งไต่สวนเพิ่มเติม | — |
| `20-legal-director-oag-verdict-review.html` | `dir_legal` | → `PENDING_GROUP_OAG_VERDICT_REVIEW` | — |
| `21-group-director-oag-verdict-review.html` | `group_director` | คำวินิจฉัย → `PENDING_OFFICER_FINAL_NOTIFICATION` · ไต่สวนเพิ่มเติม → `PENDING_OFFICER_INQUIRY_LETTER` | — |
| `22-officer-case-closed-notify.html` | `legal_officer` | `PENDING_OFFICER_FINAL_NOTIFICATION` → `COMPLETED_OAG_RESOLVED` แจ้งกองบริหารคดีและผู้รับผิดชอบสำนวนไต่สวน | — |
| `28-case-closing-receive.html` | `case_bureau_admin`, `original_officer` | `COMPLETED_OAG_RESOLVED` คงเดิม บันทึกการรับแยกแต่ละฝ่ายใน `closingReceipts` | — |
| `23-officer-inquiry-letter.html` | `legal_officer` | `PENDING_OFFICER_INQUIRY_LETTER` → `PENDING_GROUP_INQUIRY_REVIEW` | — |
| `24-group-director-inquiry-review.html` | `group_director` | `PENDING_GROUP_INQUIRY_REVIEW` → `PENDING_DIRECTOR_INQUIRY_SIGN` | `PENDING_OFFICER_INQUIRY_LETTER` (23) |
| `25-legal-director-inquiry-sign.html` | `dir_legal` | `PENDING_DIRECTOR_INQUIRY_SIGN` → `PENDING_INQUIRY_DISPATCH` | `PENDING_OFFICER_INQUIRY_LETTER` (23) |
| `26-legal-admin-inquiry-dispatch.html` | `admin_legal` | `PENDING_INQUIRY_DISPATCH` → `PENDING_CASE_OWNER_INQUIRY` | — |
| `27-case-owner-additional-inquiry.html` | `original_officer` | `PENDING_CASE_OWNER_INQUIRY` → `DISPATCHED_TO_PROSECUTOR` (วนกลับ 19 เก็บประวัติทุกรอบใน `inquiryRounds`) | — |

สำนวนตัวอย่าง: `คดี-100017` ถึง `คดี-100021/2569` อยู่ที่หน้า 23 ถึง 27 ตามลำดับ · `คดี-100022/2569` อยู่ที่หน้า 28 · `คดี-100007/2569` รอผลหลังมติเห็นชอบ

## ช่วงที่ 4 — กองบริหารคดี (รูป 10.1-4)

| กล่องในผัง | ต้นแบบปัจจุบัน |
| --- | --- |
| ธุรการกลุ่มงานบริหารคดีรับเรื่อง | **ยังไม่มีหน้า** |
| บันทึกคำพิพากษา | `verdict-form.html` |
| เก็บเข้าสำนวน / ข้อมูลสำหรับวิเคราะห์ | `registry.html`, `dasdbord.html` |

## หน้าที่ออกจากเส้นทาง

- `10-legal-admin-resolution.html`, `11-…`, `12-…` — มติส่งตรงถึงนิติกรที่หน้า 13
- `17-legal-admin-external-dispatch-receive.html` — ธุรการผู้บริหารออกเลขส่งแล้วส่งตรงถึงนิติกร เปิดหน้านี้จะพาไปหน้า 18

## TOR 10.1 — ส่วนที่เพิ่ม (ไม่มีหน้าใหม่ ไม่แก้ schema — mapping: [tor10-p1-db-flow-changes.md](tor10-p1-db-flow-changes.md) §2–§3, §7.6)

| TOR | ที่เพิ่ม | หน้า / ตำแหน่ง | DB (คอลัมน์เดิม) |
| --- | --- | --- | --- |
| 10.1.1.2 | โจทก์/จำเลย · เลขดำ/แดง · ศาล · อายุความ · หน่วยรับผิดชอบ (อ่านอย่างเดียว) + การ์ด "ข้อมูลสำนวน" | `02-board-intake` ขั้น 2 · หน้า 03–22 | `tlcc_plaintiff_ciphertext`, `tlcc_defendant_ciphertext`, `tlcc_black_no`, `tlcc_red_no`, `tlcc_court_name`, `tlcc_prescription_*` |
| 10.1.4 / 10.1.10.2–.4 | คำสั่ง/คำพิพากษารายชั้น (อัยการ/ชั้นต้น/อุทธรณ์/ฎีกา) + ไฟล์ | หน้า 18–22 popup "บันทึกคำสั่ง/คำพิพากษา" | `tbl_law_criminal_court_judgment` + `tbl_law_criminal_document` |
| 10.1.5 | ฟอร์มบันทึกมติ (ครั้งที่/วันที่/วาระ/ประเภท/ไฟล์) | `10-legal-admin-resolution` | `tbl_law_criminal_board_link` → `tbl_board_submission` (ต้องยืนยันช่องผลมติ) |
| 10.1.6 | แจ้งเตือนครบกำหนด/อายุความที่กระดิ่ง (แดง ≤7 วัน/≤30 วัน, เหลือง ≤15/≤90) อ่าน/ยังไม่อ่าน | ทุกหน้า (`ecmis-shell.js`) | คำนวณสด (ไม่มีตารางแจ้งเตือน) |
| 10.1.8 | รายงานผลตามมติ: **จัดกลุ่มตามการประชุม** (ครั้งที่/วันที่/วาระ + จำนวนทั้งหมด/ปิดแล้ว/กำลังดำเนินการ/เกินกำหนด) · แถวสำนวนขยายดู **รายการการดำเนินการหลังมติ** (ตามวันที่) · **เกินกำหนด 30 วัน** แสดงแดงเมื่อยังไม่ปิด · ตัวกรอง ปีงบฯ/ประเภทมติ/ครั้งที่/สถานะ · พิมพ์/Word/Excel | `01-work-inbox` มุมมอง "รายงานผลตามมติคณะกรรมการ" | query จากตารางมติ/สำนวน/หนังสือส่ง/คำพิพากษา/แจ้งภายใน (ไม่มีตารางประวัติ — ประกอบจากวันที่แต่ละขั้น) |
| 10.1.9 | แจ้งผลหน่วยงานภายในหลายหน่วย + ร่างหนังสือ · แท็บ "หนังสือแจ้งจากหน่วยงานอื่น" ฝั่งผู้รับ | หน้า 18–22 popup · `01-work-inbox` | `tbl_law_criminal_dispatch_recipient` (`tlcdr_recipient_type = 9`) |
| 10.1.10 / 10.1.10.8 | สารบบ: อสส./ศาลรายชั้น/มติ ต่อเอกสาร · **ค้นหาด้วยเลขดำ/แดงศาล, ผู้ร้องสอด, ผู้ฟ้อง/ผู้ถูกฟ้อง, เลขคำขอที่เกี่ยวข้อง** (ทั้งคิวงานและสารบบ) | `01-work-inbox` มุมมอง "สารบบ" | query (`tbl_law_criminal_court_judgment`, `_document`) |
| 10.1.11.1 / .4 | **"บันทึกผลวิเคราะห์" ต่อคำพิพากษา** (ประเด็นไม่บังคับ, สรุป, ผลวิเคราะห์*, ข้อเสนอแนะ, ไฟล์; ผู้บันทึกอัตโนมัติ) · "ดาวน์โหลดแม่แบบ" + "นำเข้าผลวิเคราะห์ (Excel)" 7 คอลัมน์ · เฉพาะสำนวนที่ชี้มูล (มีมติ) บทบาทสายกฎหมาย | หน้า 18–22 แผงคำพิพากษา | `tbl_law_criminal_judgment_analysis` (`tlcja_input_method` 1/2, …) |
| 10.1.11.2 / .3 / .5 | **แถบรายงานในสารบบ:** เชิงปริมาณ / เชิงคุณภาพ / สรุปสำนวนคดีในชั้นศาล + ปีงบฯ + พิมพ์/Word/Excel/PDF (PDF = หน้าต่างพิมพ์แล้วเลือก "บันทึกเป็น PDF") | `01-work-inbox` มุมมอง "สารบบ" | query (`tlcja_report_type` 1=ปริมาณ 2=คุณภาพ) |
| Upload | ทุกช่องแนบไฟล์รับ PDF, DOC, DOCX, XLS, XLSX, PNG, JPG, JPEG | ทุกหน้า | `tlad_mime_type` |

**ยังไม่อยู่ในรอบนี้:** สถิติ/แดชบอร์ด (10.1.10.7, 10.1.10.9)

## จุดที่ต้นแบบต่างจากผัง

1. ขั้นรับเรื่องของกองบริหารคดี (รูป 10.1-4) ยังไม่มีหน้า
2. ทางแยก "เคยเสนอแล้วหรือไม่" ที่สารบรรณกลาง (รูป 10.1-1) ไม่มีหน้าในต้นแบบ
3. หน้า 04 เลือกมอบหมายนิติกรโดยตรงได้ ซึ่งไม่มีในผัง (ของเดิม คงไว้)
4. มติคณะกรรมการเกิดจากป๊อปอัปที่เชื่อมกับระบบมติหลังผู้บริหารเสนอเรื่อง
