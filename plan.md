# 🎨 MuralMix AI — Implementation Plan

## Deskripsi Goal

Membangun **MuralMix AI** dari nol — platform web lightweight berarsitektur client-side dan micro-backend yang dirancang khusus untuk seniman mural, pelukis, dan pengrajin DIY yang mampu:
1. Mengekstrak warna digital (HEX/RGB) dari file desain maupun foto kamera dinding secara langsung.
2. Menghasilkan resep pencampuran cat fisik berbasis subtractive pigment mixing menggunakan AI (Google Gemini 2.5 Flash).
3. Menghitung kalkulasi volume fisik cat dalam satuan Liter atau milliliter berdasarkan luas area dinding mural ($\text{m}^2$).
4. Menyimpan proyek dan resep cat ke dalam database SQLite via PocketBase.
5. Mendukung fitur lanjutan seperti pemrosesan batch, ekspor resep (PDF/PNG), simulasi warna fisik vs digital, database padanan brand cat lokal, offline mode (localStorage), dan dukungan PWA (Progressive Web App).

---

## Arsitektur Sistem

```mermaid
flowchart TD
    subgraph Browser["🌐 Browser (Client-Side PWA)"]
        UI["HTML5 + Tailwind CSS UI"]
        Canvas["HTML5 Canvas Engine"]
        Eyedropper["Eyedropper + Loupe Magnifier (Offscreen Buffer)"]
        KMeans["K-Means Color Extractor (Dominant Palette)"]
        Camera["Camera Capture API (Environment / Rear Lens)"]
        Offline["Offline Cache (localStorage / Service Worker)"]
        Export["Export Engine (PNG / PDF Recipe Card)"]
        PBClient["PocketBase JS SDK"]
    end

    subgraph Docker["🐳 Docker Container (muralmix-pb)"]
        PB["PocketBase Server :8090"]
        Hooks["pb_hooks/mix-paint.pb.js (Single & Batch Proxy)"]
        SQLite["SQLite Database (pb_data)"]
        Auth["PocketBase Auth & Collections"]
    end

    subgraph External["☁️ External AI"]
        Gemini["Google Gemini 2.5 Flash API"]
    end

    UI --> Canvas
    Canvas --> Eyedropper
    Canvas --> KMeans
    Camera --> Canvas
    UI --> Export
    UI --> Offline
    UI --> PBClient
    PBClient -->|"POST /api/mix-paint & /api/mix-paint-batch"| Hooks
    PBClient -->|"CRUD /api/collections/*"| PB
    Hooks -->|"$http.send() + Server-Side GEMINI_API_KEY"| Gemini
    Gemini -->|"Structured JSON Response"| Hooks
    Hooks -->|"Paint Recipe JSON"| PBClient
    PB --> SQLite
    PB --> Auth
```

---

## Alur Kerja Pengguna

```mermaid
sequenceDiagram
    actor User as 🧑‍🎨 Seniman Mural
    participant UI as Browser UI / PWA
    participant Canvas as HTML5 Canvas Engine
    participant PB as PocketBase Server
    participant AI as Google Gemini 2.5 Flash

    User->>UI: Upload gambar (.png, .jpg, .webp) atau Ambil foto kamera
    UI->>Canvas: Render gambar ke canvas utama & offscreen snapshot
    
    alt Mode Manual (Interactive Eyedropper)
        User->>Canvas: Gerakkan kursor (Loupe Magnifier 10x aktif)
        Canvas->>UI: Update swatch warna & preview HEX real-time
        User->>Canvas: Klik pixel target
        Canvas->>UI: Tambahkan warna ke palet aktif
    else Mode Otomatis (Auto-Extract Palette)
        User->>Canvas: Klik "Ekstrak Palet Dominan"
        Canvas->>UI: Jalankan K-Means Clustering (ekstrak 5-10 warna dominan)
    end

    User->>UI: Input luas dinding (m²) & pilih coverage rate (default 10 m²/L)
    User->>UI: Pilih 1 warna (atau batch multi-warna) & klik "Racik Cat AI"
    UI->>PB: POST /api/mix-paint atau /api/mix-paint-batch {hex/array, wall_area_m2}
    PB->>AI: Panggil Gemini API dengan Structured JSON Schema
    AI->>PB: Return rasio pigmen, volume mL, langkah pencampuran, rekomendasi brand lokal
    PB->>UI: Kirim resep cat terstruktur
    UI->>User: Tampilkan kartu resep interaktif (pigment bar, volume, instruksi, simulasi fisik)

    opt Ekspor atau Simpan
        User->>UI: Klik "Ekspor Gambar/PDF" atau "Simpan ke Proyek"
        UI->>PB: Simpan ke koleksi `projects` & `color_recipes` (dan simpan offline di localStorage)
    end
```

