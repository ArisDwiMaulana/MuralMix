/**
 * MuralMix AI — Color Extractor (K-Means Clustering)
 * Fase 4: Ekstraksi 5-10 warna dominan dari gambar secara otomatis
 * menggunakan algoritma K-Means++ clustering berkecepatan tinggi (<50ms).
 */

const ColorExtractor = (() => {
  // --- Private State ---
  let lastExtractedPalette = [];
  let selectedHex = null;

  /**
   * Helper: Konversi RGB ke HEX (#RRGGBB)
   */
  function rgbToHex(r, g, b) {
    return '#' + [r, g, b].map(x => {
      const hex = Math.max(0, Math.min(255, Math.round(x))).toString(16);
      return hex.length === 1 ? '0' + hex : hex;
    }).join('').toUpperCase();
  }

  /**
   * Helper: Hitung Squared Euclidean Distance antar dua warna RGB
   */
  function colorDistanceSq(c1, c2) {
    const dr = c1[0] - c2[0];
    const dg = c1[1] - c2[1];
    const db = c1[2] - c2[2];
    return dr * dr + dg * dg + db * db;
  }

  /**
   * K-Means++ Centroid Initialization
   * Memilih centroid awal yang tersebar merata agar konvergensi lebih cepat & akurat
   */
  function initCentroidsKMeansPlusPlus(pixels, k) {
    const centroids = [];
    if (pixels.length === 0 || k <= 0) return centroids;

    // 1. Pilih centroid pertama secara acak
    const firstIdx = Math.floor(Math.random() * pixels.length);
    centroids.push([...pixels[firstIdx]]);

    // 2. Pilih sisa k-1 centroid berdasarkan probabilitas jarak terjauh
    while (centroids.length < k && centroids.length < pixels.length) {
      const distances = new Float64Array(pixels.length);
      let distSum = 0;

      for (let i = 0; i < pixels.length; i++) {
        let minDist = Infinity;
        for (let j = 0; j < centroids.length; j++) {
          const d = colorDistanceSq(pixels[i], centroids[j]);
          if (d < minDist) minDist = d;
        }
        distances[i] = minDist;
        distSum += minDist;
      }

      if (distSum === 0) {
        // Jika semua titik identik
        centroids.push([...pixels[Math.floor(Math.random() * pixels.length)]]);
        continue;
      }

      // Random sampling proporsional terhadap jarak kuadrat (D^2)
      let r = Math.random() * distSum;
      let chosenIdx = 0;
      for (let i = 0; i < pixels.length; i++) {
        r -= distances[i];
        if (r <= 0) {
          chosenIdx = i;
          break;
        }
      }

      centroids.push([...pixels[chosenIdx]]);
    }

    return centroids;
  }

  /**
   * Algoritma K-Means Clustering Utama
   */
  function runKMeans(pixels, k, maxIterations = 16) {
    if (pixels.length === 0) return [];
    if (pixels.length <= k) {
      return pixels.map(p => ({
        r: p[0],
        g: p[1],
        b: p[2],
        hex: rgbToHex(p[0], p[1], p[2]),
        percentage: Number((100 / pixels.length).toFixed(1)),
        count: 1
      }));
    }

    // Inisialisasi centroid K-Means++
    let centroids = initCentroidsKMeansPlusPlus(pixels, k);
    const assignments = new Int32Array(pixels.length);
    const numPixels = pixels.length;

    for (let iter = 0; iter < maxIterations; iter++) {
      let changed = false;

      // Fase 1: Pasangkan setiap pixel ke centroid terdekat
      for (let i = 0; i < numPixels; i++) {
        const p = pixels[i];
        let minDist = Infinity;
        let bestCluster = 0;

        for (let j = 0; j < k; j++) {
          const c = centroids[j];
          const dist = colorDistanceSq(p, c);
          if (dist < minDist) {
            minDist = dist;
            bestCluster = j;
          }
        }

        if (assignments[i] !== bestCluster) {
          assignments[i] = bestCluster;
          changed = true;
        }
      }

      // Konvergensi tercapai (tidak ada perubahan assignment)
      if (!changed && iter > 0) break;

      // Fase 2: Hitung ulang posisi centroid sebagai rata-rata dari cluster
      const sums = Array.from({ length: k }, () => [0, 0, 0]);
      const counts = new Uint32Array(k);

      for (let i = 0; i < numPixels; i++) {
        const cluster = assignments[i];
        const p = pixels[i];
        sums[cluster][0] += p[0];
        sums[cluster][1] += p[1];
        sums[cluster][2] += p[2];
        counts[cluster]++;
      }

      for (let j = 0; j < k; j++) {
        if (counts[j] > 0) {
          centroids[j][0] = Math.round(sums[j][0] / counts[j]);
          centroids[j][1] = Math.round(sums[j][1] / counts[j]);
          centroids[j][2] = Math.round(sums[j][2] / counts[j]);
        } else {
          // Re-seed cluster kosong jika ada
          const randomIdx = Math.floor(Math.random() * numPixels);
          centroids[j] = [...pixels[randomIdx]];
        }
      }
    }

    // Hitung persentase dominasi setiap cluster
    const clusterCounts = new Uint32Array(k);
    for (let i = 0; i < numPixels; i++) {
      clusterCounts[assignments[i]]++;
    }

    const results = [];
    for (let j = 0; j < k; j++) {
      if (clusterCounts[j] > 0) {
        const r = centroids[j][0];
        const g = centroids[j][1];
        const b = centroids[j][2];
        const pct = (clusterCounts[j] / numPixels) * 100;

        results.push({
          r,
          g,
          b,
          hex: rgbToHex(r, g, b),
          percentage: Number(pct.toFixed(1)),
          count: clusterCounts[j]
        });
      }
    }

    // Urutkan palet dari warna paling dominan ke terkecil
    results.sort((a, b) => b.percentage - a.percentage);

    return results;
  }

  // ==========================================
  // Public API
  // ==========================================
  return {
    /**
     * Ekstrak k warna dominan dari elemen Canvas atau Image
     * Menggunakan downsampling otomatis ke batas maksimal 10.000 pixel
     */
    extract(sourceCanvasOrImg, k = 6, maxPixels = 10000) {
      if (!sourceCanvasOrImg) return [];

      const srcW = sourceCanvasOrImg.width || sourceCanvasOrImg.naturalWidth;
      const srcH = sourceCanvasOrImg.height || sourceCanvasOrImg.naturalHeight;

      if (!srcW || !srcH) return [];

      // 1. Downsampling proporsional untuk performa instan (<50ms)
      const totalPixels = srcW * srcH;
      let targetW = srcW;
      let targetH = srcH;

      if (totalPixels > maxPixels) {
        const scale = Math.sqrt(maxPixels / totalPixels);
        targetW = Math.max(1, Math.floor(srcW * scale));
        targetH = Math.max(1, Math.floor(srcH * scale));
      }

      // 2. Render ke scratch canvas kecil untuk ekstraksi data pixel
      const sampleCanvas = document.createElement('canvas');
      sampleCanvas.width = targetW;
      sampleCanvas.height = targetH;
      const ctx = sampleCanvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(sourceCanvasOrImg, 0, 0, targetW, targetH);

      const imgData = ctx.getImageData(0, 0, targetW, targetH).data;
      const pixels = [];

      for (let i = 0; i < imgData.length; i += 4) {
        const alpha = imgData[i + 3];
        // Saring pixel transparan
        if (alpha < 128) continue;

        pixels.push([imgData[i], imgData[i + 1], imgData[i + 2]]);
      }

      // 3. Jalankan K-Means
      lastExtractedPalette = runKMeans(pixels, k);
      return lastExtractedPalette;
    },

    /**
     * Render daftar palet ke dalam elemen DOM grid
     */
    renderPalette(palette, containerSelector = '#palette-swatches-grid', onSelectCallback) {
      const container = document.querySelector(containerSelector);
      if (!container) return;

      container.innerHTML = '';

      if (!palette || palette.length === 0) {
        container.innerHTML = `
          <div class="col-span-full py-6 text-center text-xs text-slate-500">
            Belum ada warna yang diekstrak. Klik "Ekstrak Palet Dominan" di atas.
          </div>
        `;
        return;
      }

      // Update counter di header
      const counterLabel = document.getElementById('palette-count-label');
      if (counterLabel) {
        counterLabel.textContent = `${palette.length} warna dalam palet`;
      }

      palette.forEach((color, idx) => {
        const card = document.createElement('div');
        const isSelected = selectedHex === color.hex;

        card.className = `group relative flex flex-col p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border transition-all cursor-pointer ${
          isSelected
            ? 'border-blue-500 ring-2 ring-blue-500/40 shadow-lg shadow-blue-500/10'
            : 'border-slate-700/80 hover:border-slate-600'
        }`;

        // Contrast calculation for text readability over color swatch
        const brightness = Math.round((color.r * 299 + color.g * 587 + color.b * 114) / 1000);
        const textOnColor = brightness > 150 ? '#0f172a' : '#ffffff';

        card.innerHTML = `
          <!-- Swatch Box -->
          <div class="w-full h-14 rounded-lg border border-white/10 shadow-inner flex items-end justify-end p-1.5 transition-transform group-hover:scale-[1.02]" style="background-color: ${color.hex};">
            <span class="text-[10px] font-bold font-mono px-1.5 py-0.5 rounded backdrop-blur-sm" style="color: ${textOnColor}; background-color: rgba(${brightness > 150 ? '255,255,255,0.7' : '0,0,0,0.5'});">
              #${idx + 1}
            </span>
          </div>

          <!-- Color Info -->
          <div class="mt-2 space-y-1">
            <div class="flex items-center justify-between">
              <span class="text-xs font-mono font-bold text-white tracking-wider">${color.hex}</span>
              <span class="text-[10px] font-bold text-emerald-400 font-mono">${color.percentage}%</span>
            </div>
            <div class="w-full h-1 rounded-full bg-slate-700 overflow-hidden">
              <div class="h-full bg-emerald-400 rounded-full" style="width: ${Math.min(100, color.percentage)}%;"></div>
            </div>
          </div>
        `;

        card.addEventListener('click', () => {
          selectedHex = color.hex;
          // Refresh active ring styling
          ColorExtractor.highlightSelected(color.hex, containerSelector);
          if (typeof onSelectCallback === 'function') {
            onSelectCallback(color);
          }
        });

        container.appendChild(card);
      });
    },

    /**
     * Update highlight border pada swatch yang sedang aktif dipilih
     */
    highlightSelected(hex, containerSelector = '#palette-swatches-grid') {
      selectedHex = hex;
      const container = document.querySelector(containerSelector);
      if (!container) return;

      const cards = container.children;
      for (let i = 0; i < cards.length; i++) {
        const card = cards[i];
        const hexText = card.querySelector('span.font-mono')?.textContent;
        if (hexText === hex) {
          card.classList.add('border-blue-500', 'ring-2', 'ring-blue-500/40', 'shadow-lg', 'shadow-blue-500/10');
          card.classList.remove('border-slate-700/80');
        } else {
          card.classList.remove('border-blue-500', 'ring-2', 'ring-blue-500/40', 'shadow-lg', 'shadow-blue-500/10');
          card.classList.add('border-slate-700/80');
        }
      }
    },

    getPalette() {
      return lastExtractedPalette;
    },

    getSelectedHex() {
      return selectedHex;
    }
  };
})();

// Export globally
window.ColorExtractor = ColorExtractor;
