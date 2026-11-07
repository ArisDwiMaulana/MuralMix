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

  // Camera Modal Elements
  const btnOpenCamera = document.getElementById('btn-open-camera');
  const cameraModal = document.getElementById('camera-modal');
  const btnCloseCamera = document.getElementById('btn-close-camera');
  const cameraVideo = document.getElementById('camera-video');
  const btnCapturePhoto = document.getElementById('btn-capture-photo');
  const btnSwitchCamera = document.getElementById('btn-switch-camera');

  // Projects Modal Elements
  const btnOpenProjects = document.getElementById('btn-open-projects');
  const projectsModal = document.getElementById('projects-modal');
  const btnCloseProjects = document.getElementById('btn-close-projects');

  // Calculator Elements
  const wallAreaInput = document.getElementById('wall-area-input');
  const coverageRateSelect = document.getElementById('coverage-rate-select');
  const estimatedLitersBadge = document.getElementById('estimated-liters-badge');
  const estimatedMlLabel = document.getElementById('estimated-ml-label');
  const btnMixSingle = document.getElementById('btn-mix-single');
  const btnSingleSwatch = document.getElementById('btn-single-swatch');
  const btnSingleHexLabel = document.getElementById('btn-single-hex-label');
  const btnSingleVolumeLabel = document.getElementById('btn-single-volume-label');
  const btnMixBatch = document.getElementById('btn-mix-batch');
  const btnBatchCountLabel = document.getElementById('btn-batch-count-label');
  const btnBatchVolumeLabel = document.getElementById('btn-batch-volume-label');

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

    if (btnBatchCountLabel) {
      btnBatchCountLabel.textContent = `${palette.length} Warna Dominan`;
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
    dropzoneArea.addEventListener('click', () => fileInput.click());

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
  // 3. CAMERA CAPTURE ENGINE
  // ==========================================
  if (btnOpenCamera && cameraModal) {
    btnOpenCamera.addEventListener('click', async () => {
      cameraModal.classList.remove('hidden');
      const res = await CanvasEngine.startCamera(cameraVideo, 'environment');
      if (!res.success) {
        UI.showToast('Gagal mengakses kamera. Periksa izin kamera pada browser Anda.', 'error');
        cameraModal.classList.add('hidden');
      }
    });

    btnCloseCamera.addEventListener('click', () => {
      CanvasEngine.stopCamera();
      cameraModal.classList.add('hidden');
    });

    if (btnSwitchCamera) {
      btnSwitchCamera.addEventListener('click', async () => {
        const res = await CanvasEngine.switchCamera(cameraVideo);
        if (!res.success) {
          UI.showToast('Gagal mengganti kamera.', 'error');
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
          UI.showToast('Gagal menangkap frame kamera.', 'error');
        }
      });
    }
  }

  // ==========================================
  // 4. VOLUME CALCULATOR & MIX BUTTONS
  // ==========================================
  function updateEstimatedVolume() {
    const area = parseFloat(wallAreaInput.value) || 0;
    const rate = parseFloat(coverageRateSelect.value) || 10;
    if (area > 0 && rate > 0) {
      const liters = (area / rate).toFixed(2);
      const ml = Math.round((area / rate) * 1000).toLocaleString('id-ID');
      if (estimatedLitersBadge) estimatedLitersBadge.textContent = `${liters} Liter`;
      if (estimatedMlLabel) estimatedMlLabel.textContent = `± ${ml} mL cat siap pakai untuk seluruh area dinding`;
      if (btnSingleVolumeLabel) btnSingleVolumeLabel.textContent = `${liters} L`;
      if (btnBatchVolumeLabel) btnBatchVolumeLabel.textContent = `${liters} L`;
    } else {
      if (estimatedLitersBadge) estimatedLitersBadge.textContent = '0.00 Liter';
      if (estimatedMlLabel) estimatedMlLabel.textContent = '± 0 mL cat siap pakai';
      if (btnSingleVolumeLabel) btnSingleVolumeLabel.textContent = '0.00 L';
      if (btnBatchVolumeLabel) btnBatchVolumeLabel.textContent = '0.00 L';
    }
  }

  if (wallAreaInput && coverageRateSelect) {
    wallAreaInput.addEventListener('input', updateEstimatedVolume);
    coverageRateSelect.addEventListener('change', updateEstimatedVolume);
    updateEstimatedVolume(); // Inisialisasi awal
  }

  // Opsi 1: Tombol Racik 1 Warna Terpilih
  if (btnMixSingle) {
    btnMixSingle.addEventListener('click', () => {
      const color = CanvasEngine.getSelectedColor();
      const hex = color ? color.hex : (btnSingleHexLabel ? btnSingleHexLabel.textContent : '#6366F1');
      const area = parseFloat(wallAreaInput.value) || 0;
      const rate = parseFloat(coverageRateSelect.value) || 10;
      const liters = (area / rate).toFixed(2);
      UI.showToast(`Mode Tunggal Siap: Warna ${hex} untuk area ${area} m² (${liters} L). (Integrasi AI aktif di Fase 5)`, 'info');
    });
  }

  // Opsi 2: Tombol Racik Semua Warna Palet (Batch)
  if (btnMixBatch) {
    btnMixBatch.addEventListener('click', () => {
      const palette = ColorExtractor.getPalette();
      const count = palette.length || (parseInt(kClustersSelect ? kClustersSelect.value : 6, 10) || 6);
      const area = parseFloat(wallAreaInput.value) || 0;
      const rate = parseFloat(coverageRateSelect.value) || 10;
      const liters = (area / rate).toFixed(2);
      UI.showToast(`Mode Batch Siap: ${count} warna palet sekaligus untuk area ${area} m² (${liters} L). (Integrasi AI aktif di Fase 5)`, 'info');
    });
  }

  // ==========================================
  // 5. PROJECTS MODAL
  // ==========================================
  if (btnOpenProjects && projectsModal) {
    btnOpenProjects.addEventListener('click', () => {
      projectsModal.classList.remove('hidden');
    });

    btnCloseProjects.addEventListener('click', () => {
      projectsModal.classList.add('hidden');
    });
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
    }
  });

  // Welcome Toast on load
  setTimeout(() => {
    UI.showToast('Selamat datang di MuralMix AI! Unggah gambar atau potret dinding untuk memulai.', 'info');
  }, 600);
});
