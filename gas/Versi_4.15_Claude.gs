// #################################################################################
// VERSI 4.15 - CLAUDE  (SCRIPT AKUN A: email & validasi)
// Perubahan dari 4.14: aturan provinsi "Luar Yuridiksi 管轄外" DIHAPUS hanya untuk layanan makanan (sheet 外食).
// - Perawat lansia (介護 / Batch6（介護）) tetap memakai aturan provinsi seperti sebelumnya.
// - Aturan lain di 外食 (umur, duplikat, "Tidak Memenuhi Syarat") tidak diubah.
// - Baris lama di 外食 yang sudah berstatus "Luar Yuridiksi" tidak diubah otomatis (kosongkan kolom F manual bila perlu).
// Bagian lain identik dengan 4.14.
// =================================================================================
// 🚀 1. AUTO-INSTALLER: FUNGSI UNTUK MEMASANG SEMUA TRIGGER
// =================================================================================
function INSTALL_SEMUA_TRIGGER() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const triggersLama = ScriptApp.getProjectTriggers();

  for (let i = 0; i < triggersLama.length; i++) {
    ScriptApp.deleteTrigger(triggersLama[i]);
  }

  // Trigger Utama
  ScriptApp.newTrigger("masterFormSubmit").forSpreadsheet(ss).onFormSubmit().create();

  // Trigger Pengingat (Reminder)
  ScriptApp.newTrigger("auto_ReminderBelumPesanWawancara").timeBased().atHour(6).everyDays(1).create();
  ScriptApp.newTrigger("auto_ReminderFormLanjutan").timeBased().atHour(19).everyDays(1).create();
  ScriptApp.newTrigger("auto_ReminderBelumPesanInterview").timeBased().atHour(21).everyDays(1).create();

  // Trigger Antrean Psikotes & Sinkronisasi Kalender
  ScriptApp.newTrigger("prosesAntreanEmailPsikotes").timeBased().everyMinutes(10).create();
  // (Sinkron kalender dijalankan oleh script akun B)

  // 🔴 TRIGGER SENSOR CQI (ON CHANGE) - SESUAI SISTEM ASLI ANDA
  ScriptApp.newTrigger("auto_ListenForSync").forSpreadsheet(ss).onChange().create();
  // Jaring pengaman CQI: nilai & kirim hasil tiap 10 menit walau onChange tidak terpicu
  ScriptApp.newTrigger("auto_PollCQI").timeBased().everyMinutes(10).create();
  // V4.12: jaring pengaman email pendaftaran + reminder "hari terakhir" psikotes CQI (kolom BW)
  ScriptApp.newTrigger("auto_PollEmailPendaftaran").timeBased().everyMinutes(10).create();
  ScriptApp.newTrigger("auto_ReminderHariTerakhirCQI").timeBased().atHour(8).everyDays(1).create();
  ScriptApp.newTrigger("auto_ReminderHariTerakhirCQI").timeBased().atHour(13).everyDays(1).create();

  SpreadsheetApp.getActiveSpreadsheet().toast("Semua pemicu berhasil dipasang. Sensor AutoTrigger aktif!", "✅ INSTALL SUKSES", 10);
}

// =================================================================================
// 👑 2. MASTER TRIGGER & KONFIGURASI GLOBAL
// =================================================================================
const TARGET_SHEETS_ALT = ["介護", "Batch6（介護）", "外食", "Tridarma高校"];
const TZ = "Asia/Jakarta";

const EMAIL_FOOTER =
  "<br><br>Best regards,<br>" +
  "<b>Enrollment Promotion Department</b><br>" +
  "PT Onodera User Run Indonesia<br><br>" +
  "Whatsapp : 0811 6888 8844<br>" +
  "Universitas Sari Mutiara Indonesia<br>" +
  "Jl. Kapten Muslim No.79, Helvetia Tengah,<br>" +
  "Medan Helvetia, Kota Medan,<br>" +
  "Sumatera Utara 20124";

function masterFormSubmit(e) {
  if (!e || !e.range) return;
  const sheet = e.range.getSheet();
  const sheetName = sheet.getName();
  const row = e.range.getRow();

  if (!sheetName.includes("介護") && !sheetName.includes("外食")) return;

  try { jalankanLogikaPengecekan(sheet, row, row); } catch (err) { Logger.log("Error Validasi: " + err); }
  try {
    if (sheetName.includes("介護")) sendSheetRowToMeta_(sheet, row, false);
    else if (sheetName.includes("外食")) processLeocRow_(sheet, row, { forceResend: false });
  } catch (err) { Logger.log("Error Meta CAPI: " + err); }
  try { jadwalkanEmailPendaftaran(); } catch (err) { Logger.log("Error Jadwal Email: " + err); }
}

function onEdit(e) {
  if (!e || !e.range) return;
  const sheet = e.range.getSheet();
  const sheetName = sheet.getName();
  if (!sheetName.includes("介護") && !sheetName.includes("外食")) return;

  const range = e.range;
  const colStart = range.getColumn();
  const colEnd = range.getLastColumn();

  if ((colStart <= 20 && colEnd >= 20) || (colStart <= 24 && colEnd >= 24) ||
      (colStart <= 27 && colEnd >= 27) || (colStart <= 30 && colEnd >= 30) ||
      (colStart <= 35 && colEnd >= 35) || (colStart <= 36 && colEnd >= 36) ||
      (colStart <= 37 && colEnd >= 37)) {
    jalankanLogikaPengecekan(sheet, range.getRow(), range.getLastRow());
  }
  catatTanggalCQI(e);
}

// =================================================================================
// 🛠️ 3. FUNGSI VALIDASI LOGIKA FORM AWAL (UMUR, PROVINSI, DUPLIKAT)
// =================================================================================
function jalankanLogikaPengecekan(sheet, rowStart, rowEnd) {
  const sheetName = sheet.getName();
  const lastRow = sheet.getLastRow();

  let allEmails = [];
  if (lastRow >= 3) {
    allEmails = sheet.getRange(3, 30, lastRow - 2, 1).getValues().map(val => val[0].toString().trim().toLowerCase());
  }

  const allowedProvinces = ["aceh", "sumatera utara", "sumatera barat", "riau", "kepulauan riau", "jambi"];
  const data = sheet.getRange(rowStart, 1, rowEnd - rowStart + 1, 37).getValues();
  const statusUpdates = [];
  let adaUpdate = false;

  for (let r = 0; r < data.length; r++) {
    let rowData = data[r];
    let rowIndex = rowStart + r;
    if (rowIndex < 3) { statusUpdates.push([rowData[5]]); continue; }

    let ageValue = String(rowData[19] || "");
    let provValue = String(rowData[26] || "").trim().toLowerCase();
    let emailValue = String(rowData[29] || "").trim().toLowerCase();
    let status = "";

    if (sheetName.includes("外食")) {
      let valAI = String(rowData[34] || "").trim().toLowerCase();
      let valAJ = String(rowData[35] || "").trim().toLowerCase();
      let valAK = String(rowData[36] || "").trim().toLowerCase();
      if (valAI.includes("tidak bisa") || valAJ.includes("tidak bisa") || valAK.includes("tidak bisa")) {
        status = "Tidak Memenuhi Syarat / 条件不一致";
      }
    }

    if (status === "" && emailValue !== "") {
      let firstIndex = allEmails.indexOf(emailValue);
      if (firstIndex !== -1 && firstIndex < (rowIndex - 3)) status = "Duplikat 重複者";
    }

    if (status === "") {
      let ageMatch = ageValue.match(/\d+/);
      if (ageMatch) {
        let age = parseInt(ageMatch[0], 10);
        if (age > 28 || age <= 16) status = "Tidak termasuk CQI対象外";
      }
    }

    // V4.15: aturan "Luar Yuridiksi" TIDAK berlaku untuk layanan makanan (sheet 外食). Perawat lansia (介護) tetap dicek.
    if (status === "" && !sheetName.includes("外食")) {
      let provValid = false;
      for (let p of allowedProvinces) {
        if (provValue.includes(p)) { provValid = true; break; }
      }
      if (!provValid && provValue !== "") status = "Luar Yuridiksi 管轄外";
    }

    let currentF = String(rowData[5]).trim();
    if (currentF.includes("LULUS") || currentF.includes("合格") || currentF.includes("SEDANG")) {
      status = currentF;
    }

    let finalStatus = status !== "" ? status : rowData[5];
    if (finalStatus !== rowData[5]) adaUpdate = true;
    statusUpdates.push([finalStatus]);
  }

  if (adaUpdate) {
    sheet.getRange(rowStart, 6, statusUpdates.length, 1).setValues(statusUpdates);
  }
}

