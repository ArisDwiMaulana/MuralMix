/**
 * MuralMix AI — Main Application Controller
 * Fase 2: Layout orchestration, dropzone, camera modal, volume preview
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
  
  // State variables
  let cameraStream = null;
  let currentFacingMode = 'environment';
  let activeImage = null;

  // ==========================================
  // 1. DROPZONE & FILE INPUT HANDLERS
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
        activeImage = img;
        displayLoadedImage(img);
        UI.showToast(`Gambar berhasil dimuat: ${file.name}`, 'success');
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  function displayLoadedImage(img) {
    const canvas = document.getElementById('main-canvas');
    if (!canvas) return;

    // Set resolusi canvas sesuai dimensi gambar asli
    canvas.width = img.naturalWidth || img.width;
    canvas.height = img.naturalHeight || img.height;

    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);

    // Update dimensi label
    const dimLabel = document.getElementById('canvas-dimensions-label');
    if (dimLabel) {
      dimLabel.textContent = `${canvas.width} × ${canvas.height} px`;
    }

    // Tampilkan section canvas, palet, dan kalkulator
    sectionCanvasWorkspace.classList.remove('hidden');
    sectionPalette.classList.remove('hidden');
    sectionCalculator.classList.remove('hidden');

    // Scroll mulus ke workspace
    sectionCanvasWorkspace.scrollIntoView({ behavior: 'smooth' });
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
  // 2. CAMERA CAPTURE ENGINE
  // ==========================================
  if (btnOpenCamera && cameraModal) {
    btnOpenCamera.addEventListener('click', async () => {
      cameraModal.classList.remove('hidden');
      await startCameraStream(currentFacingMode);
    });

    btnCloseCamera.addEventListener('click', () => {
      stopCameraStream();
      cameraModal.classList.add('hidden');
    });

    if (btnSwitchCamera) {
      btnSwitchCamera.addEventListener('click', async () => {
        currentFacingMode = currentFacingMode === 'environment' ? 'user' : 'environment';
        await startCameraStream(currentFacingMode);
      });
    }

    if (btnCapturePhoto) {
      btnCapturePhoto.addEventListener('click', () => {
        if (!cameraVideo || !cameraVideo.videoWidth) return;

        const offCanvas = document.createElement('canvas');
        offCanvas.width = cameraVideo.videoWidth;
        offCanvas.height = cameraVideo.videoHeight;
        const offCtx = offCanvas.getContext('2d');
        offCtx.drawImage(cameraVideo, 0, 0);

        const img = new Image();
        img.onload = () => {
          activeImage = img;
          displayLoadedImage(img);
          stopCameraStream();
          cameraModal.classList.add('hidden');
          UI.showToast('Foto dinding berhasil diambil dari kamera!', 'success');
        };
        img.src = offCanvas.toDataURL('image/jpeg', 0.95);
      });
    }
  }

  async function startCameraStream(facingMode) {
    stopCameraStream();
    try {
      const constraints = {
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      };
      cameraStream = await navigator.mediaDevices.getUserMedia(constraints);
      cameraVideo.srcObject = cameraStream;
    } catch (err) {
      console.warn('Gagal membuka kamera dengan facingMode ideal, mencoba fallback default:', err);
      try {
        cameraStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        cameraVideo.srcObject = cameraStream;
      } catch (fallbackErr) {
        UI.showToast('Gagal mengakses kamera. Pastikan izin akses kamera telah diberikan.', 'error');
        cameraModal.classList.add('hidden');
      }
    }
  }

  function stopCameraStream() {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      cameraStream = null;
    }
    if (cameraVideo) {
      cameraVideo.srcObject = null;
    }
  }

  // ==========================================
  // 3. VOLUME CALCULATOR LIVE UPDATE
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
  // 4. PROJECTS MODAL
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
        stopCameraStream();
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
