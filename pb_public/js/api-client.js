/**
 * MuralMix AI — API Client & Communication Layer
 * Fase 5: Penghubung frontend dengan backend PocketBase (/api/mix-paint & /api/mix-paint-batch)
 * dilengkapi offline caching & graceful fallback ke PaintCalculator.
 */

const ApiClient = (() => {
  // Inisialisasi PocketBase SDK client
  const pb = typeof PocketBase !== 'undefined'
    ? new PocketBase(window.location.origin)
    : null;

  // Timeout untuk permintaan AI (12 detik maksimal agar UI tetap responsif)
  const REQUEST_TIMEOUT_MS = 12000;

  /**
   * Helper: Fetch dengan timeout
   */
  async function fetchWithTimeout(url, options = {}, timeoutMs = REQUEST_TIMEOUT_MS) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      return response;
    } catch (err) {
      clearTimeout(timeoutId);
      throw err;
    }
  }

  return {
    /**
     * Dapatkan instance PocketBase SDK
     */
    getPb() {
      return pb;
    },

    /**
     * Cek status koneksi backend PocketBase
     */
    async checkHealth() {
      try {
        const res = await fetchWithTimeout('/api/health', { method: 'GET' }, 3000);
        return res.ok;
      } catch (e) {
        return false;
      }
    },

    /**
     * Racik Cat Tunggal (Single Color Mixing)
     * Mengirim ke /api/mix-paint (Gemini 3.5 Flash).
     * Menerima volume cat langsung (Liter atau mL).
     * Jika terjadi kegagalan jaringan atau kuota, otomatis fallback ke PaintCalculator lokal.
     */
    async mixPaint({ hex, volumeLiters = 1.0, volumeMl = null }) {
      let liters = parseFloat(volumeLiters) || 1.0;
      if (volumeMl && !isNaN(parseFloat(volumeMl)) && parseFloat(volumeMl) > 0) {
        liters = Math.round((parseFloat(volumeMl) / 1000) * 100) / 100;
      }

      const payload = {
        hex: hex.toUpperCase(),
        volume_liters: liters,
        volume_ml: Math.round(liters * 1000)
      };

      try {
        const res = await fetchWithTimeout('/api/mix-paint', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        const json = await res.json();

        if (res.ok && json.status === 'success' && json.data) {
          // Cache ke localStorage
          try {
            localStorage.setItem('muralmix_last_recipe', JSON.stringify(json.data));
          } catch (_) {}

          return {
            success: true,
            source: 'ai',
            data: json.data
          };
        } else {
          console.warn('[ApiClient] Server API mengembalikan status non-sukses, mengalihkan ke mesin subtraktif lokal:', json);
          // Fallback lokal jika backend mengembalikan error
          const fallbackRecipe = PaintCalculator.generateFormula(payload.hex, payload.volume_liters);
          return {
            success: true,
            source: 'fallback',
            fallbackReason: json.message || 'Layanan cloud AI sedang padat',
            data: fallbackRecipe
          };
        }
      } catch (err) {
        console.warn('[ApiClient] Jaringan offline/timeout, menggunakan mesin formulasi lokal:', err.message);
        // Fallback lokal saat offline atau timeout
        const fallbackRecipe = PaintCalculator.generateFormula(payload.hex, payload.volume_liters);
        return {
          success: true,
          source: 'fallback',
          fallbackReason: err.name === 'AbortError' ? 'Batas waktu AI terlampaui' : 'Koneksi jaringan terputus',
          data: fallbackRecipe
        };
      }
    },

    /**
     * Racik Seluruh Palet Dominan (Batch Color Mixing)
     * Mengirim ke /api/mix-paint-batch (Gemini AI).
     * Jika gagal, otomatis fallback ke PaintCalculator.generateBatchFormulas.
     */
    async mixPaintBatch({ palette, wallArea = 15, coverageRate = 10 }) {
      if (!Array.isArray(palette) || palette.length === 0) {
        throw new Error('Palet warna kosong.');
      }

      // Ambil array hex kode
      const hexColors = palette.map(p => typeof p === 'string' ? p : p.hex);
      const totalWallArea = parseFloat(wallArea) || 15;
      const rate = parseFloat(coverageRate) || 10;

      const payload = {
        colors: hexColors,
        wall_area_m2: totalWallArea,
        coverage_rate: rate
      };

      try {
        const res = await fetchWithTimeout('/api/mix-paint-batch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }, 16000); // 16s timeout for batch

        const json = await res.json();

        if (res.ok && json.status === 'success' && Array.isArray(json.data) && json.data.length > 0) {
          // Sisipkan persentase dominasi ke setiap resep jika ada data dari palet K-Means
          const recipesWithMeta = json.data.map((recipe, idx) => {
            const originalPaletteItem = palette[idx];
            if (originalPaletteItem && typeof originalPaletteItem.percentage === 'number') {
              recipe.dominance_percentage = originalPaletteItem.percentage;
            }
            recipe.order = idx + 1;
            return recipe;
          });

          // Cache ke localStorage
          try {
            localStorage.setItem('muralmix_last_batch', JSON.stringify(recipesWithMeta));
          } catch (_) {}

          return {
            success: true,
            source: 'ai',
            count: recipesWithMeta.length,
            data: recipesWithMeta
          };
        } else {
          console.warn('[ApiClient] Batch API server error, beralih ke mesin subtraktif lokal:', json);
          const fallbackRecipes = PaintCalculator.generateBatchFormulas(palette, totalWallArea, rate);
          return {
            success: true,
            source: 'fallback',
            fallbackReason: json.message || 'Layanan cloud AI sedang padat',
            count: fallbackRecipes.length,
            data: fallbackRecipes
          };
        }
      } catch (err) {
        console.warn('[ApiClient] Batch request offline/timeout, beralih ke mesin subtraktif lokal:', err.message);
        const fallbackRecipes = PaintCalculator.generateBatchFormulas(palette, totalWallArea, rate);
        return {
          success: true,
          source: 'fallback',
          fallbackReason: err.name === 'AbortError' ? 'Batas waktu AI terlampaui' : 'Koneksi jaringan terputus',
          count: fallbackRecipes.length,
          data: fallbackRecipes
        };
      }
    }
  };
})();

// Export globally
window.ApiClient = ApiClient;
