/**
 * MuralMix AI — Main Application Controller
 * Fase 3: Canvas engine orchestration, interactive loupe magnifier,
 * real-time color inspector, manual HEX input, and camera capture.
 */

document.addEventListener('DOMContentLoaded', () => {
  // --- DOM Elements ---
  const dropzoneArea = document.getElementById('dropzone-area');
  const fileInput = document.getElementById('file-input');
  const btnResetImage = document.getElementById('btn-reset-image');

  // Sections
  const sectionImageInput = document.getElementById('section-image-input');
  const sectionCanvasWorkspace = document.getElementById('section-canvas-workspace');
  const sectionPalette = document.getElementById('section-palette');
  const sectionCalculator = document.getElementById('section-calculator');
  const sectionResults = document.getElementById('section-results');

  // Eyedropper Toolbar Elements
  const btnToggleEyedropper = document.getElementById('btn-toggle-eyedropper');
  const eyedropperBtnLabel = document.getElementById('eyedropper-btn-label');
  const btnExtractPalette = document.getElementById('btn-extract-palette');
  const kClustersSelect = document.getElementById('k-clusters-select');

  // Live Inspector Elements
  const liveColorSwatch = document.getElementById('live-color-swatch');
  const liveHexLabel = document.getElementById('live-hex-label');
  const liveRgbLabel = document.getElementById('live-rgb-label');

  // Selected Color Elements
  const selectedColorSwatch = document.getElementById('selected-color-swatch');
  const selectedHexLabel = document.getElementById('selected-hex-label');
  const selectedRgbLabel = document.getElementById('selected-rgb-label');
  const manualHexInput = document.getElementById('manual-hex-input');

  // Camera Modal Elements (Fase 7)
  const btnOpenCamera = document.getElementById('btn-open-camera');
  const btnNativeCameraTrigger = document.getElementById('btn-native-camera-trigger');
  const nativeCameraInput = document.getElementById('native-camera-input');
  const cameraModal = document.getElementById('camera-modal');
  const btnCloseCamera = document.getElementById('btn-close-camera');
  const cameraVideo = document.getElementById('camera-video');
  const btnCapturePhoto = document.getElementById('btn-capture-photo');
  const btnSwitchCamera = document.getElementById('btn-switch-camera');
  const btnToggleTorch = document.getElementById('btn-toggle-torch');
  const cameraErrorBanner = document.getElementById('camera-error-banner');
  const cameraErrorText = document.getElementById('camera-error-text');
  const btnModalNativeCamera = document.getElementById('btn-modal-native-camera');
  let isTorchOn = false;

  // Projects Modal Elements
  const btnOpenProjects = document.getElementById('btn-open-projects');
  const projectsModal = document.getElementById('projects-modal');
  const btnCloseProjects = document.getElementById('btn-close-projects');
  const savedProjectsBadge = document.getElementById('saved-projects-badge');
  const modalProjectsCountBadge = document.getElementById('modal-projects-count-badge');
  const projectsSearchInput = document.getElementById('projects-search-input');
  const projectsListContainer = document.getElementById('projects-list-container');
  const btnCreateProjectModalTrigger = document.getElementById('btn-create-project-modal-trigger');

  // Save Recipe Modal Elements
  const saveRecipeModal = document.getElementById('save-recipe-modal');
  const btnCloseSaveRecipeModal = document.getElementById('btn-close-save-recipe-modal');
  const btnCancelSaveRecipe = document.getElementById('btn-cancel-save-recipe');
  const btnSubmitSaveRecipe = document.getElementById('btn-submit-save-recipe');
  const savePreviewSwatch = document.getElementById('save-preview-swatch');
  const savePreviewTitle = document.getElementById('save-preview-title');
  const savePreviewMeta = document.getElementById('save-preview-meta');
  const tabChooseExistingProject = document.getElementById('tab-choose-existing-project');
  const tabCreateNewProjectFirst = document.getElementById('tab-create-new-project-first');
  const panelExistingProject = document.getElementById('panel-existing-project');
  const panelNewProject = document.getElementById('panel-new-project');
  const selectTargetProject = document.getElementById('select-target-project');
  const inputNewProjectTitle = document.getElementById('input-new-project-title');
  const inputNewProjectNotes = document.getElementById('input-new-project-notes');
  const checkAttachCurrentImage = document.getElementById('check-attach-current-image');

  // Standalone New Project Modal Elements
  const newProjectModal = document.getElementById('new-project-modal');
  const btnCloseNewProjectModal = document.getElementById('btn-close-new-project-modal');
  const btnCancelCreateProject = document.getElementById('btn-cancel-create-project');
  const btnSubmitCreateProject = document.getElementById('btn-submit-create-project');
  const modalInputProjectTitle = document.getElementById('modal-input-project-title');
  const modalInputProjectVolume = document.getElementById('modal-input-project-volume');
  const modalInputProjectNotes = document.getElementById('modal-input-project-notes');

  // Recipe Action Elements (Export & Save)
  const btnExportRecipe = document.getElementById('btn-export-recipe');
  const btnSaveProject = document.getElementById('btn-save-project');

  let currentActiveRecipe = null;
  let cachedProjectsWithRecipes = [];

  // Target Volume Elements
  const paintVolumeInput = document.getElementById('paint-volume-input');
  const paintVolumeUnit = document.getElementById('paint-volume-unit');
  const presetVolumeButtons = document.querySelectorAll('.btn-volume-preset');
  const estimatedLitersBadge = document.getElementById('estimated-liters-badge');
  const estimatedMlLabel = document.getElementById('estimated-ml-label');
  const btnMixSingle = document.getElementById('btn-mix-single');
  const btnSingleSwatch = document.getElementById('btn-single-swatch');
  const btnSingleHexLabel = document.getElementById('btn-single-hex-label');
  const btnSingleVolumeLabel = document.getElementById('btn-single-volume-label');

  // ==========================================
  // 1. INITIALIZE CANVAS ENGINE (Fase 3)
  // ==========================================
  CanvasEngine.init({
    mainCanvas: '#main-canvas',
    loupeCanvas: '#loupe-canvas',
    canvasWrapper: '#canvas-wrapper',
    onHover: (color) => {
      if (liveColorSwatch) liveColorSwatch.style.backgroundColor = color.hex;
      if (liveHexLabel) liveHexLabel.textContent = color.hex;
      if (liveRgbLabel) liveRgbLabel.textContent = color.rgbString;
    },
    onSelect: (color) => {
      if (selectedColorSwatch) selectedColorSwatch.style.backgroundColor = color.hex;
      if (selectedHexLabel) selectedHexLabel.textContent = color.hex;
      if (selectedRgbLabel) selectedRgbLabel.textContent = color.rgbString;
      if (manualHexInput && document.activeElement !== manualHexInput) {
        manualHexInput.value = color.hex;
      }
      ColorExtractor.highlightSelected(color.hex);
      if (btnSingleSwatch) btnSingleSwatch.style.backgroundColor = color.hex;
      if (btnSingleHexLabel) btnSingleHexLabel.textContent = color.hex;
      UI.showToast(`Warna terpilih: ${color.hex}`, 'info');
    }
  });

  // Eyedropper Toggle Button
  if (btnToggleEyedropper) {
    btnToggleEyedropper.addEventListener('click', () => {
      const active = CanvasEngine.toggleEyedropper();
      if (active) {
        btnToggleEyedropper.className = 'inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-500 transition';
        if (eyedropperBtnLabel) eyedropperBtnLabel.textContent = 'Eyedropper: Aktif';
        UI.showToast('Eyedropper aktif: Arahkan kursor ke gambar dan klik warna yang diinginkan.', 'info');
      } else {
        btnToggleEyedropper.className = 'inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700 transition';
        if (eyedropperBtnLabel) eyedropperBtnLabel.textContent = 'Eyedropper: Nonaktif';
        UI.showToast('Eyedropper dinonaktifkan.', 'info');
      }
    });
  }

  // Manual HEX Input
  if (manualHexInput) {
    manualHexInput.addEventListener('input', (e) => {
      let val = e.target.value.trim();
      if (!val.startsWith('#') && val.length > 0) {
        val = '#' + val;
      }
      if (/^#[0-9A-Fa-f]{6}$/.test(val)) {
        CanvasEngine.setSelectedColor(val);
        ColorExtractor.highlightSelected(val.toUpperCase());
      }
    });
  }

  // ==========================================
  // PALETTE EXTRACTION (K-Means)
  // ==========================================
  function extractAndDisplayPalette(shouldScroll = false) {
    const offCanvas = CanvasEngine.getOffscreenCanvas();
    if (!offCanvas || !CanvasEngine.getCurrentImage()) {
      UI.showToast('Harap unggah gambar terlebih dahulu.', 'error');
      return;
    }

    const k = parseInt(kClustersSelect ? kClustersSelect.value : 6, 10) || 6;
    const palette = ColorExtractor.extract(offCanvas, k);

    ColorExtractor.renderPalette(palette, '#palette-swatches-grid', (selected) => {
      CanvasEngine.setSelectedColor(selected.hex);
      UI.showToast(`Warna palet dipilih: ${selected.hex} (${selected.percentage}%)`, 'info');
    });

    if (palette.length > 0) {
      CanvasEngine.setSelectedColor(palette[0].hex);
      ColorExtractor.highlightSelected(palette[0].hex);
      if (btnSingleSwatch) btnSingleSwatch.style.backgroundColor = palette[0].hex;
      if (btnSingleHexLabel) btnSingleHexLabel.textContent = palette[0].hex;
    }

    sectionPalette.classList.remove('hidden');

    if (shouldScroll) {
      sectionPalette.scrollIntoView({ behavior: 'smooth' });
    }

    UI.showToast(`${palette.length} warna dominan berhasil diekstrak!`, 'success');
  }

  if (btnExtractPalette) {
    btnExtractPalette.addEventListener('click', () => {
      extractAndDisplayPalette(true);
    });
  }

  if (kClustersSelect) {
    kClustersSelect.addEventListener('change', () => {
      if (CanvasEngine.getCurrentImage()) {
        extractAndDisplayPalette(false);
      }
    });
  }

  // ==========================================
  // 2. DROPZONE & FILE INPUT HANDLERS
  // ==========================================
  if (dropzoneArea && fileInput) {
    dropzoneArea.addEventListener('click', (e) => {
      // Pastikan klik pada input atau label di dalamnya tidak memicu event loop
      if (e.target === fileInput || e.target.tagName === 'INPUT' || e.target.closest('#native-camera-input')) {
        return;
      }
      fileInput.click();
    });

    dropzoneArea.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzoneArea.classList.add('drag-over');
    });

    ['dragleave', 'dragend'].forEach(type => {
      dropzoneArea.addEventListener(type, () => {
        dropzoneArea.classList.remove('drag-over');
      });
    });

    dropzoneArea.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzoneArea.classList.remove('drag-over');
      const files = e.dataTransfer.files;
      if (files && files.length > 0) {
        handleImageFile(files[0]);
      }
    });

    fileInput.addEventListener('change', (e) => {
      if (e.target.files && e.target.files.length > 0) {
        handleImageFile(e.target.files[0]);
      }
    });
  }

  function handleImageFile(file) {
    if (!file.type.startsWith('image/')) {
      UI.showToast('Harap pilih berkas gambar yang valid (.png, .jpg, .webp)', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const dims = CanvasEngine.loadImage(img);
        const dimLabel = document.getElementById('canvas-dimensions-label');
        if (dimLabel && dims) {
          dimLabel.textContent = `${dims.width} × ${dims.height} px`;
        }

        // Auto-extract dominant palette on load
        extractAndDisplayPalette(false);

        sectionCanvasWorkspace.classList.remove('hidden');
        sectionPalette.classList.remove('hidden');
        sectionCalculator.classList.remove('hidden');
        sectionCanvasWorkspace.scrollIntoView({ behavior: 'smooth' });

        UI.showToast(`Gambar dimuat: ${file.name}`, 'success');
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  // Tombol Ganti Gambar
  if (btnResetImage) {
    btnResetImage.addEventListener('click', () => {
      fileInput.value = '';
      sectionCanvasWorkspace.classList.add('hidden');
      sectionPalette.classList.add('hidden');
      sectionCalculator.classList.add('hidden');
      sectionResults.classList.add('hidden');
      sectionImageInput.scrollIntoView({ behavior: 'smooth' });
    });
  }

  // ==========================================
  // 3. CAMERA CAPTURE ENGINE (FASE 7)
  // ==========================================

  // Native OS Camera Input (Fallback untuk HP & Insecure HTTP Context)
  if (nativeCameraInput) {
    nativeCameraInput.addEventListener('change', (e) => {
      if (e.target.files && e.target.files.length > 0) {
        handleImageFile(e.target.files[0]);
        if (cameraModal && !cameraModal.classList.contains('hidden')) {
          CanvasEngine.stopCamera();
          cameraModal.classList.add('hidden');
        }
      }
    });
  }

  // Tombol Kamera Native di dalam Modal Live Webcam
  if (btnModalNativeCamera) {
    btnModalNativeCamera.addEventListener('click', () => {
      CanvasEngine.stopCamera();
      if (cameraModal) cameraModal.classList.add('hidden');
      // Label for native-camera-input secara otomatis memicu input capture native di level browser
    });
  }

  // Live Webcam Modal Controller
  if (btnOpenCamera && cameraModal) {
    btnOpenCamera.addEventListener('click', async () => {
      if (cameraErrorBanner) cameraErrorBanner.classList.add('hidden');

      // Selalu buka modal agar feedback visual jelas kepada pengguna
      cameraModal.classList.remove('hidden');

      // Deteksi apakah peramban mendukung live webcam stream (misal: diblokir jika HTTP LAN non-localhost)
      if (!CanvasEngine.isCameraSupported()) {
        const isSecure = typeof window !== 'undefined' && window.isSecureContext !== false;
        const msg = !isSecure
          ? 'Akses live webcam diblokir peramban karena dibuka via koneksi HTTP jaringan (bukan HTTPS/localhost). Silakan gunakan tombol "Buka Kamera Bawaan HP Sekarang" di bawah ini.'
          : 'Fitur live stream webcam tidak didukung pada peramban ini. Silakan gunakan opsi kamera bawaan HP.';
        if (cameraErrorBanner && cameraErrorText) {
          cameraErrorText.textContent = msg;
          cameraErrorBanner.classList.remove('hidden');
        }
        UI.showToast(msg, 'warning');
        return;
      }

      const res = await CanvasEngine.startCamera(cameraVideo, 'environment');
      if (!res.success) {
        if (cameraErrorBanner && cameraErrorText) {
          cameraErrorText.textContent = res.message;
          cameraErrorBanner.classList.remove('hidden');
        }
        UI.showToast(res.message, 'error');
      } else {
        // Cek dukungan senter kamera (torch)
        if (btnToggleTorch) {
          if (CanvasEngine.supportsTorch()) {
            btnToggleTorch.classList.remove('hidden');
            btnToggleTorch.textContent = '🔦 Senter: Mati';
            isTorchOn = false;
          } else {
            btnToggleTorch.classList.add('hidden');
          }
        }
      }
    });

    btnCloseCamera.addEventListener('click', () => {
      CanvasEngine.stopCamera();
      cameraModal.classList.add('hidden');
      if (cameraErrorBanner) cameraErrorBanner.classList.add('hidden');
    });

    if (btnSwitchCamera) {
      btnSwitchCamera.addEventListener('click', async () => {
        const res = await CanvasEngine.switchCamera(cameraVideo);
        if (!res.success) {
          UI.showToast(res.message || 'Gagal mengganti kamera.', 'error');
        } else {
          UI.showToast(`Kamera beralih ke mode ${res.facingMode === 'user' ? 'Depan' : 'Belakang'}.`, 'info');
        }
      });
    }

    if (btnToggleTorch) {
      btnToggleTorch.addEventListener('click', async () => {
        isTorchOn = !isTorchOn;
        const ok = await CanvasEngine.toggleTorch(isTorchOn);
        if (ok) {
          btnToggleTorch.textContent = isTorchOn ? '🔦 Senter: Nyala' : '🔦 Senter: Mati';
        } else {
          isTorchOn = false;
          btnToggleTorch.textContent = '🔦 Senter: Mati';
          UI.showToast('Gagal mengontrol senter kamera.', 'error');
        }
      });
    }

    if (btnCapturePhoto) {
      btnCapturePhoto.addEventListener('click', () => {
        const img = CanvasEngine.captureCameraToImage(cameraVideo);
        if (img) {
          img.onload = () => {
            const dims = CanvasEngine.loadImage(img);
            const dimLabel = document.getElementById('canvas-dimensions-label');
            if (dimLabel && dims) {
              dimLabel.textContent = `${dims.width} × ${dims.height} px`;
            }

            // Auto-extract dominant palette on photo capture
            extractAndDisplayPalette(false);

            CanvasEngine.stopCamera();
            cameraModal.classList.add('hidden');

            sectionCanvasWorkspace.classList.remove('hidden');
            sectionPalette.classList.remove('hidden');
            sectionCalculator.classList.remove('hidden');
            sectionCanvasWorkspace.scrollIntoView({ behavior: 'smooth' });

            UI.showToast('Foto dinding berhasil diambil dan siap dicuplik!', 'success');
          };
        } else {
          UI.showToast('Gagal menangkap frame video kamera.', 'error');
        }
      });
    }
  }

  // ==========================================
  // 4. PAINT VOLUME SELECTION & MIX BUTTON
  // ==========================================
  let previousUnit = (paintVolumeUnit ? paintVolumeUnit.value : 'L') || 'L';

  function updateEstimatedVolume() {
    const rawVal = parseFloat(paintVolumeInput ? paintVolumeInput.value : 1.0) || 0;
    const unit = (paintVolumeUnit ? paintVolumeUnit.value : 'L') || 'L';
    const vol = PaintCalculator.calculateVolume(rawVal, unit);

    if (vol.liters > 0) {
      if (estimatedLitersBadge) estimatedLitersBadge.textContent = `${vol.displayLiters} Liter`;
      if (estimatedMlLabel) estimatedMlLabel.textContent = `± ${vol.displayMl} mL cat siap pakai`;
      if (btnSingleVolumeLabel) btnSingleVolumeLabel.textContent = `${vol.displayLiters} L (${vol.displayMl} mL)`;
    } else {
      if (estimatedLitersBadge) estimatedLitersBadge.textContent = '0.00 Liter';
      if (estimatedMlLabel) estimatedMlLabel.textContent = '± 0 mL cat siap pakai';
      if (btnSingleVolumeLabel) btnSingleVolumeLabel.textContent = '0.00 L (0 mL)';
    }
  }

  if (paintVolumeUnit) {
    paintVolumeUnit.addEventListener('change', () => {
      const currentUnit = paintVolumeUnit.value;
      const currentVal = parseFloat(paintVolumeInput ? paintVolumeInput.value : 0) || 0;
      
      if (previousUnit !== currentUnit && currentVal > 0) {
        if (currentUnit === 'ml' && previousUnit === 'L') {
          // Konversi Liter ke mL (misal 1 L -> 1000 mL, 0.25 L -> 250 mL)
          paintVolumeInput.value = Math.round(currentVal * 1000);
          paintVolumeInput.step = '50';
          paintVolumeInput.min = '10';
        } else if (currentUnit === 'L' && previousUnit === 'ml') {
          // Konversi mL ke Liter (misal 250 mL -> 0.25 L, 1000 mL -> 1 L)
          paintVolumeInput.value = Number((currentVal / 1000).toFixed(2));
          paintVolumeInput.step = '0.1';
          paintVolumeInput.min = '0.05';
        }
      }
      previousUnit = currentUnit;
      updateEstimatedVolume();
    });
  }

  if (paintVolumeInput) {
    paintVolumeInput.addEventListener('input', updateEstimatedVolume);
    paintVolumeInput.addEventListener('change', updateEstimatedVolume);
    updateEstimatedVolume(); // Inisialisasi awal
  }

  // Quick Preset Volume Chips
  if (presetVolumeButtons && presetVolumeButtons.length > 0) {
    presetVolumeButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const targetVol = btn.dataset.volume;
        const targetUnit = btn.dataset.unit;
        if (targetVol && paintVolumeInput) paintVolumeInput.value = targetVol;
        if (targetUnit && paintVolumeUnit) {
          paintVolumeUnit.value = targetUnit;
          previousUnit = targetUnit;
          if (targetUnit === 'ml') {
            paintVolumeInput.step = '50';
            paintVolumeInput.min = '10';
          } else {
            paintVolumeInput.step = '0.1';
            paintVolumeInput.min = '0.05';
          }
        }
        updateEstimatedVolume();
        UI.showToast(`Volume cat diset ke ${targetVol} ${targetUnit === 'ml' ? 'mL' : 'Liter'}`, 'info');
      });
    });
  }

  // Tombol Racik Cat Tunggal Utama (Gemini 3.5 Flash Lite)
  if (btnMixSingle) {
    btnMixSingle.addEventListener('click', async () => {
      const color = CanvasEngine.getSelectedColor();
      const hex = color ? color.hex : (btnSingleHexLabel ? btnSingleHexLabel.textContent : '#6366F1');
      const rawVal = parseFloat(paintVolumeInput ? paintVolumeInput.value : 1.0) || 0;
      const unit = (paintVolumeUnit ? paintVolumeUnit.value : 'L') || 'L';
      const vol = PaintCalculator.calculateVolume(rawVal, unit);

      if (vol.liters <= 0) {
        UI.showToast('Harap masukkan volume cat yang valid (minimal 0.01 Liter atau 10 mL).', 'error');
        return;
      }

      UI.setAILoading(
        true,
        'Google Gemini 3.5 Flash Lite Sedang Meracik Pigmen...',
        `Menganalisis warna ${hex} dan menghitung formula pigmen fisik untuk total ${vol.displayLiters} Liter (${vol.displayMl} mL).`
      );

      try {
        const result = await ApiClient.mixPaint({
          hex,
          volumeLiters: vol.liters,
          volumeMl: vol.ml
        });

        UI.setAILoading(false);

        if (result.authExpired) {
          setAuthenticatedUI(false);
          UI.showToast(result.message || 'Sesi berakhir. Silakan login kembali.', 'error');
          return;
        }

        if (result.success && result.data) {
          currentActiveRecipe = result.data;
          UI.renderRecipeCard(result.data);
          sectionResults.classList.remove('hidden');
          sectionResults.scrollIntoView({ behavior: 'smooth' });

          if (result.source === 'ai') {
            UI.showToast(`Resep cat ${result.data.color_name_id || hex} berhasil diracik oleh Gemini 3.5 Flash Lite!`, 'success');
          } else {
            UI.showToast(`Resep cat ${result.data.color_name_id || hex} dihasilkan oleh mesin formulasi lokal. ${result.fallbackReason || ''}`, 'info');
          }
        } else {
          UI.showToast('Gagal meracik cat. Silakan coba lagi.', 'error');
        }
      } catch (err) {
        UI.setAILoading(false);
        UI.showToast('Terjadi kesalahan: ' + (err.message || 'Unknown error'), 'error');
      }
    });
  }

  // ==========================================
  // 5. PROJECTS & RECIPES STORAGE CONTROLLER (FASE 6)
  // ==========================================

  /**
   * Helper: Dapatkan blob gambar desain dari canvas
   */
  async function getCurrentCanvasBlob() {
    const offCanvas = CanvasEngine.getOffscreenCanvas();
    if (!offCanvas || offCanvas.width <= 0) return null;

    return new Promise((resolve) => {
      offCanvas.toBlob((blob) => {
        resolve(blob);
      }, 'image/jpeg', 0.85);
    });
  }

  /**
   * Perbarui badge jumlah proyek tersimpan di navbar dan modal
   */
  async function updateSavedProjectsBadge() {
    try {
      const res = await ApiClient.listProjects();
      const count = res.success && Array.isArray(res.data) ? res.data.length : 0;
      if (savedProjectsBadge) savedProjectsBadge.textContent = count;
      if (modalProjectsCountBadge) modalProjectsCountBadge.textContent = `${count} Proyek`;
    } catch (_) {}
  }

  /**
   * Muat daftar proyek beserta resep-resepnya ke dalam modal
   */
  async function fetchAndRenderProjectsModal(filterQuery = '', expandedProjectId = null) {
    if (!projectsListContainer) return;
    projectsListContainer.innerHTML = '<p class="text-xs text-slate-500 text-center py-8">Memuat proyek dari database PocketBase...</p>';

    const res = await ApiClient.listProjects();
    if (!res.success) {
      projectsListContainer.innerHTML = `<p class="text-xs text-amber-400 text-center py-8">Gagal memuat proyek: ${res.error || 'Koneksi error'}</p>`;
      return;
    }

    const projects = res.data || [];
    if (savedProjectsBadge) savedProjectsBadge.textContent = projects.length;
    if (modalProjectsCountBadge) modalProjectsCountBadge.textContent = `${projects.length} Proyek`;

    // Fetch recipes for each project in parallel
    const projectsWithRecipes = await Promise.all(
      projects.map(async (project) => {
        const recipeRes = await ApiClient.getProjectRecipes(project.id);
        return {
          project,
          recipes: recipeRes.success ? recipeRes.data : []
        };
      })
    );

    cachedProjectsWithRecipes = projectsWithRecipes;

    // Filter by query if user is searching
    applyProjectsFilter(filterQuery, expandedProjectId);
  }

  function applyProjectsFilter(query = '', expandedProjectId = null) {
    const q = query.trim().toLowerCase();
    let filtered = cachedProjectsWithRecipes;

    if (q) {
      filtered = cachedProjectsWithRecipes.filter(item => {
        const p = item.project;
        const titleMatch = (p.title || '').toLowerCase().includes(q);
        const notesMatch = (p.notes || '').toLowerCase().includes(q);
        const recipeMatch = (item.recipes || []).some(r =>
          (r.color_name || '').toLowerCase().includes(q) ||
          (r.hex_code || '').toLowerCase().includes(q)
        );
        return titleMatch || notesMatch || recipeMatch;
      });
    }

    UI.renderProjectsList(filtered, expandedProjectId);

    if (expandedProjectId) {
      setTimeout(() => {
        const el = document.getElementById(`project-card-${expandedProjectId}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }, 100);
    }
  }

  // Live filter search
  if (projectsSearchInput) {
    projectsSearchInput.addEventListener('input', (e) => {
      applyProjectsFilter(e.target.value);
    });
  }

  // Buka Modal Proyek
  if (btnOpenProjects && projectsModal) {
    btnOpenProjects.addEventListener('click', () => {
      projectsModal.classList.remove('hidden');
      if (projectsSearchInput) projectsSearchInput.value = '';
      fetchAndRenderProjectsModal();
    });

    btnCloseProjects.addEventListener('click', () => {
      projectsModal.classList.add('hidden');
    });
  }

  // Delegasi Event di dalam Container List Proyek
  if (projectsListContainer) {
    projectsListContainer.addEventListener('click', async (e) => {
      const target = e.target.closest('button');
      if (!target) return;

      const action = target.dataset.action;
      const projectId = target.dataset.projectId;
      const recipeId = target.dataset.recipeId;

      // 1. Toggle Accordion Resep Proyek
      if (action === 'toggle-project') {
        const accordion = document.getElementById(`project-recipes-accordion-${projectId}`);
        const icon = target.querySelector('svg');
        if (accordion) {
          accordion.classList.toggle('hidden');
          if (icon) {
            icon.classList.toggle('rotate-180');
          }
        }
      }

      // 2. Ekspor Lembar Resep Proyek (.txt)
      else if (action === 'export-project') {
        const projectItem = cachedProjectsWithRecipes.find(item => item.project.id === projectId);
        if (projectItem) {
          UI.exportProjectAsText(projectItem.project, projectItem.recipes);
          UI.showToast(`Lembar resep "${projectItem.project.title}" berhasil diunduh!`, 'success');
        }
      }

      // 3. Hapus Proyek
      else if (action === 'delete-project') {
        const projectTitle = target.dataset.projectTitle || 'proyek ini';
        const confirmed = window.confirm(`Apakah Anda yakin ingin menghapus proyek "${projectTitle}" beserta seluruh resep di dalamnya?`);
        if (!confirmed) return;

        const res = await ApiClient.deleteProject(projectId);
        if (res.success) {
          UI.showToast(`Proyek "${projectTitle}" berhasil dihapus.`, 'info');
          fetchAndRenderProjectsModal(projectsSearchInput ? projectsSearchInput.value : '');
          updateSavedProjectsBadge();
        } else {
          UI.showToast(`Gagal menghapus proyek: ${res.error || ''}`, 'error');
        }
      }

      // 4. Buka Resep ke Workspace Aktif
      else if (action === 'load-recipe') {
        const projectItem = cachedProjectsWithRecipes.find(item => item.project.id === projectId);
        if (!projectItem) return;
        const recipeRecord = (projectItem.recipes || []).find(r => r.id === recipeId);
        if (!recipeRecord) return;

        loadRecipeToWorkspace(recipeRecord);
      }

      // 5. Ekspor Kartu Resep PNG dari Modal Koleksi
      else if (action === 'export-recipe-png') {
        const projectItem = cachedProjectsWithRecipes.find(item => item.project.id === projectId);
        if (!projectItem) return;
        const recipeRecord = (projectItem.recipes || []).find(r => r.id === recipeId);
        if (!recipeRecord) return;

        const adaptedRecipe = {
          hex: recipeRecord.hex_code,
          color_name_id: recipeRecord.color_name,
          color_name_en: recipeRecord.color_name_en || '',
          simulated_physical_hex: recipeRecord.simulated_physical_hex || recipeRecord.hex_code,
          total_volume_liters: recipeRecord.total_volume_liters,
          pigments: Array.isArray(recipeRecord.pigment_ratios) ? recipeRecord.pigment_ratios : [],
          instructions: Array.isArray(recipeRecord.mixing_instructions) ? recipeRecord.mixing_instructions : [],
          local_brand_matches: Array.isArray(recipeRecord.local_brand_matches) ? recipeRecord.local_brand_matches : [],
          artist_tips: recipeRecord.artist_tips || ''
        };

        UI.exportRecipeAsPng(adaptedRecipe);
      }

      // 6. Hapus Resep dari Proyek
      else if (action === 'delete-recipe') {
        const confirmed = window.confirm('Hapus resep ini dari proyek?');
        if (!confirmed) return;

        const res = await ApiClient.deleteRecipe(recipeId);
        if (res.success) {
          UI.showToast('Resep berhasil dihapus dari proyek.', 'info');
          fetchAndRenderProjectsModal(projectsSearchInput ? projectsSearchInput.value : '', projectId);
        } else {
          UI.showToast(`Gagal menghapus resep: ${res.error || ''}`, 'error');
        }
      }
    });
  }

  /**
   * Muat resep yang disimpan kembali ke tampilan Workspace Utama
   */
  function loadRecipeToWorkspace(recipeRecord) {
    const adaptedRecipe = {
      color_name_id: recipeRecord.color_name,
      color_name_en: '',
      hex: recipeRecord.hex_code,
      simulated_physical_hex: recipeRecord.simulated_physical_hex || recipeRecord.hex_code,
      total_volume_liters: recipeRecord.total_volume_liters,
      pigments: Array.isArray(recipeRecord.pigment_ratios) ? recipeRecord.pigment_ratios : [],
      instructions: Array.isArray(recipeRecord.mixing_instructions) ? recipeRecord.mixing_instructions : [],
      local_brand_matches: Array.isArray(recipeRecord.local_brand_matches) ? recipeRecord.local_brand_matches : [],
      artist_tips: recipeRecord.artist_tips || ''
    };

    currentActiveRecipe = adaptedRecipe;
    UI.renderRecipeCard(adaptedRecipe);
    sectionResults.classList.remove('hidden');
    sectionResults.scrollIntoView({ behavior: 'smooth' });

    // Sinkronkan ke CanvasEngine & Swatch terpilih
    CanvasEngine.setSelectedColor(recipeRecord.hex_code);
    if (btnSingleSwatch) btnSingleSwatch.style.backgroundColor = recipeRecord.hex_code;
    if (btnSingleHexLabel) btnSingleHexLabel.textContent = recipeRecord.hex_code;

    // Sinkronkan input volume
    if (paintVolumeInput) {
      paintVolumeInput.value = recipeRecord.total_volume_liters;
    }
    if (paintVolumeUnit) {
      paintVolumeUnit.value = 'L';
    }
    updateEstimatedVolume();

    projectsModal.classList.add('hidden');
    UI.showToast(`Resep "${recipeRecord.color_name}" siap diinspeksi di workspace!`, 'success');
  }

  // ==========================================
  // 6. EXPORT RECIPE PNG & SAVE WORKFLOW
  // ==========================================

  // Fungsi Ekspor Resep Aktif ke Gambar PNG
  function exportCurrentActiveRecipeAsPng() {
    if (!currentActiveRecipe) {
      try {
        const cached = localStorage.getItem('muralmix_last_recipe');
        if (cached) currentActiveRecipe = JSON.parse(cached);
      } catch (_) {}
    }

    if (!currentActiveRecipe) {
      UI.showToast('Belum ada resep aktif untuk diekspor. Silakan racik warna terlebih dahulu.', 'warning');
      return;
    }

    UI.exportRecipeAsPng(currentActiveRecipe);
  }

  // Tombol Ekspor PNG di Atas Bagian Hasil (Section Results)
  if (btnExportRecipe) {
    btnExportRecipe.addEventListener('click', () => {
      exportCurrentActiveRecipeAsPng();
    });
  }

  // Delegasi Event Klik untuk Tombol Ekspor PNG di Dalam Kartu Resep
  document.addEventListener('click', (e) => {
    const exportTrigger = e.target.closest('#btn-card-export-png, .btn-card-export-png');
    if (exportTrigger) {
      exportCurrentActiveRecipeAsPng();
    }
  });

  // Buka Modal Simpan Resep (Event delegation pada tombol di Recipe Card & Header)
  document.addEventListener('click', async (e) => {
    const trigger = e.target.closest('#btn-save-recipe-trigger, #btn-save-project');
    if (!trigger) return;

    if (!currentActiveRecipe) {
      // Coba ambil dari localStorage jika tersedia
      try {
        const cached = localStorage.getItem('muralmix_last_recipe');
        if (cached) currentActiveRecipe = JSON.parse(cached);
      } catch (_) {}
    }

    if (!currentActiveRecipe) {
      UI.showToast('Belum ada resep aktif yang siap disimpan. Silakan racik warna terlebih dahulu.', 'error');
      return;
    }

    // Isi preview resep
    const digitalHex = currentActiveRecipe.hex || '#6366F1';
    const colorName = currentActiveRecipe.color_name_id || 'Warna Mural';
    const volumeLiters = currentActiveRecipe.total_volume_liters || 1.0;

    if (savePreviewSwatch) savePreviewSwatch.style.backgroundColor = digitalHex;
    if (savePreviewTitle) savePreviewTitle.textContent = colorName;
    if (savePreviewMeta) savePreviewMeta.textContent = `${digitalHex} • ${volumeLiters} L (${Math.round(volumeLiters * 1000)} mL)`;

    // Muat daftar proyek ke select dropdown
    if (selectTargetProject) {
      selectTargetProject.innerHTML = '<option value="">Memuat daftar proyek...</option>';
      const res = await ApiClient.listProjects();
      if (res.success && Array.isArray(res.data) && res.data.length > 0) {
        selectTargetProject.innerHTML = res.data.map(p => `
          <option value="${p.id}">${p.title} ${p.target_volume_liters > 0 ? `(${p.target_volume_liters} L)` : ''}</option>
        `).join('');
        // Tampilkan tab existing by default
        activateSaveTab('existing');
      } else {
        selectTargetProject.innerHTML = '<option value="">(Belum ada proyek — buat proyek baru di bawah)</option>';
        // Otomatis arahkan ke tab buat baru jika belum ada proyek
        activateSaveTab('new');
      }
    }

    if (saveRecipeModal) {
      saveRecipeModal.classList.remove('hidden');
    }
  });

  function activateSaveTab(tab) {
    if (tab === 'existing') {
      tabChooseExistingProject.className = 'text-xs font-semibold px-3 py-1.5 rounded-lg bg-blue-600 text-white transition';
      tabCreateNewProjectFirst.className = 'text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 transition';
      panelExistingProject.classList.remove('hidden');
      panelNewProject.classList.add('hidden');
    } else {
      tabCreateNewProjectFirst.className = 'text-xs font-semibold px-3 py-1.5 rounded-lg bg-blue-600 text-white transition';
      tabChooseExistingProject.className = 'text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 transition';
      panelNewProject.classList.remove('hidden');
      panelExistingProject.classList.add('hidden');
    }
  }

  if (tabChooseExistingProject && tabCreateNewProjectFirst) {
    tabChooseExistingProject.addEventListener('click', () => activateSaveTab('existing'));
    tabCreateNewProjectFirst.addEventListener('click', () => activateSaveTab('new'));
  }

  if (btnCloseSaveRecipeModal && saveRecipeModal) {
    btnCloseSaveRecipeModal.addEventListener('click', () => saveRecipeModal.classList.add('hidden'));
    if (btnCancelSaveRecipe) {
      btnCancelSaveRecipe.addEventListener('click', () => saveRecipeModal.classList.add('hidden'));
    }
  }

  // Submit Simpan Resep
  if (btnSubmitSaveRecipe) {
    btnSubmitSaveRecipe.addEventListener('click', async () => {
      if (!currentActiveRecipe) {
        UI.showToast('Tidak ada resep yang aktif.', 'error');
        return;
      }

      let targetProjectId = null;
      let projectTitle = '';

      // Cek apakah memilih proyek yang ada atau membuat proyek baru
      const isNewProjectMode = !panelNewProject.classList.contains('hidden');

      if (isNewProjectMode) {
        const title = inputNewProjectTitle ? inputNewProjectTitle.value.trim() : '';
        if (!title) {
          UI.showToast('Harap masukkan judul proyek mural baru.', 'error');
          if (inputNewProjectTitle) inputNewProjectTitle.focus();
          return;
        }

        const notes = inputNewProjectNotes ? inputNewProjectNotes.value.trim() : '';
        const shouldAttachImage = checkAttachCurrentImage && checkAttachCurrentImage.checked;
        const imageBlob = shouldAttachImage ? await getCurrentCanvasBlob() : null;

        btnSubmitSaveRecipe.disabled = true;
        btnSubmitSaveRecipe.textContent = 'Menyimpan...';

        const projRes = await ApiClient.createProject({
          title,
          targetVolumeLiters: currentActiveRecipe.total_volume_liters || 0,
          notes,
          imageBlob
        });

        if (!projRes.success) {
          btnSubmitSaveRecipe.disabled = false;
          btnSubmitSaveRecipe.textContent = 'Simpan Resep';
          UI.showToast(`Gagal membuat proyek: ${projRes.error || ''}`, 'error');
          return;
        }

        targetProjectId = projRes.data.id;
        projectTitle = projRes.data.title;
      } else {
        targetProjectId = selectTargetProject ? selectTargetProject.value : null;
        if (!targetProjectId) {
          UI.showToast('Harap pilih salah satu proyek tujuan, atau buat proyek baru.', 'error');
          return;
        }
        const selectedOpt = selectTargetProject.options[selectTargetProject.selectedIndex];
        projectTitle = selectedOpt ? selectedOpt.textContent.trim() : 'Proyek';

        btnSubmitSaveRecipe.disabled = true;
        btnSubmitSaveRecipe.textContent = 'Menyimpan...';
      }

      // Simpan resep ke project
      const recipeRes = await ApiClient.saveRecipeToProject(targetProjectId, currentActiveRecipe);
      btnSubmitSaveRecipe.disabled = false;
      btnSubmitSaveRecipe.textContent = 'Simpan Resep';

      if (recipeRes.success) {
        saveRecipeModal.classList.add('hidden');
        if (inputNewProjectTitle) inputNewProjectTitle.value = '';
        if (inputNewProjectNotes) inputNewProjectNotes.value = '';

        updateSavedProjectsBadge();
        const savedColorName = currentActiveRecipe.color_name_id || currentActiveRecipe.hex;
        UI.showToast(`Resep "${savedColorName}" berhasil disimpan ke proyek "${projectTitle}"!`, 'success');

        // Buka langsung modal koleksi proyek dengan accordion proyek tujuan otomatis terbuka
        if (projectsModal) {
          projectsModal.classList.remove('hidden');
          if (projectsSearchInput) projectsSearchInput.value = '';
          await fetchAndRenderProjectsModal('', targetProjectId);
        }
      } else {
        UI.showToast(`Gagal menyimpan resep: ${recipeRes.error || ''}`, 'error');
      }
    });
  }

  // ==========================================
  // 7. STANDALONE CREATE NEW PROJECT MODAL
  // ==========================================
  if (btnCreateProjectModalTrigger && newProjectModal) {
    const modalIncludeContainer = document.getElementById('modal-include-active-recipe-container');
    const modalIncludeRecipeName = document.getElementById('modal-include-recipe-name');
    const checkModalIncludeRecipe = document.getElementById('check-modal-include-recipe');

    btnCreateProjectModalTrigger.addEventListener('click', () => {
      newProjectModal.classList.remove('hidden');
      if (modalInputProjectTitle) modalInputProjectTitle.value = '';
      if (modalInputProjectVolume) modalInputProjectVolume.value = '';
      if (modalInputProjectNotes) modalInputProjectNotes.value = '';

      // Tampilkan opsi ikut sertakan resep aktif jika resep tersedia di workspace
      if (currentActiveRecipe && modalIncludeContainer && modalIncludeRecipeName) {
        modalIncludeRecipeName.textContent = currentActiveRecipe.color_name_id || currentActiveRecipe.hex;
        modalIncludeContainer.classList.remove('hidden');
        if (checkModalIncludeRecipe) checkModalIncludeRecipe.checked = true;
      } else if (modalIncludeContainer) {
        modalIncludeContainer.classList.add('hidden');
      }

      if (modalInputProjectTitle) modalInputProjectTitle.focus();
    });

    btnCloseNewProjectModal.addEventListener('click', () => newProjectModal.classList.add('hidden'));
    if (btnCancelCreateProject) {
      btnCancelCreateProject.addEventListener('click', () => newProjectModal.classList.add('hidden'));
    }

    if (btnSubmitCreateProject) {
      btnSubmitCreateProject.addEventListener('click', async () => {
        const title = modalInputProjectTitle ? modalInputProjectTitle.value.trim() : '';
        if (!title) {
          UI.showToast('Harap masukkan nama proyek mural.', 'error');
          if (modalInputProjectTitle) modalInputProjectTitle.focus();
          return;
        }

        const vol = parseFloat(modalInputProjectVolume ? modalInputProjectVolume.value : 0) || 0;
        const notes = modalInputProjectNotes ? modalInputProjectNotes.value.trim() : '';
        const imageBlob = await getCurrentCanvasBlob();

        btnSubmitCreateProject.disabled = true;
        btnSubmitCreateProject.textContent = 'Membuat...';

        const res = await ApiClient.createProject({
          title,
          targetVolumeLiters: vol,
          notes,
          imageBlob
        });

        btnSubmitCreateProject.disabled = false;
        btnSubmitCreateProject.textContent = 'Buat Proyek';

        if (res.success) {
          newProjectModal.classList.add('hidden');

          let attachedRecipe = false;
          if (checkModalIncludeRecipe && checkModalIncludeRecipe.checked && currentActiveRecipe) {
            const recipeRes = await ApiClient.saveRecipeToProject(res.data.id, currentActiveRecipe);
            if (recipeRes.success) {
              attachedRecipe = true;
            }
          }

          if (attachedRecipe) {
            UI.showToast(`Proyek "${title}" dan resep "${currentActiveRecipe.color_name_id || currentActiveRecipe.hex}" berhasil disimpan!`, 'success');
          } else {
            UI.showToast(`Proyek "${title}" berhasil dibuat!`, 'success');
          }

          updateSavedProjectsBadge();
          fetchAndRenderProjectsModal(projectsSearchInput ? projectsSearchInput.value : '', res.data.id);
        } else {
          UI.showToast(`Gagal membuat proyek: ${res.error || ''}`, 'error');
        }
      });
    }
  }

  // Close modals on ESC key
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!cameraModal.classList.contains('hidden')) {
        CanvasEngine.stopCamera();
        cameraModal.classList.add('hidden');
      }
      if (!projectsModal.classList.contains('hidden')) {
        projectsModal.classList.add('hidden');
      }
      if (saveRecipeModal && !saveRecipeModal.classList.contains('hidden')) {
        saveRecipeModal.classList.add('hidden');
      }
      if (newProjectModal && !newProjectModal.classList.contains('hidden')) {
        newProjectModal.classList.add('hidden');
      }
    }
  });

  // ==========================================
  // 8. AUTH GATE & SESSION CONTROLLER
  // ==========================================
  const authGate = document.getElementById('auth-gate');
  const loginForm = document.getElementById('login-form');
  const loginIdentity = document.getElementById('login-identity');
  const loginPassword = document.getElementById('login-password');
  const loginError = document.getElementById('login-error');
  const btnLoginSubmit = document.getElementById('btn-login-submit');
  const appHeader = document.getElementById('app-header');
  const appMain = document.getElementById('app-main');
  const appFooter = document.getElementById('app-footer');
  const navUserLabel = document.getElementById('nav-user-label');
  const btnLogout = document.getElementById('btn-logout');

  function setAuthenticatedUI(isAuthed) {
    if (isAuthed) {
      const user = ApiClient.getCurrentUser();
      if (navUserLabel && user) {
        navUserLabel.textContent = user.name || user.username || user.email || '';
      }
      if (authGate) authGate.classList.add('hidden');
      if (appHeader) appHeader.classList.remove('hidden');
      if (appMain) appMain.classList.remove('hidden');
      if (appFooter) appFooter.classList.remove('hidden');
      updateSavedProjectsBadge();
    } else {
      currentActiveRecipe = null;
      cachedProjectsWithRecipes = [];
      try { localStorage.removeItem('muralmix_last_recipe'); } catch (_) {}
      if (savedProjectsBadge) savedProjectsBadge.textContent = '0';
      if (navUserLabel) navUserLabel.textContent = '';
      if (projectsModal) projectsModal.classList.add('hidden');
      if (saveRecipeModal) saveRecipeModal.classList.add('hidden');
      if (newProjectModal) newProjectModal.classList.add('hidden');
      if (cameraModal && !cameraModal.classList.contains('hidden')) {
        CanvasEngine.stopCamera();
        cameraModal.classList.add('hidden');
      }
      if (appHeader) appHeader.classList.add('hidden');
      if (appMain) appMain.classList.add('hidden');
      if (appFooter) appFooter.classList.add('hidden');
      if (authGate) authGate.classList.remove('hidden');
      if (loginIdentity) loginIdentity.focus();
    }
  }

  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (loginError) {
        loginError.classList.add('hidden');
        loginError.textContent = '';
      }
      if (btnLoginSubmit) {
        btnLoginSubmit.disabled = true;
        btnLoginSubmit.textContent = 'Memeriksa...';
      }

      const res = await ApiClient.login(
        loginIdentity ? loginIdentity.value : '',
        loginPassword ? loginPassword.value : ''
      );

      if (btnLoginSubmit) {
        btnLoginSubmit.disabled = false;
        btnLoginSubmit.textContent = 'Masuk';
      }

      if (res.success) {
        if (loginPassword) loginPassword.value = '';
        setAuthenticatedUI(true);
        UI.showToast('Berhasil masuk ke MuralMix AI.', 'success');
      } else if (loginError) {
        loginError.textContent = 'Email/username atau password tidak valid.';
        loginError.classList.remove('hidden');
      }
    });
  }

  if (btnLogout) {
    btnLogout.addEventListener('click', () => {
      ApiClient.logout();
      setAuthenticatedUI(false);
      UI.showToast('Anda telah keluar dari sesi.', 'info');
    });
  }

  // Cek sesi auth saat halaman dimuat
  (async () => {
    const valid = await ApiClient.refreshAuth();
    setAuthenticatedUI(valid);
    if (valid) {
      setTimeout(() => {
        UI.showToast('Selamat datang di MuralMix AI! Unggah gambar atau potret dinding untuk memulai.', 'info');
      }, 600);
    }
  })();
});
