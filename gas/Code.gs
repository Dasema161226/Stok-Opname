/**
 * ============================================================================
 * STOCK OPNAME GUDANG - GOOGLE APPS SCRIPT BACKEND (Code.gs)
 * ============================================================================
 * Spreadsheet ID : 1pUUqbX6HMqMo6AgFxlAAwiA4thmx_RKtJsRwChXxqeM
 * Sheet Barang   : Daftar_Barang (Header: Nama Barang, Satuan, Link Gambar)
 * Sheet Inputan  : Hasil_Stok_Opname (Header: Tanggal Input, No, Nama Barang, Qty)
 * Folder Drive   : Dokumentasi Stok Opname
 * ============================================================================
 */

const CONFIG = {
  SPREADSHEET_ID: '1pUUqbX6HMqMo6AgFxlAAwiA4thmx_RKtJsRwChXxqeM',
  SHEET_DAFTAR_BARANG: 'Daftar_Barang',
  SHEET_HASIL: 'Hasil_Stok_Opname',
  DRIVE_FOLDER_NAME: 'Dokumentasi Stok Opname',
  HEADERS_DAFTAR_BARANG: ['Nama Barang', 'Satuan', 'Link Gambar'],
  HEADERS_HASIL: ['Tanggal Input', 'No', 'Nama Barang', 'Qty'],
  TIMEZONE: 'Asia/Jakarta'
};

/**
 * Menambahkan menu kustom jika script terpasang langsung di Google Spreadsheet.
 */
function onOpen() {
  try {
    SpreadsheetApp.getUi()
      .createMenu('Stock Opname')
      .addItem('Inisialisasi Sheet & Folder Drive', 'setupDatabase')
      .addItem('Isi Contoh Data Barang (Jika Kosong)', 'seedSampleItems')
      .addToUi();
  } catch (err) {
    // Abaikan jika dijalankan sebagai standalone script
  }
}

/**
 * Fungsi inisialisasi manual / otomatis:
 * Membuat sheet Daftar_Barang, sheet Hasil_Stok_Opname, dan folder Google Drive.
 */
function setupDatabase() {
  const ss = getSpreadsheet_();
  const barangSheet = ensureSheet_(ss, CONFIG.SHEET_DAFTAR_BARANG, CONFIG.HEADERS_DAFTAR_BARANG);
  const hasilSheet = ensureSheet_(ss, CONFIG.SHEET_HASIL, CONFIG.HEADERS_HASIL);
  const folder = getOrCreateDriveFolder_(CONFIG.DRIVE_FOLDER_NAME);

  return {
    spreadsheetUrl: ss.getUrl(),
    daftarBarangSheet: barangSheet.getName(),
    hasilSheet: hasilSheet.getName(),
    driveFolderName: folder.getName(),
    driveFolderId: folder.getId(),
    driveFolderUrl: folder.getUrl()
  };
}

/**
 * Mengisi contoh data awal ke Daftar_Barang jika belum ada data sama sekali.
 */
function seedSampleItems() {
  const ss = getSpreadsheet_();
  const sheet = ensureSheet_(ss, CONFIG.SHEET_DAFTAR_BARANG, CONFIG.HEADERS_DAFTAR_BARANG);
  if (sheet.getLastRow() > 1) {
    return { inserted: 0, message: 'Daftar_Barang sudah berisi data.' };
  }

  const samples = [
    ['Kertas A4 70gr', 'Rim', ''],
    ['Tinta Printer Epson', 'Pcs', ''],
    ['Spidol Whiteboard', 'Pcs', ''],
    ['Map Folio', 'Pack', ''],
    ['Tisu Wajah', 'Box', '']
  ];
  sheet.getRange(2, 1, samples.length, 3).setValues(samples);
  return { inserted: samples.length, message: 'Contoh data berhasil ditambahkan ke Daftar_Barang.' };
}

/**
 * HTTP GET Handler
 */