// =================================================================================
// 📧 4. EMAIL PENDAFTARAN AWAL
// =================================================================================
function jadwalkanEmailPendaftaran() {
  const funcEmailForm = "auto_kirimEmailPendaftaran";
  // V4.12: trigger lama yang macet/kedaluwarsa tidak lagi memblokir; hapus lalu buat yang baru
  ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === funcEmailForm) ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger(funcEmailForm).timeBased().after(5 * 60 * 1000).create();
}

function auto_kirimEmailPendaftaran() {
  ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === "auto_kirimEmailPendaftaran") ScriptApp.deleteTrigger(t); });
  jalankanDenganLock_("Email Pendaftaran Awal", kirimEmailPendaftaranInti_);
}
// V4.12: jaring pengaman tiap 10 menit (nama berbeda agar tidak ikut terhapus oleh fungsi di atas)
function auto_PollEmailPendaftaran() { jalankanDenganLock_("Email Pendaftaran Awal (poll)", kirimEmailPendaftaranInti_); }

// Jalankan dengan kunci agar tidak dobel; error dicatat ke LOG_EMAIL_GAGAL lalu dilempar ulang
function jalankanDenganLock_(label, fn) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) return undefined;
  try { return fn(); }
  catch (e) { try { catatLogGagal("SISTEM", "-", "-", label, e.message); } catch (e2) {} throw e; }
  finally { lock.releaseLock(); }
}

function kirimEmailPendaftaranInti_() {
  const t0 = Date.now();
  if (MailApp.getRemainingDailyQuota() < 5) return;
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  for (let s = 0; s < TARGET_SHEETS_ALT.length; s++) {
    const sheet = ss.getSheetByName(TARGET_SHEETS_ALT[s]); if (!sheet) continue;
    const lastRow = sheet.getLastRow(); if (lastRow < 3) continue;
    const data = sheet.getRange(3, 1, lastRow - 2, 76).getValues();

    for (let i = 0; i < data.length; i++) {
      if (Date.now() - t0 > 270000) return;   // sisa dilanjutkan oleh poll berikutnya
      const row = data[i];
      const statusF = String(row[5] || "").trim();
      const nama = String(row[20] || "").trim();
      const email = String(row[29] || "").trim();
      const stempel = row[75];

      if (nama !== "" && email !== "" && (!stempel || stempel === "")) {
        let subject = "", htmlMessage = "", kirimEmail = false;

        if (statusF === "") {
          subject = "Pendaftaran Diterima - OUR Blooming Academy Medan";
          htmlMessage = "Yth. Sdr. <b>" + nama + "</b>,<br><br>Terima kasih telah mendaftar di <b>OUR Blooming Academy Medan</b>.<br><br>Tahapan seleksi:<br>1. <b>Psikotes</b><br>2. <b>Interview 1</b><br>3. <b>Interview 2</b><br><br><b>TAHAP 1: PSIKOTES</b><br>Link Psikotes akan dikirimkan ke email Anda dari <b>testguide@hr-cqi.com</b> setiap hari kerja pukul <b>10:00 WIB</b>.<br><br><b>⚠️ PERHATIAN:</b> Link ujian hanya berlaku 3 hari.<br><br>Kami tunggu partisipasi Anda.";
          kirimEmail = true;
        } else if (statusF.includes("Duplikat") || statusF.includes("重複者")) {
          subject = "Pemberitahuan Pendaftaran - OUR Blooming Academy Medan";
          htmlMessage = "Yth. Sdr. <b>" + nama + "</b>,<br><br>Sistem kami mendeteksi bahwa Anda sudah pernah mengisi data pendaftaran sebelumnya.<br><br>Mohon untuk <b>tidak mengisi data lain kembali</b> kecuali ada instruksi lebih lanjut dari pihak kami.<br><br>Terima kasih atas kerja samanya.";
          kirimEmail = true;
        } else if (statusF.includes("CQI対象外")) {
          subject = "Informasi Pendaftaran - OUR Blooming Academy Medan";
          htmlMessage = "Yth. Sdr. <b>" + nama + "</b>,<br><br>Terima kasih atas ketertarikan Anda untuk mendaftar di OUR Blooming Academy Medan.<br><br>Kami memohon maaf yang sebesar-besarnya, namun berdasarkan data yang Anda berikan, usia Anda saat ini berada di luar batas kriteria persyaratan yang telah kami tetapkan.<br><br>Oleh karena itu, kami belum bisa memproses pendaftaran Anda lebih lanjut pada kesempatan kali ini. Semoga Anda senantiasa sukses dalam langkah karier selanjutnya.";
          kirimEmail = true;
        } else if (statusF.includes("Luar Yuridiksi") || statusF.includes("管轄外")) {
          subject = "Informasi Pendaftaran (Domisili) - OUR Blooming Academy Medan";
          htmlMessage = "Yth. Sdr. <b>" + nama + "</b>,<br><br>Terima kasih telah mendaftar di OUR Blooming Academy Medan.<br><br>Untuk wilayah Medan, kami memprioritaskan pendaftar dari wilayah Yuridiksi Kedubes Jepang di Medan yaitu: <b>Aceh, Sumatera Utara, Sumatera Barat, Riau, Kepulauan Riau, dan Jambi</b>.<br><br>Untuk di luar provinsi di atas, silakan mendaftar di OUR Jakarta melalui Instagram: <a href='https://www.instagram.com/onoderauserrun.id'>@onoderauserrun.id</a>.<br><br><b>Namun, Anda masih bisa mendaftar di Medan dengan syarat:</b><br>1. Bisa datang ke Medan untuk mengikuti rangkaian program.<br>2. Saat mengurus Visa nanti, Anda harus mengurus di Kedubes Jepang sesuai domisili asli Anda.<br><br>Jika Anda bersedia memenuhi syarat tersebut, silakan balas email ini untuk konfirmasi.";
          kirimEmail = true;
        } else if (statusF.includes("Tidak Memenuhi Syarat") || statusF.includes("条件不一致")) {
          subject = "Informasi Pendaftaran Program LEOC - OUR Blooming Academy Medan";
          htmlMessage = "Yth. Sdr. <b>" + nama + "</b>,<br><br>Terima kasih atas pendaftaran Anda di OUR Blooming Academy Medan untuk program Layanan Makanan (LEOC).<br><br>Berdasarkan jawaban formulir, Anda menyatakan tidak bisa memenuhi beberapa persyaratan operasional wajib. Kami informasikan kembali bahwa:<br><br><b>Tugas & Ketentuan Kerja Utama:</b><br><ul><li><b>Mengolah bahan makanan non-halal</b><br>Menyentuh, mengolah, mencicipi, memakan, hingga menelan bahan baku makanan yang mengandung unsur non-halal, sesuai standar kerja dapur/restoran di Jepang.</li><li><b>Jam kerja dapur yang padat</b><br>Jadwal operasional dapur/layanan makanan bersifat kontinu, sehingga peserta perlu bersedia tidak menjalankan ibadah puasa selama jam kerja berlangsung.</li><li><b>Seragam kerja standar dapur</b><br>Standar keselamatan dan higienitas dapur mewajibkan seragam kerja tanpa penutup kepala/hijab selama bertugas.</li></ul>Ketiga poin di atas adalah bagian tetap dari pekerjaan dan tidak dapat dinegosiasikan atau dikecualikan bagi siapa pun yang mengambil posisi Layanan Makanan.<br><br>Oleh karena itu, dengan sangat menyesal kami tidak dapat memproses pendaftaran Anda lebih lanjut untuk program ini. Terima kasih atas pengertian Anda.";
          kirimEmail = true;
        }

        if (kirimEmail) {
          try {
            GmailApp.sendEmail(email, subject, "Buka email ini menggunakan HTML.", { name: "OUR Blooming Academy", htmlBody: htmlMessage + EMAIL_FOOTER });
          } catch (e) { catatLogGagal(sheet.getName(), nama, email, "Email Pendaftaran Awal", e.message); }
        }
        sheet.getRange(i + 3, 76).setValue(new Date());
        Utilities.sleep(500);
      }
    }
  }
}

