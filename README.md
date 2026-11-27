# 🎨 MuralMix AI

Platform web lightweight berarsitektur client-side dan micro-backend untuk seniman mural, pelukis, dan pengrajin DIY dalam memetakan serta meracik cat fisik menggunakan Google Gemini AI.

---

## 🚀 Fitur Utama

- **Dual Image Input**: Pengunggahan file (.png, .jpg, .webp) & potret kamera langsung (dengan disclaimer kondisi pencahayaan).
- **Interactive Eyedropper & Loupe Magnifier**: Pencuplik warna presisi dengan kaca pembesar 10x dan crosshair pixel.
- **Auto-Extract Dominant Palette**: Ekstraksi 5–10 warna utama secara otomatis menggunakan algoritma K-Means clustering.
- **AI Paint Mixing Engine**: Menghitung rasio persentase pigmen cat dasar (Putih, Hitam, Merah, Kuning, Biru) dan langkah pencampuran via Google Gemini 3.5 Flash Lite.
- **Paint Volume Scaling**: Menghitung takaran nyata dalam Liter & milliliter berdasarkan luas dinding mural ($\text{m}^2$).
- **Batch Processing**: Menghitung resep untuk beberapa warna sekaligus dalam satu panggilan API.
- **Database & Storage**: PocketBase + SQLite untuk menyimpan proyek dan resep cat.
- **Ekspor & PWA**: Ekspor resep ke kartu gambar PNG / cetak dan dukungan offline PWA.

---

## 🛠️ Persyaratan Sistem

- **Docker** & **Docker Compose**
- **Google Gemini API Key** (dapatkan di [Google AI Studio](https://aistudio.google.com/))

---

## 📦 Menjalankan Backend (Fase 1)

### 1. Salin file `.env`
```bash
cp .env.example .env
```
Lalu edit file `.env` dan masukkan API key Anda:
```env
GEMINI_API_KEY=AIzaSy...
```

### 2. Jalankan Container PocketBase
```bash
docker compose up -d
```

### 3. Cek Status Container
```bash
docker compose ps
curl http://localhost:8090/api/health
```

### 4. Admin Dashboard
Akses Admin UI PocketBase di:
```
http://localhost:8090/_/
```
(Pada akses pertama kali, buat akun superuser/admin).

---

## 🔌 API Endpoints Kustom

### 1. Single Color Mix
- **Method:** `POST`
- **URL:** `http://localhost:8090/api/mix-paint`
- **Body (JSON):**
  ```json
  {
    "hex": "#E85D3A",
    "wall_area_m2": 20,
    "coverage_rate": 10
  }
  ```

### 2. Batch Color Mix
- **Method:** `POST`
- **URL:** `http://localhost:8090/api/mix-paint-batch`
- **Body (JSON):**
  ```json
  {
    "colors": ["#E85D3A", "#2B50AA", "#F4C430"],
    "wall_area_m2": 30,
    "coverage_rate": 10
  }
  ```