---

## Struktur Direktori Proyek

```
MuralMix/
├── docker-compose.yml              # Konfigurasi container PocketBase dengan healthcheck
├── .env                            # Konfigurasi environment (GEMINI_API_KEY) — gitignored
├── .env.example                    # Template file konfigurasi environment
├── .gitignore                      # Mengabaikan pb_data, .env, dll
├── README.md                       # Panduan instalasi dan penggunaan
├── plan.md                         # Dokumen rencana implementasi ini
│
├── pb_hooks/                       # Server-side JavaScript Hooks (Goja runtime)
│   └── mix-paint.pb.js             # Custom route proxy: /api/mix-paint & /api/mix-paint-batch
│
├── pb_migrations/                  # Migrasi skema database SQLite
│   └── 1700000000_initial_schema.js # Definisi koleksi `projects` & `color_recipes`
│
├── pb_public/                      # Frontend statis yang disajikan langsung oleh PocketBase
│   ├── index.html                  # Single Page Application utama
│   ├── manifest.json               # Konfigurasi PWA (Progressive Web App)
│   ├── sw.js                       # Service Worker untuk offline caching
│   ├── css/
│   │   └── app.css                 # Styling kustom (animasi, loupe crosshair, pigment bar)
│   ├── js/
│   │   ├── app.js                  # Controller utama & state management
│   │   ├── canvas-engine.js        # Engine canvas, loupe magnifier, kamera & offscreen buffer
│   │   ├── color-extractor.js      # Algoritma K-Means clustering untuk ekstraksi palet
│   │   ├── paint-calculator.js     # Perhitungan volume cat, konversi mL, dan database brand lokal
│   │   ├── export-engine.js        # Ekspor kartu resep ke format PNG / ringkasan cetak
│   │   ├── api-client.js           # PocketBase SDK wrapper & offline cache handler
│   │   └── ui-components.js        # Dynamic UI components (kartu resep, perbandingan warna, modal)
│   └── assets/
│       ├── logo.svg                # Logo MuralMix AI
│       └── icons/                  # Icon aplikasi & favicon PWA
│
└── pb_data/                        # Database SQLite & storage file PocketBase (volume Docker)
```

---

## Rincian Komponen & Implementasi

### 1. Infrastruktur Docker & Backend PocketBase

#### `docker-compose.yml`
Menjalankan PocketBase versi terbaru (`ghcr.io/muchobien/pocketbase:latest`) dengan port binding `8090:8090`, mounting direktori `pb_data`, `pb_hooks`, `pb_public`, dan `pb_migrations`, serta dilengkapi healthcheck otomatis.

```yaml
services:
  pocketbase:
    image: ghcr.io/muchobien/pocketbase:latest
    container_name: muralmix-pb
    restart: unless-stopped
    ports:
      - "8090:8090"
    volumes:
      - ./pb_data:/pb_data
      - ./pb_hooks:/pb_hooks
      - ./pb_public:/pb_public
      - ./pb_migrations:/pb_migrations
    env_file:
      - .env
    healthcheck:
      test: ["CMD", "wget", "--no-verbose", "--tries=1", "--spider", "http://localhost:8090/api/health"]
      interval: 30s
      timeout: 5s
      retries: 3
```

#### `.env.example`
```env
GEMINI_API_KEY=your_google_gemini_api_key_here
```

---

### 2. Backend Proxy AI (`pb_hooks/mix-paint.pb.js`)

PocketBase JS Hooks menyediakan 2 endpoint aman:
1. `POST /api/mix-paint` — Meracik 1 warna spesifik.
2. `POST /api/mix-paint-batch` — Meracik sekaligus banyak warna dari palet dalam 1 panggilan API ke Gemini (menghemat kuota & latensi).

**Fitur Utama Hook:**
- Validasi ketat format HEX (`^#[0-9A-Fa-f]{6}$`) dan luas dinding `wall_area_m2` ($0.1 - 1000\text{ m}^2$).
- Menggunakan model `gemini-2.5-flash` dengan `temperature: 0.2` untuk kestabilan output.
- Mengirimkan `responseMimeType: "application/json"` dan `responseSchema` terstruktur guna menjamin output JSON valid 100% tanpa risiko parsing gagal.
- Memasukkan rekomendasi brand cat lokal Indonesia (Dulux, Nippon Paint, Avian, Jotun) yang paling mendekati tone warna target.