// =================================================================================
// 📢 5. SISTEM ESTAFET REMINDER (7 MALAM, 9 MALAM, 6 PAGI)
// =================================================================================
function auto_ReminderFormLanjutan() { eksekusiReminderEstafet("resume_ReminderFormLanjutan"); }
function resume_ReminderFormLanjutan() { deleteTempTriggers("resume_ReminderFormLanjutan"); eksekusiReminderEstafet("resume_ReminderFormLanjutan"); }
function auto_ReminderBelumPesanInterview() { eksekusiBelumInterviewEstafet("resume_ReminderBelumPesanInterview"); }
function resume_ReminderBelumPesanInterview() { deleteTempTriggers("resume_ReminderBelumPesanInterview"); eksekusiBelumInterviewEstafet("resume_ReminderBelumPesanInterview"); }
function auto_ReminderBelumPesanWawancara() { eksekusiBelumWawancaraEstafet("resume_ReminderBelumPesanWawancara"); }
function resume_ReminderBelumPesanWawancara() { deleteTempTriggers("resume_ReminderBelumPesanWawancara"); eksekusiBelumWawancaraEstafet("resume_ReminderBelumPesanWawancara"); }

function deleteTempTriggers(funcName) { ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === funcName) ScriptApp.deleteTrigger(t); }); }
function isInterviewDatePast(dateString) {
  if (!dateString) return false;
  const parts = dateString.split('/');
  if (parts.length === 3) {
    const today = new Date(Utilities.formatDate(new Date(), TZ, "yyyy-MM-dd"));
    return new Date(parts[2], parts[1] - 1, parts[0]) <= today;
  } return false;
}

function eksekusiReminderEstafet(triggerName) {
  if (MailApp.getRemainingDailyQuota() < 5) return;
  const ss = SpreadsheetApp.getActiveSpreadsheet(); const MAX = 60; let sent = 0;
  const formattedDate = Utilities.formatDate(new Date(), TZ, "yyyy-MM-dd");

  for (let s = 0; s < TARGET_SHEETS_ALT.length; s++) {
    const sheet = ss.getSheetByName(TARGET_SHEETS_ALT[s]); if (!sheet) continue;
    const lastRow = sheet.getLastRow(); if (lastRow < 3) continue;
    const data = sheet.getRange(3, 1, lastRow - 2, 80).getValues();

    for (let i = 0; i < data.length; i++) {
      if (sent >= MAX) { ScriptApp.newTrigger(triggerName).timeBased().after(5 * 60 * 1000).create(); return; }
      const row = data[i]; const rIdx = i + 3;
      const isValid = (String(row[2]).trim().toUpperCase() !== "HOLD" && String(row[2]).trim().toUpperCase() !== "CASE CLOSED");

      if (isValid && (String(row[5]).trim() === "LULUS 合格済み") && String(row[29] || "").trim() !== "" && (String(row[39]).trim() === "") && isInterviewDatePast(String(row[6]).trim())) {
        const sBZ = (row[77] instanceof Date) ? Utilities.formatDate(row[77], TZ, "yyyy-MM-dd") : String(row[77] || "").trim();
        const sCA = (row[78] instanceof Date) ? Utilities.formatDate(row[78], TZ, "yyyy-MM-dd") : String(row[78] || "").trim();
        const sCB = (row[79] instanceof Date) ? Utilities.formatDate(row[79], TZ, "yyyy-MM-dd") : String(row[79] || "").trim();
        let tgt = 0;
        if (sBZ !== formattedDate && sCA !== formattedDate && sCB !== formattedDate) {
          if (sBZ === "") tgt = 78; else if (sCA === "") tgt = 79; else if (sCB === "") tgt = 80;
        }
        if (tgt !== 0) {
          try {
            const htmlMessage = "Yth. <b>" + String(row[20]).trim() + "</b>,<br><br>Terimakasih sudah interview. Tapi pendaftaran <b>BELUM SELESAI</b>.<br><br>Mohon segera isi form LANJUTAN: <a href='https://docs.google.com/forms/d/e/1FAIpQLSfgBBDTrrzoNbxMBmonazGDK5VrQaBdmcbikv18Ea1noSHcxw/viewform'>Klik di sini</a><br><br>Jika ingin cancel: <a href='https://forms.gle/gM4RcjuLSf73FSKL6'>Form Cancel</a>" + EMAIL_FOOTER;
            GmailApp.sendEmail(String(row[29]).trim(), "Pendaftaran BELUM selesai - OUR Blooming Academy", "Buka HTML", { name: "OUR Blooming Academy", htmlBody: htmlMessage });
            sheet.getRange(rIdx, tgt).setValue(formattedDate); sent++; Utilities.sleep(1000);
          } catch (e) { catatLogGagal(sheet.getName(), String(row[20]).trim(), String(row[29]).trim(), "Reminder 7 Malam", e.message); }
        }
      }
    }
  }
}

function eksekusiBelumInterviewEstafet(triggerName) { jalankanEstafet(triggerName, 85, 21, true); }
function eksekusiBelumWawancaraEstafet(triggerName) { jalankanEstafet(triggerName, 81, 6, false); }

function jalankanEstafet(triggerName, readCol, modeType, checkFormKosong) {
  if (MailApp.getRemainingDailyQuota() < 5) return;
  const ss = SpreadsheetApp.getActiveSpreadsheet(); const MAX = 60; let sent = 0;
  const todayOnlyDate = new Date(Utilities.formatDate(new Date(), TZ, "yyyy-MM-dd"));
  const formattedDate = Utilities.formatDate(new Date(), TZ, "yyyy-MM-dd");

  for (let s = 0; s < TARGET_SHEETS_ALT.length; s++) {
    const sheet = ss.getSheetByName(TARGET_SHEETS_ALT[s]); if (!sheet) continue;
    const isKaigo = sheet.getName().includes("介護");
    const linkInterview = isKaigo ? "https://interview-lansia.scnainder.workers.dev/" : "https://interview.scnainder.workers.dev/";
    const lastRow = sheet.getLastRow(); if (lastRow < 3) continue;
    const data = sheet.getRange(3, 1, lastRow - 2, readCol).getValues();

    for (let i = 0; i < data.length; i++) {
      if (sent >= MAX) { ScriptApp.newTrigger(triggerName).timeBased().after(5 * 60 * 1000).create(); return; }
      const row = data[i]; const email = String(row[29] || "").trim();
      let is21Days = false;
      if (row[69]) {
        let dateBR = (row[69] instanceof Date) ? row[69] : new Date(row[69]);
        if (!isNaN(dateBR.valueOf())) {
          dateBR = new Date(Utilities.formatDate(dateBR, TZ, "yyyy-MM-dd"));
          if (Math.floor((todayOnlyDate.getTime() - dateBR.getTime()) / 86400000) < 21) is21Days = true;
        }
      }
      const isValidStatus = (String(row[2]).trim().toUpperCase() !== "HOLD" && String(row[2]).trim().toUpperCase() !== "CASE CLOSED");
      const isLulus = (String(row[5]).trim() === "LULUS 合格済み");
      const isJadwalKosong = (String(row[6]).trim() === "");
      const kondisiForm = checkFormKosong ? (String(row[39]).trim() === "") : (String(row[39]).trim() !== "");

      if (isValidStatus && isLulus && isJadwalKosong && kondisiForm && is21Days && email !== "") {
        if (modeType === 21) {
          const sBY = (row[76] instanceof Date) ? Utilities.formatDate(row[76], TZ, "yyyy-MM-dd") : String(row[76] || "").trim();
          const sCD = (row[81] instanceof Date) ? Utilities.formatDate(row[81], TZ, "yyyy-MM-dd") : String(row[81] || "").trim();
          const sCE = (row[82] instanceof Date) ? Utilities.formatDate(row[82], TZ, "yyyy-MM-dd") : String(row[82] || "").trim();
          let tgt = 0, step = 0;
          if (sBY !== formattedDate && sCD !== formattedDate && sCE !== formattedDate) {
            if (sBY === "") { tgt = 77; step = 1; } else if (sCD === "") { tgt = 82; step = 2; } else if (sCE === "") { tgt = 83; step = 3; }
          }
          if (tgt !== 0) {
            try {
              const baseHtml = "Halo <b>" + String(row[20]).trim() + "</b>,<br><br>Anda belum menyelesaikan pendaftaran. Silakan lanjutkan pendaftaran:<br>1. <a href='https://docs.google.com/forms/d/e/1FAIpQLSfgBBDTrrzoNbxMBmonazGDK5VrQaBdmcbikv18Ea1noSHcxw/viewform'>Isi Form Lanjutan</a><br>2. <a href='" + linkInterview + "'>Pesan Jadwal Interview</a><br><br>Jika ingin Cancel => <a href='https://forms.gle/gM4RcjuLSf73FSKL6'>Form Cancel</a>";
              GmailApp.sendEmail(email, step === 3 ? "❗PANGGILAN TERAKHIR: Lanjut Pendaftaran" : "Masih Mau Lanjut Pendaftaran?", "Buka HTML", { name: "OUR Blooming Academy", htmlBody: baseHtml + EMAIL_FOOTER });
              sheet.getRange(i + 3, tgt).setValue(formattedDate); sent++; Utilities.sleep(1000);
            } catch (e) { catatLogGagal(sheet.getName(), String(row[20]).trim(), email, "Reminder 9 Malam", e.message); }
          }
        } else {
          const sCC = (row[80] instanceof Date) ? Utilities.formatDate(row[80], TZ, "yyyy-MM-dd") : String(row[80] || "").trim();
          if (sCC === "") {
            try {
              const baseHtml = "Halo <b>" + String(row[20]).trim() + "</b>,<br><br>Anda belum memesan jadwal wawancara.<br>Pesan disini => <a href='" + linkInterview + "'>Pesan Jadwal Wawancara</a><br><br>Jika ingin Cancel => <a href='https://forms.gle/gM4RcjuLSf73FSKL6'>Form Cancel</a>";
              GmailApp.sendEmail(email, "Belum Pesan Jadwal Wawancara - OUR Blooming Academy", "Buka HTML", { name: "OUR Blooming Academy", htmlBody: baseHtml + EMAIL_FOOTER });
              sheet.getRange(i + 3, 81).setValue(formattedDate); sent++; Utilities.sleep(1000);
            } catch (e) { catatLogGagal(sheet.getName(), String(row[20]).trim(), email, "Reminder 6 Pagi", e.message); }
          }
        }
      }
    }
  }
}

