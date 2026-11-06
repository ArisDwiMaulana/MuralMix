/**
 * MuralMix AI — UI Components & Notification Helper
 * Fase 2: Basic interactive layout helpers & toast notifications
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
   * Menampilkan / menyembunyikan loading overlay AI
   */
  setAILoading(isLoading) {
    const overlay = document.getElementById('ai-loading-overlay');
    if (!overlay) return;
    if (isLoading) {
      overlay.classList.remove('hidden');
    } else {
      overlay.classList.add('hidden');
    }
  },

  /**
   * Render kartu resep cat preview
   */
  renderRecipeCard(recipe) {
    const container = document.getElementById('recipe-cards-container');
    if (!container || !recipe) return;

    const pigmentsHtml = (recipe.pigments || []).map(p => {
      let bgStyle = '#ffffff';
      const nameLower = (p.name || '').toLowerCase();
      if (nameLower.includes('hitam') || nameLower.includes('black')) bgStyle = '#0f172a';
      else if (nameLower.includes('merah') || nameLower.includes('red')) bgStyle = '#dc2626';
      else if (nameLower.includes('kuning') || nameLower.includes('yellow')) bgStyle = '#eab308';
      else if (nameLower.includes('biru') || nameLower.includes('blue')) bgStyle = '#2563eb';
      else if (nameLower.includes('putih') || nameLower.includes('white')) bgStyle = '#f8fafc';

      return `
        <div class="space-y-1.5">
          <div class="flex items-center justify-between text-xs font-semibold">
            <span class="flex items-center gap-1.5 text-slate-200">
              <span class="w-3 h-3 rounded-full border border-slate-600" style="background-color: ${bgStyle};"></span>
              ${p.name}
            </span>
            <span class="text-slate-400 font-mono">${p.percentage}% · <strong class="text-white">${p.volume_ml} mL</strong></span>
          </div>
          <div class="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
            <div class="h-full pigment-segment rounded-full" style="width: ${p.percentage}%; background-color: ${bgStyle};"></div>
          </div>
        </div>
      `;
    }).join('');

    const instructionsHtml = (recipe.instructions || []).map((step, idx) => `
      <li class="flex items-start gap-2.5 text-xs text-slate-300 leading-relaxed">
        <span class="flex items-center justify-center w-5 h-5 rounded-full bg-slate-800 text-slate-400 font-mono text-[10px] shrink-0 mt-0.5">${idx + 1}</span>
        <span>${step}</span>
      </li>
    `).join('');

    const brandsHtml = (recipe.local_brand_matches || []).map(b => `
      <span class="px-2.5 py-1 rounded-lg text-xs bg-slate-800 border border-slate-700 text-slate-200">
        <strong class="text-amber-400">${b.brand}:</strong> ${b.code_or_series}
      </span>
    `).join('');

    container.innerHTML = `
      <div class="p-6 sm:p-8 rounded-2xl bg-slate-900 border border-slate-800 space-y-6 shadow-xl">
        
        <!-- Header: Color title & Comparison -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
          <div class="flex items-center gap-4">
            <!-- Digital vs Physical Swatch comparison -->
            <div class="flex items-center -space-x-4">
              <div class="w-14 h-14 rounded-2xl border-2 border-white/20 shadow-md relative z-10" style="background-color: ${recipe.hex};" title="Target Warna Digital"></div>
              <div class="w-14 h-14 rounded-2xl border-2 border-white/30 shadow-md relative z-20" style="background-color: ${recipe.simulated_physical_hex || recipe.hex};" title="Simulasi Hasil Campuran Fisik"></div>
            </div>
            <div>
              <div class="flex items-center gap-2">
                <h3 class="text-xl font-bold text-white">${recipe.color_name_id || 'Warna Mural'}</h3>
                <span class="text-xs text-slate-400 italic">(${recipe.color_name_en || ''})</span>
              </div>
              <div class="flex items-center gap-2 text-xs font-mono text-slate-400 mt-0.5">
                <span>Digital: <strong class="text-slate-200">${recipe.hex}</strong></span>
                <span>•</span>
                <span>Fisik: <strong class="text-amber-300">${recipe.simulated_physical_hex || recipe.hex}</strong></span>
              </div>
            </div>
          </div>

          <div class="text-left sm:text-right">
            <span class="text-xs text-slate-400">Total Volume Cat Dibutuhkan:</span>
            <div class="text-2xl font-black font-mono text-emerald-400">
              ${recipe.total_volume_liters} Liter
            </div>
          </div>
        </div>

        <!-- Pigments Breakdown -->
        <div class="space-y-4">
          <h4 class="text-xs font-bold text-slate-400 uppercase tracking-wider">Komposisi Takaran Pigmen Dasar (100%)</h4>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            ${pigmentsHtml}
          </div>
        </div>

        <!-- Step-by-step Instructions -->
        <div class="space-y-3 pt-4 border-t border-slate-800">
          <h4 class="text-xs font-bold text-slate-400 uppercase tracking-wider">Petunjuk Peracikan Bertahap</h4>
          <ul class="space-y-2">
            ${instructionsHtml}
          </ul>
        </div>

        <!-- Local Brand Matches & Artist Tips -->
        <div class="pt-4 border-t border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="space-y-2">
            <h4 class="text-xs font-bold text-slate-400 uppercase tracking-wider">Rekomendasi Merek Cat Lokal</h4>
            <div class="flex flex-wrap gap-2">
              ${brandsHtml || '<span class="text-xs text-slate-500">Standar cat dinding akrilik/emulsi</span>'}
            </div>
          </div>

          <div class="space-y-1.5 p-3.5 rounded-xl bg-slate-800/50 border border-slate-700/50 text-xs">
            <span class="font-bold text-amber-300">💡 Tips Seniman Mural:</span>
            <p class="text-slate-300 leading-relaxed text-[11px]">${recipe.artist_tips || 'Lakukan swatch test kecil sebelum mengaplikasikan ke seluruh dinding.'}</p>
          </div>
        </div>

      </div>
    `;
  }
};

window.UI = UI;