function doGet(e) {
  try {
    const params = (e && e.parameter) ? e.parameter : {};
    const action = params.action || 'init';

    if (action === 'init' || action === 'ping') {
      const info = setupDatabase();
      const items = getItemsData_();
      const results = getResultsData_();
      return jsonResponse_({
        success: true,
        message: 'Koneksi Google Apps Script berhasil.',
        info: info,
        itemCount: items.length,
        resultCount: results.items.length
      });
    }

    if (action === 'getItems') {
      const items = getItemsData_();
      return jsonResponse_({
        success: true,
        data: items
      });
    }

    if (action === 'getResults') {
      const results = getResultsData_();
      return jsonResponse_({
        success: true,
        data: results.items,
        summary: results.summary
      });
    }

    if (action === 'seedSample') {
      const seeded = seedSampleItems();
      const items = getItemsData_();
      return jsonResponse_({
        success: true,
        message: seeded.message,
        inserted: seeded.inserted,
        data: items
      });
    }

    return jsonResponse_({
      success: false,
      error: 'Action GET tidak dikenali: ' + action
    });
  } catch (err) {
    return jsonResponse_({
      success: false,
      error: err.message || String(err)
    });
  }
}

/**
 * HTTP POST Handler
 * Menerima body JSON (dengan Content-Type text/plain dari frontend agar bebas CORS preflight).
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);

    const rawBody = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const payload = JSON.parse(rawBody);
    const action = payload.action || '';

    if (action === 'saveOpname') {
      return jsonResponse_(handleSaveOpname_(payload));
    }

    if (action === 'uploadPhotoOnly') {
      return jsonResponse_(handleUploadPhotoOnly_(payload));
    }

    if (action === 'addItem') {
      return jsonResponse_(handleAddItem_(payload));
    }

    if (action === 'deleteResult') {
      return jsonResponse_(handleDeleteResult_(payload));
    }

    if (action === 'resetResults') {
      return jsonResponse_(handleResetResults_());
    }

    return jsonResponse_({
      success: false,
      error: 'Action POST tidak dikenali: ' + action
    });
  } catch (err) {
    return jsonResponse_({
      success: false,
      error: err.message || String(err)
    });
  } finally {
    try {
      lock.releaseLock();
    } catch (e2) {
      // Abaikan jika lock belum diambil
    }
  }
}

/**
 * Mengunggah lampiran foto langsung ke folder Google Drive "Dokumentasi Stok Opname"
 * tanpa menulis ke Spreadsheet (digunakan saat database teks memakai Supabase).
 */
function handleUploadPhotoOnly_(payload) {
  const namaBarang = String(payload.namaBarang || '').trim() || 'Barang';
  const no = payload.no ? Number(payload.no) : 1;
  const qty = payload.qty !== undefined ? Number(payload.qty) : '';
  const satuan = String(payload.satuan || '').trim();
  const keterangan = String(payload.keterangan || '').trim();
  const photoBase64 = payload.photoBase64 || '';
  const photoMimeType = payload.photoMimeType || 'image/jpeg';

  if (!photoBase64) {
    throw new Error('Data foto tidak ditemukan.');
  }

  const folder = getOrCreateDriveFolder_(CONFIG.DRIVE_FOLDER_NAME);
  const now = new Date();
  const tz = CONFIG.TIMEZONE;
  const tanggalInput = Utilities.formatDate(now, tz, 'dd/MM/yyyy HH:mm:ss');
  const cleanBase64 = photoBase64.indexOf(',') > -1 ? photoBase64.split(',')[1] : photoBase64;
  const bytes = Utilities.base64Decode(cleanBase64);
  const ext = photoMimeType.indexOf('png') > -1 ? 'png' : 'jpg';
  const safeItemName = namaBarang.replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '').substring(0, 40) || 'Barang';
  const fileStamp = Utilities.formatDate(now, tz, 'yyyyMMdd_HHmmss');
  const paddedNo = String(no).padStart(3, '0');
  const fileName = 'SO_' + paddedNo + '_' + safeItemName + '_' + fileStamp + '.' + ext;

  const blob = Utilities.newBlob(bytes, photoMimeType, fileName);
  const file = folder.createFile(blob);
  file.setDescription(
    'Stock Opname #' + no +
    '\nTanggal: ' + tanggalInput +
    '\nNama Barang: ' + namaBarang +
    (qty !== '' ? '\nQty: ' + qty + (satuan ? ' ' + satuan : '') : '') +
    (keterangan ? '\nKeterangan: ' + keterangan : '')
  );

  try {
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (shareErr) {
    // Tetap lanjutkan jika kebijakan domain membatasi sharing publik
  }

  return {
    success: true,
    message: 'Foto berhasil diunggah ke Google Drive.',
    data: {
      linkFoto: file.getUrl(),
      fileId: file.getId(),
      fileName: fileName
    }
  };
}

