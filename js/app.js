/**
 * Stock Opname Gudang - Main Frontend Controller
 */
(function () {
  const state = {
    currentScreen: 'welcome',
    items: [],
    filteredItems: [],
    selectedItem: null,
    results: [],
    filteredResults: [],
    resultsSummary: { totalItem: 0, totalQty: 0 },
    pendingBackupItems: [],
    pendingPhoto: null, // { dataUrl, mimeType, sizeKb, name }
    isSaving: false,
    modalRowIndex: null,
    modalRowItem: null
  };

  /* =========================================================
     SVG ASSETS (SESUAI DESAIN FOTO LAMPIRAN)
     ========================================================= */
  const SVG = {
    brandLogo: `
      <svg viewBox="0 0 140 124" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M10 46L65 12L120 46V56H110V104H20V56H10V46Z" fill="#0B5ED7"/>
        <path d="M65 12L10 46L17 53L65 23L113 53L120 46L65 12Z" fill="#083D8A"/>
        <rect x="30" y="52" width="70" height="52" rx="3" fill="#FFFFFF"/>
        <rect x="30" y="52" width="70" height="6" fill="#DBEAFE"/>
        <rect x="46" y="56" width="24" height="20" rx="2" fill="#F5B731"/>
        <path d="M55 56H61V63L58 61.5L55 63V56Z" fill="#D97706"/>
        <rect x="35" y="77" width="26" height="23" rx="2" fill="#F29F38"/>
        <path d="M45 77H51V84L48 82.5L45 84V77Z" fill="#B45309"/>
        <rect x="63" y="77" width="26" height="23" rx="2" fill="#F5B731"/>
        <path d="M73 77H79V84L76 82.5L73 84V77Z" fill="#D97706"/>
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
        <rect x="24" y="34" width="120" height="126" fill="#CBD5E1" opacity="0.4"/>
        <rect x="34" y="48" width="44" height="32" rx="3" fill="#E2A458" opacity="0.55"/>
        <rect x="86" y="48" width="44" height="32" rx="3" fill="#D99341" opacity="0.55"/>
        <rect x="34" y="92" width="44" height="32" rx="3" fill="#D99341" opacity="0.55"/>
        <rect x="86" y="92" width="44" height="32" rx="3" fill="#E2A458" opacity="0.55"/>
        <rect x="165" y="48" width="110" height="112" fill="#CBD5E1" opacity="0.3"/>
        <rect x="0" y="138" width="430" height="22" fill="#CBD5E1" opacity="0.5"/>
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
        <rect x="26" y="42" width="9" height="5" rx="2" transform="rotate(-25 26 42)" fill="#F59E0B"/>
        <rect x="142" y="34" width="10" height="5" rx="2" transform="rotate(30 142 34)" fill="#EF4444"/>
        <circle cx="38" cy="24" r="4" fill="#3B82F6"/>
        <circle cx="152" cy="72" r="4" fill="#22C55E"/>
        <rect x="18" y="96" width="8" height="5" rx="2" transform="rotate(20 18 96)" fill="#3B82F6"/>
        <circle cx="122" cy="18" r="3.5" fill="#F59E0B"/>
        <rect x="42" y="24" width="88" height="118" rx="12" fill="#2563EB"/>
        <rect x="50" y="34" width="72" height="98" rx="8" fill="#FFFFFF"/>
        <rect x="68" y="16" width="36" height="16" rx="6" fill="#60A5FA"/>
        <rect x="58" y="50" width="14" height="14" rx="4" fill="#DCFCE7"/>
        <path d="M61 57L64 60L69 54" stroke="#16A34A" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="78" y="54" width="34" height="6" rx="3" fill="#CBD5E1"/>
        <rect x="58" y="74" width="14" height="14" rx="4" fill="#DCFCE7"/>
        <path d="M61 81L64 84L69 78" stroke="#16A34A" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="78" y="78" width="34" height="6" rx="3" fill="#CBD5E1"/>
        <rect x="58" y="98" width="14" height="14" rx="4" fill="#DCFCE7"/>
        <path d="M61 105L64 108L69 102" stroke="#16A34A" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="78" y="102" width="26" height="6" rx="3" fill="#CBD5E1"/>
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

  let toastTimer = null;

  function showToast(message, type) {
    const container = $('toast-container');
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
    container.innerHTML = '';

    const el = document.createElement('div');
    el.className = 'toast-item' + (type ? ' ' + type : '');
    el.innerHTML = '<span class="toast-dot"></span><span>' + escapeHtml(message) + '</span>';
    container.appendChild(el);

    toastTimer = setTimeout(function () {
      el.classList.add('hiding');
      setTimeout(function () {
        el.remove();
      }, 220);
    }, 2600);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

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
     NAVIGATION & BOTTOM BAR
     ========================================================= */
  const USER_NAME_KEY = 'so_user_name';
  const ITEMS_CACHE_KEY = 'so_cached_items_v1';
  const RESULTS_CACHE_KEY = 'so_cached_results_v1';

  function readJsonCache(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writeJsonCache(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {
      // Abaikan jika storage penuh
    }
  }

  function getUserName() {
    return (localStorage.getItem(USER_NAME_KEY) || '').trim() || 'Operator';
  }

  function canResetOpname(name) {
    return String(name || '').trim().replace(/\s+/g, ' ').toLowerCase() === 'dasema hulu';
  }

  function applyUserNameToUI() {
    const name = getUserName();
    const greetingEl = $('home-greeting-name');
    if (greetingEl) greetingEl.textContent = 'Hallo, ' + name;
    const userInput = $('setting-user-name');
    if (userInput) userInput.value = name;
    const resetCard = $('reset-settings-card') || document.querySelector('.reset-danger-card');
    if (resetCard) {
      resetCard.classList.toggle('hidden', !canResetOpname(name));
    }
  }

  const BOTTOM_NAV_SCREENS = ['home', 'hasil', 'pengaturan', 'tentang'];

  function updateBottomNav(screenName) {
    const nav = $('bottom-nav');
    const shouldShow = BOTTOM_NAV_SCREENS.indexOf(screenName) > -1;
    nav.classList.toggle('hidden', !shouldShow);

    nav.querySelectorAll('.bottom-nav-item').forEach(function (btn) {
      const tab = btn.dataset.tab;
      const active =
        tab === screenName ||
        (screenName === 'tentang' && tab === 'home');
      btn.classList.toggle('active', active);
    });
  }

  function navigateTo(screenName, options) {
    options = options || {};
    const prevScreen = state.currentScreen;

    document.querySelectorAll('.screen').forEach(function (sec) {
      sec.classList.toggle('active', sec.dataset.screen === screenName);
    });
    state.currentScreen = screenName;
    updateBottomNav(screenName);

    // Kelola riwayat Back HP / browser agar Back membawa ke Home dulu sebelum keluar
    if (!options.fromPopState && window.history && window.history.pushState) {
      if (screenName === 'home') {
        if (prevScreen === 'welcome' || prevScreen === 'splash') {
          window.history.replaceState({ screen: 'home' }, '');
        } else if (prevScreen !== 'home') {
          window.history.replaceState({ screen: 'home' }, '');
        }
      } else if (screenName !== 'welcome' && screenName !== 'splash') {
        if (prevScreen === 'home') {
          window.history.pushState({ screen: screenName }, '');
        } else if (screenName === 'input-qty' && prevScreen === 'cari-barang') {
          window.history.pushState({ screen: screenName }, '');
        } else {
          window.history.replaceState({ screen: screenName }, '');
        }
      }
    }

    if (screenName === 'cari-barang') {
      loadItemsFromServer();
    } else if (screenName === 'hasil') {
      loadResultsFromServer();
    } else if (screenName === 'pengaturan') {
      applyUserNameToUI();
    }
  }

  function handleMorphEnter() {
    const btn = $('btn-masuk-app');
    const motoStage = $('moto-stage');
    if (btn.classList.contains('morphing') || motoStage.classList.contains('driving')) return;

    btn.classList.add('morphing');
    setTimeout(function () {
      btn.classList.add('hidden');
      motoStage.classList.remove('hidden');
      // Paksa reflow agar animasi jalan dari awal
      void motoStage.offsetWidth;
      motoStage.classList.add('driving');
    }, 240);

    setTimeout(function () {
      navigateTo('home');
      motoStage.classList.remove('driving');
      motoStage.classList.add('hidden');
      btn.classList.remove('hidden', 'morphing');
    }, 2300);
  }

  /* =========================================================
     STEP 1: CARI BARANG (INSTANT CACHE + BACKGROUND SYNC)
     ========================================================= */
  async function loadItemsFromServer(forceRefresh) {
    const listEl = $('items-list');
    if (state.items.length === 0) {
      const cached = readJsonCache(ITEMS_CACHE_KEY, []);
      if (cached.length > 0) {
        state.items = cached;
        applyItemSearch();
      } else {
        listEl.innerHTML = '<div class="empty-state-box">Memuat daftar barang...</div>';
      }
    } else if (!forceRefresh) {
      applyItemSearch();
    }

    try {
      const items = await window.StockApi.fetchItems();
      const prevJson = JSON.stringify(state.items);
      const nextJson = JSON.stringify(items);
      if (prevJson !== nextJson || state.items.length === 0) {
        state.items = items;
        writeJsonCache(ITEMS_CACHE_KEY, items);
        if (state.currentScreen === 'cari-barang') {
          applyItemSearch();
        }
      }
    } catch (err) {
      if (state.items.length === 0) {
        listEl.innerHTML = `
          <div class="empty-state-box">
            <strong>Gagal memuat daftar barang</strong>
            <span>${escapeHtml(err.message)}</span>
          </div>
        `;
      }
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
          <span>Tambahkan barang baru melalui menu Pengaturan di bawah.</span>
        </div>
      `;
      $('btn-pilih-barang').disabled = !state.selectedItem;
      return;
    }

    listEl.innerHTML = state.filteredItems.map(function (item) {
      const isSelected = state.selectedItem && state.selectedItem.rowIndex === item.rowIndex && state.selectedItem.namaBarang === item.namaBarang;
      const satuanText = String(item.satuan || '').trim() || '-';
      return `
        <div class="item-card ${isSelected ? 'selected' : ''}" data-row="${item.rowIndex}" data-nama="${escapeHtml(item.namaBarang)}">
          <div class="item-thumb">${renderItemThumbHtml(item.linkGambar)}</div>
          <div class="item-card-info">
            <div class="item-card-name">${escapeHtml(item.namaBarang)}</div>
            <div class="item-card-satuan">Satuan: ${escapeHtml(satuanText)}</div>
          </div>
          <div class="item-card-status">
            ${isSelected ? '<span class="item-check-circle">&#10003;</span>' : ''}
          </div>
        </div>
      `;
    }).join('');

    $('btn-pilih-barang').disabled = !state.selectedItem;
  }

  /* =========================================================
     STEP 2: INPUT QTY (ANGKA ONLY) & KETERANGAN AUTO-GROW
     ========================================================= */
  function goToInputQty() {
    if (!state.selectedItem) {
      showToast('Pilih barang terlebih dahulu.', 'error');
      return;
    }

    const item = state.selectedItem;
    const satuanClean = String(item.satuan || '').trim();
    $('selected-item-thumb').innerHTML = renderItemThumbHtml(item.linkGambar);
    $('selected-item-row-badge').textContent = 'Item #' + Math.max(1, item.rowIndex - 1);
    $('selected-item-name').textContent = item.namaBarang;
    $('selected-item-satuan').textContent = 'Satuan : ' + (satuanClean || '-');
    $('label-jumlah-barang').textContent = 'Jumlah Barang';

    $('input-qty-value').value = '';
    const ketEl = $('input-keterangan');
    ketEl.value = '';
    autoResizeTextarea(ketEl);
    clearPendingPhoto();

    navigateTo('input-qty');
    setTimeout(function () {
      $('input-qty-value').focus();
    }, 180);
  }

  function autoResizeTextarea(el) {
    el.style.height = 'auto';
    el.style.height = Math.max(44, el.scrollHeight) + 'px';
  }

  function sanitizeDigitsOnly(inputEl) {
    const cleaned = String(inputEl.value || '').replace(/[^0-9]/g, '');
    if (inputEl.value !== cleaned) {
      inputEl.value = cleaned;
    }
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
      const compressed = await window.StockApi.compressImageFile(file, 1024, 0.72);
      state.pendingPhoto = compressed;
      $('photo-preview-img').src = compressed.dataUrl;
      $('photo-meta-name').textContent = compressed.name;
      $('photo-meta-size').textContent = compressed.sizeKb + ' KB • Siap unggah';
      $('photo-empty-state').classList.add('hidden');
      $('photo-preview-state').classList.remove('hidden');
    } catch (err) {
      showToast(err.message || 'Gagal memproses foto.', 'error');
    }
  }

  async function handleSaveOpname(e) {
    e.preventDefault();
    if (state.isSaving || !state.selectedItem) return;

    const rawQty = $('input-qty-value').value.trim();
    if (!rawQty || !/^[0-9]+$/.test(rawQty)) {
      showToast('Masukkan jumlah Qty berupa angka.', 'error');
      $('input-qty-value').focus();
      return;
    }

    const qtyVal = Number(rawQty);
    const keterangan = $('input-keterangan').value.trim();
    const btn = $('btn-simpan-data');

    state.isSaving = true;
    btn.disabled = true;
    btn.classList.remove('is-saved');
    btn.classList.add('is-saving');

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
      $('saved-qty').textContent = (saved.qty !== undefined ? saved.qty : qtyVal) + (state.selectedItem.satuan ? (' ' + state.selectedItem.satuan) : '');
      $('saved-waktu').textContent = saved.tanggalInput || '-';

      if (saved.linkFoto) {
        $('saved-foto-row').classList.remove('hidden');
        $('saved-foto-link').innerHTML = `<a href="${escapeHtml(saved.linkFoto)}" target="_blank" rel="noopener">Lihat Foto di Drive</a>`;
      } else {
        $('saved-foto-row').classList.add('hidden');
      }

      // Optimistic cache update agar Report langsung terbaru
      if (saved && saved.namaBarang) {
        state.results.push(saved);
        state.resultsSummary.totalItem = state.results.length;
        state.resultsSummary.totalQty = Number(state.resultsSummary.totalQty || 0) + Number(saved.qty || 0);
        writeJsonCache(RESULTS_CACHE_KEY, { items: state.results, summary: state.resultsSummary });
      }

      // Morph dari spinner ke lingkaran hijau ceklis
      btn.classList.remove('is-saving');
      btn.classList.add('is-saved');

      setTimeout(function () {
        clearPendingPhoto();
        state.selectedItem = null;
        navigateTo('saved');
        btn.classList.remove('is-saved');
        btn.disabled = false;
        state.isSaving = false;
      }, 450);
    } catch (err) {
      btn.classList.remove('is-saving', 'is-saved');
      btn.disabled = false;
      state.isSaving = false;
      showToast('Gagal menyimpan: ' + err.message, 'error');
    }
  }

  /* =========================================================
     SCREEN 7: REPORT / HASIL STOCK OPNAME & EKSPOR EXCEL
     ========================================================= */
  function applyResultsHeaderSummary() {
    $('hasil-total-item').textContent = state.resultsSummary.totalItem + ' Barang';
    $('hasil-total-qty').textContent = Number(state.resultsSummary.totalQty || 0).toLocaleString('id-ID') + ' Unit';
  }

  async function loadResultsFromServer() {
    const tbody = $('results-tbody');
    const cached = readJsonCache(RESULTS_CACHE_KEY, null);

    if (state.results.length === 0 && cached && Array.isArray(cached.items)) {
      state.results = cached.items;
      state.resultsSummary = cached.summary || { totalItem: 0, totalQty: 0 };
      applyResultsHeaderSummary();
      applyResultsSearch();
    } else if (state.results.length === 0) {
      tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;padding:24px;color:#64748B;">Memuat hasil Stock Opname...</td></tr>';
    } else {
      applyResultsHeaderSummary();
      applyResultsSearch();
    }

    try {
      const res = await window.StockApi.fetchResults();
      state.results = res.items || [];
      state.resultsSummary = res.summary || { totalItem: 0, totalQty: 0 };
      writeJsonCache(RESULTS_CACHE_KEY, { items: state.results, summary: state.resultsSummary });

      applyResultsHeaderSummary();
      applyResultsSearch();
    } catch (err) {
      if (state.results.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" style="text-align:center;padding:24px;color:#DC2626;">Gagal memuat hasil: ${escapeHtml(err.message)}</td></tr>`;
      }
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
      const hasPhoto = Boolean(row.linkFoto);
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
  }

  function openResultDetailModal(row) {
    state.modalRowIndex = row.rowIndex;
    state.modalRowItem = row;
    let photoHtml = '<span style="color:#64748B;">Tidak ada lampiran foto</span>';
    if (row.linkFoto) {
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
    state.modalRowItem = null;
  }

  function openDeleteRowModal() {
    if (!state.modalRowIndex) return;
    const item = state.modalRowItem;
    if (item && item.namaBarang) {
      $('delete-row-desc').innerHTML =
        'Data <strong>' + escapeHtml(item.namaBarang) + '</strong> (Qty: <strong>' +
        escapeHtml(item.qty) + '</strong>) akan dihapus. Lanjutkan?';
    } else {
      $('delete-row-desc').textContent = 'Baris data ini akan dihapus permanen. Lanjutkan?';
    }
    $('delete-row-confirm-modal').classList.remove('hidden');
  }

  function closeDeleteRowModal() {
    $('delete-row-confirm-modal').classList.add('hidden');
  }

  async function handleConfirmDeleteRow() {
    if (!state.modalRowIndex) return;
    const rowIndex = state.modalRowIndex;
    const btn = $('btn-confirm-delete-row');
    const cancelBtn = $('btn-cancel-delete-row');
    btn.disabled = true;
    cancelBtn.disabled = true;
    btn.innerHTML = '<span class="btn-loading-dots" aria-label="Menghapus"><span></span><span></span><span></span></span>';

    try {
      await window.StockApi.deleteResult(rowIndex);
      state.results = state.results.filter(function (r) { return Number(r.rowIndex) !== Number(rowIndex); });
      state.resultsSummary.totalItem = state.results.length;
      state.resultsSummary.totalQty = state.results.reduce(function (acc, r) { return acc + Number(r.qty || 0); }, 0);
      writeJsonCache(RESULTS_CACHE_KEY, { items: state.results, summary: state.resultsSummary });
      closeDeleteRowModal();
      closeDetailModal();
      showToast('Baris data berhasil dihapus.', 'success');
      loadResultsFromServer();
    } catch (err) {
      showToast('Gagal menghapus: ' + err.message, 'error');
    } finally {
      btn.disabled = false;
      cancelBtn.disabled = false;
      btn.textContent = 'Ya, Hapus';
    }
  }

  function buildExcelResumeWorkbook(source, includeDetailSheet) {
    // Resume / Rekap total Qty & gabungan Keterangan berdasarkan Nama Barang
    const groupedMap = new Map();
    source.forEach(function (item) {
      const displayName = String(item.namaBarang || '').trim();
      if (!displayName) return;
      const key = displayName.toLowerCase();
      const qty = Number(item.qty || 0);
      const ket = String(item.keterangan || '').trim();

      if (groupedMap.has(key)) {
        const existing = groupedMap.get(key);
        existing.qty += isNaN(qty) ? 0 : qty;
        if (ket && existing.kets.indexOf(ket) === -1) {
          existing.kets.push(ket);
        }
      } else {
        groupedMap.set(key, {
          namaBarang: displayName,
          qty: isNaN(qty) ? 0 : qty,
          kets: ket ? [ket] : []
        });
      }
    });

    const rows = [];
    let no = 1;
    groupedMap.forEach(function (entry) {
      rows.push({
        'No': no++,
        'Nama Barang': entry.namaBarang,
        'Qty': entry.qty,
        'Keterangan': entry.kets.join('; ')
      });
    });

    const worksheet = XLSX.utils.json_to_sheet(rows, { header: ['No', 'Nama Barang', 'Qty', 'Keterangan'] });
    worksheet['!cols'] = [{ wch: 8 }, { wch: 36 }, { wch: 12 }, { wch: 30 }];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Resume_Stock_Opname');

    if (includeDetailSheet) {
      const detailRows = source.map(function (it) {
        return {
          'Tanggal Input': it.tanggalInput || '',
          'No': it.no,
          'Nama Barang': it.namaBarang,
          'Qty': Number(it.qty || 0),
          'Keterangan': it.keterangan || '',
          'Link Foto': it.linkFoto || ''
        };
      });
      const detailSheet = XLSX.utils.json_to_sheet(detailRows);
      detailSheet['!cols'] = [{ wch: 20 }, { wch: 8 }, { wch: 32 }, { wch: 10 }, { wch: 24 }, { wch: 40 }];
      XLSX.utils.book_append_sheet(workbook, detailSheet, 'Detail_Inputan');
    }

    return { workbook: workbook, resumeCount: rows.length };
  }

  function saveWorkbookFile(workbook, filename) {
    if (window.AndroidBridge && typeof window.AndroidBridge.saveBase64File === 'function') {
      const base64 = XLSX.write(workbook, { bookType: 'xlsx', type: 'base64' });
      window.AndroidBridge.saveBase64File(
        base64,
        filename,
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      return true;
    }

    const wbout = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([wbout], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1500);
    return true;
  }

  function makeDateTimeStamp() {
    const now = new Date();
    const p = function (n) { return String(n).padStart(2, '0'); };
    return (
      now.getFullYear() + '-' + p(now.getMonth() + 1) + '-' + p(now.getDate()) + '_' +
      p(now.getHours()) + p(now.getMinutes()) + p(now.getSeconds())
    );
  }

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

    const built = buildExcelResumeWorkbook(source, false);
    saveWorkbookFile(built.workbook, 'Resume_Stock_Opname_' + makeDateTimeStamp() + '.xlsx');
    showToast('Resume Excel berhasil diunduh (' + built.resumeCount + ' barang).', 'success');
  }

  async function openResetConfirmModal() {
    if (!canResetOpname(getUserName())) return;
    const modal = $('reset-confirm-modal');
    const descEl = modal.querySelector('.reset-modal-desc');
    const confirmBtn = $('btn-confirm-reset');
    const cancelBtn = $('btn-cancel-reset');

    state.pendingBackupItems = [];
    descEl.innerHTML = 'Memeriksa data tersimpan...';
    confirmBtn.classList.remove('hidden');
    confirmBtn.disabled = true;
    cancelBtn.textContent = 'Batal';
    modal.classList.remove('hidden');

    try {
      const latest = await window.StockApi.fetchResults();
      const items = latest.items || [];
      state.pendingBackupItems = items;

      if (items.length > 0) {
        descEl.innerHTML =
          'Ditemukan <strong>' + items.length + ' data</strong> hasil stok opname. ' +
          'File Excel akan <strong>otomatis diunduh</strong> sebagai cadangan sebelum data dibersihkan. Lanjutkan?';
        confirmBtn.classList.remove('hidden');
        confirmBtn.disabled = false;
        cancelBtn.textContent = 'Batal';
      } else {
        descEl.innerHTML = 'Saat ini belum ada data hasil stok opname yang tersimpan (0 data).';
        confirmBtn.classList.add('hidden');
        cancelBtn.textContent = 'Tutup';
      }
    } catch (err) {
      descEl.innerHTML = 'Gagal memeriksa data: ' + escapeHtml(err.message);
      confirmBtn.classList.add('hidden');
      cancelBtn.textContent = 'Tutup';
    }
  }

  function closeResetConfirmModal() {
    $('reset-confirm-modal').classList.add('hidden');
  }

  async function handleConfirmBackupAndReset() {
    const btn = $('btn-confirm-reset');
    const cancelBtn = $('btn-cancel-reset');
    const items = state.pendingBackupItems || [];

    // Jalankan download secara sinkron tepat saat klik agar tidak diblokir browser mobile
    let didDownload = false;
    if (items.length > 0) {
      if (typeof XLSX === 'undefined') {
        showToast('Library Excel belum siap. Periksa koneksi internet.', 'error');
        return;
      }
      const built = buildExcelResumeWorkbook(items, true);
      didDownload = saveWorkbookFile(built.workbook, 'Backup_Stock_Opname_' + makeDateTimeStamp() + '.xlsx');
    }

    btn.disabled = true;
    cancelBtn.disabled = true;
    btn.innerHTML = '<span class="btn-loading-dots" aria-label="Memuat"><span></span><span></span><span></span></span>';

    try {
      if (items.length > 0) {
        await window.StockApi.resetResults();
      }

      state.results = [];
      state.filteredResults = [];
      state.pendingBackupItems = [];
      state.resultsSummary = { totalItem: 0, totalQty: 0 };
      writeJsonCache(RESULTS_CACHE_KEY, { items: [], summary: state.resultsSummary });

      closeResetConfirmModal();
      showToast(
        didDownload ? 'Backup Excel terunduh & data berhasil direset!' : 'Belum ada data untuk di-backup.',
        'success'
      );
    } catch (err) {
      showToast('Gagal reset data: ' + err.message, 'error');
    } finally {
      btn.disabled = false;
      cancelBtn.disabled = false;
      btn.textContent = 'Ya, Backup & Reset';
    }
  }

  /* =========================================================
     INIT & EVENT LISTENERS
     ========================================================= */
  function injectIllustrations() {
    $('welcome-logo').innerHTML = SVG.brandLogo;
    $('tentang-logo').innerHTML = SVG.brandLogo;
    $('welcome-forklift-bg').innerHTML = SVG.warehouseForkliftBg;
    $('home-forklift-bg').innerHTML = SVG.warehouseForkliftBg;
    $('kpi-warehouse-icon').innerHTML = SVG.kpiWarehouse;
    $('kpi-box-icon').innerHTML = SVG.cardboardBox;
    $('selesai-illustration').innerHTML = SVG.selesaiIllustration;
  }

  function bindEvents() {
    document.querySelectorAll('[data-nav]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        navigateTo(btn.dataset.nav);
      });
    });

    // Bottom Navigation Bar
    $('bottom-nav').querySelectorAll('[data-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const tab = btn.dataset.tab;
        if (tab === 'cari-barang') {
          state.selectedItem = null;
        }
        navigateTo(tab);
      });
    });

    // Tombol Masuk dengan animasi motor
    $('btn-masuk-app').addEventListener('click', handleMorphEnter);

    // Home actions
    $('btn-mulai-opname').addEventListener('click', function () {
      state.selectedItem = null;
      navigateTo('cari-barang');
    });

    // Step 1: Cari Barang (Event delegation untuk performa cepat)
    $('items-list').addEventListener('click', function (e) {
      const card = e.target.closest('.item-card');
      if (!card) return;
      const row = Number(card.dataset.row);
      const nama = card.dataset.nama;
      const found = state.items.find(function (it) {
        return it.rowIndex === row && it.namaBarang === nama;
      });
      if (!found) return;

      if (state.selectedItem && state.selectedItem.rowIndex === found.rowIndex && state.selectedItem.namaBarang === found.namaBarang) {
        goToInputQty();
        return;
      }

      state.selectedItem = found;
      renderItemsList();
      $('btn-pilih-barang').disabled = false;
    });

    $('search-barang-input').addEventListener('input', applyItemSearch);
    $('clear-search-barang').addEventListener('click', function () {
      $('search-barang-input').value = '';
      applyItemSearch();
    });
    $('btn-pilih-barang').addEventListener('click', goToInputQty);

    // Event delegation untuk tabel hasil Report
    $('results-tbody').addEventListener('click', function (e) {
      const tr = e.target.closest('tr[data-idx]');
      if (!tr) return;
      const idx = Number(tr.dataset.idx);
      const item = state.filteredResults[idx];
      if (item) openResultDetailModal(item);
    });

    // Step 2: Input Qty (Angka saja, tanpa huruf)
    const qtyInput = $('input-qty-value');
    qtyInput.addEventListener('keydown', function (e) {
      const allowedKeys = ['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab', 'Home', 'End', 'Enter'];
      if (allowedKeys.indexOf(e.key) > -1 || e.ctrlKey || e.metaKey) return;
      if (!/^[0-9]$/.test(e.key)) {
        e.preventDefault();
      }
    });
    qtyInput.addEventListener('input', function () {
      sanitizeDigitsOnly(qtyInput);
    });
    qtyInput.addEventListener('paste', function () {
      setTimeout(function () {
        sanitizeDigitsOnly(qtyInput);
      }, 0);
    });

    // Keterangan auto-grow tanpa scrollbar
    const ketInput = $('input-keterangan');
    ketInput.addEventListener('input', function () {
      autoResizeTextarea(ketInput);
    });

    // Foto Dokumentasi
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

    // Screen 7: Report / Hasil Stock Opname
    $('search-hasil-input').addEventListener('input', applyResultsSearch);
    $('btn-download-excel').addEventListener('click', exportResultsToExcel);
    $('btn-cetak-hasil').addEventListener('click', function () {
      $('print-timestamp').textContent = 'Dicetak pada: ' + new Date().toLocaleString('id-ID');
      if (window.AndroidBridge && typeof window.AndroidBridge.printPage === 'function') {
        window.AndroidBridge.printPage();
        return;
      }
      window.print();
    });

    // Modal Detail
    $('btn-close-modal').addEventListener('click', closeDetailModal);
    $('btn-modal-ok').addEventListener('click', closeDetailModal);
    $('detail-modal').addEventListener('click', function (e) {
      if (e.target === $('detail-modal')) closeDetailModal();
    });
    $('btn-modal-delete').addEventListener('click', openDeleteRowModal);
    $('btn-cancel-delete-row').addEventListener('click', closeDeleteRowModal);
    $('delete-row-confirm-modal').addEventListener('click', function (e) {
      if (e.target === $('delete-row-confirm-modal')) closeDeleteRowModal();
    });
    $('btn-confirm-delete-row').addEventListener('click', handleConfirmDeleteRow);

    // Pengaturan: Simpan Nama User
    $('form-user-name').addEventListener('submit', function (e) {
      e.preventDefault();
      const newName = $('setting-user-name').value.trim();
      if (!newName) {
        showToast('Nama User tidak boleh kosong.', 'error');
        return;
      }
      localStorage.setItem(USER_NAME_KEY, newName);
      applyUserNameToUI();
      showToast('Nama User disimpan.', 'success');
    });

    // Pengaturan: Reset Hasil Stok Opname (dengan Validasi Backup)
    $('btn-open-reset-modal').addEventListener('click', openResetConfirmModal);
    $('btn-cancel-reset').addEventListener('click', closeResetConfirmModal);
    $('reset-confirm-modal').addEventListener('click', function (e) {
      if (e.target === $('reset-confirm-modal')) closeResetConfirmModal();
    });
    $('btn-confirm-reset').addEventListener('click', handleConfirmBackupAndReset);

    // Pengaturan: Paksa Nama Barang selalu HURUF KAPITAL
    const addNamaInput = $('add-nama-barang');
    addNamaInput.addEventListener('input', function () {
      const start = addNamaInput.selectionStart;
      const end = addNamaInput.selectionEnd;
      const upper = addNamaInput.value.toUpperCase();
      if (addNamaInput.value !== upper) {
        addNamaInput.value = upper;
        if (typeof start === 'number' && typeof end === 'number') {
          addNamaInput.setSelectionRange(start, end);
        }
      }
    });

    // Pengaturan: Tambah Barang saja
    $('form-add-item').addEventListener('submit', async function (e) {
      e.preventDefault();
      const namaBarang = $('add-nama-barang').value.trim().toUpperCase();
      const satuan = $('add-satuan-barang').value.trim();
      const linkGambar = $('add-link-gambar').value.trim();
      if (!namaBarang) {
        showToast('Nama Barang wajib diisi.', 'error');
        return;
      }

      const btn = $('btn-submit-new-item');
      btn.disabled = true;
      btn.textContent = 'Menyimpan...';

      try {
        const added = await window.StockApi.addItem({ namaBarang, satuan, linkGambar });
        $('add-nama-barang').value = '';
        $('add-satuan-barang').value = '';
        $('add-link-gambar').value = '';
        if (added && added.data) {
          state.items.push(added.data);
          state.items.sort(function (a, b) {
            return a.namaBarang.localeCompare(b.namaBarang);
          });
          writeJsonCache(ITEMS_CACHE_KEY, state.items);
        } else {
          state.items = [];
        }
        showToast('Barang berhasil ditambahkan!', 'success');
      } catch (err) {
        showToast('Gagal menambah barang: ' + err.message, 'error');
      } finally {
        btn.disabled = false;
        btn.textContent = 'Simpan Barang';
      }
    });
    // Bridge tombol Back native Android (kembali ke Home dulu sebelum keluar)
    window.__handleAndroidBack = function () {
      if (!$('delete-row-confirm-modal').classList.contains('hidden')) {
        closeDeleteRowModal();
        return 'handled';
      }
      if (!$('reset-confirm-modal').classList.contains('hidden')) {
        closeResetConfirmModal();
        return 'handled';
      }
      if (!$('detail-modal').classList.contains('hidden')) {
        closeDetailModal();
        return 'handled';
      }
      if (state.currentScreen === 'input-qty') {
        navigateTo('cari-barang');
        return 'handled';
      }
      if (state.currentScreen !== 'home' && state.currentScreen !== 'welcome') {
        navigateTo('home');
        return 'handled';
      }
      return 'exit';
    };

    window.__checkAppUpdateNow = checkForAppUpdate;

    // Handler tombol Back Browser
    window.addEventListener('popstate', function (e) {
      if (!$('delete-row-confirm-modal').classList.contains('hidden')) {
        closeDeleteRowModal();
        window.history.pushState({ screen: state.currentScreen }, '');
        return;
      }
      if (!$('reset-confirm-modal').classList.contains('hidden')) {
        closeResetConfirmModal();
        window.history.pushState({ screen: state.currentScreen }, '');
        return;
      }

      if (!$('detail-modal').classList.contains('hidden')) {
        closeDetailModal();
        window.history.pushState({ screen: state.currentScreen }, '');
        return;
      }

      if (state.currentScreen === 'input-qty') {
        navigateTo('cari-barang', { fromPopState: true });
        return;
      }

      if (state.currentScreen !== 'home' && state.currentScreen !== 'welcome' && state.currentScreen !== 'splash') {
        const nextScreen = (e.state && e.state.screen) ? e.state.screen : 'home';
        const target = (nextScreen === 'welcome' || nextScreen === 'splash') ? 'home' : nextScreen;
        navigateTo(target, { fromPopState: true });
      }
    });
  }

  /* =========================================================
     AUTO-UPDATE & SERVICE WORKER (PWA)
     ========================================================= */
  const BUILD_SIG_KEY = 'so_build_signature';
  let swRegistration = null;
  let isCheckingUpdate = false;

  async function fetchRemoteBuildSignature() {
    const targets = ['./index.html', './js/app.js', './css/styles.css'];
    const parts = await Promise.all(
      targets.map(async function (path) {
        const res = await fetch(path + '?_chk=' + Date.now(), {
          method: 'HEAD',
          cache: 'no-store'
        });
        return (res.headers.get('etag') || res.headers.get('last-modified') || '');
      })
    );
    return parts.join('|');
  }

  async function checkForAppUpdate() {
    if (isCheckingUpdate || !navigator.onLine) return;
    if (window.location.protocol === 'file:') return;
    isCheckingUpdate = true;

    try {
      if (swRegistration) {
        swRegistration.update().catch(function () {});
      }

      const remoteSig = await fetchRemoteBuildSignature();
      if (!remoteSig || remoteSig === '||') return;

      const savedSig = localStorage.getItem(BUILD_SIG_KEY);
      if (!savedSig) {
        localStorage.setItem(BUILD_SIG_KEY, remoteSig);
        return;
      }

      if (savedSig !== remoteSig) {
        const motoStage = $('moto-stage');
        const isBusy = state.isSaving || (motoStage && motoStage.classList.contains('driving'));
        if (isBusy) return;

        localStorage.setItem(BUILD_SIG_KEY, remoteSig);
        if ('caches' in window) {
          const keys = await caches.keys();
          await Promise.all(keys.map(function (k) { return caches.delete(k); }));
        }
        showToast('Memperbarui ke versi terbaru...', 'success');
        setTimeout(function () {
          window.location.reload();
        }, 500);
      }
    } catch (err) {
      // Abaikan saat offline / jaringan tidak stabil
    } finally {
      isCheckingUpdate = false;
    }
  }

  function initServiceWorkerAndAutoUpdate() {
    if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
      navigator.serviceWorker
        .register('./sw.js', { updateViaCache: 'none' })
        .then(function (reg) {
          swRegistration = reg;
        })
        .catch(function () {});
    }

    setTimeout(checkForAppUpdate, 300);
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') {
        checkForAppUpdate();
      }
    });
  }

  function initApp() {
    injectIllustrations();
    bindEvents();
    applyUserNameToUI();
    initServiceWorkerAndAutoUpdate();

    // Preload daftar barang di latar belakang agar menu Stok Opname langsung siap
    setTimeout(function () {
      if (navigator.onLine && state.items.length === 0) {
        window.StockApi.fetchItems().then(function (items) {
          if (Array.isArray(items) && items.length > 0) {
            state.items = items;
            writeJsonCache(ITEMS_CACHE_KEY, items);
          }
        }).catch(function () {});
      }
    }, 600);

    if (window.history && window.history.replaceState) {
      window.history.replaceState({ screen: 'welcome' }, '');
    }
  }

  document.addEventListener('DOMContentLoaded', initApp);
})();