// =================================================================================
// 🧠 6. SENSOR CQI DARI SHEET LAIN (AUTOTRIGGER) & KIRIM HASIL (BU/73)
// =================================================================================
// Fungsi ini dipanggil otomatis ketika ada perubahan (onChange) dari script luar!
function auto_ListenForSync() { jalankanCQI_(false); }   // dipicu perubahan (onChange)
function auto_PollCQI() { jalankanCQI_(true); }          // dipicu berkala tiap 10 menit (jaring pengaman)

function jalankanCQI_(paksaKirim) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) return;
  try {
    const props = PropertiesService.getScriptProperties();
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("AutoTrigger");
    let a1Berubah = false;
    if (sh) {
      const val = sh.getRange("A1").getValue();
      if (val && String(val) !== props.getProperty("LAST_SYNC")) { props.setProperty("LAST_SYNC", String(val)); a1Berubah = true; }
    }
    // 1. Nilai skor kolom E -> status LULUS/TIDAK LULUS di kolom F (TIDAK lagi bergantung pada AutoTrigger!A1)
    const berubah = evaluasiStatusLulusCQI();
    // 2. Kirim email hasil bila ada yang baru dinilai, A1 berubah, atau dipanggil poller
    if (paksaKirim || berubah > 0 || a1Berubah) prosesAntreanHasilCQI("resume_HasilCQI");
  } finally { lock.releaseLock(); }
}

function resume_HasilCQI() {
  ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === "resume_HasilCQI") ScriptApp.deleteTrigger(t); });
  prosesAntreanHasilCQI("resume_HasilCQI");
}

// Mengembalikan jumlah baris yang dinilai. Hanya menulis sel F yang berubah.
function evaluasiStatusLulusCQI() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let total = 0;
  for (const s of TARGET_SHEETS_ALT) {
    const sheet = ss.getSheetByName(s); if (!sheet) continue;
    const n = sheet.getLastRow() - 2; if (n < 1) continue;

    const data = sheet.getRange(3, 5, n, 2).getValues();
    const formulaF = sheet.getRange(3, 6, n, 1).getFormulas();

    for (let i = 0; i < n; i++) {
      const scoreStr = String(data[i][0]).trim();
      const currentStatus = String(data[i][1]).trim();
      if (!scoreStr.includes("/") || !currentStatus.toUpperCase().includes("SEDANG")) continue;
      if (formulaF[i][0] !== "") continue;

      const parts = scoreStr.split("/").map(x => String(x).trim());
      // Skor kosong / belum terisi (mis. "0/0/0/0" atau "///") = belum dinilai, JANGAN diputuskan
      const kosong = parts.slice(1, 4).every(x => x === "" || x === "0");
      if (kosong) continue;

      const p2 = parseFloat(parts[1]) || 0;
      const p3 = parseFloat(parts[2]) || 0;
      const p4 = parseFloat(parts[3]) || 0;
      const newStatus = (p2 <= 4.0 || p3 >= 2 || p4 >= 2) ? "TIDAK LULUS 不合格" : "LULUS 合格済み";
      try {
        sheet.getRange(i + 3, 6).setValue(newStatus);
        total++;
      } catch (e) {
        catatLogGagal(s, "Baris " + (i + 3), scoreStr, "Evaluasi CQI: gagal tulis kolom F", e.message);
      }
    }
  }
  return total;
}

// 🔍 DIAGNOSA CQI: menu OUR Tools -> "Cek CQI". Hasil di sheet DIAG_CQI
function cekCQI() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const out = [];
  out.push(["A. TRIGGER TERPASANG DI PROJECT INI", "", "", "", ""]);
  out.push(["Fungsi", "Jenis", "", "", ""]);
  const tr = ScriptApp.getProjectTriggers();
  tr.forEach(t => out.push([t.getHandlerFunction(), String(t.getEventType()), "", "", ""]));
  const adaL = tr.some(t => t.getHandlerFunction() === "auto_ListenForSync");
  const adaP = tr.some(t => t.getHandlerFunction() === "auto_PollCQI");
  out.push([adaL ? "OK: auto_ListenForSync ada" : "MASALAH: auto_ListenForSync TIDAK ada -> jalankan INSTALL_SEMUA_TRIGGER", "", "", "", ""]);
  out.push([adaP ? "OK: auto_PollCQI ada" : "MASALAH: auto_PollCQI TIDAK ada -> jalankan INSTALL_SEMUA_TRIGGER", "", "", "", ""]);

  const at = ss.getSheetByName("AutoTrigger");
  out.push(["", "", "", "", ""]);
  out.push(["B. SHEET AutoTrigger", "", "", "", ""]);
  out.push(["A1 sekarang", at ? String(at.getRange("A1").getValue()) : "(sheet AutoTrigger tidak ada)", "LAST_SYNC", String(PropertiesService.getScriptProperties().getProperty("LAST_SYNC")), ""]);

  out.push(["", "", "", "", ""]);
  out.push(["C. RINGKASAN KOLOM E (skor) vs F (status) PER SHEET", "", "", "", ""]);
  out.push(["Sheet", "Skor terisi (E ada '/')", "F = SEDANG (menunggu dinilai)", "F = LULUS / TIDAK LULUS", "Sudah dinilai, email belum terkirim"]);
  const macet = [];
  for (const nm of TARGET_SHEETS_ALT) {
    const sh = ss.getSheetByName(nm); if (!sh) continue;
    const n = sh.getLastRow() - 2; if (n < 1) continue;
    const d = sh.getRange(3, 1, n, 75).getValues();
    let skor = 0, sedang = 0, selesai = 0, belumEmail = 0;
    for (let i = 0; i < n; i++) {
      const e = String(d[i][4]).trim(), f = String(d[i][5]).trim();
      const adaSkor = e.includes("/");
      if (adaSkor) skor++;
      const fu = f.toUpperCase();
      if (adaSkor && fu.includes("SEDANG")) sedang++;
      const fin = f.includes("LULUS") || f.includes("合格");
      if (fin) { selesai++; if (String(d[i][72]).trim() === "" && String(d[i][6]).trim() === "" && String(d[i][29]).trim() !== "") belumEmail++; }
      if (adaSkor && !fin && !fu.includes("SEDANG") && macet.length < 30) macet.push([nm, i + 3, String(d[i][20]).trim(), e, f === "" ? "(kosong)" : f]);
    }
    out.push([nm, skor, sedang, selesai, belumEmail]);
  }
  out.push(["", "", "", "", ""]);
  out.push(["D. SKOR ADA TAPI STATUS F BUKAN 'SEDANG...' -> TIDAK AKAN DINILAI (maks 30)", "", "", "", ""]);
  out.push(["Sheet", "Baris", "Nama", "Skor (E)", "Status (F)"]);
  macet.forEach(r => out.push(r));

  let sh = ss.getSheetByName("DIAG_CQI");
  if (!sh) sh = ss.insertSheet("DIAG_CQI"); else sh.clear();
  sh.getRange(1, 1, out.length, 5).setValues(out);
  sh.setColumnWidths(1, 5, 230);
  ss.setActiveSheet(sh);
  SpreadsheetApp.getUi().alert("✅ Diagnosa CQI selesai. Lihat sheet DIAG_CQI.");
}

