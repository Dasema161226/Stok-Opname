/**
 * API Client Hybrid:
 * - Supabase REST API untuk seluruh data teks (Daftar Barang & Hasil Stok Opname)
 * - Google Apps Script untuk unggah foto dokumentasi ke Google Drive ("Dokumentasi Stok Opname")
 */
(function (global) {
  function getSupabaseBase() {
    return String(global.APP_CONFIG.SUPABASE_URL || '').replace(/\/+$/, '') + '/rest/v1';
  }

  function getSupabaseKey() {
    return String(global.APP_CONFIG.SUPABASE_PUBLISHABLE_KEY || '').trim();
  }

  function getGasUrl() {
    return String(global.APP_CONFIG.GAS_WEB_APP_URL || '').trim();
  }

  function formatTimestampLocal(isoStr) {
    if (!isoStr) return '-';
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return String(isoStr);
    const p = function (n) { return String(n).padStart(2, '0'); };
    return (
      p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' +
      p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds())
    );
  }

  async function sbRequest(path, options) {
    options = options || {};
    const key = getSupabaseKey();
    const headers = Object.assign({
      'apikey': key,
      'Content-Type': 'application/json'
    }, options.headers || {});

    const res = await fetch(getSupabaseBase() + path, {
      method: options.method || 'GET',
      headers: headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
      cache: 'no-store'
    });

    if (!res.ok) {
      let msg = 'HTTP ' + res.status;
      try {
        const errJson = await res.json();
        msg = errJson.message || errJson.hint || msg;
      } catch (e) {
        // ignore
      }
      throw new Error(msg);
    }

    if (res.status === 204) return null;
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  }

  async function uploadPhotoToDrive(payload) {
    const baseUrl = getGasUrl();
    if (!baseUrl) {
      throw new Error('URL Google Apps Script belum diatur untuk upload foto.');
    }

    const res = await fetch(baseUrl, {
      method: 'POST',
      redirect: 'follow',
      cache: 'no-store',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify(Object.assign({ action: 'uploadPhotoOnly' }, payload))
    });

    if (!res.ok) {
      throw new Error('HTTP ' + res.status + ' saat mengunggah foto ke Drive.');
    }
    const json = await res.json();
    if (!json.success) {
      if (String(json.error || '').indexOf('uploadPhotoOnly') > -1) {
        const fallbackRes = await fetch(baseUrl, {
          method: 'POST',
          redirect: 'follow',
          cache: 'no-store',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(Object.assign({ action: 'saveOpname' }, payload))
        });
        const fallbackJson = await fallbackRes.json();
        if (fallbackJson.success) {
          return fallbackJson.data || {};
        }
      }
      throw new Error(json.error || 'Gagal mengunggah foto ke Google Drive.');
    }
    return json.data || {};
  }

  async function fetchItems() {
    const rows = await sbRequest(
      '/daftar_barang?select=id,nama_barang,satuan,link_gambar&order=nama_barang.asc&limit=5000'
    );
    return (rows || []).map(function (row) {
      return {
        rowIndex: row.id,
        id: row.id,
        namaBarang: row.nama_barang,
        satuan: row.satuan || '',
        linkGambar: row.link_gambar || ''
      };
    });
  }

  async function fetchResults() {
    const rows = await sbRequest(
      '/hasil_stok_opname?select=id,no,tanggal_input,nama_barang,qty,satuan,keterangan,link_foto&order=no.asc,id.asc&limit=5000'
    );

    let totalQty = 0;
    const items = (rows || []).map(function (row) {
      const qty = Number(row.qty || 0);
      totalQty += isNaN(qty) ? 0 : qty;
      return {
        rowIndex: row.id,
        id: row.id,
        tanggalInput: formatTimestampLocal(row.tanggal_input),
        no: row.no,
        namaBarang: row.nama_barang,
        qty: isNaN(qty) ? 0 : qty,
        satuan: row.satuan || '',
        keterangan: row.keterangan || '',
        linkFoto: row.link_foto || ''
      };
    });

    return {
      items: items,
      summary: {
        totalItem: items.length,
        totalQty: totalQty
      }
    };
  }

  async function saveOpname(payload) {
    // 1. Simpan teks ke Supabase secara instan (~150ms)
    const inserted = await sbRequest('/hasil_stok_opname', {
      method: 'POST',
      headers: {
        'Prefer': 'return=representation'
      },
      body: {
        nama_barang: String(payload.namaBarang || '').trim(),
        qty: Number(payload.qty),
        satuan: String(payload.satuan || '').trim(),
        keterangan: String(payload.keterangan || '').trim(),
        link_foto: ''
      }
    });

    const row = Array.isArray(inserted) ? inserted[0] : inserted;
    let linkFoto = '';

    // 2. Jika ada lampiran foto, unggah ke Google Drive folder "Dokumentasi Stok Opname"
    if (payload.photoBase64) {
      const driveRes = await uploadPhotoToDrive({
        no: row.no,
        namaBarang: row.nama_barang,
        qty: row.qty,
        satuan: row.satuan,
        keterangan: row.keterangan,
        photoBase64: payload.photoBase64,
        photoMimeType: payload.photoMimeType
      });

      linkFoto = driveRes.linkFoto || '';
      if (linkFoto) {
        await sbRequest('/hasil_stok_opname?id=eq.' + encodeURIComponent(row.id), {
          method: 'PATCH',
          headers: {
            'Prefer': 'return=minimal'
          },
          body: { link_foto: linkFoto }
        });
      }
    }

    return {
      success: true,
      data: {
        rowIndex: row.id,
        id: row.id,
        tanggalInput: formatTimestampLocal(row.tanggal_input),
        no: row.no,
        namaBarang: row.nama_barang,
        qty: Number(row.qty),
        satuan: row.satuan || '',
        keterangan: row.keterangan || '',
        linkFoto: linkFoto
      }
    };
  }

  async function addItem(payload) {
    const inserted = await sbRequest('/daftar_barang', {
      method: 'POST',
      headers: {
        'Prefer': 'return=representation'
      },
      body: {
        nama_barang: String(payload.namaBarang || '').trim(),
        satuan: String(payload.satuan || '').trim(),
        link_gambar: String(payload.linkGambar || '').trim()
      }
    });

    const row = Array.isArray(inserted) ? inserted[0] : inserted;
    return {
      success: true,
      data: {
        rowIndex: row.id,
        id: row.id,
        namaBarang: row.nama_barang,
        satuan: row.satuan || '',
        linkGambar: row.link_gambar || ''
      }
    };
  }

  async function deleteResult(rowId) {
    await sbRequest('/hasil_stok_opname?id=eq.' + encodeURIComponent(rowId), {
      method: 'DELETE',
      headers: {
        'Prefer': 'return=minimal'
      }
    });
    return { success: true };
  }

  async function resetResults() {
    await sbRequest('/hasil_stok_opname?id=gt.0', {
      method: 'DELETE',
      headers: {
        'Prefer': 'return=minimal'
      }
    });
    return { success: true };
  }

  /**
   * Mengompres foto kamera sebelum diunggah ke Apps Script agar cepat & ringan.
   */
  function compressImageFile(file, maxDim, quality) {
    maxDim = maxDim || 1024;
    quality = quality || 0.72;

    return new Promise(function (resolve, reject) {
      const reader = new FileReader();
      reader.onerror = function () { reject(new Error('Gagal membaca file gambar.')); };
      reader.onload = function (ev) {
        const img = new Image();
        img.onerror = function () { reject(new Error('File bukan gambar yang valid.')); };
        img.onload = function () {
          let width = img.width;
          let height = img.height;

          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);

          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          const approxKb = Math.round((dataUrl.length * 3) / 4 / 1024);
          resolve({
            dataUrl: dataUrl,
            mimeType: 'image/jpeg',
            sizeKb: approxKb,
            name: file.name || 'dokumentasi.jpg'
          });
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  global.StockApi = {
    getGasUrl: getGasUrl,
    fetchItems: fetchItems,
    fetchResults: fetchResults,
    saveOpname: saveOpname,
    addItem: addItem,
    deleteResult: deleteResult,
    resetResults: resetResults,
    compressImageFile: compressImageFile
  };
})(window);
