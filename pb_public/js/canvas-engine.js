/**
 * MuralMix AI — Canvas Engine & Loupe Magnifier
 * Fase 3: Dual-canvas architecture, offscreen buffer, 10x circular loupe magnifier,
 * high-contrast crosshair, touch & mouse eyedropper, camera stream management.
 */

const CanvasEngine = (() => {
  // --- Private Engine State ---
  let mainCanvas = null;
  let mainCtx = null;
  let loupeCanvas = null;
  let loupeCtx = null;
  let canvasWrapper = null;

  // Offscreen canvas for pristine image snapshot & O(1) sampling
  let offscreenCanvas = null;
  let offscreenCtx = null;
  let cachedImageData = null;
  let currentImage = null;

  // Eyedropper state
  let isEyedropperActive = true;
  let rafPending = false;
  let lastClientPos = { x: 0, y: 0 };
  let selectedColor = { hex: '#E85D3A', r: 232, g: 93, b: 58 };

  // Camera stream state
  let cameraStream = null;
  let activeFacingMode = 'environment';

  // Callbacks
  let onHoverCallback = null;
  let onSelectCallback = null;

  // Loupe Configuration
  const LOUPE_CONFIG = {
    diameter: 150,
    radius: 75,
    zoomLevel: 10,    // Each pixel becomes 10x10 px in loupe
    gridRadius: 7     // 15x15 pixels window (-7 to +7)
  };

  /**
   * Helper: Convert RGB components (0-255) to #RRGGBB
   */
  function rgbToHex(r, g, b) {
    return '#' + [r, g, b].map(x => {
      const hex = Math.max(0, Math.min(255, Math.round(x))).toString(16);
      return hex.length === 1 ? '0' + hex : hex;
    }).join('').toUpperCase();
  }

  /**
   * Helper: Check if pixel coordinates lie outside the canvas bounds
   */
  function isOutOfBounds(x, y) {
    if (!mainCanvas) return true;
    return x < 0 || x >= mainCanvas.width || y < 0 || y >= mainCanvas.height;
  }

  /**
   * Helper: Map viewport Client coordinates to Main Canvas internal resolution
   */
  function clientToCanvasCoords(clientX, clientY, isTouch = false) {
    if (!mainCanvas) return { x: 0, y: 0, inside: false };
    const rect = mainCanvas.getBoundingClientRect();
    const scaleX = mainCanvas.width / rect.width;
    const scaleY = mainCanvas.height / rect.height;

    // Tolerance allows user's finger/cursor to reach and drag right to the exact edge
    const tolerance = isTouch ? 45 : 15;
    const isNearCanvas = (
      clientX >= rect.left - tolerance &&
      clientX <= rect.right + tolerance &&
      clientY >= rect.top - tolerance &&
      clientY <= rect.bottom + tolerance
    );

    // Raw mapped pixel coordinate
    const rawX = Math.floor((clientX - rect.left) * scaleX);
    const rawY = Math.floor((clientY - rect.top) * scaleY);

    // Clamped strictly to the valid pixel range [0, width - 1] and [0, height - 1]
    const canvasX = Math.max(0, Math.min(mainCanvas.width - 1, rawX));
    const canvasY = Math.max(0, Math.min(mainCanvas.height - 1, rawY));

    return { x: canvasX, y: canvasY, inside: isNearCanvas };
  }

  /**
   * Fast O(1) Pixel Sampling from cached ImageData
   */
  function samplePixel(x, y) {
    if (!cachedImageData || !mainCanvas) return { r: 0, g: 0, b: 0, a: 0, hex: '#000000' };

    const width = mainCanvas.width;
    const height = mainCanvas.height;

    const clampedX = Math.max(0, Math.min(width - 1, x));
    const clampedY = Math.max(0, Math.min(height - 1, y));
    const idx = (clampedY * width + clampedX) * 4;

    const r = cachedImageData.data[idx];
    const g = cachedImageData.data[idx + 1];
    const b = cachedImageData.data[idx + 2];
    const a = cachedImageData.data[idx + 3];

    return {
      r,
      g,
      b,
      a,
      hex: rgbToHex(r, g, b),
      rgbString: `rgb(${r}, ${g}, ${b})`
    };
  }

  /**
   * Render the 10x Circular Loupe Magnifier
   */
  function renderLoupe(clientX, clientY, isTouch = false) {
    if (!loupeCanvas || !loupeCtx || !mainCanvas || !cachedImageData || !isEyedropperActive) return;

    const { x: canvasX, y: canvasY, inside } = clientToCanvasCoords(clientX, clientY, isTouch);

    if (!inside) {
      loupeCanvas.classList.add('hidden');
      return;
    }

    loupeCanvas.classList.remove('hidden');

    // Float with position fixed: on touch, offset slightly above finger to prevent finger occlusion
    const touchOffsetY = isTouch ? 85 : 0;
    let loupeLeft = Math.round(clientX - LOUPE_CONFIG.radius);
    let loupeTop = Math.round(clientY - LOUPE_CONFIG.radius - touchOffsetY);

    // Clamping: ensure loupe stays fully visible inside viewport boundaries
    const maxLeft = Math.max(8, (window.innerWidth || 360) - LOUPE_CONFIG.diameter - 10);
    const maxTop = Math.max(8, (window.innerHeight || 640) - LOUPE_CONFIG.diameter - 10);
    loupeLeft = Math.max(10, Math.min(loupeLeft, maxLeft));
    loupeTop = Math.max(10, Math.min(loupeTop, maxTop));

    loupeCanvas.style.position = 'fixed';
    loupeCanvas.style.left = `${loupeLeft}px`;
    loupeCanvas.style.top = `${loupeTop}px`;
    loupeCanvas.style.zIndex = '9999';

    // Clear loupe canvas
    loupeCtx.clearRect(0, 0, LOUPE_CONFIG.diameter, LOUPE_CONFIG.diameter);

    // 1. Circular Clip
    loupeCtx.save();
    loupeCtx.beginPath();
    loupeCtx.arc(LOUPE_CONFIG.radius, LOUPE_CONFIG.radius, LOUPE_CONFIG.radius - 2, 0, Math.PI * 2);
    loupeCtx.clip();

    // 2. Base dark background
    loupeCtx.fillStyle = '#0f172a';
    loupeCtx.fillRect(0, 0, LOUPE_CONFIG.diameter, LOUPE_CONFIG.diameter);

    // 3. Render 15x15 enlarged pixel blocks from offscreen snapshot
    const zoom = LOUPE_CONFIG.zoomLevel;
    const gRadius = LOUPE_CONFIG.gridRadius; // 7

    for (let dy = -gRadius; dy <= gRadius; dy++) {
      for (let dx = -gRadius; dx <= gRadius; dx++) {
        const srcX = canvasX + dx;
        const srcY = canvasY + dy;

        const col = dx + gRadius; // 0 to 14
        const row = dy + gRadius; // 0 to 14
        const blockX = col * zoom;
        const blockY = row * zoom;

        if (isOutOfBounds(srcX, srcY)) {
          // Out of canvas bounds (the outer border beyond pixel 0 or width-1)
          loupeCtx.fillStyle = '#090d16';
          loupeCtx.fillRect(blockX, blockY, zoom, zoom);
          loupeCtx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
          loupeCtx.lineWidth = 0.5;
          loupeCtx.strokeRect(blockX, blockY, zoom, zoom);
        } else {
          const pixel = samplePixel(srcX, srcY);
          loupeCtx.fillStyle = `rgba(${pixel.r}, ${pixel.g}, ${pixel.b}, ${pixel.a / 255})`;
          loupeCtx.fillRect(blockX, blockY, zoom, zoom);
          loupeCtx.strokeStyle = 'rgba(0, 0, 0, 0.2)';
          loupeCtx.lineWidth = 0.5;
          loupeCtx.strokeRect(blockX, blockY, zoom, zoom);
        }
      }
    }

    // 4. Draw Center Pixel High-Contrast Crosshair (Dual ring: black & white, no red)
    const centerCol = gRadius; // 7
    const centerRow = gRadius; // 7
    const centerBlockX = centerCol * zoom; // 70
    const centerBlockY = centerRow * zoom; // 70

    // Outer dark square
    loupeCtx.strokeStyle = '#000000';
    loupeCtx.lineWidth = 2.5;
    loupeCtx.strokeRect(centerBlockX - 1, centerBlockY - 1, zoom + 2, zoom + 2);

    // Inner bright white square
    loupeCtx.strokeStyle = '#ffffff';
    loupeCtx.lineWidth = 1.5;
    loupeCtx.strokeRect(centerBlockX, centerBlockY, zoom, zoom);

    // Precise crosshair indicator lines (+)
    loupeCtx.beginPath();
    // Top line
    loupeCtx.moveTo(LOUPE_CONFIG.radius, centerBlockY - 8);
    loupeCtx.lineTo(LOUPE_CONFIG.radius, centerBlockY - 2);
    // Bottom line
    loupeCtx.moveTo(LOUPE_CONFIG.radius, centerBlockY + zoom + 2);
    loupeCtx.lineTo(LOUPE_CONFIG.radius, centerBlockY + zoom + 8);
    // Left line
    loupeCtx.moveTo(centerBlockX - 8, LOUPE_CONFIG.radius);
    loupeCtx.lineTo(centerBlockX - 2, LOUPE_CONFIG.radius);
    // Right line
    loupeCtx.moveTo(centerBlockX + zoom + 2, LOUPE_CONFIG.radius);
    loupeCtx.lineTo(centerBlockX + zoom + 8, LOUPE_CONFIG.radius);

    loupeCtx.strokeStyle = '#ffffff';
    loupeCtx.lineWidth = 2;
    loupeCtx.stroke();

    loupeCtx.restore();

    // 5. Outer Bezel / Ring with subtle white border
    loupeCtx.beginPath();
    loupeCtx.arc(LOUPE_CONFIG.radius, LOUPE_CONFIG.radius, LOUPE_CONFIG.radius - 2, 0, Math.PI * 2);
    loupeCtx.lineWidth = 3;
    loupeCtx.strokeStyle = '#ffffff';
    loupeCtx.stroke();

    // 6. Notify hover listener
    const hoveredColor = samplePixel(canvasX, canvasY);
    if (typeof onHoverCallback === 'function') {
      onHoverCallback(hoveredColor);
    }
  }

  /**
   * Handle Mouse & Touch Pointer Movements with requestAnimationFrame
   */
  function handlePointerMove(e, isTouch = false) {
    if (!isEyedropperActive || !cachedImageData) return;

    const clientX = isTouch ? e.touches[0].clientX : e.clientX;
    const clientY = isTouch ? e.touches[0].clientY : e.clientY;

    lastClientPos = { x: clientX, y: clientY };

    if (!rafPending) {
      rafPending = true;
      requestAnimationFrame(() => {
        renderLoupe(lastClientPos.x, lastClientPos.y, isTouch);
        rafPending = false;
      });
    }
  }

  /**
   * Handle Color Selection (Click or Touch Release)
   */
  function handlePointerSelect(e, isTouch = false) {
    if (!isEyedropperActive || !cachedImageData) return;

    const clientX = isTouch
      ? (e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].clientX : lastClientPos.x)
      : e.clientX;
    const clientY = isTouch
      ? (e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].clientY : lastClientPos.y)
      : e.clientY;

    const { x: canvasX, y: canvasY, inside } = clientToCanvasCoords(clientX, clientY, isTouch);
    if (!inside) return;

    selectedColor = samplePixel(canvasX, canvasY);

    if (typeof onSelectCallback === 'function') {
      onSelectCallback(selectedColor);
    }
  }

  // ==========================================
  // Public Engine API
  // ==========================================
  return {
    /**
     * Inisialisasi Canvas Engine
     */
    init(config = {}) {
      mainCanvas = document.querySelector(config.mainCanvas || '#main-canvas');
      loupeCanvas = document.querySelector(config.loupeCanvas || '#loupe-canvas');
      canvasWrapper = document.querySelector(config.canvasWrapper || '#canvas-wrapper');

      if (!mainCanvas || !loupeCanvas || !canvasWrapper) {
        console.error('CanvasEngine: Canvas or wrapper element not found');
        return;
      }

      mainCtx = mainCanvas.getContext('2d');
      loupeCtx = loupeCanvas.getContext('2d');

      // Setup offscreen canvas
      offscreenCanvas = document.createElement('canvas');
      offscreenCtx = offscreenCanvas.getContext('2d', { willReadFrequently: true });

      // Prevent mobile page scroll while interacting with canvas
      mainCanvas.style.touchAction = 'none';

      // Event Listeners for Mouse
      mainCanvas.addEventListener('mousemove', (e) => handlePointerMove(e, false));
      mainCanvas.addEventListener('click', (e) => handlePointerSelect(e, false));
      mainCanvas.addEventListener('mouseleave', () => {
        if (loupeCanvas) loupeCanvas.classList.add('hidden');
      });

      // Event Listeners for Touch (Mobile / Tablet)
      mainCanvas.addEventListener('touchstart', (e) => {
        if (!isEyedropperActive) return;
        if (e.cancelable) e.preventDefault();
        handlePointerMove(e, true);
      }, { passive: false });

      mainCanvas.addEventListener('touchmove', (e) => {
        if (!isEyedropperActive) return;
        if (e.cancelable) e.preventDefault();
        handlePointerMove(e, true);
      }, { passive: false });

      mainCanvas.addEventListener('touchend', (e) => {
        if (!isEyedropperActive) return;
        if (e.cancelable) e.preventDefault();
        handlePointerSelect(e, true);
        if (loupeCanvas) loupeCanvas.classList.add('hidden');
      }, { passive: false });

      mainCanvas.addEventListener('touchcancel', () => {
        if (loupeCanvas) loupeCanvas.classList.add('hidden');
      });

      // Register callbacks
      if (typeof config.onHover === 'function') onHoverCallback = config.onHover;
      if (typeof config.onSelect === 'function') onSelectCallback = config.onSelect;

      console.log('CanvasEngine: Initialized successfully with 10x Loupe Magnifier');
    },

    /**
     * Load image element onto canvas & cache ImageData
     */
    loadImage(img) {
      if (!img || !mainCanvas || !mainCtx) return;
      currentImage = img;

      const width = img.naturalWidth || img.width;
      const height = img.naturalHeight || img.height;

      // 1. Set Main Canvas
      mainCanvas.width = width;
      mainCanvas.height = height;
      mainCtx.clearRect(0, 0, width, height);
      mainCtx.drawImage(img, 0, 0, width, height);

      // 2. Set Offscreen Canvas
      offscreenCanvas.width = width;
      offscreenCanvas.height = height;
      offscreenCtx.clearRect(0, 0, width, height);
      offscreenCtx.drawImage(img, 0, 0, width, height);

      // 3. Cache ImageData for instant O(1) sampling
      cachedImageData = offscreenCtx.getImageData(0, 0, width, height);

      // Update cursor & touch action
      mainCanvas.style.cursor = isEyedropperActive ? 'crosshair' : 'default';
      mainCanvas.style.touchAction = isEyedropperActive ? 'none' : 'auto';

      // Sample center pixel as initial selection
      const centerX = Math.floor(width / 2);
      const centerY = Math.floor(height / 2);
      selectedColor = samplePixel(centerX, centerY);

      if (typeof onSelectCallback === 'function') {
        onSelectCallback(selectedColor);
      }

      return { width, height };
    },

    /**
     * Toggle status aktif eyedropper
     */
    toggleEyedropper() {
      isEyedropperActive = !isEyedropperActive;
      if (mainCanvas) {
        mainCanvas.style.cursor = isEyedropperActive ? 'crosshair' : 'default';
        mainCanvas.style.touchAction = isEyedropperActive ? 'none' : 'auto';
      }
      if (!isEyedropperActive && loupeCanvas) {
        loupeCanvas.classList.add('hidden');
      }
      return isEyedropperActive;
    },

    setEyedropperActive(active) {
      isEyedropperActive = !!active;
      if (mainCanvas) {
        mainCanvas.style.cursor = isEyedropperActive ? 'crosshair' : 'default';
        mainCanvas.style.touchAction = isEyedropperActive ? 'none' : 'auto';
      }
      if (!isEyedropperActive && loupeCanvas) {
        loupeCanvas.classList.add('hidden');
      }
      return isEyedropperActive;
    },

    isEyedropperActive() {
      return isEyedropperActive;
    },

    /**
     * Ambil warna spesifik pada koordinat canvas (X, Y)
     */
    getColorAt(x, y) {
      return samplePixel(x, y);
    },

    /**
     * Dapatkan warna yang saat ini sedang terkunci/terpilih
     */
    getSelectedColor() {
      return selectedColor;
    },

    /**
     * Set warna terpilih secara manual (misal dari input HEX manual)
     */
    setSelectedColor(hex) {
      if (!/^#[0-9A-Fa-f]{6}$/.test(hex)) return false;
      const bigint = parseInt(hex.slice(1), 16);
      const r = (bigint >> 16) & 255;
      const g = (bigint >> 8) & 255;
      const b = bigint & 255;
      selectedColor = { r, g, b, a: 255, hex: hex.toUpperCase(), rgbString: `rgb(${r}, ${g}, ${b})` };
      if (typeof onSelectCallback === 'function') {
        onSelectCallback(selectedColor);
      }
      return true;
    },

    /**
     * Accessor elemen canvas untuk modul K-Means atau Ekspor
     */
    getMainCanvas() {
      return mainCanvas;
    },

    getOffscreenCanvas() {
      return offscreenCanvas;
    },

    getImageData() {
      return cachedImageData;
    },

    getCurrentImage() {
      return currentImage;
    },

    // ==========================================
    // Camera Stream Controller (Fase 7)
    // ==========================================

    /**
     * Cek apakah API MediaDevices didukung pada browser dan lingkungan saat ini
     */
    isCameraSupported() {
      return !!(typeof navigator !== 'undefined' && navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function');
    },

    /**
     * Dapatkan facing mode aktif ('environment' atau 'user')
     */
    getActiveFacingMode() {
      return activeFacingMode;
    },

    /**
     * Memulai stream kamera dengan multi-level fallback dan diagnosa error yang jelas
     */
    async startCamera(videoElement, facingMode = 'environment') {
      this.stopCamera();
      activeFacingMode = facingMode;

      if (!this.isCameraSupported()) {
        const isSecure = typeof window !== 'undefined' && window.isSecureContext !== false;
        let msg = 'Fitur live webcam tidak didukung pada browser ini.';
        if (!isSecure) {
          msg = 'Akses live webcam diblokir oleh peramban karena dibuka melalui koneksi HTTP (bukan HTTPS atau localhost). Silakan gunakan opsi tombol "Kamera Bawaan HP" untuk tetap memotret dinding secara aman.';
        }
        return {
          success: false,
          code: 'UNSUPPORTED_OR_INSECURE',
          message: msg
        };
      }

      // Daftar kandidat constraints dari spesifik hingga generik
      const constraintCandidates = [
        {
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1280 },
            height: { ideal: 720 }
          },
          audio: false
        },
        {
          video: {
            facingMode: { ideal: facingMode }
          },
          audio: false
        },
        {
          video: true,
          audio: false
        }
      ];

      let lastError = null;

      for (const constraints of constraintCandidates) {
        try {
          cameraStream = await navigator.mediaDevices.getUserMedia(constraints);
          if (videoElement) {
            videoElement.srcObject = cameraStream;
            await videoElement.play().catch(() => {});
          }
          return {
            success: true,
            stream: cameraStream,
            facingMode: activeFacingMode
          };
        } catch (err) {
          lastError = err;
          // Lanjutkan ke fallback berikutnya jika resolusi atau constraint ditolak
          if (err.name === 'OverconstrainedError' || err.name === 'ConstraintNotSatisfiedError') {
            continue;
          }
          // Jika permission ditolak atau hardware sibuk, hentikan percobaan
          break;
        }
      }

      // Pesan error terjemahan Bahasa Indonesia yang ramah seniman
      let userFriendlyMessage = 'Gagal mengakses kamera.';
      if (lastError) {
        if (lastError.name === 'NotAllowedError' || lastError.name === 'PermissionDeniedError') {
          userFriendlyMessage = 'Izin kamera ditolak. Silakan izinkan akses kamera pada ikon setelan di sebelah kiri address bar peramban Anda.';
        } else if (lastError.name === 'NotFoundError' || lastError.name === 'DevicesNotFoundError') {
          userFriendlyMessage = 'Hardware kamera/webcam tidak terdeteksi pada perangkat ini.';
        } else if (lastError.name === 'NotReadableError' || lastError.name === 'TrackStartError') {
          userFriendlyMessage = 'Kamera sedang aktif digunakan oleh aplikasi lain (Zoom, Google Meet, OBS, dll). Tutup aplikasi tersebut dan coba kembali.';
        } else if (lastError.name === 'OverconstrainedError') {
          userFriendlyMessage = 'Perangkat kamera tidak mendukung spesifikasi resolusi yang diminta.';
        } else if (lastError.message) {
          userFriendlyMessage = `Gagal mengakses kamera: ${lastError.message}`;
        }
      }

      return {
        success: false,
        code: lastError ? lastError.name : 'UNKNOWN_ERROR',
        message: userFriendlyMessage,
        rawError: lastError
      };
    },

    stopCamera() {
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => {
          track.stop();
        });
        cameraStream = null;
      }
    },

    async switchCamera(videoElement) {
      activeFacingMode = activeFacingMode === 'environment' ? 'user' : 'environment';
      return this.startCamera(videoElement, activeFacingMode);
    },

    /**
     * Cek apakah kamera mendukung fitur flashlight/torch
     */
    supportsTorch() {
      if (!cameraStream) return false;
      const track = cameraStream.getVideoTracks()[0];
      if (!track || !track.getCapabilities) return false;
      const capabilities = track.getCapabilities();
      return !!capabilities.torch;
    },

    /**
     * Nyalakan / matikan senter kamera jika didukung
     */
    async toggleTorch(enabled) {
      if (!this.supportsTorch()) return false;
      const track = cameraStream.getVideoTracks()[0];
      try {
        await track.applyConstraints({
          advanced: [{ torch: !!enabled }]
        });
        return true;
      } catch (_) {
        return false;
      }
    },

    /**
     * Jepret frame video kamera dan render ke Image element
     */
    captureCameraToImage(videoElement) {
      if (!videoElement) return null;
      const width = videoElement.videoWidth || 1280;
      const height = videoElement.videoHeight || 720;
      if (width === 0 || height === 0) return null;

      const snapCanvas = document.createElement('canvas');
      snapCanvas.width = width;
      snapCanvas.height = height;
      const snapCtx = snapCanvas.getContext('2d');
      snapCtx.drawImage(videoElement, 0, 0, width, height);

      const img = new Image();
      img.src = snapCanvas.toDataURL('image/jpeg', 0.95);
      return img;
    }
  };
})();

// Export globally
window.CanvasEngine = CanvasEngine;