function prosesCQISekarang() {
  jalankanCQI_(true);
  SpreadsheetApp.getUi().alert("✅ Proses CQI (penilaian + email hasil) selesai dijalankan.");
}

function prosesAntreanHasilCQI(triggerName) {
  if (MailApp.getRemainingDailyQuota() < 5) return;
  const ss = SpreadsheetApp.getActiveSpreadsheet(); const MAX = 40; let sent = 0;

  for (let s = 0; s < TARGET_SHEETS_ALT.length; s++) {
    const sheet = ss.getSheetByName(TARGET_SHEETS_ALT[s]); if (!sheet) continue;
    const isKaigo = sheet.getName().includes("介護");
    const linkInterview = isKaigo ? "https://interview-lansia.scnainder.workers.dev/" : "https://interview.scnainder.workers.dev/";
    const lastRow = sheet.getLastRow(); if (lastRow < 3) continue;
    const data = sheet.getRange(3, 1, lastRow - 2, 75).getValues();

    for (let i = 0; i < data.length; i++) {
      if (sent >= MAX) {
        if (triggerName) ScriptApp.newTrigger(triggerName).timeBased().after(2 * 60 * 1000).create();
        return;
      }
      const row = data[i];
      const statusCQI = String(row[5] || "");
      const email = String(row[29] || "").trim();
      const stempelNotif = row[72]; // BU (73)
      const nama = String(row[20] || "").trim();
      const scoreCQI = String(row[4] || "").trim();

      if ((stempelNotif !== "" && stempelNotif != null) || email === "" || String(row[6]).trim() !== "") continue;

      let subject = "", htmlMessage = "", kirim = false;
      if (statusCQI.includes("TIDAK LULUS") || statusCQI.includes("不合格")) {
         subject = "Pengumuman Hasil Psikotes - TIDAK LULUS";
         htmlMessage = "Yth. Sdr. <b>" + nama + "</b>,<br><br>Terima kasih atas partisipasi dalam mengikuti Psikotes Medan.<br>Berdasarkan hasil penilaian, saudara dinyatakan tidak memenuhi kriteria kelulusan pada tahap Psikotes.<br><br>Dengan mempertimbangkan hasil tersebut, kami mohon maaf bahwa tidak bisa melanjutkan saudara ke tahap proses berikutnya.<br>Keputusan ini tentu tidak mengurangi apresiasi kami atas waktu, usaha, serta antusiasme yang telah saudara tunjukkan.<br><br>Kami berharap saudara senantiasa diberikan kesehatan dan kesuksesan dalam langkah karier ke depan.";
         kirim = true;
      } else if (statusCQI.includes("LULUS") || statusCQI.includes("合格")) {
         subject = "Pengumuman Hasil Psikotes CQI - LULUS - OUR Blooming Academy Medan";
         htmlMessage = "Halo kak <b>" + nama + "</b>,<br><br>Selamat Anda telah dinyatakan lulus Psikotes CQI dengan score <b>\"" + scoreCQI + "\"</b>.<br><br>Untuk tahap selanjutnya : <b>Interview 1.</b><br><br><b>⚠️ PERHATIAN PENTING : DILARANG input Form dan Pesan jadwal interview jika SUDAH PERNAH mengisi dan memesan interview. Cukup 1 kali saja.</b><br><br>Sebelum interview persiapkan berikut ini :<br><br>1. Isi form lanjutan disini => <a href='https://docs.google.com/forms/d/e/1FAIpQLSfgBBDTrrzoNbxMBmonazGDK5VrQaBdmcbikv18Ea1noSHcxw/viewform'>Klik di sini</a><br>2. Pesan jadwal interview disini => <a href='" + linkInterview + "'>Klik di sini</a><br>3. Sebelum interview, HARUS memahami OUR Blooming Academy dengan melihat Instagram atau di sini : <a href='https://our.scnainder.workers.dev'>https://our.scnainder.workers.dev</a><br><br>Mohon diselesaikan 3 hal diatas sebelum mengikuti interview.<br><br>Terimakasih.";
         kirim = true;
      }

      if (kirim) {
        try {
          GmailApp.sendEmail(email, subject, "Buka email menggunakan HTML.", { name: "OUR Blooming Academy", htmlBody: htmlMessage + EMAIL_FOOTER });
          sheet.getRange(i + 3, 73).setValue(new Date()); sent++; Utilities.sleep(1000);
        } catch (e) { catatLogGagal(sheet.getName(), nama, email, "Pengumuman Hasil CQI", e.message); }
      }
    }
  }
}

// 7. SENSOR CETAK TANGGAL MULA UJIAN (DIKIRIM LINK) -> BV (74)
function catatTanggalCQI(e) {
  const sheet = e.range.getSheet(); if (!sheet.getName().includes("介護") && !sheet.getName().includes("外食")) return;
  const startCol = e.range.getColumn(); const numCols = e.range.getNumColumns();
  if (startCol <= 6 && (startCol + numCols - 1) >= 6) {
    const numRows = e.range.getNumRows(); const startRow = e.range.getRow();
    const formattedDate = Utilities.formatDate(new Date(), TZ, "yyyy-MM-dd");
    const editedValues = e.range.getValues();
    const dataBT = sheet.getRange(startRow, 72, numRows, 1).getValues();
    let adaPerubahan = false;
    for (let r = 0; r < numRows; r++) {
      if (String(editedValues[r][6 - startCol] || "").trim().toUpperCase().startsWith("SEDANG MENGERJAKAN")) {
        if (dataBT[r][0] === "") { dataBT[r][0] = formattedDate; adaPerubahan = true; }
      }
    }
    if (adaPerubahan) sheet.getRange(startRow, 72, numRows, 1).setValues(dataBT);
  }
}

function prosesAntreanEmailPsikotes() {
  if (MailApp.getRemainingDailyQuota() < 5) return;
  const ss = SpreadsheetApp.getActiveSpreadsheet(); const MAX_KIRIM = 40; let jumlahTerkirim = 0;
  for (let s = 0; s < TARGET_SHEETS_ALT.length; s++) {
    const sheet = ss.getSheetByName(TARGET_SHEETS_ALT[s]); if (!sheet) continue;
    const lastRow = sheet.getLastRow(); if (lastRow < 3) continue;
    const data = sheet.getRange(3, 1, lastRow - 2, 75).getValues();

    for (let i = 0; i < data.length; i++) {
      if (jumlahTerkirim >= MAX_KIRIM) return;
      const row = data[i]; const email = String(row[29] || "").trim();

      if ((String(row[5] || "").toUpperCase().startsWith("SEDANG") || row[71] !== "") && email !== "" && (row[73] === "" || !row[73])) {
        try {
          const htmlMessage = "Halo <b>" + String(row[20] || "").trim() + "</b>,<br><br>Tahap selanjutnya adalah <b>PSIKOTEST</b>.<br><br>Email link ujian akan dikirimkan dari: <b>testguide@hr-cqi.com</b><br><br>Mohon segera dikerjakan. Silakan cek kotak masuk atau folder SPAM Anda." + EMAIL_FOOTER;
          GmailApp.sendEmail(email, "Informasi Tahap Psikotest - OUR Blooming Academy", "Buka HTML", { name: "Tim Rekrutmen OUR", htmlBody: htmlMessage });
          sheet.getRange(i + 3, 74).setValue(new Date()); jumlahTerkirim++; Utilities.sleep(1000);
        } catch (err) { catatLogGagal(sheet.getName(), String(row[20]).trim(), email, "Email Link Psikotes", err.message); }
      }
    }
  }
}

