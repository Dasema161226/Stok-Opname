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

  async function saveOpname(payload) {
    return await gasPost(Object.assign({ action: 'saveOpname' }, payload));
  }

  async function addItem(payload) {
    return await gasPost(Object.assign({ action: 'addItem' }, payload));
  }

  async function deleteResult(rowIndex) {
    return await gasPost({ action: 'deleteResult', rowIndex: rowIndex });
  }

  async function resetResults() {
    return await gasPost({ action: 'resetResults' });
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