**Skema Output JSON Terstruktur:**
```json
{
  "color_name_id": "Nama Warna Indonesia",
  "color_name_en": "Color Name English",
  "hex": "#RRGGBB",
  "simulated_physical_hex": "#RRGGBB",
  "total_volume_liters": 2.5,
  "pigments": [
    { "name": "Putih (White)", "percentage": 50, "volume_ml": 1250 },
    { "name": "Biru (Blue)", "percentage": 30, "volume_ml": 750 },
    { "name": "Kuning (Yellow)", "percentage": 15, "volume_ml": 375 },
    { "name": "Hitam (Black)", "percentage": 5, "volume_ml": 125 }
  ],
  "instructions": [
    "Langkah 1: Siapkan wadah bersih dan tuangkan cat Putih sebagai base dasar.",
    "Langkah 2: Tambahkan cat Biru secara perlahan sambil diaduk rata.",
    "Langkah 3: Masukkan cat Kuning untuk menggeser hue ke arah target.",
    "Langkah 4: Tambahkan setetes demi setetes cat Hitam untuk mengatur saturasi/kegelapan."
  ],
  "local_brand_matches": [
    { "brand": "Nippon Paint", "code_or_series": "Sailor Blue / Spotless Series" },
    { "brand": "Dulux", "code_or_series": "Ocean Blue / Catylac" }
  ],
  "artist_tips": "Lakukan swatch test 10x10 cm pada dinding dan tunggu hingga kering sempurna sebelum aplikasi penuh."
}
```

---

### 3. Skema Database SQLite (`pb_migrations`)

#### Koleksi `projects`:
- `id` (auto)
- `title` (text, required)
- `image` (file, optional — menyimpan file referensi desain)
- `wall_area_m2` (number, required)
- `notes` (text, optional)
- `created` / `updated` (auto)

#### Koleksi `color_recipes`:
- `id` (auto)
- `project` (relation ke `projects`, cascade delete)
- `hex_code` (text, required)
- `color_name` (text, required)
- `pigment_ratios` (json, required — array rincian pigmen %)
- `total_volume_liters` (number, required)
- `mixing_instructions` (json, required — array instruksi langkah)
- `local_brand_matches` (json, optional — rekomendasi kode cat komersial)
- `created` / `updated` (auto)

---

### 4. Client-Side Engine (Vanilla JS & HTML5 Canvas)

#### A. Dual Image Input & Interactive Canvas (`canvas-engine.js`)
- **Dual Input**: Mendukung drag-and-drop file (.png, .jpg, .webp) dan kamera langsung via `navigator.mediaDevices.getUserMedia` dengan preferensi `{ facingMode: "environment" }` untuk kamera belakang smartphone.
- **Lighting Disclaimer**: Peringatan visual otomatis saat menggunakan kamera mengenai pengaruh pencahayaan ambient pada akurasi warna.
- **Offscreen Snapshot Buffer**: Menggandakan gambar ke offscreen canvas dengan atribut `{ willReadFrequently: true }` untuk mencegah recursive self-magnification dan memastikan O(1) pixel lookup.
- **Loupe Magnifier (Kaca Pembesar)**:
  - Radius 75px dengan pembesaran 10x per pixel.
  - Menampilkan kisi-kisi pixel (pixel grid) dengan crosshair merah tepat di titik tengah kursor.
  - Sampling instan nilai RGB/HEX saat kursor bergerak (dioptimasi menggunakan `requestAnimationFrame`).

#### B. Algoritma Palet Dominan K-Means (`color-extractor.js`)
- Mengambil sampel pixel dari gambar (downsampled otomatis ke batas maksimal 10.000 pixel untuk performa tinggi <50ms).
- Menyaring pixel transparan (alpha < 128) dan background putih kosong jika diperlukan.
- Mengelompokkan warna ke dalam $k$ cluster (default 6 warna, opsi 5–10 warna).
- Menghitung persentase dominasi tiap warna di seluruh area gambar.

#### C. Kalkulator Cat & Database Lokal (`paint-calculator.js`)
- Menghitung total volume: $\text{Volume (L)} = \frac{\text{Luas Dinding } (\text{m}^2)}{\text{Daya Sebar } (\text{m}^2/\text{L})}$.
- Default daya sebar: 10 $\text{m}^2/\text{L}$ (dapat disesuaikan 8–14 $\text{m}^2/\text{L}$).
- Menghitung takaran mililiter tiap pigmen: $\text{Vol Pigmen (mL)} = \text{Volume (L)} \times 1000 \times (\text{Persentase} / 100)$.
- Memiliki fallback kalkulasi estimasi offline jika koneksi internet terputus.

