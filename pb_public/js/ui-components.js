/**
 * MuralMix AI — UI Components & Notification Helper
 * Fase 5: Render kartu resep cat tunggal, perbandingan warna fisik vs digital,
 * pigment ratio progress bar, instruksi bertahap, dan toast notifications.
 */

const UI = {
  /**
   * Menampilkan toast notification (success, error, info)
   */
  showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-2xl text-xs font-medium border transition-all duration-300 transform translate-y-2 opacity-0 ${
      type === 'success'
        ? 'bg-slate-900 border-emerald-500/50 text-emerald-300'
        : type === 'error'
        ? 'bg-slate-900 border-amber-500/50 text-amber-300'
        : 'bg-slate-900 border-blue-500/50 text-blue-300'
    }`;

    const iconSvg =
      type === 'success'
        ? `<svg class="w-4 h-4 text-emerald-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>`
        : type === 'error'
        ? `<svg class="w-4 h-4 text-amber-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>`
        : `<svg class="w-4 h-4 text-blue-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>`;

    toast.innerHTML = `${iconSvg}<span>${message}</span>`;
    container.appendChild(toast);

    // Animasi masuk
    requestAnimationFrame(() => {
      toast.classList.remove('translate-y-2', 'opacity-0');
    });

    // Auto dismiss setelah 3.5 detik
    setTimeout(() => {
      toast.classList.add('opacity-0', 'translate-y-2');
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  },

  /**
   * Menampilkan / menyembunyikan loading overlay AI dengan teks dinamis
   */
  setAILoading(isLoading, customTitle = null, customSubtitle = null) {
    const overlay = document.getElementById('ai-loading-overlay');
    if (!overlay) return;

    if (isLoading) {
      if (customTitle) {
        const titleEl = overlay.querySelector('h3');
        if (titleEl) titleEl.textContent = customTitle;
      }
      if (customSubtitle) {
        const subEl = overlay.querySelector('p');
        if (subEl) subEl.textContent = customSubtitle;
      }
      overlay.classList.remove('hidden');
    } else {
      overlay.classList.add('hidden');
      // Reset default text
      const titleEl = overlay.querySelector('h3');
      if (titleEl) titleEl.textContent = 'Google Gemini 3.5 Flash Lite Sedang Meracik Pigmen...';
      const subEl = overlay.querySelector('p');
      if (subEl) subEl.textContent = 'Menganalisis panjang gelombang warna & mengalkulasi takaran pigmen fisik dalam satuan mililiter.';
    }
  },

  /**
   * Format teks resep untuk disalin ke clipboard
   */
  copyRecipeToClipboard(recipe) {
    const pigmentsList = (recipe.pigments || [])
      .map(p => `  • ${p.name}: ${p.percentage}% (${p.volume_ml} mL)`)
      .join('\n');

    const brandList = (recipe.local_brand_matches || [])
      .map(b => `  • ${b.brand}: ${b.code_or_series}`)
      .join('\n');

    const instructionsList = (recipe.instructions || [])
      .map((s, i) => `  ${i + 1}. ${s}`)
      .join('\n');

    const text = `🎨 Resep Cat MuralMix AI
Warna: ${recipe.color_name_id || 'Mural Color'} (${recipe.color_name_en || ''})
Target Digital: ${recipe.hex}
Estimasi Fisik: ${recipe.simulated_physical_hex || recipe.hex}
Total Cat Dibutuhkan: ${recipe.total_volume_liters} Liter

Takaran Pigmen:
${pigmentsList}

Petunjuk Peracikan:
${instructionsList}

Rekomendasi Merek Lokal:
${brandList}

Tips Seniman:
${recipe.artist_tips || '-'}
`;

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        UI.showToast('Resep cat berhasil disalin ke clipboard!', 'success');
      }).catch(() => {
        UI.showToast('Gagal menyalin resep ke clipboard.', 'error');
      });
    } else {
      UI.showToast('Fitur clipboard tidak didukung pada browser ini.', 'info');
    }
  },

  /**
   * Render kartu HTML untuk satu resep cat
   */
  createRecipeCardHtml(recipe, index = 0, isBatch = false) {
    const rawDigital = recipe.hex || '#6366F1';
    const digitalHex = rawDigital.startsWith('#') ? rawDigital : `#${rawDigital}`;
    const rawPhysical = recipe.simulated_physical_hex || digitalHex;
    const physicalHex = rawPhysical.startsWith('#') ? rawPhysical : `#${rawPhysical}`;

    // Generate pigment bars
    const pigmentsHtml = (recipe.pigments || []).map(p => {
      let bgStyle = '#ffffff';
      const nameLower = (p.name || '').toLowerCase();
      if (nameLower.includes('hitam') || nameLower.includes('black')) bgStyle = '#0f172a';
      else if (nameLower.includes('merah') || nameLower.includes('red')) bgStyle = '#dc2626';
      else if (nameLower.includes('kuning') || nameLower.includes('yellow')) bgStyle = '#eab308';
      else if (nameLower.includes('biru') || nameLower.includes('blue')) bgStyle = '#2563eb';
      else if (nameLower.includes('putih') || nameLower.includes('white')) bgStyle = '#f8fafc';

      return `
        <div class="space-y-1.5 p-2.5 sm:p-3 rounded-xl bg-slate-800/40 border border-slate-700/40">
          <div class="flex items-center justify-between gap-2 text-xs font-semibold">
            <span class="flex items-center gap-1.5 sm:gap-2 text-slate-200 min-w-0">
              <span class="w-3.5 h-3.5 rounded-full border border-slate-500/60 shadow-sm shrink-0" style="background-color: ${bgStyle};"></span>
              <span class="truncate">${p.name}</span>
            </span>
            <span class="text-slate-400 font-mono text-[11px] sm:text-xs shrink-0">
              <span class="text-slate-300 font-bold">${p.percentage}%</span> • <strong class="text-white">${p.volume_ml} mL</strong>
            </span>
          </div>
          <div class="w-full h-1.5 sm:h-2 rounded-full bg-slate-800 overflow-hidden">
            <div class="h-full rounded-full transition-all duration-500" style="width: ${p.percentage}%; background-color: ${bgStyle};"></div>
          </div>
        </div>
      `;
    }).join('');

    const instructionsHtml = (recipe.instructions || []).map((step, idx) => `
      <li class="flex items-start gap-2.5 sm:gap-3 p-2.5 sm:p-3 rounded-xl bg-slate-800/30 border border-slate-800/80 text-xs text-slate-300 leading-relaxed">
        <span class="flex items-center justify-center w-5 h-5 rounded-full bg-slate-800 text-slate-300 font-mono text-[10px] shrink-0 mt-0.5 border border-slate-700 font-bold">${idx + 1}</span>
        <span class="flex-1">${step}</span>
      </li>
    `).join('');

    const brandsHtml = (recipe.local_brand_matches || []).map(b => `
      <div class="p-2 sm:p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/60 text-xs flex items-center justify-between gap-2">
        <span class="font-bold text-amber-400">${b.brand}:</span>
        <span class="text-slate-200 font-mono truncate text-[11px] sm:text-xs">${b.code_or_series}</span>
      </div>
    `).join('');

    // Metadata badges
    const orderBadge = isBatch
      ? `<span class="px-2 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-slate-300 text-[10px] font-mono font-bold">Warna #${recipe.order || (index + 1)}</span>`
      : '';

    const dominanceBadge = recipe.dominance_percentage
      ? `<span class="px-2 py-0.5 rounded-full bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 text-[10px] font-mono font-bold">Porsi Dinding: ${recipe.dominance_percentage}%</span>`
      : '';

    const cardId = `recipe-card-${index}`;

    return `
      <div id="${cardId}" class="p-4 sm:p-6 md:p-8 rounded-2xl bg-slate-900 border border-slate-800 space-y-5 sm:space-y-6 shadow-xl transition-all">
        
        <!-- Header: Color title & Comparison -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 sm:pb-6 border-b border-slate-800">
          <div class="flex items-center gap-3 sm:gap-4">
            
            <!-- Side-by-Side Digital vs Physical Swatch comparison -->
            <div class="flex items-center -space-x-3 group relative shrink-0">
              <div class="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl border-2 border-white/20 shadow-md relative z-10 transition-transform group-hover:scale-105" style="background-color: ${digitalHex};" title="Target Warna Digital (HEX: ${digitalHex})">
                <span class="absolute bottom-1 left-1 sm:left-1.5 text-[7px] sm:text-[8px] font-bold font-mono px-1 rounded bg-black/70 text-white">DIGITAL</span>
              </div>
              <div class="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl border-2 border-white/30 shadow-md relative z-20 transition-transform group-hover:scale-105" style="background-color: ${physicalHex};" title="Simulasi Hasil Campuran Fisik Cat (HEX: ${physicalHex})">
                <span class="absolute bottom-1 right-1 sm:right-1.5 text-[7px] sm:text-[8px] font-bold font-mono px-1 rounded bg-black/70 text-amber-300">FISIK</span>
              </div>
            </div>

            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <h3 class="text-lg sm:text-xl font-bold text-white leading-tight truncate">${recipe.color_name_id || 'Warna Mural'}</h3>
                ${orderBadge}
                ${dominanceBadge}
              </div>
              <div class="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] sm:text-xs font-mono text-slate-400 mt-1">
                <span>Target: <strong class="text-slate-200">${digitalHex}</strong></span>
                <span class="text-slate-600">•</span>
                <span>Fisik: <strong class="text-amber-300">${physicalHex}</strong></span>
                ${recipe.color_name_en ? `<span class="text-slate-500 italic block sm:inline">(${recipe.color_name_en})</span>` : ''}
              </div>
            </div>
          </div>

          <!-- Volume Box (clean mobile presentation) -->
          <div class="flex items-center justify-between sm:flex-col sm:items-end sm:justify-center p-3 sm:p-0 rounded-xl bg-slate-800/40 sm:bg-transparent border border-slate-700/40 sm:border-0">
            <span class="text-xs text-slate-400">Kebutuhan Cat:</span>
            <div class="text-right sm:text-right">
              <div class="text-xl sm:text-2xl font-black font-mono text-emerald-400 leading-tight">
                ${recipe.total_volume_liters} Liter
              </div>
              <span class="text-[10px] sm:text-[11px] font-mono text-slate-400 block">± ${Math.round(recipe.total_volume_liters * 1000).toLocaleString('id-ID')} mL</span>
            </div>
          </div>
        </div>

        <!-- Pigments Breakdown -->
        <div class="space-y-3">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <h4 class="text-xs font-bold text-slate-400 uppercase tracking-wider">Komposisi Takaran Pigmen Dasar (100%)</h4>
            <span class="text-[11px] text-slate-500">Model Subtractive 5 Pigmen</span>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 sm:gap-2.5">
            ${pigmentsHtml}
          </div>
        </div>

        <!-- Step-by-step Instructions -->
        <div class="space-y-3 pt-3 sm:pt-4 border-t border-slate-800">
          <h4 class="text-xs font-bold text-slate-400 uppercase tracking-wider">Petunjuk Peracikan Bertahap</h4>
          <ul class="space-y-2 sm:space-y-2.5">
            ${instructionsHtml}
          </ul>
        </div>

        <!-- Local Brand Matches & Artist Tips -->
        <div class="pt-3 sm:pt-4 border-t border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="space-y-2">
            <h4 class="text-xs font-bold text-slate-400 uppercase tracking-wider">Rekomendasi Merek Cat Lokal</h4>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              ${brandsHtml || '<span class="text-xs text-slate-500">Standar cat dinding akrilik/emulsi</span>'}
            </div>
          </div>

          <div class="space-y-2 p-3.5 sm:p-4 rounded-xl bg-slate-800/40 border border-slate-700/50 text-xs">
            <div class="flex items-center gap-2">
              <span class="text-amber-400 text-sm">💡</span>
              <span class="font-bold text-slate-200">Tips Seniman Mural:</span>
            </div>
            <p class="text-slate-300 leading-relaxed text-[11px]">${recipe.artist_tips || 'Lakukan swatch test kecil sebelum mengaplikasikan ke seluruh dinding.'}</p>
          </div>
        </div>

        <!-- Action Bar: Salin & Simpan Resep -->
        <div class="pt-4 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="flex items-center gap-2 text-xs text-slate-400">
            <span class="w-2 h-2 rounded-full bg-emerald-400 shrink-0"></span>
            <span>Formula presisi siap diaplikasikan ke dinding</span>
          </div>

          <div class="grid grid-cols-3 sm:flex items-center gap-2 w-full sm:w-auto">
            <button type="button" id="btn-card-export-png" class="inline-flex items-center justify-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition cursor-pointer" title="Unduh Kartu Resep Ini sebagai Gambar PNG HD">
              <svg class="w-3.5 h-3.5 text-emerald-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/>
              </svg>
              <span>Ekspor</span>
            </button>

            <button type="button" onclick="UI.copyRecipeToClipboard(${JSON.stringify(recipe).replace(/"/g, '&quot;')})" class="inline-flex items-center justify-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition cursor-pointer">
              <svg class="w-3.5 h-3.5 text-slate-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3"/>
              </svg>
              <span>Salin</span>
            </button>

            <button type="button" id="btn-save-recipe-trigger" class="inline-flex items-center justify-center gap-1 sm:gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-900/30 transition cursor-pointer">
              <svg class="w-3.5 h-3.5 text-white shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4"/>
              </svg>
              <span>Simpan</span>
            </button>
          </div>
        </div>

      </div>
    `;
  },

  /**
   * Render kartu resep tunggal
   */
  renderRecipeCard(recipe) {
    const container = document.getElementById('recipe-cards-container');
    if (!container || !recipe) return;

    container.innerHTML = this.createRecipeCardHtml(recipe, 0, false);
  },

  /**
   * Render daftar proyek tersimpan dalam modal koleksi
   * @param {Array} projectsWithRecipes - Array objek { project, recipes }
   * @param {string|null} expandedProjectId - ID proyek yang otomatis dibuka accordions-nya
   */
  renderProjectsList(projectsWithRecipes = [], expandedProjectId = null) {
    const container = document.getElementById('projects-list-container');
    if (!container) return;

    if (!Array.isArray(projectsWithRecipes) || projectsWithRecipes.length === 0) {
      container.innerHTML = `
        <div class="py-12 text-center space-y-3">
          <div class="w-12 h-12 mx-auto rounded-full bg-slate-800 flex items-center justify-center text-slate-500">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"/>
            </svg>
          </div>
          <p class="text-sm font-semibold text-slate-300">Belum Ada Proyek Tersimpan</p>
          <p class="text-xs text-slate-500 max-w-sm mx-auto">
            Racik warna cat mural dengan AI lalu klik tombol "Simpan ke Proyek" untuk menyimpan formula pigmen ke database lokal.
          </p>
        </div>
      `;
      return;
    }

    container.innerHTML = projectsWithRecipes.map((item) => {
      const p = item.project;
      const recipes = item.recipes || [];
      const isExpanded = expandedProjectId && String(p.id) === String(expandedProjectId);
      const createdDate = p.created ? new Date(p.created).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      }) : 'Baru';

      const thumbUrl = p.image ? ApiClient.getFileUrl(p, p.image) : null;
      const thumbHtml = thumbUrl
        ? `<img src="${thumbUrl}" alt="${p.title}" class="w-12 h-12 rounded-xl object-cover border border-slate-700/80 shrink-0">`
        : `<div class="w-12 h-12 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-500 font-bold text-xs shrink-0">
             <svg class="w-5 h-5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
               <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/>
             </svg>
           </div>`;

      // Swatch dots for preview of saved colors
      const colorDotsHtml = recipes.slice(0, 5).map(r => `
        <span class="w-3.5 h-3.5 rounded-full border border-white/20 shadow-sm" style="background-color: ${r.hex_code};" title="${r.color_name} (${r.hex_code})"></span>
      `).join('');

      // Recipes list inside project accordion
      const recipesRowsHtml = recipes.length > 0 ? recipes.map((r) => {
        const physicalHex = r.simulated_physical_hex || r.hex_code;
        const pigments = Array.isArray(r.pigment_ratios) ? r.pigment_ratios : [];
        const pigmentPills = pigments.map(pig => `
          <span class="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-700/60 text-[10px] font-mono text-slate-300">
            ${pig.name}: <strong>${pig.percentage}%</strong> (${pig.volume_ml || 0} mL)
          </span>
        `).join('');

        return `
          <div class="p-3 rounded-xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div class="flex items-center gap-3">
              <!-- Digital vs Physical swatches -->
              <div class="flex items-center -space-x-2 shrink-0">
                <span class="w-8 h-8 rounded-lg border border-white/20 shadow-sm" style="background-color: ${r.hex_code};" title="Digital: ${r.hex_code}"></span>
                <span class="w-8 h-8 rounded-lg border border-white/30 shadow-sm" style="background-color: ${physicalHex};" title="Fisik: ${physicalHex}"></span>
              </div>
              <div>
                <h5 class="text-xs font-bold text-white">${r.color_name}</h5>
                <p class="text-[11px] font-mono text-slate-400">
                  <span class="text-slate-300">${r.hex_code}</span> • <span>${r.total_volume_liters} L (${Math.round(r.total_volume_liters * 1000)} mL)</span>
                </p>
                <div class="flex flex-wrap gap-1.5 mt-1">
                  ${pigmentPills}
                </div>
              </div>
            </div>

            <div class="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
              <button type="button" data-action="export-recipe-png" data-project-id="${p.id}" data-recipe-id="${r.id}" class="btn-export-recipe-png p-1.5 rounded-lg text-slate-400 hover:text-emerald-400 hover:bg-slate-800 transition cursor-pointer" title="Ekspor Resep Ini sebagai Gambar PNG">
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/>
                </svg>
              </button>
              <button type="button" data-action="load-recipe" data-project-id="${p.id}" data-recipe-id="${r.id}" class="btn-load-recipe px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition cursor-pointer">
                Buka Resep
              </button>
              <button type="button" data-action="delete-recipe" data-project-id="${p.id}" data-recipe-id="${r.id}" class="btn-delete-recipe p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-slate-800 transition cursor-pointer" title="Hapus Resep Ini">
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                </svg>
              </button>
            </div>
          </div>
        `;
      }).join('') : `
        <p class="text-xs text-slate-500 text-center py-4 bg-slate-900/60 rounded-xl border border-slate-800">
          Belum ada resep warna di dalam proyek ini.
        </p>
      `;

      const cardBorderClass = isExpanded
        ? 'border-blue-500/80 ring-1 ring-blue-500/50 shadow-blue-900/20'
        : 'border-slate-800 hover:border-slate-700';
      const accordionClass = isExpanded ? 'space-y-2 pt-2 border-t border-slate-800' : 'space-y-2 pt-2 border-t border-slate-800 hidden';
      const chevronClass = isExpanded ? 'w-3.5 h-3.5 transition-transform rotate-180' : 'w-3.5 h-3.5 transition-transform';

      return `
        <div id="project-card-${p.id}" class="rounded-2xl bg-slate-900/90 border ${cardBorderClass} p-4 space-y-3 transition shadow-sm">
          
          <!-- Project Header Row -->
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div class="flex items-center gap-3">
              ${thumbHtml}
              <div>
                <div class="flex items-center gap-2 flex-wrap">
                  <h4 class="text-sm font-bold text-white">${p.title}</h4>
                  <span class="px-2 py-0.5 rounded-full bg-slate-800 text-[10px] font-mono text-slate-400 border border-slate-700">
                    ${recipes.length} Warna Resep
                  </span>
                  ${p.target_volume_liters > 0 ? `
                    <span class="px-2 py-0.5 rounded-full bg-slate-800 text-[10px] font-mono text-emerald-400 border border-slate-700">
                      Target: ${p.target_volume_liters} L
                    </span>
                  ` : ''}
                </div>
                <p class="text-[11px] text-slate-400 mt-0.5">
                  Dibuat pada ${createdDate} ${p.notes ? `• <span class="text-slate-300 italic">${p.notes}</span>` : ''}
                </p>
                <div class="flex items-center gap-1.5 mt-1.5">
                  ${colorDotsHtml}
                  ${recipes.length > 5 ? `<span class="text-[10px] text-slate-500 font-mono">+${recipes.length - 5}</span>` : ''}
                </div>
              </div>
            </div>

            <!-- Project Actions -->
            <div class="flex items-center gap-2 shrink-0 self-end sm:self-center">
              <button type="button" data-action="toggle-project" data-project-id="${p.id}" class="btn-toggle-project inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition cursor-pointer">
                <span>Lihat Resep (${recipes.length})</span>
                <svg class="${chevronClass}" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/>
                </svg>
              </button>

              <button type="button" data-action="export-project" data-project-id="${p.id}" class="btn-export-project p-1.5 rounded-lg text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 transition cursor-pointer" title="Ekspor Lembar Resep Proyek (.txt)">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/>
                </svg>
              </button>

              <button type="button" data-action="delete-project" data-project-id="${p.id}" data-project-title="${p.title}" class="btn-delete-project p-1.5 rounded-lg text-slate-500 hover:text-red-400 bg-slate-800 hover:bg-slate-700 border border-slate-700 transition cursor-pointer" title="Hapus Proyek Ini">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                </svg>
              </button>
            </div>
          </div>

          <!-- Collapsible Recipes Container -->
          <div id="project-recipes-accordion-${p.id}" class="${accordionClass}">
            ${recipesRowsHtml}
          </div>

        </div>
      `;
    }).join('');
  },

  /**
   * Unduh Lembar Resep Cat Proyek sebagai berkas teks (.txt)
   */
  exportProjectAsText(project, recipes = []) {
    if (!project) return;

    const createdDate = project.created ? new Date(project.created).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }) : new Date().toLocaleDateString('id-ID');

    let content = `========================================================================
MURALMIX AI — LEMBAR FORMULA PERACIKAN CAT MURAL
========================================================================
Nama Proyek : ${project.title}
Tanggal Buat: ${createdDate}
Target Cat  : ${project.target_volume_liters > 0 ? project.target_volume_liters + ' Liter' : 'Sesuai Resep'}
Catatan     : ${project.notes || '-'}
Total Resep : ${recipes.length} Warna Cat
========================================================================

`;

    recipes.forEach((r, idx) => {
      const pigments = Array.isArray(r.pigment_ratios) ? r.pigment_ratios : [];
      const instructions = Array.isArray(r.mixing_instructions) ? r.mixing_instructions : [];
      const brands = Array.isArray(r.local_brand_matches) ? r.local_brand_matches : [];

      content += `[${idx + 1}] RESEP: ${r.color_name}
------------------------------------------------------------------------
Target HEX Digital : ${r.hex_code}
Simulasi Fisik     : ${r.simulated_physical_hex || r.hex_code}
Total Cat Dibuat   : ${r.total_volume_liters} Liter (± ${Math.round(r.total_volume_liters * 1000)} mL)

KOMPOSISI PIGMEN FISIK (100%):
${pigments.map(p => `  • ${p.name.padEnd(14, ' ')} : ${p.percentage}%  (${p.volume_ml || 0} mL)`).join('\n')}

PETUNJUK PERACIKAN:
${instructions.map((step, sIdx) => `  ${sIdx + 1}. ${step}`).join('\n')}

REKOMENDASI MEREK LOKAL:
${brands.map(b => `  • ${b.brand}: ${b.code_or_series}`).join('\n')}

TIPS SENIMAN:
  ${r.artist_tips || '-'}

========================================================================
`;
    });

    content += `\nDicetak melalui MuralMix AI — Subtractive Paint Mixing Engine\n`;

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeTitle = project.title.toLowerCase().replace(/[^a-z0-9]/g, '_');
    link.href = url;
    link.download = `MuralMix_${safeTitle}_resep.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  },

  /**
   * Ekspor kartu resep fisik ke format gambar PNG berkualitas tinggi (Retina 2x)
   */
  exportRecipeAsPng(recipe) {
    if (!recipe) {
      this.showToast('Tidak ada resep aktif untuk diekspor.', 'error');
      return;
    }

    const digitalHex = (recipe.hex || '#6366F1').toUpperCase();
    const physicalHex = (recipe.simulated_physical_hex || recipe.hex || '#6366F1').toUpperCase();
    const colorNameId = recipe.color_name_id || 'Warna Mural';
    const colorNameEn = recipe.color_name_en ? `(${recipe.color_name_en})` : '';
    const totalVolumeLiters = typeof recipe.total_volume_liters === 'number' ? recipe.total_volume_liters : parseFloat(recipe.total_volume_liters) || 1.0;
    const totalVolumeMl = Math.round(totalVolumeLiters * 1000);
    const pigments = Array.isArray(recipe.pigments) ? recipe.pigments : [];
    const instructions = Array.isArray(recipe.instructions) ? recipe.instructions : [];
    const brands = Array.isArray(recipe.local_brand_matches) ? recipe.local_brand_matches : [];
    const tips = recipe.artist_tips || 'Lakukan swatch test kecil sebelum mengaplikasikan ke seluruh permukaan dinding.';

    // Dimensi Kanvas Kartu (Desain Studio 900px, 2x Retina untuk kualitas cetak tajam)
    const scale = 2;
    const cardWidth = 900;
    const padding = 44;
    const contentWidth = cardWidth - (padding * 2);

    // Hitung tinggi perkiraan instruksi dan tips
    let estimatedInstructionsHeight = 40;
    instructions.forEach(step => {
      const lines = Math.max(1, Math.ceil(step.length / 65));
      estimatedInstructionsHeight += (lines * 22) + 10;
    });

    let estimatedTipsHeight = 40;
    const tipLines = Math.max(2, Math.ceil(tips.length / 50));
    estimatedTipsHeight += (tipLines * 20);

    const brandsCount = Math.max(1, brands.length);
    const brandsHeight = Math.max(80, brandsCount * 40);
    const bottomSectionHeight = Math.max(brandsHeight, estimatedTipsHeight) + 40;

    const cardHeight = padding + 60 + 20 + 130 + 20 + 170 + 20 + estimatedInstructionsHeight + 20 + bottomSectionHeight + 50 + padding;

    const canvas = document.createElement('canvas');
    canvas.width = cardWidth * scale;
    canvas.height = cardHeight * scale;
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);

    // Utility: Gambar rounded rectangle
    function drawRoundRect(x, y, w, h, r, fillColor, strokeColor, lineWidth = 1) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
      if (fillColor) {
        ctx.fillStyle = fillColor;
        ctx.fill();
      }
      if (strokeColor) {
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = lineWidth;
        ctx.stroke();
      }
    }

    // Utility: Text wrapping dengan multi-paragraph support
    function drawWrappedText(text, x, y, maxWidth, lineHeight, font, color) {
      ctx.font = font;
      ctx.fillStyle = color;
      const paragraphs = String(text || '').split('\n');
      let curY = y;
      paragraphs.forEach(paragraph => {
        const words = paragraph.split(' ');
        let line = '';
        for (let n = 0; n < words.length; n++) {
          const testLine = line + words[n] + ' ';
          const metrics = ctx.measureText(testLine);
          if (metrics.width > maxWidth && n > 0) {
            ctx.fillText(line, x, curY);
            line = words[n] + ' ';
            curY += lineHeight;
          } else {
            line = testLine;
          }
        }
        ctx.fillText(line, x, curY);
        curY += lineHeight;
      });
      return curY;
    }

    // 1. Latar Belakang Kartu (Dark Minimalist Slate)
    drawRoundRect(0, 0, cardWidth, cardHeight, 0, '#090d16', null);
    drawRoundRect(padding / 2, padding / 2, cardWidth - padding, cardHeight - padding, 24, '#0f172a', '#1e293b', 1.5);

    let curY = padding + 15;

    // 2. Header: Logo, App Title, Tanggal
    const dots = ['#F8FAFC', '#334155', '#EF4444', '#FACC15', '#3B82F6'];
    dots.forEach((c, idx) => {
      ctx.beginPath();
      ctx.arc(padding + (idx * 14) + 6, curY + 6, 5, 0, Math.PI * 2);
      ctx.fillStyle = c;
      ctx.fill();
    });

    ctx.font = 'bold 20px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('MuralMix AI', padding + 85, curY + 12);

    ctx.font = '10px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = '#64748B';
    ctx.fillText('SUBTRACTIVE PIGMENT FORMULATION SHEET', padding + 85, curY + 28);

    const dateStr = new Date().toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
    ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = '#94A3B8';
    ctx.textAlign = 'right';
    ctx.fillText(dateStr, cardWidth - padding - 10, curY + 18);
    ctx.textAlign = 'left';

    curY += 50;

    // Divider
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padding, curY);
    ctx.lineTo(cardWidth - padding, curY);
    ctx.stroke();

    curY += 24;

    // 3. Hero Swatches & Color Name & Volume
    const swatchSize = 90;
    // Digital Swatch
    drawRoundRect(padding, curY, swatchSize, swatchSize, 16, digitalHex, '#334155', 2);
    drawRoundRect(padding + 6, curY + swatchSize - 22, swatchSize - 12, 16, 4, 'rgba(0,0,0,0.7)', null);
    ctx.font = 'bold 9px ui-monospace, SFMono-Regular, monospace';
    ctx.fillStyle = '#F8FAFC';
    ctx.textAlign = 'center';
    ctx.fillText('DIGITAL', padding + (swatchSize / 2), curY + swatchSize - 10);

    // Physical Swatch
    const swatch2X = padding + swatchSize + 12;
    drawRoundRect(swatch2X, curY, swatchSize, swatchSize, 16, physicalHex, '#475569', 2);
    drawRoundRect(swatch2X + 6, curY + swatchSize - 22, swatchSize - 12, 16, 4, 'rgba(0,0,0,0.7)', null);
    ctx.fillStyle = '#FDE047';
    ctx.fillText('FISIK', swatch2X + (swatchSize / 2), curY + swatchSize - 10);
    ctx.textAlign = 'left';

    // Info Warna di samping Swatch
    const textStartX = swatch2X + swatchSize + 24;
    ctx.font = 'bold 24px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(colorNameId, textStartX, curY + 28);

    if (colorNameEn) {
      ctx.font = 'italic 13px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.fillStyle = '#94A3B8';
      ctx.fillText(colorNameEn, textStartX, curY + 48);
    }

    ctx.font = '12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = '#CBD5E1';
    ctx.fillText(`Target: ${digitalHex}   •   Simulasi Fisik: ${physicalHex}`, textStartX, curY + 74);

    // Kotak Volume Target di kanan
    const volBoxWidth = 190;
    const volBoxHeight = 84;
    const volBoxX = cardWidth - padding - volBoxWidth;
    drawRoundRect(volBoxX, curY + 3, volBoxWidth, volBoxHeight, 14, '#064e3b33', '#059669', 1.5);

    ctx.font = '10px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillStyle = '#A7F3D0';
    ctx.fillText('KEBUTUHAN CAT:', volBoxX + 16, curY + 26);

    ctx.font = 'bold 22px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = '#34D399';
    ctx.fillText(`${totalVolumeLiters} Liter`, volBoxX + 16, curY + 54);

    ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = '#6EE7B7';
    ctx.fillText(`± ${totalVolumeMl.toLocaleString('id-ID')} mL`, volBoxX + 16, curY + 74);

    curY += swatchSize + 24;

    // Divider
    ctx.beginPath();
    ctx.moveTo(padding, curY);
    ctx.lineTo(cardWidth - padding, curY);
    ctx.stroke();

    curY += 24;

    // 4. Komposisi Pigmen Dasar (Subtractive 5 Pigments)
    ctx.font = 'bold 12px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillStyle = '#94A3B8';
    ctx.fillText('KOMPOSISI TAKARAN PIGMEN DASAR (100%)', padding, curY);

    ctx.font = '11px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillStyle = '#64748B';
    ctx.textAlign = 'right';
    ctx.fillText('Model Subtraktif 5 Pigmen', cardWidth - padding, curY);
    ctx.textAlign = 'left';

    curY += 14;

    // Visual Segmented Bar
    const barHeight = 16;
    let barX = padding;
    const barWidth = contentWidth;

    pigments.forEach((p) => {
      const segWidth = (p.percentage / 100) * barWidth;
      if (segWidth > 0) {
        ctx.fillStyle = p.hex || '#64748B';
        ctx.fillRect(barX, curY, segWidth, barHeight);
        barX += segWidth;
      }
    });
    drawRoundRect(padding, curY, barWidth, barHeight, 4, null, '#334155', 1);

    curY += barHeight + 16;

    // Kartu Tiap Pigmen (5 kolom horizontal)
    const cardGap = 10;
    const colWidth = (contentWidth - (cardGap * 4)) / 5;
    const colHeight = 72;

    pigments.forEach((p, idx) => {
      const colX = padding + (idx * (colWidth + cardGap));
      drawRoundRect(colX, curY, colWidth, colHeight, 10, '#1e293b66', '#334155', 1);

      // Lingkaran warna pigmen
      ctx.beginPath();
      ctx.arc(colX + 16, curY + 20, 7, 0, Math.PI * 2);
      ctx.fillStyle = p.hex || '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Nama pigmen
      ctx.font = 'bold 11px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.fillStyle = '#F8FAFC';
      ctx.fillText(p.name, colX + 28, curY + 24);

      // Persentase & mL
      ctx.font = 'bold 16px ui-monospace, SFMono-Regular, monospace';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(`${p.percentage}%`, colX + 14, curY + 46);

      ctx.font = '11px ui-monospace, SFMono-Regular, monospace';
      ctx.fillStyle = '#94A3B8';
      ctx.fillText(`${p.volume_ml || 0} mL`, colX + 14, curY + 62);
    });

    curY += colHeight + 24;

    // Divider
    ctx.beginPath();
    ctx.moveTo(padding, curY);
    ctx.lineTo(cardWidth - padding, curY);
    ctx.stroke();

    curY += 24;

    // 5. Petunjuk Peracikan Bertahap
    ctx.font = 'bold 12px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillStyle = '#94A3B8';
    ctx.fillText('PETUNJUK PERACIKAN BERTAHAP', padding, curY);

    curY += 20;

    instructions.forEach((step, idx) => {
      const badgeSize = 18;
      drawRoundRect(padding, curY - 13, badgeSize, badgeSize, 9, '#1e293b', '#475569', 1);
      ctx.font = 'bold 10px ui-monospace, SFMono-Regular, monospace';
      ctx.fillStyle = '#E2E8F0';
      ctx.textAlign = 'center';
      ctx.fillText(`${idx + 1}`, padding + (badgeSize / 2), curY);
      ctx.textAlign = 'left';

      curY = drawWrappedText(step, padding + 28, curY, contentWidth - 32, 18, '12px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif', '#CBD5E1');
      curY += 6;
    });

    curY += 12;

    // Divider
    ctx.beginPath();
    ctx.moveTo(padding, curY);
    ctx.lineTo(cardWidth - padding, curY);
    ctx.stroke();

    curY += 24;

    // 6. Rekomendasi Merek & Tips Seniman
    const col2Width = (contentWidth - 16) / 2;
    ctx.font = 'bold 11px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillStyle = '#94A3B8';
    ctx.fillText('REKOMENDASI MEREK LOKAL', padding, curY);

    let brandsY = curY + 16;
    if (brands.length > 0) {
      brands.forEach(b => {
        drawRoundRect(padding, brandsY, col2Width, 32, 6, '#1e293b66', '#334155', 1);
        ctx.font = 'bold 11px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
        ctx.fillStyle = '#FBBF24';
        ctx.fillText(b.brand + ':', padding + 12, brandsY + 20);

        ctx.font = '11px ui-monospace, SFMono-Regular, monospace';
        ctx.fillStyle = '#F1F5F9';
        ctx.fillText(b.code_or_series || '', padding + 75, brandsY + 20);
        brandsY += 38;
      });
    } else {
      ctx.font = '11px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.fillStyle = '#64748B';
      ctx.fillText('Standar cat dinding akrilik/emulsi', padding, brandsY + 15);
      brandsY += 35;
    }

    const tipsBoxX = padding + col2Width + 16;
    const tipsBoxHeight = Math.max(80, (brandsY - curY) + 10);
    drawRoundRect(tipsBoxX, curY - 5, col2Width, tipsBoxHeight, 10, '#1e293b55', '#334155', 1);

    ctx.font = 'bold 11px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillStyle = '#FBBF24';
    ctx.fillText('💡 TIPS SENIMAN MURAL:', tipsBoxX + 14, curY + 18);

    drawWrappedText(tips, tipsBoxX + 14, curY + 38, col2Width - 28, 16, '11px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif', '#CBD5E1');

    curY = Math.max(brandsY, curY + tipsBoxHeight) + 16;

    // Divider
    ctx.beginPath();
    ctx.moveTo(padding, curY);
    ctx.lineTo(cardWidth - padding, curY);
    ctx.stroke();

    curY += 24;

    // 7. Footer
    ctx.font = '10px ui-monospace, SFMono-Regular, monospace';
    ctx.fillStyle = '#64748B';
    ctx.fillText('MuralMix AI • Kalkulator & Peracik Cat Mural Presisi', padding, curY);

    ctx.textAlign = 'right';
    ctx.fillText('https://muralmix.app', cardWidth - padding, curY);
    ctx.textAlign = 'left';

    // Konversi ke berkas PNG dan otomatis unduh
    canvas.toBlob((blob) => {
      if (!blob) {
        this.showToast('Gagal memproses gambar kartu.', 'error');
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const safeColorName = colorNameId.toLowerCase().replace(/[^a-z0-9]/g, '_');
      const cleanHex = digitalHex.replace('#', '');
      link.href = url;
      link.download = `MuralMix_Resep_${safeColorName}_${cleanHex}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      this.showToast(`Kartu resep "${colorNameId}" berhasil diekspor sebagai gambar PNG!`, 'success');
    }, 'image/png');
  }
};

window.UI = UI;
