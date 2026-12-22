/**
 * API Client & Penyimpanan Lokal / Google Apps Script
 */
(function (global) {
  const STORAGE_KEYS = {
    GAS_URL: 'so_gas_web_app_url',
    AUTH_USER: 'so_auth_user',
    OPERATOR_CREDS: 'so_operator_creds',
    DEMO_ITEMS: 'so_demo_items',
    DEMO_RESULTS: 'so_demo_results'
  };

  const DEFAULT_DEMO_ITEMS = [
    { rowIndex: 2, namaBarang: 'Kertas A4 70gr', satuan: 'Rim', linkGambar: '' },
    { rowIndex: 3, namaBarang: 'Tinta Printer Epson', satuan: 'Pcs', linkGambar: '' },
    { rowIndex: 4, namaBarang: 'Spidol Whiteboard', satuan: 'Pcs', linkGambar: '' },
    { rowIndex: 5, namaBarang: 'Map Folio', satuan: 'Pack', linkGambar: '' },
    { rowIndex: 6, namaBarang: 'Tisu Wajah', satuan: 'Box', linkGambar: '' }
  ];

  function getGasUrl() {
    const saved = localStorage.getItem(STORAGE_KEYS.GAS_URL);
    if (saved !== null && saved.trim() !== '') {
      return saved.trim();
    }
    return (global.APP_CONFIG.GAS_WEB_APP_URL || '').trim();
  }

  function setGasUrl(url) {
    const clean = String(url || '').trim();
    if (!clean) {
      localStorage.removeItem(STORAGE_KEYS.GAS_URL);
    } else {
      localStorage.setItem(STORAGE_KEYS.GAS_URL, clean);
    }
  }

  function isDemoMode() {
    return !getGasUrl();
  }

  function getOperatorCreds() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.OPERATOR_CREDS);
      if (raw) {
        return Object.assign({}, global.APP_CONFIG.DEFAULT_OPERATOR, JSON.parse(raw));
      }
    } catch (e) {
      // ignore
    }
    return Object.assign({}, global.APP_CONFIG.DEFAULT_OPERATOR);
  }

  function setOperatorCreds(creds) {
    localStorage.setItem(STORAGE_KEYS.OPERATOR_CREDS, JSON.stringify(creds));
  }

  function getDemoItems() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.DEMO_ITEMS);
      if (raw) return JSON.parse(raw);
    } catch (e) {
      // ignore
    }
    localStorage.setItem(STORAGE_KEYS.DEMO_ITEMS, JSON.stringify(DEFAULT_DEMO_ITEMS));
    return DEFAULT_DEMO_ITEMS.slice();
  }

  function getDemoResults() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.DEMO_RESULTS);
      if (raw) return JSON.parse(raw);
    } catch (e) {
      // ignore
    }
    return [];
  }

  function saveDemoResults(list) {
    localStorage.setItem(STORAGE_KEYS.DEMO_RESULTS, JSON.stringify(list));
  }

  async function gasGet(action) {
    const baseUrl = getGasUrl();
    if (!baseUrl) {
      throw new Error('URL Web App Google Apps Script belum diatur.');
    }
    const sep = baseUrl.indexOf('?') > -1 ? '&' : '?';
    const url = baseUrl + sep + 'action=' + encodeURIComponent(action) + '&_ts=' + Date.now();
    const res = await fetch(url, { method: 'GET', redirect: 'follow' });
    if (!res.ok) {
      throw new Error('HTTP ' + res.status + ' dari Google Apps Script');
    }
    const data = await res.json();
    if (!data.success) {
      throw new Error(data.error || 'Terjadi kesalahan pada server Apps Script.');
    }
    return data;
  }

  async function gasPost(payload) {
    const baseUrl = getGasUrl();
    if (!baseUrl) {
      throw new Error('URL Web App Google Apps Script belum diatur.');
    }
    // Gunakan text/plain agar browser tidak mengirim preflight OPTIONS (CORS GAS)
    const res = await fetch(baseUrl, {
      method: 'POST',
      redirect: 'follow',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      throw new Error('HTTP ' + res.status + ' dari Google Apps Script');
    }
    const data = await res.json();
    if (!data.success) {
      throw new Error(data.error || 'Gagal memproses data di Apps Script.');
    }
    return data;
  }

  async function pingAndInit() {
    if (isDemoMode()) {
      return {
        success: true,
        demo: true,
        message: 'Berjalan dalam mode lokal (pratinjau).'
      };
    }
    return await gasGet('init');
  }

  async function fetchItems() {
    if (isDemoMode()) {
      return getDemoItems();
    }
    const res = await gasGet('getItems');
    return res.data || [];
  }

  async function fetchResults() {
    if (isDemoMode()) {
      const list = getDemoResults();
      const totalQty = list.reduce(function (acc, item) {
        return acc + Number(item.qty || 0);
      }, 0);
      return {
        items: list,
        summary: {
          totalItem: list.length,
          totalQty: totalQty
        }
      };
    }
    const res = await gasGet('getResults');
    return {
      items: res.data || [],
      summary: res.summary || { totalItem: 0, totalQty: 0 }
    };
  }

  async function saveOpname(payload) {
    if (isDemoMode()) {
      const list = getDemoResults();
      const maxNo = list.reduce(function (m, it) {
        return Math.max(m, Number(it.no || 0));
      }, 0);
      const nextNo = maxNo + 1;
      const now = new Date();
      const pad = function (n) { return String(n).padStart(2, '0'); };
      const tanggalInput =
        pad(now.getDate()) + '/' + pad(now.getMonth() + 1) + '/' + now.getFullYear() + ' ' +
        pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds());

      const newEntry = {
        rowIndex: list.length + 2,
        tanggalInput: tanggalInput,
        no: nextNo,
        namaBarang: payload.namaBarang,
        qty: Number(payload.qty),
        satuan: payload.satuan || '',
        keterangan: payload.keterangan || '',
        linkFoto: payload.photoBase64 ? '#demo-photo' : '',
        demoPhotoDataUrl: payload.photoBase64 || ''
      };
      list.push(newEntry);
      saveDemoResults(list);
      return { success: true, data: newEntry };
    }

    return await gasPost(Object.assign({ action: 'saveOpname' }, payload));
  }

  async function addItem(payload) {
    if (isDemoMode()) {
      const items = getDemoItems();
      const newItem = {
        rowIndex: items.length + 2,
        namaBarang: payload.namaBarang,
        satuan: payload.satuan || 'Pcs',
        linkGambar: payload.linkGambar || ''
      };
      items.push(newItem);
      localStorage.setItem(STORAGE_KEYS.DEMO_ITEMS, JSON.stringify(items));
      return { success: true, data: newItem };
    }
    return await gasPost(Object.assign({ action: 'addItem' }, payload));
  }

  async function deleteResult(rowIndex) {
    if (isDemoMode()) {
      const list = getDemoResults().filter(function (r) {
        return Number(r.rowIndex) !== Number(rowIndex);
      });
      saveDemoResults(list);
      return { success: true };
    }
    return await gasPost({ action: 'deleteResult', rowIndex: rowIndex });
  }

  async function seedSampleItems() {
    if (isDemoMode()) {
      localStorage.setItem(STORAGE_KEYS.DEMO_ITEMS, JSON.stringify(DEFAULT_DEMO_ITEMS));
      return { success: true, message: 'Contoh data lokal berhasil dimuat.' };
    }
    return await gasGet('seedSample');
  }

  /**
   * Mengompres foto kamera sebelum diunggah ke Apps Script agar cepat & ringan.
   */
  function compressImageFile(file, maxDim, quality) {
    maxDim = maxDim || 1280;
    quality = quality || 0.78;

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
    STORAGE_KEYS: STORAGE_KEYS,
    getGasUrl: getGasUrl,
    setGasUrl: setGasUrl,
    isDemoMode: isDemoMode,
    getOperatorCreds: getOperatorCreds,
    setOperatorCreds: setOperatorCreds,
    pingAndInit: pingAndInit,
    fetchItems: fetchItems,
    fetchResults: fetchResults,
    saveOpname: saveOpname,
    addItem: addItem,
    deleteResult: deleteResult,
    seedSampleItems: seedSampleItems,
    compressImageFile: compressImageFile
  };
})(window);
