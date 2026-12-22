/**
 * Stock Opname Gudang - Main Frontend Controller
 */
(function () {
  const state = {
    currentScreen: 'splash',
    items: [],
    filteredItems: [],
    selectedItem: null,
    results: [],
    filteredResults: [],
    resultsSummary: { totalItem: 0, totalQty: 0 },
    pendingPhoto: null, // { dataUrl, mimeType, sizeKb, name }
    isSaving: false,
    modalRowIndex: null
  };

  /* =========================================================
     SVG ASSETS (SESUAI DESAIN FOTO LAMPIRAN)
     ========================================================= */
  const SVG = {
    brandLogo: `
      <svg viewBox="0 0 140 124" fill="none" xmlns="http://www.w3.org/2000/svg">
        <!-- Gudang Biru -->
        <path d="M10 46L65 12L120 46V56H110V104H20V56H10V46Z" fill="#0B5ED7"/>
        <path d="M65 12L10 46L17 53L65 23L113 53L120 46L65 12Z" fill="#083D8A"/>
        <rect x="30" y="52" width="70" height="52" rx="3" fill="#FFFFFF"/>
        <!-- Rak / Atap Dalam -->
        <rect x="30" y="52" width="70" height="6" fill="#DBEAFE"/>
        <!-- Kardus Dalam Gudang -->
        <rect x="46" y="56" width="24" height="20" rx="2" fill="#F5B731"/>
        <path d="M55 56H61V63L58 61.5L55 63V56Z" fill="#D97706"/>
        <rect x="35" y="77" width="26" height="23" rx="2" fill="#F29F38"/>
        <path d="M45 77H51V84L48 82.5L45 84V77Z" fill="#B45309"/>
        <rect x="63" y="77" width="26" height="23" rx="2" fill="#F5B731"/>
        <path d="M73 77H79V84L76 82.5L73 84V77Z" fill="#D97706"/>
        <!-- Clipboard Checklist -->
        <rect x="82" y="49" width="44" height="56" rx="7" fill="#083D8A" stroke="#FFFFFF" stroke-width="3"/>
        <rect x="88" y="57" width="32" height="42" rx="4" fill="#FFFFFF"/>
        <rect x="96" y="45" width="16" height="8" rx="3" fill="#60A5FA"/>
        <path d="M93 67L96 70L101 64" stroke="#0B5ED7" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
        <line x1="105" y1="67" x2="115" y2="67" stroke="#93C5FD" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M93 78L96 81L101 75" stroke="#0B5ED7" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
        <line x1="105" y1="78" x2="115" y2="78" stroke="#93C5FD" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M93 89L96 92L101 86" stroke="#0B5ED7" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
        <line x1="105" y1="89" x2="115" y2="89" stroke="#93C5FD" stroke-width="2.5" stroke-linecap="round"/>
      </svg>
    `,
    cardboardBox: `
      <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M24 6L41 14.5V33.5L24 42L7 33.5V14.5L24 6Z" fill="#E6B16A"/>
        <path d="M24 6L41 14.5L24 23L7 14.5L24 6Z" fill="#F4CC8E"/>
        <path d="M24 23L41 14.5V33.5L24 42V23Z" fill="#C98D44"/>
        <path d="M16 10L33 18.5L29 20.5L12 12L16 10Z" fill="#D99B52"/>
        <path d="M27 25L33 22V27L27 30V25Z" fill="#F8E1BA" opacity="0.8"/>
      </svg>
    `,
    warehouseForkliftBg: `
      <svg viewBox="0 0 430 160" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMax slice">
        <!-- Rak Gudang -->
        <rect x="24" y="34" width="120" height="126" fill="#CBD5E1" opacity="0.4"/>
        <rect x="34" y="48" width="44" height="32" rx="3" fill="#E2A458" opacity="0.55"/>
        <rect x="86" y="48" width="44" height="32" rx="3" fill="#D99341" opacity="0.55"/>
        <rect x="34" y="92" width="44" height="32" rx="3" fill="#D99341" opacity="0.55"/>
        <rect x="86" y="92" width="44" height="32" rx="3" fill="#E2A458" opacity="0.55"/>
        <rect x="165" y="48" width="110" height="112" fill="#CBD5E1" opacity="0.3"/>
        <!-- Lantai -->
        <rect x="0" y="138" width="430" height="22" fill="#CBD5E1" opacity="0.5"/>
        <!-- Forklift Kuning -->
        <rect x="292" y="92" width="54" height="38" rx="7" fill="#F59E0B"/>
        <path d="M306 92L314 58H336L342 92" stroke="#1E293B" stroke-width="5" stroke-linejoin="round"/>
        <rect x="278" y="46" width="6" height="86" rx="2" fill="#334155"/>
        <rect x="242" y="114" width="38" height="6" rx="2" fill="#475569"/>
        <rect x="242" y="82" width="32" height="30" rx="3" fill="#E5A552"/>
        <circle cx="300" cy="133" r="11" fill="#1E293B"/>
        <circle cx="300" cy="133" r="4.5" fill="#94A3B8"/>
        <circle cx="336" cy="133" r="11" fill="#1E293B"/>
        <circle cx="336" cy="133" r="4.5" fill="#94A3B8"/>
      </svg>
    `,
    kpiWarehouse: `
      <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M4 16L20 6L36 16V34H29V20H11V34H4V16Z" fill="#0B4EA2"/>
        <rect x="14" y="23" width="12" height="11" rx="1.5" fill="#60A5FA"/>
      </svg>
    `,
    selesaiIllustration: `
      <svg viewBox="0 0 180 170" fill="none" xmlns="http://www.w3.org/2000/svg">
        <!-- Confetti -->
        <rect x="26" y="42" width="9" height="5" rx="2" transform="rotate(-25 26 42)" fill="#F59E0B"/>
        <rect x="142" y="34" width="10" height="5" rx="2" transform="rotate(30 142 34)" fill="#EF4444"/>
        <circle cx="38" cy="24" r="4" fill="#3B82F6"/>
        <circle cx="152" cy="72" r="4" fill="#22C55E"/>
        <rect x="18" y="96" width="8" height="5" rx="2" transform="rotate(20 18 96)" fill="#3B82F6"/>
        <circle cx="122" cy="18" r="3.5" fill="#F59E0B"/>
        <!-- Clipboard -->
        <rect x="42" y="24" width="88" height="118" rx="12" fill="#2563EB"/>
        <rect x="50" y="34" width="72" height="98" rx="8" fill="#FFFFFF"/>
        <rect x="68" y="16" width="36" height="16" rx="6" fill="#60A5FA"/>
        <!-- 3 Check Rows -->
        <rect x="58" y="50" width="14" height="14" rx="4" fill="#DCFCE7"/>
        <path d="M61 57L64 60L69 54" stroke="#16A34A" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="78" y="54" width="34" height="6" rx="3" fill="#CBD5E1"/>

        <rect x="58" y="74" width="14" height="14" rx="4" fill="#DCFCE7"/>
        <path d="M61 81L64 84L69 78" stroke="#16A34A" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="78" y="78" width="34" height="6" rx="3" fill="#CBD5E1"/>

        <rect x="58" y="98" width="14" height="14" rx="4" fill="#DCFCE7"/>
        <path d="M61 105L64 108L69 102" stroke="#16A34A" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="78" y="102" width="26" height="6" rx="3" fill="#CBD5E1"/>
        <!-- Big Green Check Badge -->
        <circle cx="128" cy="112" r="24" fill="#22C55E" stroke="#FFFFFF" stroke-width="4"/>
        <path d="M118 112L125 119L139 105" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    `
  };

  /* =========================================================
     HELPERS
     ========================================================= */
  function $(id) {
    return document.getElementById(id);
  }

  function showToast(message, type) {
    const container = $('toast-container');
    const el = document.createElement('div');
    el.className = 'toast-item' + (type ? ' ' + type : '');
    el.textContent = message;
    container.appendChild(el);
    setTimeout(function () {
      el.remove();
    }, 3000);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /**
   * Mengonversi link share Google Drive menjadi thumbnail langsung agar gambar tampil di aplikasi.
   */
  function resolveImageUrl(url) {
    const raw = String(url || '').trim();
    if (!raw) return '';
    const fileMatch = raw.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (fileMatch) {
      return 'https://drive.google.com/thumbnail?id=' + fileMatch[1] + '&sz=w400';
    }
    const idMatch = raw.match(/[?&]id=([a-zA-Z0-9_-]+)/);
    if (idMatch && raw.indexOf('drive.google.com') > -1) {
      return 'https://drive.google.com/thumbnail?id=' + idMatch[1] + '&sz=w400';
    }
    return raw;
  }

  function renderItemThumbHtml(linkGambar) {
    const resolved = resolveImageUrl(linkGambar);
    if (!resolved) return SVG.cardboardBox;
    return `<img src="${escapeHtml(resolved)}" alt="Gambar Barang" onerror="this.parentElement.innerHTML=window.__BOX_SVG__" />`;
  }

  window.__BOX_SVG__ = SVG.cardboardBox;

  /* =========================================================
     NAVIGATION
     ========================================================= */
  function navigateTo(screenName) {
    closeDrawer();
    document.querySelectorAll('.screen').forEach(function (sec) {
      sec.classList.toggle('active', sec.dataset.screen === screenName);
    });
    state.currentScreen = screenName;

    if (screenName === 'home') {
      updateHomeView();
    } else if (screenName === 'cari-barang') {
      loadItemsFromServer();
    } else if (screenName === 'hasil') {
      loadResultsFromServer();
    } else if (screenName === 'laporan') {
      loadLaporanFromServer();
    } else if (screenName === 'pengaturan') {
      populateSettingsForm();
    }
  }

  function openDrawer() {
    $('drawer-backdrop').classList.remove('hidden');
    $('nav-drawer').classList.add('open');
  }

  function closeDrawer() {
    $('drawer-backdrop').classList.add('hidden');
    $('nav-drawer').classList.remove('open');
  }

  /* =========================================================
     AUTH & HOME
     ========================================================= */
  function updateHomeView() {
    const creds = window.StockApi.getOperatorCreds();
    $('home-greeting-name').textContent = 'Hallo, ' + (creds.name || 'Operator');
    $('drawer-user-name').textContent = creds.name || 'Operator';
    $('demo-banner').classList.toggle('hidden', !window.StockApi.isDemoMode());
  }

  function handleLoginSubmit(e) {
    e.preventDefault();
    const u = $('login-username').value.trim();
    const p = $('login-password').value;
    const creds = window.StockApi.getOperatorCreds();

    if (!u || !p) {
      showToast('Masukkan username dan password.', 'error');
      return;
    }

    if (u.toLowerCase() === creds.username.toLowerCase() && p === creds.password) {
      localStorage.setItem(window.StockApi.STORAGE_KEYS.AUTH_USER, creds.name || u);
      showToast('Selamat datang, ' + (creds.name || u) + '!', 'success');
      navigateTo('home');
    } else {
      showToast('Username atau password salah.', 'error');
    }
  }

  function handleLogout() {
    localStorage.removeItem(window.StockApi.STORAGE_KEYS.AUTH_USER);
    $('login-password').value = '';
    closeDrawer();
    navigateTo('login');
  }

  /* =========================================================
     STEP 1: CARI BARANG (DARI SHEET Daftar_Barang)
     ========================================================= */
  async function loadItemsFromServer(forceRefresh) {
    const listEl = $('items-list');
    if (forceRefresh || state.items.length === 0) {
      listEl.innerHTML = '<div class="empty-state-box">Memuat daftar barang dari Google Sheets...</div>';
    }

    try {
      const items = await window.StockApi.fetchItems();
      state.items = items;
      applyItemSearch();
    } catch (err) {
      listEl.innerHTML = `
        <div class="empty-state-box">
          <strong>Gagal memuat Daftar_Barang</strong>
          <span>${escapeHtml(err.message)}</span>
          <button type="button" class="btn-outline-blue" onclick="document.querySelector('[data-nav=pengaturan]').click()">Cek Pengaturan</button>
        </div>
      `;
    }
  }

  function applyItemSearch() {
    const q = ($('search-barang-input').value || '').trim().toLowerCase();
    $('clear-search-barang').classList.toggle('hidden', q.length === 0);

    state.filteredItems = state.items.filter(function (it) {
      return (
        it.namaBarang.toLowerCase().indexOf(q) > -1 ||
        it.satuan.toLowerCase().indexOf(q) > -1
      );
    });

    renderItemsList();
  }

  function renderItemsList() {
    const listEl = $('items-list');
    $('items-count-badge').textContent = state.filteredItems.length + ' Barang';

    if (state.filteredItems.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state-box">
          <strong>Belum ada barang ditemukan</strong>
          <span>Pastikan sheet <code>Daftar_Barang</code> sudah terisi atau tambahkan barang di menu Pengaturan.</span>
        </div>
      `;
      $('btn-pilih-barang').disabled = !state.selectedItem;
      return;
    }

    listEl.innerHTML = state.filteredItems.map(function (item) {
      const isSelected = state.selectedItem && state.selectedItem.rowIndex === item.rowIndex && state.selectedItem.namaBarang === item.namaBarang;
      return `
        <div class="item-card ${isSelected ? 'selected' : ''}" data-row="${item.rowIndex}" data-nama="${escapeHtml(item.namaBarang)}">
          <div class="item-thumb">${renderItemThumbHtml(item.linkGambar)}</div>
          <div class="item-card-info">
            <div class="item-card-name">${escapeHtml(item.namaBarang)}</div>
            <div class="item-card-satuan">Satuan: ${escapeHtml(item.satuan || 'Pcs')}</div>
          </div>
          <div class="item-card-status">
            ${isSelected ? '<span class="item-check-circle">&#10003;</span>' : '&rsaquo;'}
          </div>
        </div>
      `;
    }).join('');

    listEl.querySelectorAll('.item-card').forEach(function (card) {
      card.addEventListener('click', function () {
        const row = Number(card.dataset.row);
        const nama = card.dataset.nama;
        const found = state.items.find(function (it) {
          return it.rowIndex === row && it.namaBarang === nama;
        });
        if (!found) return;

        // Jika klik ulang item yang sudah terpilih, langsung lanjut ke Input Qty
        if (state.selectedItem && state.selectedItem.rowIndex === found.rowIndex && state.selectedItem.namaBarang === found.namaBarang) {
          goToInputQty();
          return;
        }

        state.selectedItem = found;
        renderItemsList();
        $('btn-pilih-barang').disabled = false;
      });
    });

    $('btn-pilih-barang').disabled = !state.selectedItem;
  }

  /* =========================================================
     STEP 2: INPUT QTY & FOTO DOKUMENTASI
     ========================================================= */
  function goToInputQty() {
    if (!state.selectedItem) {
      showToast('Pilih barang terlebih dahulu.', 'error');
      return;
    }

    const item = state.selectedItem;
    $('selected-item-thumb').innerHTML = renderItemThumbHtml(item.linkGambar);
    $('selected-item-row-badge').textContent = 'Item #' + Math.max(1, item.rowIndex - 1);
    $('selected-item-name').textContent = item.namaBarang;
    $('selected-item-satuan').textContent = 'Satuan : ' + (item.satuan || 'Pcs');
    $('label-jumlah-barang').textContent = 'Jumlah Barang (' + (item.satuan || 'Pcs') + ')';

    $('input-qty-value').value = '1';
    $('input-keterangan').value = '';
    clearPendingPhoto();

    navigateTo('input-qty');
  }

  function clearPendingPhoto() {
    state.pendingPhoto = null;
    $('input-foto-opname').value = '';
    $('input-foto-galeri').value = '';
    $('photo-empty-state').classList.remove('hidden');
    $('photo-preview-state').classList.add('hidden');
    $('photo-preview-img').src = '';
  }

  async function handlePhotoSelected(file) {
    if (!file) return;
    try {
      showToast('Memproses foto...', '');
      const compressed = await window.StockApi.compressImageFile(file, 1280, 0.78);
      state.pendingPhoto = compressed;
      $('photo-preview-img').src = compressed.dataUrl;
      $('photo-meta-name').textContent = compressed.name;
      $('photo-meta-size').textContent = compressed.sizeKb + ' KB • Siap unggah ke Drive';
      $('photo-empty-state').classList.add('hidden');
      $('photo-preview-state').classList.remove('hidden');
    } catch (err) {
      showToast(err.message || 'Gagal memproses foto.', 'error');
    }
  }

  async function handleSaveOpname(e) {
    e.preventDefault();
    if (state.isSaving || !state.selectedItem) return;

    const qtyVal = Number($('input-qty-value').value);
    if (isNaN(qtyVal) || qtyVal < 0 || $('input-qty-value').value.trim() === '') {
      showToast('Masukkan jumlah Qty yang valid.', 'error');
      $('input-qty-value').focus();
      return;
    }

    const keterangan = $('input-keterangan').value.trim();
    const btn = $('btn-simpan-data');
    const lbl = $('btn-simpan-label');

    state.isSaving = true;
    btn.disabled = true;
    lbl.textContent = state.pendingPhoto ? 'Menyimpan & Upload Foto...' : 'Menyimpan Data...';

    try {
      const res = await window.StockApi.saveOpname({
        namaBarang: state.selectedItem.namaBarang,
        satuan: state.selectedItem.satuan,
        qty: qtyVal,
        keterangan: keterangan,
        photoBase64: state.pendingPhoto ? state.pendingPhoto.dataUrl : '',
        photoMimeType: state.pendingPhoto ? state.pendingPhoto.mimeType : ''
      });

      const saved = res.data || {};
      $('saved-subtitle').textContent = 'Stock Opname untuk ' + saved.namaBarang + ' telah tercatat.';
      $('saved-no').textContent = saved.no || '-';
      $('saved-nama').textContent = saved.namaBarang || '-';
      $('saved-qty').textContent = (saved.qty !== undefined ? saved.qty : qtyVal) + ' ' + (state.selectedItem.satuan || '');
      $('saved-waktu').textContent = saved.tanggalInput || '-';

      if (saved.linkFoto && saved.linkFoto !== '#demo-photo') {
        $('saved-foto-row').classList.remove('hidden');
        $('saved-foto-link').innerHTML = `<a href="${escapeHtml(saved.linkFoto)}" target="_blank" rel="noopener">Lihat Foto di Drive</a>`;
      } else if (state.pendingPhoto) {
        $('saved-foto-row').classList.remove('hidden');
        $('saved-foto-link').textContent = 'Tersimpan lokal (Mode Pratinjau)';
      } else {
        $('saved-foto-row').classList.add('hidden');
      }

      clearPendingPhoto();
      state.selectedItem = null;
      navigateTo('saved');
      showToast('Data berhasil disimpan!', 'success');
    } catch (err) {
      showToast('Gagal menyimpan: ' + err.message, 'error');
    } finally {
      state.isSaving = false;
      btn.disabled = false;
      lbl.textContent = 'Simpan Data';
    }
  }

  /* =========================================================
     SCREEN 7: HASIL STOCK OPNAME & EKSPOR EXCEL
     ========================================================= */
  async function loadResultsFromServer() {
    const tbody = $('results-tbody');
    tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;padding:24px;color:#64748B;">Memuat hasil Stock Opname...</td></tr>';

    try {
      const res = await window.StockApi.fetchResults();
      state.results = res.items || [];
      state.resultsSummary = res.summary || { totalItem: 0, totalQty: 0 };

      $('hasil-total-item').textContent = state.resultsSummary.totalItem + ' Barang';
      $('hasil-total-qty').textContent = Number(state.resultsSummary.totalQty || 0).toLocaleString('id-ID') + ' Unit';

      applyResultsSearch();
    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="4" style="text-align:center;padding:24px;color:#DC2626;">Gagal memuat hasil: ${escapeHtml(err.message)}</td></tr>`;
    }
  }

  function applyResultsSearch() {
    const q = ($('search-hasil-input').value || '').trim().toLowerCase();
    state.filteredResults = state.results.filter(function (row) {
      return (
        String(row.no || '').toLowerCase().indexOf(q) > -1 ||
        String(row.namaBarang || '').toLowerCase().indexOf(q) > -1 ||
        String(row.tanggalInput || '').toLowerCase().indexOf(q) > -1
      );
    });
    renderResultsTable();
  }

  function renderResultsTable() {
    const tbody = $('results-tbody');
    if (state.filteredResults.length === 0) {
      tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;padding:26px;color:#64748B;">Belum ada data hasil Stock Opname.</td></tr>';
      return;
    }

    tbody.innerHTML = state.filteredResults.map(function (row, idx) {
      const hasPhoto = Boolean(row.linkFoto || row.demoPhotoDataUrl);
      const shortDate = String(row.tanggalInput || '').split(' ')[0] || '-';
      return `
        <tr data-idx="${idx}">
          <td class="col-no">${escapeHtml(row.no)}</td>
          <td class="col-tgl">${escapeHtml(shortDate)}</td>
          <td>
            <div class="nama-cell-wrap">
              <span>${escapeHtml(row.namaBarang)}</span>
              ${hasPhoto ? '<span class="foto-mini-badge" title="Ada Lampiran Foto"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg></span>' : ''}
            </div>
          </td>
          <td class="col-qty">${Number(row.qty || 0).toLocaleString('id-ID')}</td>
        </tr>
      `;
    }).join('');

    tbody.querySelectorAll('tr').forEach(function (tr) {
      tr.addEventListener('click', function () {
        const idx = Number(tr.dataset.idx);
        const item = state.filteredResults[idx];
        if (item) openResultDetailModal(item);
      });
    });
  }

  function openResultDetailModal(row) {
    state.modalRowIndex = row.rowIndex;
    let photoHtml = '<span style="color:#64748B;">Tidak ada lampiran foto</span>';
    if (row.demoPhotoDataUrl) {
      photoHtml = `<img src="${row.demoPhotoDataUrl}" alt="Foto" style="width:100%;max-height:200px;object-fit:cover;border-radius:10px;margin-top:6px;" />`;
    } else if (row.linkFoto) {
      photoHtml = `<a href="${escapeHtml(row.linkFoto)}" target="_blank" rel="noopener" style="color:#1D6FE2;font-weight:700;">Buka Foto di Google Drive &rsaquo;</a>`;
    }

    $('modal-detail-body').innerHTML = `
      <div><strong>No:</strong> ${escapeHtml(row.no)}</div>
      <div><strong>Tanggal Input:</strong> ${escapeHtml(row.tanggalInput)}</div>
      <div><strong>Nama Barang:</strong> ${escapeHtml(row.namaBarang)}</div>
      <div><strong>Qty:</strong> ${escapeHtml(row.qty)} ${escapeHtml(row.satuan || '')}</div>
      <div><strong>Keterangan:</strong> ${escapeHtml(row.keterangan || '-')}</div>
      <div><strong>Dokumentasi Foto:</strong><br/>${photoHtml}</div>
    `;

    $('btn-modal-delete').classList.remove('hidden');
    $('detail-modal').classList.remove('hidden');
  }

  function closeDetailModal() {
    $('detail-modal').classList.add('hidden');
    state.modalRowIndex = null;
  }

  /**
   * Ekspor Excel (.xlsx) dengan kolom tepat: No, Nama Barang, Qty
   */
  function exportResultsToExcel() {
    const source = state.filteredResults.length > 0 ? state.filteredResults : state.results;
    if (!source || source.length === 0) {
      showToast('Belum ada data untuk diexport.', 'error');
      return;
    }

    if (typeof XLSX === 'undefined') {
      showToast('Library Excel belum termuat. Periksa koneksi internet.', 'error');
      return;
    }

    const rows = source.map(function (item) {
      return {
        'No': item.no,
        'Nama Barang': item.namaBarang,
        'Qty': Number(item.qty || 0)
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(rows, { header: ['No', 'Nama Barang', 'Qty'] });
    worksheet['!cols'] = [
      { wch: 8 },
      { wch: 36 },
      { wch: 12 }
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Hasil_Stock_Opname');

    const now = new Date();
    const dateStamp = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
    XLSX.writeFile(workbook, 'Hasil_Stock_Opname_' + dateStamp + '.xlsx');
    showToast('File Excel berhasil diunduh.', 'success');
  }

  /* =========================================================
     LAPORAN & PENGATURAN
     ========================================================= */
  async function loadLaporanFromServer() {
    try {
      const res = await window.StockApi.fetchResults();
      state.results = res.items || [];
      state.resultsSummary = res.summary || { totalItem: 0, totalQty: 0 };

      const fotoCount = state.results.filter(function (r) {
        return Boolean(r.linkFoto || r.demoPhotoDataUrl);
      }).length;

      $('lap-total-entry').textContent = state.resultsSummary.totalItem;
      $('lap-total-qty').textContent = Number(state.resultsSummary.totalQty || 0).toLocaleString('id-ID');
      $('lap-total-foto').textContent = fotoCount;

      // Rekap per Nama Barang
      const grouped = {};
      state.results.forEach(function (r) {
        const key = r.namaBarang || 'Lainnya';
        grouped[key] = (grouped[key] || 0) + Number(r.qty || 0);
      });

      const entries = Object.keys(grouped);
      const rekapEl = $('laporan-rekap-list');
      if (entries.length === 0) {
        rekapEl.innerHTML = '<p style="font-size:12.5px;color:#64748B;">Belum ada data stok opname.</p>';
      } else {
        rekapEl.innerHTML = entries.map(function (name) {
          return `
            <div class="rekap-row">
              <span>${escapeHtml(name)}</span>
              <strong>${Number(grouped[name]).toLocaleString('id-ID')}</strong>
            </div>
          `;
        }).join('');
      }
    } catch (err) {
      showToast('Gagal memuat laporan: ' + err.message, 'error');
    }
  }

  function populateSettingsForm() {
    $('setting-gas-url').value = window.StockApi.getGasUrl();
    const creds = window.StockApi.getOperatorCreds();
    $('setting-operator-name').value = creds.name || 'Operator';
    $('setting-login-user').value = creds.username || 'operator';
    $('setting-login-pass').value = '';
  }

  async function testGasConnection() {
    const statusBox = $('gas-status-box');
    statusBox.classList.remove('hidden', 'ok', 'err');
    statusBox.textContent = 'Menghubungi Google Apps Script...';

    try {
      const res = await window.StockApi.pingAndInit();
      statusBox.classList.add('ok');
      if (res.demo) {
        statusBox.innerHTML = '<strong>Mode Pratinjau Aktif</strong><br/>Tempel URL Web App Code.gs dan klik Simpan URL untuk terhubung ke Google Sheets &amp; Drive.';
      } else {
        statusBox.innerHTML = `
          <strong>Terhubung ke Google Spreadsheet &amp; Drive!</strong><br/>
          Sheet Barang: <code>${escapeHtml(res.info.daftarBarangSheet)}</code> (${res.itemCount} barang)<br/>
          Sheet Hasil: <code>${escapeHtml(res.info.hasilSheet)}</code> (${res.resultCount} baris)<br/>
          Folder Drive: <strong>${escapeHtml(res.info.driveFolderName)}</strong>
        `;
      }
    } catch (err) {
      statusBox.classList.add('err');
      statusBox.textContent = 'Gagal terhubung: ' + err.message;
    }
  }

  /* =========================================================
     INIT & EVENT LISTENERS
     ========================================================= */
  function injectIllustrations() {
    $('splash-logo').innerHTML = SVG.brandLogo;
    $('login-logo').innerHTML = SVG.brandLogo;
    $('tentang-logo').innerHTML = SVG.brandLogo;
    $('login-forklift-bg').innerHTML = SVG.warehouseForkliftBg;
    $('home-forklift-bg').innerHTML = SVG.warehouseForkliftBg;
    $('kpi-warehouse-icon').innerHTML = SVG.kpiWarehouse;
    $('kpi-box-icon').innerHTML = SVG.cardboardBox;
    $('selesai-illustration').innerHTML = SVG.selesaiIllustration;
  }

  function bindEvents() {
    // Delegated navigation buttons
    document.querySelectorAll('[data-nav]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        navigateTo(btn.dataset.nav);
      });
    });

    // Splash tap to skip
    $('screen-splash').addEventListener('click', function () {
      const loggedIn = Boolean(localStorage.getItem(window.StockApi.STORAGE_KEYS.AUTH_USER));
      navigateTo(loggedIn ? 'home' : 'login');
    });

    // Login
    $('login-form').addEventListener('submit', handleLoginSubmit);
    $('toggle-password').addEventListener('click', function () {
      const input = $('login-password');
      input.type = input.type === 'password' ? 'text' : 'password';
    });

    // Drawer
    $('btn-open-drawer').addEventListener('click', openDrawer);
    $('drawer-backdrop').addEventListener('click', closeDrawer);
    $('btn-logout').addEventListener('click', handleLogout);

    // Home actions
    $('btn-mulai-opname').addEventListener('click', function () {
      state.selectedItem = null;
      navigateTo('cari-barang');
    });
    $('btn-home-refresh').addEventListener('click', function () {
      updateHomeView();
      showToast('Beranda diperbarui.', 'success');
    });

    // Step 1: Cari Barang
    $('search-barang-input').addEventListener('input', applyItemSearch);
    $('clear-search-barang').addEventListener('click', function () {
      $('search-barang-input').value = '';
      applyItemSearch();
    });
    $('btn-refresh-items').addEventListener('click', function () {
      loadItemsFromServer(true);
    });
    $('btn-pilih-barang').addEventListener('click', goToInputQty);

    // Step 2: Input Qty & Foto
    $('btn-qty-up').addEventListener('click', function () {
      const inp = $('input-qty-value');
      inp.value = Math.max(0, Number(inp.value || 0) + 1);
    });
    $('btn-qty-down').addEventListener('click', function () {
      const inp = $('input-qty-value');
      inp.value = Math.max(0, Number(inp.value || 0) - 1);
    });
    $('btn-ambil-kamera').addEventListener('click', function () {
      $('input-foto-opname').click();
    });
    $('btn-pilih-galeri').addEventListener('click', function () {
      $('input-foto-galeri').click();
    });
    $('input-foto-opname').addEventListener('change', function (e) {
      if (e.target.files && e.target.files[0]) {
        handlePhotoSelected(e.target.files[0]);
      }
    });
    $('input-foto-galeri').addEventListener('change', function (e) {
      if (e.target.files && e.target.files[0]) {
        handlePhotoSelected(e.target.files[0]);
      }
    });
    $('btn-hapus-foto').addEventListener('click', clearPendingPhoto);
    $('input-qty-form').addEventListener('submit', handleSaveOpname);

    // Screen 7: Hasil Stock Opname
    $('search-hasil-input').addEventListener('input', applyResultsSearch);
    $('btn-refresh-results').addEventListener('click', loadResultsFromServer);
    $('btn-download-excel').addEventListener('click', exportResultsToExcel);
    $('btn-cetak-hasil').addEventListener('click', function () {
      $('print-timestamp').textContent = 'Dicetak pada: ' + new Date().toLocaleString('id-ID');
      window.print();
    });

    // Modal Detail
    $('btn-close-modal').addEventListener('click', closeDetailModal);
    $('btn-modal-ok').addEventListener('click', closeDetailModal);
    $('detail-modal').addEventListener('click', function (e) {
      if (e.target === $('detail-modal')) closeDetailModal();
    });
    $('btn-modal-delete').addEventListener('click', async function () {
      if (!state.modalRowIndex) return;
      if (!confirm('Yakin ingin menghapus baris data ini?')) return;
      try {
        await window.StockApi.deleteResult(state.modalRowIndex);
        closeDetailModal();
        showToast('Baris data berhasil dihapus.', 'success');
        loadResultsFromServer();
      } catch (err) {
        showToast('Gagal menghapus: ' + err.message, 'error');
      }
    });

    // Laporan
    $('btn-laporan-refresh').addEventListener('click', loadLaporanFromServer);
    $('btn-laporan-export').addEventListener('click', exportResultsToExcel);

    // Pengaturan
    $('btn-save-gas-url').addEventListener('click', function () {
      window.StockApi.setGasUrl($('setting-gas-url').value);
      showToast('URL Google Apps Script disimpan.', 'success');
      testGasConnection();
    });
    $('btn-test-gas').addEventListener('click', function () {
      window.StockApi.setGasUrl($('setting-gas-url').value);
      testGasConnection();
    });
    $('btn-seed-sample').addEventListener('click', async function () {
      try {
        const res = await window.StockApi.seedSampleItems();
        showToast(res.message || 'Contoh data ditambahkan.', 'success');
      } catch (err) {
        showToast('Gagal mengisi contoh data: ' + err.message, 'error');
      }
    });
    $('form-add-item').addEventListener('submit', async function (e) {
      e.preventDefault();
      const namaBarang = $('add-nama-barang').value.trim();
      const satuan = $('add-satuan-barang').value.trim() || 'Pcs';
      const linkGambar = $('add-link-gambar').value.trim();
      if (!namaBarang) {
        showToast('Nama Barang wajib diisi.', 'error');
        return;
      }
      try {
        await window.StockApi.addItem({ namaBarang, satuan, linkGambar });
        $('add-nama-barang').value = '';
        $('add-satuan-barang').value = '';
        $('add-link-gambar').value = '';
        state.items = [];
        showToast('Barang ditambahkan ke Daftar_Barang.', 'success');
      } catch (err) {
        showToast('Gagal menambah barang: ' + err.message, 'error');
      }
    });
    $('form-operator-profile').addEventListener('submit', function (e) {
      e.preventDefault();
      const current = window.StockApi.getOperatorCreds();
      const name = $('setting-operator-name').value.trim() || current.name;
      const username = $('setting-login-user').value.trim() || current.username;
      const newPass = $('setting-login-pass').value;
      window.StockApi.setOperatorCreds({
        name: name,
        username: username,
        password: newPass ? newPass : current.password
      });
      localStorage.setItem(window.StockApi.STORAGE_KEYS.AUTH_USER, name);
      $('setting-login-pass').value = '';
      updateHomeView();
      showToast('Profil operator disimpan.', 'success');
    });
  }

  function initApp() {
    injectIllustrations();
    bindEvents();

    // Auto-transisi dari Splash Screen ke Login/Home setelah 1.6 detik
    setTimeout(function () {
      if (state.currentScreen === 'splash') {
        const loggedIn = Boolean(localStorage.getItem(window.StockApi.STORAGE_KEYS.AUTH_USER));
        navigateTo(loggedIn ? 'home' : 'login');
      }
    }, 1600);
  }

  document.addEventListener('DOMContentLoaded', initApp);
})();