/**
 * Menyimpan hasil inputan Stok Opname ke sheet Hasil_Stok_Opname
 * dan mengunggah lampiran foto (jika ada) ke folder Google Drive "Dokumentasi Stok Opname".
 */
function handleSaveOpname_(payload) {
  const namaBarang = String(payload.namaBarang || '').trim();
  const qty = Number(payload.qty);
  const satuan = String(payload.satuan || '').trim();
  const keterangan = String(payload.keterangan || '').trim();
  const photoBase64 = payload.photoBase64 || '';
  const photoMimeType = payload.photoMimeType || 'image/jpeg';

  if (!namaBarang) {
    throw new Error('Nama Barang wajib diisi.');
  }
  if (isNaN(qty) || qty < 0) {
    throw new Error('Qty harus berupa angka valid (>= 0).');
  }

  const ss = getSpreadsheet_();
  const sheet = ensureSheet_(ss, CONFIG.SHEET_HASIL, CONFIG.HEADERS_HASIL);

  // Hitung nomor urut berikutnya berdasarkan kolom No (kolom ke-2)
  const lastRow = sheet.getLastRow();
  let nextNo = 1;
  if (lastRow > 1) {
    const existingNos = sheet.getRange(2, 2, lastRow - 1, 1).getValues();
    let maxNo = 0;
    for (let i = 0; i < existingNos.length; i++) {
      const val = Number(existingNos[i][0]);
      if (!isNaN(val) && val > maxNo) {
        maxNo = val;
      }
    }
    nextNo = maxNo + 1;
  }

  const now = new Date();
  const tz = ss.getSpreadsheetTimeZone() || CONFIG.TIMEZONE;
  const tanggalInput = Utilities.formatDate(now, tz, 'dd/MM/yyyy HH:mm:ss');

  // Upload foto ke Google Drive jika ada lampiran
  let linkFoto = '';
  let fileId = '';
  let fileName = '';
  if (photoBase64) {
    const folder = getOrCreateDriveFolder_(CONFIG.DRIVE_FOLDER_NAME);
    const cleanBase64 = photoBase64.indexOf(',') > -1
      ? photoBase64.split(',')[1]
      : photoBase64;
    const bytes = Utilities.base64Decode(cleanBase64);
    const ext = photoMimeType.indexOf('png') > -1 ? 'png' : 'jpg';
    const safeItemName = namaBarang.replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '').substring(0, 40) || 'Barang';
    const fileStamp = Utilities.formatDate(now, tz, 'yyyyMMdd_HHmmss');
    const paddedNo = String(nextNo).padStart(3, '0');
    fileName = 'SO_' + paddedNo + '_' + safeItemName + '_' + fileStamp + '.' + ext;

    const blob = Utilities.newBlob(bytes, photoMimeType, fileName);
    const file = folder.createFile(blob);
    file.setDescription(
      'Stock Opname #' + nextNo +
      '\nTanggal: ' + tanggalInput +
      '\nNama Barang: ' + namaBarang +
      '\nQty: ' + qty + (satuan ? ' ' + satuan : '') +
      (keterangan ? '\nKeterangan: ' + keterangan : '')
    );

    try {
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    } catch (shareErr) {
      // Tetap lanjutkan jika kebijakan domain membatasi sharing publik
    }

    fileId = file.getId();
    linkFoto = file.getUrl();
  }

  // Simpan tepat 4 kolom sesuai permintaan: Tanggal Input, No, Nama Barang, Qty
  const newRowIndex = lastRow + 1;
  sheet.appendRow([tanggalInput, nextNo, namaBarang, qty]);

  // Format angka & perataan baris baru
  sheet.getRange(newRowIndex, 1).setHorizontalAlignment('center');
  sheet.getRange(newRowIndex, 2).setHorizontalAlignment('center');
  sheet.getRange(newRowIndex, 4).setHorizontalAlignment('right').setNumberFormat('#,##0');

  // Simpan metadata tambahan (Satuan, Keterangan, Link Foto) sebagai Note pada sel Nama Barang
  // sehingga struktur kolom tetap tepat: Tanggal Input | No | Nama Barang | Qty
  if (satuan || keterangan || linkFoto) {
    const notePayload = JSON.stringify({
      satuan: satuan,
      keterangan: keterangan,
      linkFoto: linkFoto,
      fileId: fileId,
      fileName: fileName
    });
    sheet.getRange(newRowIndex, 3).setNote(notePayload);
  }

  return {
    success: true,
    message: 'Data Stock Opname berhasil disimpan.',
    data: {
      rowIndex: newRowIndex,
      tanggalInput: tanggalInput,
      no: nextNo,
      namaBarang: namaBarang,
      qty: qty,
      satuan: satuan,
      keterangan: keterangan,
      linkFoto: linkFoto,
      fileId: fileId,
      fileName: fileName
    }
  };
}