// =================================================================================
// 📅 8. SINKRONISASI KALENDER -> DIPINDAH KE SCRIPT AKUN B (lihat file Versi_4.4_Claude_AKUN-B_SinkronKalender.gs)
// Script akun A tidak punya akses ke kalender interviewer, jadi bagian ini dihapus dari sini.
// =================================================================================

// 🔗 9. META CONVERSIONS API (CAPI)
// =================================================================================
const META_CONFIG = { PIXEL_ID: '4441109292802290', API_VERSION: 'v25.0', EVENT_NAME: 'Lead', ACTION_SOURCE: 'other', COUNTRY_CODE: 'id', DEFAULT_PHONE_PREFIX: '62', COL_SENT_FLAG: 86 };

function formatPhoneMeta(rawPhone) {
  let p = String(rawPhone || '').replace(/\D/g, '');
  if (p.startsWith('00')) p = p.slice(2);
  else if (p.startsWith('0')) p = META_CONFIG.DEFAULT_PHONE_PREFIX + p.slice(1);
  else if (p.startsWith('8')) p = META_CONFIG.DEFAULT_PHONE_PREFIX + p;
  return p;
}

// V4.10: bangun data pencocokan Meta dari kolom form (nama=U, provinsi=AA, email=AD, telepon=AC; jenis kelamin & tanggal lahir
// dicari lewat JUDUL kolom, cadangan W dan X). Semua di-hash SHA-256.
function bersihkanNamaMeta_(v) {
  return String(v || "").toLowerCase().replace(/[^\p{L}\s]/gu, " ").replace(/\s+/g, " ").trim();
}

// Cari kolom "Jenis Kelamin" dan "Tanggal Lahir" lewat judul di baris 1-2. Mengembalikan indeks 0-based.
function cariKolomMeta_(sheet) {
  const hasil = { ge: -1, db: -1 };
  try {
    const lastCol = Math.max(sheet.getLastColumn(), 40);
    const h = sheet.getRange(1, 1, 2, lastCol).getDisplayValues();
    for (let r = 0; r < h.length; r++) {
      for (let c = 0; c < h[r].length; c++) {
        const t = String(h[r][c] || "").toLowerCase();
        if (hasil.ge < 0 && (t.includes("jenis kelamin") || t.includes("性別"))) hasil.ge = c;
        if (hasil.db < 0 && (t.includes("tanggal lahir") || t.includes("生年月日"))) hasil.db = c;
      }
    }
  } catch (e) { Logger.log("cariKolomMeta_: " + e.message); }
  if (hasil.ge < 0) hasil.ge = 22;   // cadangan: kolom W
  if (hasil.db < 0) hasil.db = 23;   // cadangan: kolom X
  return hasil;
}

// "Perempuan" -> "f", "Laki-laki" -> "m"; selain itu kosong (tidak dikirim)
function gunakanGenderMeta_(v) {
  const t = String(v || "").toLowerCase();
  if (t.includes("perempuan") || t.includes("wanita") || t.includes("女")) return "f";
  if (t.includes("laki") || t.includes("pria") || t.includes("男")) return "m";
  return "";
}

// "18/04/2006" (atau 2006/04/18) -> "20060418"; selain itu kosong
function gunakanTglLahirMeta_(v) {
  const t = String(v || "").trim();
  let m = t.match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/);
  let d, mo, y;
  if (m) { d = m[1]; mo = m[2]; y = m[3]; }
  else {
    m = t.match(/(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})/);
    if (!m) return "";
    y = m[1]; mo = m[2]; d = m[3];
  }
  d = ("0" + d).slice(-2); mo = ("0" + mo).slice(-2);
  if (+mo < 1 || +mo > 12 || +d < 1 || +d > 31 || +y < 1900 || +y > 2100) return "";
  return y + mo + d;
}

function bangunUserDataMeta_(rowData, email, phone, sheet) {
  const userData = { country: [sha256_(META_CONFIG.COUNTRY_CODE)] };
  if (email) { userData.em = [sha256_(email)]; userData.external_id = [sha256_(email)]; }
  if (phone) userData.ph = [sha256_(phone)];

  const parts = bersihkanNamaMeta_(rowData[20]).split(" ").filter(x => x);   // kolom U = nama
  if (parts.length >= 1) userData.fn = [sha256_(parts[0])];
  if (parts.length >= 2) userData.ln = [sha256_(parts[parts.length - 1])];

  const prov = String(rowData[26] || "").toLowerCase().replace(/[^\p{L}]/gu, "");  // kolom AA = provinsi
  if (prov) userData.st = [sha256_(prov)];

  const kol = cariKolomMeta_(sheet);
  const ge = gunakanGenderMeta_(rowData[kol.ge]);
  if (ge) userData.ge = [sha256_(ge)];
  const db = gunakanTglLahirMeta_(rowData[kol.db]);
  if (db) userData.db = [sha256_(db)];
  return userData;
}

// V4.13: tracking Meta dari kolom CI (indeks 86). Isi kolom: eid=...&fbp=...&fbc=...&ua=...(url-encoded)&url=...(url-encoded)&ts=...
const KOLOM_TRACKING_META_IDX = 86;   // kolom CI

function parseTrackingMeta_(raw) {
  const out = {};
  const s = String(raw || "").trim();
  if (!s) return out;
  s.split("&").forEach(p => {
    const i = p.indexOf("=");
    if (i < 1) return;
    const k = p.slice(0, i).trim().toLowerCase();
    let v = p.slice(i + 1);
    if (k === "ua" || k === "url") v = v.replace(/\+/g, " ");   // form-urlencoded: + = spasi (hanya ua & url)
    try { out[k] = decodeURIComponent(v); } catch (e) { out[k] = v; }
  });
  return out;
}

// Menambahkan fbc, fbp, user agent, url asal, dan event_id ke event Meta. fbc/fbp/UA TIDAK di-hash (sesuai aturan Meta).
function terapkanTrackingMeta_(event, rowData) {
  const t = parseTrackingMeta_(rowData[KOLOM_TRACKING_META_IDX]);
  const pola = /^fb\.\d+\.\d+\..+$/;
  if (t.fbc && pola.test(t.fbc)) event.user_data.fbc = t.fbc;
  if (t.fbp && pola.test(t.fbp)) event.user_data.fbp = t.fbp;
  if (t.ua) event.user_data.client_user_agent = t.ua.slice(0, 1000);
  if (t.url && /^https?:\/\//i.test(t.url)) event.event_source_url = t.url.slice(0, 1000);
  if (t.eid && /^[\w\-.:]{3,100}$/.test(t.eid)) event.event_id = t.eid;
  return event;
}

function sendSheetRowToMeta_(sheet, rowNumber) {
  const rowData = sheet.getRange(rowNumber, 1, 1, Math.max(sheet.getLastColumn(), 87)).getDisplayValues()[0];
  const email = String(rowData[29] || '').trim().toLowerCase();
  const phone = formatPhoneMeta(rowData[28]);
  if (!email && !phone) return;

  const userData = bangunUserDataMeta_(rowData, email, phone, sheet);

  const event = { event_name: META_CONFIG.EVENT_NAME, event_time: Math.floor(Date.now() / 1000), action_source: META_CONFIG.ACTION_SOURCE, user_data: userData, custom_data: { content_category: 'Perawat' } };
  terapkanTrackingMeta_(event, rowData);
  try {
    const token = PropertiesService.getScriptProperties().getProperty('META_ACCESS_TOKEN');
    const res = UrlFetchApp.fetch('https://graph.facebook.com/' + META_CONFIG.API_VERSION + '/' + META_CONFIG.PIXEL_ID + '/events?access_token=' + token, { method: 'post', contentType: 'application/json', payload: JSON.stringify({ data: [event] }), muteHttpExceptions: true });
    if (res.getResponseCode() !== 200) Logger.log('CAPI Kaigo Error: ' + res.getContentText());
  } catch(e) { Logger.log('CAPI Fetch Fail: ' + e.message); }
}

function processLeocRow_(sheet, rowNumber, options) {
  options = options || {};
  const displayRow = sheet.getRange(rowNumber, 1, 1, Math.max(sheet.getLastColumn(), 87)).getDisplayValues()[0];

  if (String(displayRow[34]).trim() !== 'Ya, bisa.' || String(displayRow[35]).trim() !== 'Ya, bisa.' || String(displayRow[36]).trim() !== 'Ya, bisa.') return;
  if (String(displayRow[85]).trim() && !options.forceResend) return;

  const email = String(displayRow[29]).trim().toLowerCase();
  const phone = formatPhoneMeta(displayRow[28]);
  if (!email && !phone) return;

  const userData = bangunUserDataMeta_(displayRow, email, phone, sheet);

  const event = { event_name: META_CONFIG.EVENT_NAME, event_time: Math.floor(Date.now() / 1000), action_source: META_CONFIG.ACTION_SOURCE, user_data: userData, custom_data: { content_category: 'LEOC' } };
  terapkanTrackingMeta_(event, displayRow);

  try {
    const token = PropertiesService.getScriptProperties().getProperty('META_ACCESS_TOKEN');
    const res = UrlFetchApp.fetch('https://graph.facebook.com/' + META_CONFIG.API_VERSION + '/' + META_CONFIG.PIXEL_ID + '/events?access_token=' + token, { method: 'post', contentType: 'application/json', payload: JSON.stringify({ data: [event] }), muteHttpExceptions: true });

    if (res.getResponseCode() === 200) {
      sheet.getRange(rowNumber, 86).setValue('SENT ' + Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss'));
    } else {
      Logger.log('CAPI LEOC Error: ' + res.getContentText());
    }
  } catch(e) { Logger.log('CAPI Fetch Fail: ' + e.message); }
}

function sha256_(value) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(value || '').trim().toLowerCase(), Utilities.Charset.UTF_8).map(b => ((b < 0 ? b + 256 : b).toString(16)).padStart(2, '0')).join('');
}

