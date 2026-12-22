/**
 * ============================================================================
 * STOCK OPNAME GUDANG - GOOGLE APPS SCRIPT (KHUSUS FOTO GOOGLE DRIVE)
 * ============================================================================
 * Database teks sekarang menggunakan Supabase.
 * Script ini khusus menerima unggahan lampiran foto ke Google Drive
 * dalam folder: "Dokumentasi Stok Opname".
 * ============================================================================
 */

const CONFIG = {
  DRIVE_FOLDER_NAME: 'Dokumentasi Stok Opname',
  TIMEZONE: 'Asia/Jakarta'
};

/**
 * Inisialisasi folder Google Drive (bisa dijalankan manual 1x untuk izin Drive).
 */
function setupDriveFolder() {
  const folder = getOrCreateDriveFolder_(CONFIG.DRIVE_FOLDER_NAME);
  return {
    driveFolderName: folder.getName(),
    driveFolderId: folder.getId(),
    driveFolderUrl: folder.getUrl()
  };
}

/**
 * Penjaga otomatis agar Supabase Free Plan tidak pernah auto-pause walau jarang dibuka.
 * Jalankan 1x untuk memberi izin, lalu pasang Time-driven Trigger (setiap 12 jam) di menu Triggers.
 */
function keepSupabaseAlive() {
  const url = 'https://yuqocldjxopzawfsthcq.supabase.co/rest/v1/daftar_barang?select=id&limit=1';
  const res = UrlFetchApp.fetch(url, {
    method: 'get',
    headers: {
      'apikey': 'sb_publishable_HLEGt3cS4-tOCHjBjcm0lw_6QS_H7Zj'
    },
    muteHttpExceptions: true
  });
  Logger.log('Supabase keep-alive HTTP: ' + res.getResponseCode());
}

/**
 * HTTP GET Handler - Cek status koneksi & folder Google Drive.
 */
function doGet() {
  try {
    const info = setupDriveFolder();
    return jsonResponse_({
      success: true,
      message: 'Layanan upload foto Google Drive aktif.',
      info: info
    });
  } catch (err) {
    return jsonResponse_({
      success: false,
      error: err.message || String(err)
    });
  }
}

/**
 * HTTP POST Handler - Mengunggah foto dokumentasi ke Google Drive.
 */
function doPost(e) {
  try {
    const rawBody = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const payload = JSON.parse(rawBody);
    const action = payload.action || 'uploadPhotoOnly';

    if (action === 'uploadPhotoOnly' || action === 'saveOpname') {
      return jsonResponse_(handleUploadPhoto_(payload));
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
  }
}

function handleUploadPhoto_(payload) {
  const namaBarang = String(payload.namaBarang || '').trim() || 'Barang';
  const no = payload.no ? Number(payload.no) : 1;
  const qty = payload.qty !== undefined && payload.qty !== '' ? Number(payload.qty) : '';
  const satuan = String(payload.satuan || '').trim();
  const keterangan = String(payload.keterangan || '').trim();
  const photoBase64 = payload.photoBase64 || '';
  const photoMimeType = payload.photoMimeType || 'image/jpeg';

  if (!photoBase64) {
    throw new Error('Data foto tidak ditemukan.');
  }

  const folder = getOrCreateDriveFolder_(CONFIG.DRIVE_FOLDER_NAME);
  const now = new Date();
  const tanggalInput = Utilities.formatDate(now, CONFIG.TIMEZONE, 'dd/MM/yyyy HH:mm:ss');
  const cleanBase64 = photoBase64.indexOf(',') > -1 ? photoBase64.split(',')[1] : photoBase64;
  const bytes = Utilities.base64Decode(cleanBase64);
  const ext = photoMimeType.indexOf('png') > -1 ? 'png' : 'jpg';
  const safeItemName = namaBarang
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .substring(0, 40) || 'Barang';
  const fileStamp = Utilities.formatDate(now, CONFIG.TIMEZONE, 'yyyyMMdd_HHmmss');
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
    // Abaikan jika kebijakan domain membatasi sharing publik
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

function getOrCreateDriveFolder_(folderName) {
  const folders = DriveApp.getFoldersByName(folderName);
  if (folders.hasNext()) {
    return folders.next();
  }
  return DriveApp.createFolder(folderName);
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
