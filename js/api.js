/**
 * API Client Google Apps Script
 */
(function (global) {
  function getGasUrl() {
    return (global.APP_CONFIG.GAS_WEB_APP_URL || '').trim();
  }

  async function gasGet(action) {
    const baseUrl = getGasUrl();
    if (!baseUrl) {
      throw new Error('URL Web App Google Apps Script belum diatur.');
    }
    const sep = baseUrl.indexOf('?') > -1 ? '&' : '?';
    const url = baseUrl + sep + 'action=' + encodeURIComponent(action) + '&_ts=' + Date.now();
    const res = await fetch(url, { method: 'GET', redirect: 'follow', cache: 'no-store' });
    if (!res.ok) {
      throw new Error('HTTP ' + res.status + ' dari server');
    }
    const data = await res.json();
    if (!data.success) {
      throw new Error(data.error || 'Terjadi kesalahan pada server.');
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
      cache: 'no-store',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      throw new Error('HTTP ' + res.status + ' dari server');
    }
    const data = await res.json();
    if (!data.success) {
      throw new Error(data.error || 'Gagal memproses data.');
    }
    return data;
  }

  async function gasPostNoCorsFallback(payload) {
    const baseUrl = getGasUrl();
    await fetch(baseUrl, {
      method: 'POST',
      mode: 'no-cors',
      cache: 'no-store',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify(payload)
    });
  }

  function isNetworkFetchError(err) {
    const msg = String((err && err.message) || err || '').toLowerCase();
    return err instanceof TypeError || msg.indexOf('failed to fetch') > -1 || msg.indexOf('networkerror') > -1 || msg.indexOf('load failed') > -1;
  }

  function sleep(ms) {
    return new Promise(function (resolve) {
      setTimeout(resolve, ms);
    });
  }

  async function fetchItems() {
    const res = await gasGet('getItems');
    return res.data || [];
  }

  async function fetchResults() {
    const res = await gasGet('getResults');
    return {
      items: res.data || [],
      summary: res.summary || { totalItem: 0, totalQty: 0 }
    };
  }

  function findLatestMatchingResult(items, namaBarang, qty) {
    const targetName = String(namaBarang || '').trim().toLowerCase();
    const targetQty = Number(qty);
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];
      if (
        String(it.namaBarang || '').trim().toLowerCase() === targetName &&
        Number(it.qty) === targetQty
      ) {
        return it;
      }
    }
    return null;
  }

  async function saveOpname(payload) {
    const fullPayload = Object.assign({ action: 'saveOpname' }, payload);
    try {
      return await gasPost(fullPayload);
    } catch (err) {
      if (!isNetworkFetchError(err)) {
        throw err;
      }

      // Pada Google Apps Script, POST sering sukses tersimpan di server lalu gagal baca redirect 302 (Failed to fetch).
      // Verifikasi lewat GET sebelum menyimpulkan gagal atau mengulang kirim.
      await sleep(500);
      let latest = await fetchResults();
      let matched = findLatestMatchingResult(latest.items, payload.namaBarang, payload.qty);
      if (matched) {
        return { success: true, data: matched };
      }

      // Jika belum masuk sementara koneksi online, kirim fallback mode no-cors sekali lalu verifikasi ulang
      await gasPostNoCorsFallback(fullPayload);
      await sleep(1200);
      latest = await fetchResults();
      matched = findLatestMatchingResult(latest.items, payload.namaBarang, payload.qty);
      if (matched) {
        return { success: true, data: matched };
      }

      throw new Error('Tidak dapat memastikan data tersimpan. Periksa koneksi lalu cek Report.');
    }
  }

  async function addItem(payload) {
    const fullPayload = Object.assign({ action: 'addItem' }, payload);
    try {
      return await gasPost(fullPayload);
    } catch (err) {
      if (!isNetworkFetchError(err)) throw err;

      await sleep(500);
      let items = await fetchItems();
      const target = String(payload.namaBarang || '').trim().toLowerCase();
      if (items.some(function (it) { return String(it.namaBarang || '').trim().toLowerCase() === target; })) {
        return { success: true };
      }

      await gasPostNoCorsFallback(fullPayload);
      await sleep(1000);
      items = await fetchItems();
      if (items.some(function (it) { return String(it.namaBarang || '').trim().toLowerCase() === target; })) {
        return { success: true };
      }
      throw err;
    }
  }

  async function deleteResult(rowIndex) {
    const fullPayload = { action: 'deleteResult', rowIndex: rowIndex };
    try {
      return await gasPost(fullPayload);
    } catch (err) {
      if (!isNetworkFetchError(err)) throw err;

      await sleep(500);
      let res = await fetchResults();
      if (!res.items.some(function (it) { return Number(it.rowIndex) === Number(rowIndex); })) {
        return { success: true };
      }

      await gasPostNoCorsFallback(fullPayload);
      await sleep(1000);
      return { success: true };
    }
  }

  async function resetResults() {
    const fullPayload = { action: 'resetResults' };
    try {
      return await gasPost(fullPayload);
    } catch (err) {
      if (!isNetworkFetchError(err)) throw err;

      await sleep(500);
      let res = await fetchResults();
      if ((res.items || []).length === 0) {
        return { success: true };
      }

      await gasPostNoCorsFallback(fullPayload);
      await sleep(1200);
      res = await fetchResults();
      if ((res.items || []).length === 0) {
        return { success: true };
      }
      throw err;
    }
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