// =================================================================================
// 🚨 10. SISTEM PENCATATAN ERROR & ALAT MANUAL (OUR TOOLS DIKEMBALIKAN)
// =================================================================================
function catatLogGagal(sheetName, nama, email, tipeEmail, errorMsg) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let logSheet = ss.getSheetByName("LOG_EMAIL_GAGAL");
  if (!logSheet) {
    logSheet = ss.insertSheet("LOG_EMAIL_GAGAL");
    logSheet.appendRow(["Tanggal Waktu", "Sheet Asal", "Nama", "Email", "Jenis Email", "Pesan Error"]);
    logSheet.getRange("A1:F1").setFontWeight("bold").setBackground("#ffcccc");
    logSheet.setFrozenRows(1);
  }
  const waktu = Utilities.formatDate(new Date(), TZ, "yyyy-MM-dd HH:mm:ss");
  logSheet.appendRow([waktu, sheetName, nama, email, tipeEmail, errorMsg]);
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu('⚙️ OUR Tools')
    .addItem('CQI Score Update', 'updateKolomDKosong')
    .addItem('CQI Email Hasil (Lulus/Gagal)', 'kirimEmailHasilCQI')
    .addItem('CQI Reminder Hari Terakhir (Manual)', 'kirimReminderHariTerakhirManual')
    .addItem('Sync Tanggal Mulai CQI', 'updateCQISendDate')
    .addItem('▶ Proses CQI Sekarang', 'prosesCQISekarang')
    .addItem('🔍 Cek CQI', 'cekCQI')
    .addToUi();
}

function convertTimezone(dateValue, sourceTZ, targetTZ) {
  if (!dateValue || !(dateValue instanceof Date)) return dateValue;
  return new Date(Utilities.formatDate(dateValue, sourceTZ, "yyyy-MM-dd HH:mm:ss"));
}

function kirimEmailHasilCQI() {
  prosesAntreanHasilCQI("resume_HasilCQI");
  SpreadsheetApp.getUi().alert("✅ Pengiriman batch hasil CQI sedang diproses di latar belakang.");
}

// =================================================================================
// ⏰ V4.12: REMINDER "HARI TERAKHIR" PSIKOTES CQI -> tanggal terkirim dicatat di kolom BW (75)
// Syarat: kolom F berisi "SEDANG MENGERJAKAN" dan hari ini = tanggal kolom BT (72) + 3 hari, BW masih kosong.
// =================================================================================
function auto_ReminderHariTerakhirCQI() { jalankanDenganLock_("Reminder Hari Terakhir CQI", kirimReminderHariTerakhirCQI_); }

function kirimReminderHariTerakhirManual() {
  const r = jalankanDenganLock_("Reminder Hari Terakhir CQI (manual)", kirimReminderHariTerakhirCQI_) || { terkirim: 0, tanpaBT: 0 };
  SpreadsheetApp.getUi().alert("✅ Reminder hari terakhir terkirim: " + r.terkirim +
    "\n\nCatatan: " + r.tanpaBT + " baris berstatus SEDANG MENGERJAKAN tidak punya tanggal di kolom BT, jadi tidak bisa dihitung 3 harinya." +
    "\n(Gunakan menu 'Sync Tanggal Mulai CQI' atau isi kolom BT.)");
}

// Ubah isi sel tanggal (Date / "2026-11-16" / "16/11/2026") menjadi "yyyy-MM-dd"; kosong bila tidak terbaca
function tglKeYmd_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, TZ, "yyyy-MM-dd");
  const t = String(v == null ? "" : v).trim();
  let m = t.match(/(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})/);
  if (m) return m[1] + "-" + ("0" + m[2]).slice(-2) + "-" + ("0" + m[3]).slice(-2);
  m = t.match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/);
  if (m) return m[3] + "-" + ("0" + m[2]).slice(-2) + "-" + ("0" + m[1]).slice(-2);
  return "";
}
function selisihHari_(ymdA, ymdB) {   // A - B dalam hari
  return Math.round((new Date(ymdA + "T00:00:00Z") - new Date(ymdB + "T00:00:00Z")) / 86400000);
}

// Tulis stempel tanggal; kolom bertipe (Tabel) kadang menolak teks -> coba objek Date
function tulisStempel_(sheet, row, col, ymd) {
  const cell = sheet.getRange(row, col);
  try { cell.setValue(ymd); return true; } catch (e1) {}
  try { cell.setValue(new Date(ymd + "T00:00:00Z")); return true; } catch (e2) {}
  return false;
}

function kirimReminderHariTerakhirCQI_() {
  const hasil = { terkirim: 0, tanpaBT: 0 };
  if (MailApp.getRemainingDailyQuota() < 5) return hasil;
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const props = PropertiesService.getScriptProperties();
  const hariIni = Utilities.formatDate(new Date(), TZ, "yyyy-MM-dd");
  const t0 = Date.now(); const MAX = 60;

  for (const nm of TARGET_SHEETS_ALT) {
    const sheet = ss.getSheetByName(nm); if (!sheet) continue;
    const n = sheet.getLastRow() - 2; if (n < 1) continue;
    const data = sheet.getRange(3, 1, n, 75).getValues();

    for (let i = 0; i < n; i++) {
      if (hasil.terkirim >= MAX || Date.now() - t0 > 270000) return hasil;
      const row = data[i];
      const st = String(row[2]).trim().toUpperCase();
      if (st === "HOLD" || st === "CASE CLOSED") continue;
      if (!String(row[5]).toUpperCase().includes("SEDANG MENGERJAKAN")) continue;   // kolom F
      const email = String(row[29] || "").trim();
      if (!email) continue;
      if (String(row[74]).trim() !== "") continue;                                  // BW sudah terisi
      const bt = tglKeYmd_(row[71]);                                                // BT = tanggal mulai ujian
      if (!bt) { hasil.tanpaBT++; continue; }
      if (selisihHari_(hariIni, bt) !== 3) continue;

      // Cadangan anti-dobel bila stempel BW gagal tertulis
      const kunci = "HT|" + nm + "|" + email.toLowerCase() + "|" + bt;
      if (props.getProperty(kunci)) continue;

      const nama = String(row[20] || "").trim();
      const html = "Halo <b>" + nama + "</b>,<br><br>" +
        "<b>Apa itu CQI?</b><br>" +
        "CQI adalah tes kepribadian online yang dipakai perusahaan untuk menilai pelamar dari luar negeri. Tes ini melihat seberapa cocok kamu dengan budaya kerja di Jepang dan seberapa mudah kamu beradaptasi dengan budaya baru. " +
        "Soalnya pilihan ganda, dikerjakan lewat web sekitar 25 menit, dan tersedia dalam bahasa Indonesia. " +
        "Info lengkap: <a href='https://hr-cqi.net/concept/cqi/'>https://hr-cqi.net/concept/cqi/</a><br><br>" +
        "<b>Hari ini hari terakhir kamu bisa mengerjakan PSIKOTEST.</b> Jika sampai batas waktu tidak mengerjakan, maka NAMA kamu akan di blokir oleh sistem sehingga tidak bisa mengerjakan di kemudian hari.<br><br>" +
        "Segera kerjakan, cari email dari <b>testguide@hr-cqi.com</b> baik di inbox atau di spam.<br><br>" +
        "Balas pesan ini jika tidak menemukan.";
      try {
        GmailApp.sendEmail(email, "HARI TERAKHIR MENGERJAKAN PSIKOTEST CQI", "Buka email ini menggunakan HTML.", { name: "OUR Blooming Academy", htmlBody: html + EMAIL_FOOTER });
        props.setProperty(kunci, hariIni);
        if (!tulisStempel_(sheet, i + 3, 75, hariIni)) catatLogGagal(nm, nama, email, "Reminder Hari Terakhir CQI: email terkirim tapi BW gagal diisi", "setValue ditolak");
        hasil.terkirim++; Utilities.sleep(1000);
      } catch (e) { catatLogGagal(nm, nama, email, "Reminder Hari Terakhir CQI", e.message); }
    }
  }
  return hasil;
}

