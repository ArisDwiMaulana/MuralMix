/**
 * MuralMix AI — API Client & Communication Layer
 * didukung Google Gemini 3.5 Flash Lite, offline caching & graceful fallback ke PaintCalculator.
 */

const ApiClient = (() => {
  // Inisialisasi PocketBase SDK client
  const pb = typeof PocketBase !== 'undefined'
    ? new PocketBase(window.location.origin)
    : null;

  // Nonaktifkan auto-cancellation bawaan PocketBase agar request paralel (misal getProjectRecipes dari beberapa proyek sekaligus) tidak saling menggagalkan
  if (pb && typeof pb.autoCancellation === 'function') {
    pb.autoCancellation(false);
  }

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

    // ==========================================
    // Autentikasi User (Login Only)
    // ==========================================
    isAuthenticated() {
      return Boolean(pb && pb.authStore && pb.authStore.isValid && pb.authStore.record);
    },

    getCurrentUser() {
      return pb && pb.authStore ? pb.authStore.record : null;
    },

    async login(identity, password) {
      try {
        const authData = await pb.collection('users').authWithPassword(
          (identity || '').trim(),
          password || '',
          { requestKey: null }
        );
        return { success: true, user: authData.record };
      } catch (err) {
        return { success: false, error: err.message || 'Email/username atau password salah.' };
      }
    },

    async refreshAuth() {
      if (!this.isAuthenticated()) return false;
      try {
        await pb.collection('users').authRefresh({ requestKey: null });
        return true;
      } catch (_) {
        pb.authStore.clear();
        return false;
      }
    },

    logout() {
      if (pb && pb.authStore) {
        pb.authStore.clear();
      }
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
     * Mengirim ke /api/mix-paint (Gemini 3.5 Flash Lite).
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
        const headers = { 'Content-Type': 'application/json' };
        if (pb && pb.authStore && pb.authStore.token) {
          headers.Authorization = pb.authStore.token;
        }

        const res = await fetchWithTimeout('/api/mix-paint', {
          method: 'POST',
          headers,
          body: JSON.stringify(payload)
        });

        if (res.status === 401) {
          this.logout();
          return {
            success: false,
            authExpired: true,
            message: 'Sesi login berakhir. Silakan masuk kembali.'
          };
        }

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

    // ==========================================
    // CRUD Proyek Mural (Projects Collection)
    // ==========================================
    async listProjects() {
      try {
        const records = await pb.collection('projects').getFullList({
          sort: '-created',
          requestKey: null
        });
        return { success: true, data: records };
      } catch (err) {
        console.error('[ApiClient] Gagal memuat daftar proyek:', err);
        return { success: false, error: err.message, data: [] };
      }
    },

    async getProjectWithRecipes(projectId) {
      try {
        const project = await pb.collection('projects').getOne(projectId, { requestKey: null });
        const recipes = await pb.collection('color_recipes').getFullList({
          filter: `project = "${projectId}"`,
          sort: '-created',
          requestKey: null
        });
        return { success: true, project, recipes };
      } catch (err) {
        console.error('[ApiClient] Gagal memuat detail proyek:', err);
        return { success: false, error: err.message, project: null, recipes: [] };
      }
    },

    async createProject({ title, targetVolumeLiters = 0, notes = '', imageBlob = null }) {
      try {
        const currentUser = this.getCurrentUser();
        if (!currentUser || !currentUser.id) {
          return { success: false, error: 'Anda harus login terlebih dahulu.' };
        }

        let body;
        if (imageBlob) {
          const formData = new FormData();
          formData.append('user', currentUser.id);
          formData.append('title', title.trim());
          if (targetVolumeLiters > 0) {
            formData.append('target_volume_liters', targetVolumeLiters);
          }
          if (notes) {
            formData.append('notes', notes.trim());
          }
          formData.append('image', imageBlob, 'mural-design.jpg');
          body = formData;
        } else {
          body = {
            user: currentUser.id,
            title: title.trim(),
            target_volume_liters: targetVolumeLiters > 0 ? targetVolumeLiters : 0,
            notes: notes ? notes.trim() : ''
          };
        }

        const record = await pb.collection('projects').create(body, { requestKey: null });
        return { success: true, data: record };
      } catch (err) {
        console.error('[ApiClient] Gagal membuat proyek:', err);
        return { success: false, error: err.message };
      }
    },

    async deleteProject(projectId) {
      try {
        await pb.collection('projects').delete(projectId, { requestKey: null });
        return { success: true };
      } catch (err) {
        console.error('[ApiClient] Gagal menghapus proyek:', err);
        return { success: false, error: err.message };
      }
    },

    // ==========================================
    // CRUD Resep Cat (Color Recipes Collection)
    // ==========================================
    async saveRecipeToProject(projectId, recipeData) {
      try {
        const payload = {
          project: projectId,
          hex_code: (recipeData.hex || '#FFFFFF').toUpperCase(),
          color_name: recipeData.color_name_id || recipeData.color_name || 'Warna Mural',
          simulated_physical_hex: (recipeData.simulated_physical_hex || recipeData.hex || '#FFFFFF').toUpperCase(),
          total_volume_liters: parseFloat(recipeData.total_volume_liters) || 1.0,
          pigment_ratios: Array.isArray(recipeData.pigments) ? recipeData.pigments : (Array.isArray(recipeData.pigment_ratios) ? recipeData.pigment_ratios : []),
          mixing_instructions: Array.isArray(recipeData.instructions) ? recipeData.instructions : (Array.isArray(recipeData.mixing_instructions) ? recipeData.mixing_instructions : []),
          local_brand_matches: Array.isArray(recipeData.local_brand_matches) ? recipeData.local_brand_matches : [],
          artist_tips: recipeData.artist_tips || ''
        };

        const record = await pb.collection('color_recipes').create(payload, { requestKey: null });
        return { success: true, data: record };
      } catch (err) {
        console.error('[ApiClient] Gagal menyimpan resep ke proyek:', err);
        return { success: false, error: err.message };
      }
    },

    async deleteRecipe(recipeId) {
      try {
        await pb.collection('color_recipes').delete(recipeId, { requestKey: null });
        return { success: true };
      } catch (err) {
        console.error('[ApiClient] Gagal menghapus resep:', err);
        return { success: false, error: err.message };
      }
    },

    async getProjectRecipes(projectId) {
      try {
        const records = await pb.collection('color_recipes').getFullList({
          filter: `project = "${projectId}"`,
          sort: '-created',
          requestKey: null
        });
        return { success: true, data: records };
      } catch (err) {
        console.error('[ApiClient] Gagal memuat resep proyek:', err);
        return { success: false, error: err.message, data: [] };
      }
    },

    /**
     * Helper: URL Gambar File PocketBase
     */
    getFileUrl(record, filename) {
      if (!record || !filename) return '';
      if (pb && pb.files && typeof pb.files.getURL === 'function') {
        return pb.files.getURL(record, filename);
      }
      return `/api/files/${record.collectionId || record.collectionName}/${record.id}/${filename}`;
    }
  };
})();

// Export globally
window.ApiClient = ApiClient;