/**
 * Menambahkan barang baru ke sheet Daftar_Barang (Nama Barang, Satuan, Link Gambar).
 */
function handleAddItem_(payload) {
  const namaBarang = String(payload.namaBarang || '').trim();
  const satuan = String(payload.satuan || '').trim();
  const linkGambar = String(payload.linkGambar || '').trim();

  if (!namaBarang) {
    throw new Error('Nama Barang wajib diisi.');
  }

  const ss = getSpreadsheet_();
  const sheet = ensureSheet_(ss, CONFIG.SHEET_DAFTAR_BARANG, CONFIG.HEADERS_DAFTAR_BARANG);
  sheet.appendRow([namaBarang, satuan, linkGambar]);

  return {
    success: true,
    message: 'Barang berhasil ditambahkan ke Daftar_Barang.',
    data: {
      rowIndex: sheet.getLastRow(),
      namaBarang: namaBarang,
      satuan: satuan,
      linkGambar: linkGambar
    }
  };
}

/**
 * Menghapus satu baris hasil opname berdasarkan nomor baris (rowIndex).
 */
function handleDeleteResult_(payload) {
  const rowIndex = Number(payload.rowIndex);
  if (isNaN(rowIndex) || rowIndex < 2) {
    throw new Error('Baris tidak valid untuk dihapus.');
  }

  const ss = getSpreadsheet_();
  const sheet = ensureSheet_(ss, CONFIG.SHEET_HASIL, CONFIG.HEADERS_HASIL);
  if (rowIndex > sheet.getLastRow()) {
    throw new Error('Baris sudah tidak tersedia.');
  }

  sheet.deleteRow(rowIndex);
  return {
    success: true,
    message: 'Data berhasil dihapus.'
  };
}

/**
 * Menghapus semua baris data di sheet Hasil_Stok_Opname (menyisakan header baris 1).
 */
function handleResetResults_() {
  const ss = getSpreadsheet_();
  const sheet = ensureSheet_(ss, CONFIG.SHEET_HASIL, CONFIG.HEADERS_HASIL);
  const lastRow = sheet.getLastRow();

  if (lastRow > 1) {
    const numRows = lastRow - 1;
    sheet.getRange(2, 1, numRows, sheet.getMaxColumns()).clearContent().clearNote();
    if (lastRow > 2) {
      sheet.deleteRows(3, lastRow - 2);
    }
  }

  return {
    success: true,
    message: 'Semua data hasil stok opname berhasil dibersihkan.'
  };
}

/**
 * Membaca daftar barang dari sheet Daftar_Barang.
 */
function getItemsData_() {
  const ss = getSpreadsheet_();
  const sheet = ensureSheet_(ss, CONFIG.SHEET_DAFTAR_BARANG, CONFIG.HEADERS_DAFTAR_BARANG);
  const lastRow = sheet.getLastRow();

  if (lastRow < 2) {
    return [];
  }

  const values = sheet.getRange(2, 1, lastRow - 1, 3).getValues();
  const items = [];

  for (let i = 0; i < values.length; i++) {
    const namaBarang = String(values[i][0] || '').trim();
    const satuan = String(values[i][1] || '').trim();
    const linkGambar = String(values[i][2] || '').trim();

    if (!namaBarang) continue;

    items.push({
      rowIndex: i + 2,
      namaBarang: namaBarang,
      satuan: satuan,
      linkGambar: linkGambar
    });
  }

  return items;
}