#### D. Color Comparison Preview (`ui-components.js`)
- Menyediakan visual perbandingan berdampingan (Side-by-Side):
  - **Kiri**: Digital Target HEX (cahaya layar RGB).
  - **Kanan**: Simulated Physical Mix HEX (estimasi hasil campuran fisik nyata cat).
- Indikator akurasi dan catatan karakteristik pigmen (misalnya: pigmen kuning mudah terdominasi oleh biru/hitam).

#### E. Export Engine (`export-engine.js`)
- Merender kartu resep cat ke dalam elemen Canvas tersembunyi beresolusi tinggi.
- Memungkinkan pengguna mengunduh resep sebagai file gambar PNG siap pakai atau format ringkasan cetak (Print/PDF) untuk dibawa langsung ke toko cat atau dinding mural kerja.

#### F. Offline Mode & PWA (`sw.js` & `manifest.json`)
- Menyimpan cache seluruh aset statis frontend (HTML, CSS, JS, SDK) via Service Worker sehingga aplikasi tetap terbuka meski tanpa internet di lokasi proyek.
- Mengarsipkan resep yang baru saja dibuat ke dalam `localStorage` sebagai backup lokal jika PocketBase belum tersambung.
- File `manifest.json` memungkinkan MuralMix diinstal langsung ke homescreen Android/iOS seperti aplikasi native.

---

## Rencana Fase Implementasi

| Fase | Fokus Pekerjaan | Detail Deliverables |
|---|---|---|
| **Fase 1** | **Backend & Container Setup** | Inisialisasi `docker-compose.yml`, `.env.example`, `.gitignore`, script migrasi skema database, dan pembuatan file `pb_hooks/mix-paint.pb.js` (single & batch AI endpoint). |
| **Fase 2** | **Frontend UI & Layout Dasar** | Struktur `index.html` dengan Tailwind CSS v4, layout responsif (mobile/desktop), section upload, dropzone, modal kamera, dan panel preview. |
| **Fase 3** | **Canvas Engine & Loupe Magnifier** | Implementasi `canvas-engine.js` (offscreen buffer, pixel picker, loupe magnifier lingkaran 10x zoom, crosshair, getUserMedia camera support). |
| **Fase 4** | **Color Extractor (K-Means)** | Implementasi `color-extractor.js` (downsampling gambar, clustering $k=5..10$, sorting dominasi warna, rendering swatches). |
| **Fase 5** | **AI Integration & Recipe Presentation** | Integrasi `api-client.js` dengan endpoint PocketBase, parsing respons Gemini, rendering kartu resep dengan pigment ratio bar, instruksi bertahap, dan perbandingan warna fisik vs digital. |
| **Fase 6** | **Storage Proyek & Ekspor** | Integrasi simpan/baca database SQLite PocketBase, backup `localStorage`, dan implementasi ekspor resep ke format PNG/cetak via `export-engine.js`. |
| **Fase 7** | **PWA, Polish & Validasi** | Penambahan `manifest.json`, `sw.js` (Service Worker), pengujian menyeluruh di mobile viewport, dan dokumentasi final `README.md`. |

---

## Rencana Pengujian & Verifikasi

### 1. Pengujian Otomatis / CLI:
- Memastikan container Docker berjalan tanpa error: `docker compose up -d` & `docker compose ps`.
- Mengetes health endpoint: `curl -s http://localhost:8090/api/health`.
- Mengetes endpoint `/api/mix-paint` dengan valid HEX:
  ```bash
  curl -s -X POST http://localhost:8090/api/mix-paint \
    -H "Content-Type: application/json" \
    -d '{"hex":"#E85D3A","wall_area_m2":15}'
  ```
- Mengetes validasi input error (bad hex, missing area) agar mengembalikan status code 400.

### 2. Pengujian Antarmuka & Fungsional (Manual):
- Mengunggah file gambar (.png, .jpg, .webp) dan memastikan render canvas tepat proporsinya.
- Menguji eyedropper dan kaca pembesar (loupe magnifier) saat kursor diarahkan ke berbagai area gambar.
- Menguji tombol "Ekstrak Palet Dominan" dan memverifikasi warna-warna utama terdeteksi dengan tepat.
- Menjalankan peracikan cat dengan input luas dinding dan memverifikasi:
  - Total volume (Liter) dan takaran masing-masing pigmen (mL) sesuai secara matematis.
  - Jumlah total persentase pigmen tepat 100%.
  - Kartu resep menampilkan nama warna, petunjuk peracikan bertahap, dan rekomendasi brand lokal.
- Menguji penyimpanan resep ke database dan fitur ekspor PNG kartu resep.
