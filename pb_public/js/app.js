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
  const btnMixAI = document.getElementById('btn-mix-ai');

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
      UI.showToast(`Warna terkunci: ${color.hex}`, 'info');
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
  // 4. VOLUME CALCULATOR LIVE UPDATE
  // ==========================================
  function updateEstimatedVolume() {
    const area = parseFloat(wallAreaInput.value) || 0;
    const rate = parseFloat(coverageRateSelect.value) || 10;
    if (area > 0 && rate > 0) {
      const liters = (area / rate).toFixed(2);
      estimatedLitersBadge.textContent = `${liters} Liter`;
    } else {
      estimatedLitersBadge.textContent = '0.00 Liter';
    }
  }

  if (wallAreaInput && coverageRateSelect) {
    wallAreaInput.addEventListener('input', updateEstimatedVolume);
    coverageRateSelect.addEventListener('change', updateEstimatedVolume);
    updateEstimatedVolume(); // Inisialisasi awal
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