/**
 * Membaca daftar hasil stok opname dari sheet Hasil_Stok_Opname.
 */
function getResultsData_() {
  const ss = getSpreadsheet_();
  const sheet = ensureSheet_(ss, CONFIG.SHEET_HASIL, CONFIG.HEADERS_HASIL);
  const lastRow = sheet.getLastRow();

  if (lastRow < 2) {
    return {
      items: [],
      summary: { totalItem: 0, totalQty: 0 }
    };
  }

  const range = sheet.getRange(2, 1, lastRow - 1, 4);
  const values = range.getValues();
  const notes = sheet.getRange(2, 3, lastRow - 1, 1).getNotes();
  const tz = ss.getSpreadsheetTimeZone() || CONFIG.TIMEZONE;

  const items = [];
  let totalQty = 0;

  for (let i = 0; i < values.length; i++) {
    let tanggalRaw = values[i][0];
    let tanggalInput = '';
    if (tanggalRaw instanceof Date) {
      tanggalInput = Utilities.formatDate(tanggalRaw, tz, 'dd/MM/yyyy HH:mm:ss');
    } else {
      tanggalInput = String(tanggalRaw || '').trim();
    }

    const no = values[i][1];
    const namaBarang = String(values[i][2] || '').trim();
    const qty = Number(values[i][3] || 0);

    if (!namaBarang && !no) continue;

    let meta = { satuan: '', keterangan: '', linkFoto: '', fileId: '', fileName: '' };
    const noteStr = notes[i][0];
    if (noteStr) {
      try {
        meta = Object.assign(meta, JSON.parse(noteStr));
      } catch (parseErr) {
        meta.keterangan = noteStr;
      }
    }

    totalQty += isNaN(qty) ? 0 : qty;

    items.push({
      rowIndex: i + 2,
      tanggalInput: tanggalInput,
      no: no,
      namaBarang: namaBarang,
      qty: isNaN(qty) ? 0 : qty,
      satuan: meta.satuan || '',
      keterangan: meta.keterangan || '',
      linkFoto: meta.linkFoto || '',
      fileId: meta.fileId || '',
      fileName: meta.fileName || ''
    });
  }

  return {
    items: items,
    summary: {
      totalItem: items.length,
      totalQty: totalQty
    }
  };
}

/**
 * Helper membuka Spreadsheet target.
 */
function getSpreadsheet_() {
  return SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
}

/**
 * Helper memastikan sheet & header kolom tersedia. Jika belum ada, otomatis dibuat.
 */
function ensureSheet_(ss, sheetName, headers) {
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
  }

  const firstRowRange = sheet.getRange(1, 1, 1, headers.length);
  const currentHeaders = firstRowRange.getValues()[0];
  const isHeaderMissing = headers.some(function (h, idx) {
    return String(currentHeaders[idx] || '').trim().toLowerCase() !== h.toLowerCase();
  });

  if (sheet.getLastRow() === 0 || isHeaderMissing) {
    firstRowRange.setValues([headers]);
    firstRowRange
      .setBackground('#0A3D82')
      .setFontColor('#FFFFFF')
      .setFontWeight('bold')
      .setHorizontalAlignment('center')
      .setVerticalAlignment('middle');
    sheet.setRowHeight(1, 32);
    sheet.setFrozenRows(1);

    for (let c = 1; c <= headers.length; c++) {
      sheet.setColumnWidth(c, c === 1 && sheetName === CONFIG.SHEET_DAFTAR_BARANG ? 240 : 180);
    }
  }

  return sheet;
}

/**
 * Helper mencari atau membuat folder Google Drive "Dokumentasi Stok Opname".
 */
function getOrCreateDriveFolder_(folderName) {
  const folders = DriveApp.getFoldersByName(folderName);
  if (folders.hasNext()) {
    return folders.next();
  }
  return DriveApp.createFolder(folderName);
}

/**
 * Helper mengembalikan response JSON.
 */
function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