// V4.12: TIDAK lagi dipanggil dari menu (digantikan auto_ReminderHariTerakhirCQI). Dibiarkan untuk rujukan/rollback.
function sendCQIReminderEmails() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const today = new Date(); const todayString = Utilities.formatDate(today, TZ, "yyyy-MM-dd");
  let validDates = [];
  for (let d = 1; d <= 3; d++) {
    let pastDate = new Date(today); pastDate.setDate(today.getDate() - d);
    validDates.push(Utilities.formatDate(pastDate, TZ, "yyyy-MM-dd"));
  }

  let emailsSent = 0;
  for (let s = 0; s < TARGET_SHEETS_ALT.length; s++) {
    let sheet = ss.getSheetByName(TARGET_SHEETS_ALT[s]); if (!sheet) continue;
    let lastRow = sheet.getLastRow(); if (lastRow < 3) continue;

    let data = sheet.getRange(3, 1, lastRow - 2, 75).getValues();
    for (let i = 0; i < data.length; i++) {
      let email = data[i][29], bqValue = data[i][69], bsValue = data[i][71], bvValue = data[i][74];
      if (!email || email === "" || (bqValue !== "" && bqValue != null) || (bvValue !== "" && bvValue != null)) continue;

      let bsDateString = (bsValue instanceof Date) ? Utilities.formatDate(bsValue, TZ, "yyyy-MM-dd") :
                         (typeof bsValue === "string" && bsValue.length >= 10) ? bsValue.substring(0, 10) : "";

      if (validDates.includes(bsDateString)) {
        try {
          GmailApp.sendEmail(email, "OUR Blooming Academy Medan - Anda Belum Mengerjakan Psikotest", "Buka HTML", { name: "OUR Blooming Academy", htmlBody: `Halo <b>${data[i][20]}</b>,<br><br>Kemarin sudah kami kirimkan soal PSIKOTEST dari email testguide@hr-cqi.com<br>Mohon di cek inbox/SPAM.<br>Mohon SEGERA kerjakan Psikotestnya, karena jika tidak, Anda tidak bisa mengikuti seleksi kami.<br>` + EMAIL_FOOTER });
          sheet.getRange(i + 3, 75).setValue(todayString); emailsSent++; Utilities.sleep(1000);
        } catch (e) { catatLogGagal(sheet.getName(), data[i][20], email, "Reminder CQI (Manual)", e.message); }
      }
    }
  }
  SpreadsheetApp.getUi().alert("✅ " + emailsSent + " Email Reminder CQI berhasil dikirim.");
}

// Fungsi Tarik Manual jika Sync Macet
function updateKolomDKosong() {
  const targetSheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Batch6（介護）");
  const sourceSpreadsheet = SpreadsheetApp.openById("1EByHOzOVajPOEbh4X-0NzVnQvbX93rxfb-ibFEehElw");
  const sourceSheet = sourceSpreadsheet.getSheetByName("シート1");
  const sourceData = sourceSheet.getDataRange().getValues();
  const dataMap = {};
  const SOURCE_TZ = "Asia/Tokyo"; const TARGET_TZ = "Asia/Jakarta";

  for (let i = 1; i < sourceData.length; i++) {
    const email = String(sourceData[i][2] || "").toLowerCase().trim();
    if (email !== "") {
      dataMap[email] = {
        dValue: String(sourceData[i][30]||"0") + "/" + String(sourceData[i][42]||"0") + "/" + String(sourceData[i][47]||"0") + "/" + String(sourceData[i][48]||"0"),
        bqValue: convertTimezone(sourceData[i][17], SOURCE_TZ, TARGET_TZ),
        brValue: convertTimezone(sourceData[i][18], SOURCE_TZ, TARGET_TZ)
      };
    }
  }

  const startRow = 3; const numRows = targetSheet.getLastRow() - startRow + 1;
  if (numRows <= 0) return;

  const emailValues = targetSheet.getRange(startRow, 30, numRows, 1).getValues();
  const dRange = targetSheet.getRange(startRow, 5, numRows, 1); const dValues = dRange.getValues();
  const bqRange = targetSheet.getRange(startRow, 70, numRows, 1); const bqValues = bqRange.getValues();
  const brRange = targetSheet.getRange(startRow, 71, numRows, 1); const brValues = brRange.getValues();

  for (let j = 0; j < emailValues.length; j++) {
    const targetEmail = String(emailValues[j][0] || "").toLowerCase().trim();
    if (targetEmail !== "" && dataMap[targetEmail] !== undefined) {
      if (String(dValues[j][0]).trim() === "") dValues[j][0] = dataMap[targetEmail].dValue;
      if (String(bqValues[j][0]).trim() === "") bqValues[j][0] = dataMap[targetEmail].bqValue;
      if (String(brValues[j][0]).trim() === "") brValues[j][0] = dataMap[targetEmail].brValue;
    }
  }
  dRange.setValues(dValues); bqRange.setValues(bqValues); brRange.setValues(brValues);

  // Jangan lupa Hitung Status setelah data ditarik manual!
  evaluasiStatusLulusCQI();
  SpreadsheetApp.getUi().alert("✅ Update CQI Score selesai!");
}

function updateCQISendDate() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName("Batch6（介護）");
  const sourceSs = SpreadsheetApp.openById("17LEkxhxIuof-v74jaaAZtUoGkbr9hj7m3rd8crgkgi0");
  const sourceSheet = sourceSs.getSheetByName("シート1");
  const sourceData = sourceSheet.getDataRange().getValues();
  const emailDateMap = {};

  for (let i = 1; i < sourceData.length; i++) {
    const email = String(sourceData[i][0] || "").toLowerCase().trim();
    if (email) emailDateMap[email] = sourceData[i][2];
  }

  const lastRow = sheet.getLastRow(); if (lastRow < 3) return;
  const targetEmails = sheet.getRange(3, 30, lastRow - 2, 1).getValues();
  const targetDates = sheet.getRange(3, 72, lastRow - 2, 1).getValues();
  let changed = false;

  for (let j = 0; j < targetEmails.length; j++) {
    const targetEmail = String(targetEmails[j][0] || "").toLowerCase().trim();
    if (targetEmail && emailDateMap.hasOwnProperty(targetEmail)) {
      if (String(targetDates[j][0]).trim() === "") {
        targetDates[j][0] = emailDateMap[targetEmail];
        changed = true;
      }
    }
  }
  if (changed) sheet.getRange(3, 72, targetDates.length, 1).setValues(targetDates);
  SpreadsheetApp.getUi().alert("✅ Update Tanggal Send CQI selesai!");
}
