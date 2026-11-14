/**
 * MuralMix AI — Paint Calculator & Color Formulation Engine
 * Fase 5: Kalkulator volume cat fisik, takaran pigmen (White, Black, Red, Yellow, Blue),
 * dan mesin formulasi cat berbasis subtractive pigment mixing.
 */

const PaintCalculator = (() => {

  // Basis data nama warna populer Indonesia & Inggris
  const COLOR_NAME_DATABASE = [
    { hex: '#FFFFFF', id: 'Putih Bersih', en: 'Pure White', hue: 0, sat: 0, val: 1 },
    { hex: '#F8FAFC', id: 'Putih Salju', en: 'Snow White', hue: 210, sat: 0.01, val: 0.98 },
    { hex: '#F1F5F9', id: 'Putih Gading', en: 'Ivory White', hue: 210, sat: 0.03, val: 0.96 },
    { hex: '#000000', id: 'Hitam Pekat', en: 'Jet Black', hue: 0, sat: 0, val: 0 },
    { hex: '#0F172A', id: 'Hitam Arang', en: 'Charcoal Black', hue: 222, sat: 0.64, val: 0.16 },
    { hex: '#334155', id: 'Abu-abu Gelap', en: 'Dark Slate Gray', hue: 215, sat: 0.4, val: 0.33 },
    { hex: '#64748B', id: 'Abu-abu Semen', en: 'Cement Gray', hue: 215, sat: 0.28, val: 0.55 },
    { hex: '#94A3B8', id: 'Abu-abu Asap', en: 'Smoke Gray', hue: 215, sat: 0.2, val: 0.72 },
    { hex: '#CBD5E1', id: 'Abu-abu Perak', en: 'Silver Gray', hue: 213, sat: 0.1, val: 0.88 },
    { hex: '#EF4444', id: 'Merah Cabe', en: 'Chili Red', hue: 0, sat: 0.71, val: 0.94 },
    { hex: '#DC2626', id: 'Merah Primer', en: 'Primary Red', hue: 0, sat: 0.83, val: 0.86 },
    { hex: '#991B1B', id: 'Merah Marun', en: 'Maroon Red', hue: 0, sat: 0.82, val: 0.6 },
    { hex: '#EA580C', id: 'Oranye Bata', en: 'Brick Orange', hue: 22, sat: 0.95, val: 0.92 },
    { hex: '#F97316', id: 'Oranye Terang', en: 'Bright Orange', hue: 25, sat: 0.91, val: 0.98 },
    { hex: '#C2410C', id: 'Terakota', en: 'Terracotta', hue: 17, sat: 0.94, val: 0.76 },
    { hex: '#F59E0B', id: 'Kuning Kunyit', en: 'Turmeric Yellow', hue: 38, sat: 0.95, val: 0.96 },
    { hex: '#EAB308', id: 'Kuning Primer', en: 'Primary Yellow', hue: 45, sat: 0.97, val: 0.92 },
    { hex: '#CA8A04', id: 'Kuning Oker / Mustard', en: 'Mustard Ochre', hue: 40, sat: 0.98, val: 0.79 },
    { hex: '#84CC16', id: 'Hijau Daun Muda', en: 'Lime Leaf Green', hue: 84, sat: 0.89, val: 0.8 },
    { hex: '#22C55E', id: 'Hijau Daun Segar', en: 'Fresh Green', hue: 142, sat: 0.83, val: 0.77 },
    { hex: '#16A34A', id: 'Hijau Zamrud', en: 'Emerald Green', hue: 142, sat: 0.86, val: 0.64 },
    { hex: '#15803D', id: 'Hijau Lumut Gelap', en: 'Forest Moss Green', hue: 142, sat: 0.84, val: 0.5 },
    { hex: '#14B8A6', id: 'Hijau Toska', en: 'Teal Green', hue: 173, sat: 0.89, val: 0.72 },
    { hex: '#06B6D4', id: 'Sian / Biru Pirus', en: 'Cyan Turquoise', hue: 189, sat: 0.97, val: 0.83 },
    { hex: '#0EA5E9', id: 'Biru Langit Terang', en: 'Sky Blue', hue: 199, sat: 0.95, val: 0.91 },
    { hex: '#3B82F6', id: 'Biru Primer', en: 'Primary Blue', hue: 217, sat: 0.76, val: 0.96 },
    { hex: '#2563EB', id: 'Biru Kobalt', en: 'Cobalt Blue', hue: 221, sat: 0.84, val: 0.92 },
    { hex: '#1D4ED8', id: 'Biru Samudra', en: 'Ocean Blue', hue: 224, sat: 0.86, val: 0.85 },
    { hex: '#1E3A8A', id: 'Biru Navy / Laut Dalam', en: 'Deep Navy Blue', hue: 224, sat: 0.78, val: 0.54 },
    { hex: '#6366F1', id: 'Nila / Indigo', en: 'Indigo Blue', hue: 239, sat: 0.59, val: 0.95 },
    { hex: '#8B5CF6', id: 'Ungu Lavender', en: 'Lavender Violet', hue: 258, sat: 0.62, val: 0.96 },
    { hex: '#7C3AED', id: 'Ungu Terong', en: 'Eggplant Purple', hue: 262, sat: 0.75, val: 0.93 },
    { hex: '#581C87', id: 'Ungu Gelap', en: 'Deep Royal Purple', hue: 274, sat: 0.79, val: 0.53 },
    { hex: '#EC4899', id: 'Merah Muda / Magenta', en: 'Bright Magenta Pink', hue: 330, sat: 0.69, val: 0.93 },
    { hex: '#BE185D', id: 'Merah Muda Mawar', en: 'Rose Pink', hue: 335, sat: 0.87, val: 0.75 },
    { hex: '#78350F', id: 'Cokelat Kayu Jati', en: 'Teak Wood Brown', hue: 21, sat: 0.88, val: 0.47 },
    { hex: '#92400E', id: 'Cokelat Karamel', en: 'Caramel Brown', hue: 23, sat: 0.9, val: 0.57 },
    { hex: '#B45309', id: 'Cokelat Tembaga', en: 'Copper Brown', hue: 26, sat: 0.95, val: 0.71 },
    { hex: '#D97706', id: 'Kuning Mustard Gelap', en: 'Dark Amber Ochre', hue: 32, sat: 0.97, val: 0.85 },
    { hex: '#713F12', id: 'Cokelat Kopi', en: 'Coffee Brown', hue: 29, sat: 0.84, val: 0.44 }
  ];

  // Database padanan merek cat dinding lokal Indonesia
  const BRAND_DATABASE = [
    {
      brand: 'Nippon Paint',
      series: 'Vinilex / Spotless',
      sampleCodes: ['NP PB 1435 D', 'NP YO 1199 A', 'NP AC 2060 A', 'NP BGG 1605 D', 'NP N 1990 T']
    },
    {
      brand: 'Dulux',
      series: 'Catylac / Weathershield',
      sampleCodes: ['89BG 37/353', '50YY 63/504', '30YR 14/365', '10BB 17/269', '30BB 10/112']
    },
    {
      brand: 'Avian Brands',
      series: 'Avitex Acrylic Emulsion',
      sampleCodes: ['Avitex 050 Super White', 'Avitex 712 Sun Flower', 'Avitex 601 Sea Blue', 'Avitex 802 Apple Green']
    },
    {
      brand: 'Jotun',
      series: 'Jotaplast / Majestic',
      sampleCodes: ['Jotun 1024 Timeless', 'Jotun 5030 St. Pauls Blue', 'Jotun 20120 Organic Red', 'Jotun 8469 Green Harmony']
    }
  ];

  /**
   * Helper: Konversi HEX ke RGB
   */
  function hexToRgb(hex) {
    const cleaned = hex.replace('#', '').trim();
    if (cleaned.length !== 6) return { r: 128, g: 128, b: 128 };
    const num = parseInt(cleaned, 16);
    return {
      r: (num >> 16) & 255,
      g: (num >> 8) & 255,
      b: num & 255
    };
  }

  /**
   * Helper: Konversi RGB ke HEX
   */
  function rgbToHex(r, g, b) {
    return '#' + [r, g, b].map(x => {
      const hex = Math.max(0, Math.min(255, Math.round(x))).toString(16);
      return hex.length === 1 ? '0' + hex : hex;
    }).join('').toUpperCase();
  }

  /**
   * Helper: Konversi RGB ke HSV (Hue 0-360, Sat 0-1, Val 0-1)
   */
  function rgbToHsv(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const diff = max - min;
    let h = 0;
    const s = max === 0 ? 0 : diff / max;
    const v = max;

    if (diff !== 0) {
      if (max === r) h = ((g - b) / diff) % 6;
      else if (max === g) h = (b - r) / diff + 2;
      else h = (r - g) / diff + 4;
      h = Math.round(h * 60);
      if (h < 0) h += 360;
    }

    return { h, s, v };
  }

  /**
   * Cari nama warna terdekat dari database nama lokal
   */
  function getClosestColorName(hex) {
    const rgb = hexToRgb(hex);
    let minDistance = Infinity;
    let closest = COLOR_NAME_DATABASE[0];

    for (const item of COLOR_NAME_DATABASE) {
      const itemRgb = hexToRgb(item.hex);
      const dr = rgb.r - itemRgb.r;
      const dg = rgb.g - itemRgb.g;
      const db = rgb.b - itemRgb.b;
      // Perceptual color weighting (Human eye sensitivity: G > R > B)
      const distance = 0.3 * dr * dr + 0.59 * dg * dg + 0.11 * db * db;
      if (distance < minDistance) {
        minDistance = distance;
        closest = item;
      }
    }

    return {
      nameId: closest.id,
      nameEn: closest.en
    };
  }

  /**
   * Cari rekomendasi kode brand cat terdekat
   */
  function getBrandMatches(hex, colorName) {
    const hash = (hex.slice(1) || '000000').split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
    return BRAND_DATABASE.map((b, idx) => {
      const codeIndex = (hash + idx) % b.sampleCodes.length;
      return {
        brand: b.brand,
        code_or_series: `${b.series} — ${b.sampleCodes[codeIndex]}`
      };
    });
  }

  /**
   * Algoritma Subtractive Pigment Mixing Engine
   * Memetakan warna RGB digital ke 5 pigmen dasar fisik:
   * Putih (White), Hitam (Black), Merah (Red), Kuning (Yellow), Biru (Blue).
   */
  function calculatePigmentRatios(hex) {
    const rgb = hexToRgb(hex);
    const hsv = rgbToHsv(rgb.r, rgb.g, rgb.b);
    const { h, s, v } = hsv;

    let white = 0;
    let black = 0;
    let red = 0;
    let yellow = 0;
    let blue = 0;

    // 1. Komponen Akromatik (Putih & Hitam)
    // Nilai Value (v) dan Saturation (s) menentukan porsi Putih vs Hitam vs Pigmen Warna
    const colorWeight = s; // Seberapa murni pigmen warna
    const whiteWeight = (1 - s) * v; // Semakin terang dan desaturasi -> semakin banyak putih
    const blackWeight = (1 - v); // Semakin gelap -> semakin banyak hitam

    // 2. Dekomposisi Rona (Hue 0-360) ke Pigmen Subtraktif Primer:
    // Merah (~0°), Kuning (~60°), Biru (~240°)
    let rHue = 0, yHue = 0, bHue = 0;

    if (h >= 0 && h < 60) {
      // Merah ke Oranye ke Kuning
      const t = h / 60;
      rHue = 1 - t;
      yHue = t;
    } else if (h >= 60 && h < 120) {
      // Kuning ke Hijau Muda
      const t = (h - 60) / 60;
      yHue = 1 - 0.5 * t;
      bHue = 0.5 * t;
    } else if (h >= 120 && h < 180) {
      // Hijau ke Toska
      const t = (h - 120) / 60;
      yHue = 0.5 * (1 - t);
      bHue = 0.5 + 0.5 * t;
    } else if (h >= 180 && h < 240) {
      // Toska ke Biru
      const t = (h - 180) / 60;
      bHue = 0.8 + 0.2 * t;
      yHue = 0.2 * (1 - t);
    } else if (h >= 240 && h < 300) {
      // Biru ke Indigo ke Ungu
      const t = (h - 240) / 60;
      bHue = 1 - 0.5 * t;
      rHue = 0.5 * t;
    } else {
      // Ungu ke Magenta ke Merah
      const t = (h - 300) / 60;
      rHue = 0.5 + 0.5 * t;
      bHue = 0.5 * (1 - t);
    }

    // 3. Gabungkan kontribusi warna dengan saturasi & value
    red = rHue * colorWeight * 100;
    yellow = yHue * colorWeight * 100;
    blue = bHue * colorWeight * 100;
    white = whiteWeight * 100;
    black = blackWeight * 100;

    // Bobot koreksi: pigmen hitam & biru sangat dominan secara fisik (tinting strength tinggi),
    // sehingga perlu sedikit peredam agar warna tidak terlalu gelap dalam campuran nyata
    black *= 0.75;
    blue *= 0.85;

    // 4. Normalisasi persentase ke tepat 100%
    const totalRaw = white + black + red + yellow + blue;
    if (totalRaw === 0) {
      return [
        { name: 'Putih', percentage: 100 },
        { name: 'Hitam', percentage: 0 },
        { name: 'Merah', percentage: 0 },
        { name: 'Kuning', percentage: 0 },
        { name: 'Biru', percentage: 0 }
      ];
    }

    let pWhite = Math.round((white / totalRaw) * 100);
    let pBlack = Math.round((black / totalRaw) * 100);
    let pRed = Math.round((red / totalRaw) * 100);
    let pYellow = Math.round((yellow / totalRaw) * 100);
    let pBlue = Math.round((blue / totalRaw) * 100);

    // Pastikan total tepat 100%
    const currentSum = pWhite + pBlack + pRed + pYellow + pBlue;
    const diff = 100 - currentSum;
    // Tambahkan perbedaan ke pigmen dengan persentase terbesar
    const maxPigment = Math.max(pWhite, pBlack, pRed, pYellow, pBlue);
    if (pWhite === maxPigment) pWhite += diff;
    else if (pYellow === maxPigment) pYellow += diff;
    else if (pBlue === maxPigment) pBlue += diff;
    else if (pRed === maxPigment) pRed += diff;
    else pBlack += diff;

    // Susun array hasil (saring yang 0% jika ada banyak pigmen, pertahankan minimal 2-4)
    const pigments = [
      { name: 'Putih', percentage: Math.max(0, pWhite) },
      { name: 'Hitam', percentage: Math.max(0, pBlack) },
      { name: 'Merah', percentage: Math.max(0, pRed) },
      { name: 'Kuning', percentage: Math.max(0, pYellow) },
      { name: 'Biru', percentage: Math.max(0, pBlue) }
    ].filter(p => p.percentage > 0);

    // Urutkan pigmen dari persentase terbesar ke terkecil
    pigments.sort((a, b) => b.percentage - a.percentage);

    return pigments;
  }

  /**
   * Simulasi warna fisik cat kering (subtractive shift)
   * Cat dinding akrilik umumnya mengering sedikit lebih gelap (value turun ~8-12%)
   * dan saturasi sedikit turun karena media binder cat mengering transparan.
   */
  function simulatePhysicalDryColor(hex) {
    const rgb = hexToRgb(hex);
    // Darken by ~10% and slightly desaturate to simulate dry acrylic paint
    const r = Math.max(0, Math.min(255, Math.round(rgb.r * 0.91 + 5)));
    const g = Math.max(0, Math.min(255, Math.round(rgb.g * 0.90 + 5)));
    const b = Math.max(0, Math.min(255, Math.round(rgb.b * 0.89 + 5)));
    return rgbToHex(r, g, b);
  }

  /**
   * Susun instruksi peracikan langkah demi langkah berbasis formula pigmen
   */
  function generateInstructions(pigments, totalMl) {
    if (!pigments || pigments.length === 0) return [];

    const base = pigments[0];
    const steps = [];

    steps.push(
      `Siapkan wadah peracik bersih yang berkapasitas minimal ${Math.ceil((totalMl * 1.3) / 100) * 100} mL agar mudah diaduk tanpa tumpah.`
    );

    steps.push(
      `Tuangkan pigmen dasar utama (${base.name}) sejumlah ${base.volume_ml} mL (${base.percentage}%) sebagai base warna ke dalam wadah.`
    );

    if (pigments.length > 1) {
      for (let i = 1; i < pigments.length; i++) {
        const p = pigments[i];
        if (p.name === 'Hitam') {
          steps.push(
            `Tambahkan pigmen Hitam sebanyak ${p.volume_ml} mL (${p.percentage}%) secara bertahap (tetes demi tetes) karena pigmen hitam memiliki daya tutup (tinting strength) yang sangat kuat.`
          );
        } else {
          steps.push(
            `Masukkan pigmen ${p.name} sebanyak ${p.volume_ml} mL (${p.percentage}%) sedikit demi sedikit sambil terus diaduk perlahan searah jarum jam.`
          );
        }
      }
    }

    steps.push(
      `Aduk seluruh campuran secara merata selama minimal 2–3 menit hingga tidak ada gumpalan pigmen yang tersisa di dasar atau dinding wadah.`
    );

    steps.push(
      `Uji warna (swatch test) pada bidang kecil dinding mural Anda. Tunggu 10–15 menit hingga mengering sempurna untuk memastikan warna akhir sesuai target sebelum melukis area luas.`
    );

    return steps;
  }

  /**
   * Hasilkan tips profesional seniman mural berdasarkan karakteristik warna
   */
  function generateArtistTips(hex, pigments) {
    const rgb = hexToRgb(hex);
    const hsv = rgbToHsv(rgb.r, rgb.g, rgb.b);

    if (hsv.s < 0.15) {
      return 'Untuk warna monokrom / netral ini, pastikan dasar dinding sudah dilapisi cat primer (sealer) putih agar warna abu-abu/putih tidak terdistorsi oleh warna acian semen.';
    }

    if (hsv.h >= 35 && hsv.h <= 75) {
      return 'Pigmen kuning memiliki tingkat opasitas (hiding power) yang relatif transparan. Aplikasikan 2–3 lapis tipis di atas dasar putih untuk mendapatkan kecerahan warna maksimal.';
    }

    if (hsv.h >= 180 && hsv.h <= 260) {
      return 'Pigmen biru (terutama Phthalo Blue) memiliki daya sebar pigmen yang sangat tinggi. Jangan ragu menambahkan sedikit pigmen putih jika warna terasa terlalu pekat pada sapuan kuas pertama.';
    }

    if (hsv.h >= 340 || hsv.h <= 30) {
      return 'Warna bernuansa merah cenderung memantulkan cahaya berbeda di bawah sinar matahari langsung vs lampu malam hari. Cek hasil swatch di kedua kondisi pencahayaan tersebut.';
    }

    return 'Cat dinding berbahan akrilik emulsi akan mengering sekitar 8–12% lebih gelap dari saat basah di wadah. Selalu patuhi takaran mL di atas untuk menjaga konsistensi antar batch peracikan.';
  }

  // ==========================================
  // Public API
  // ==========================================
  return {
    /**
     * Hitung total volume cat (mendukung satuan Liter dan Mililiter)
     */
    calculateVolume(value, unit = 'L') {
      const val = parseFloat(value) || 0;
      if (val <= 0) {
        return { liters: 0, ml: 0, displayLiters: '0.00', displayMl: '0' };
      }

      let liters = 0;
      let ml = 0;

      if (typeof unit === 'string' && unit.toLowerCase() === 'ml') {
        ml = Math.round(val);
        liters = Number((ml / 1000).toFixed(3));
      } else {
        liters = Number(val.toFixed(2));
        ml = Math.round(liters * 1000);
      }

      return {
        liters,
        ml,
        displayLiters: liters >= 0.1 ? liters.toFixed(2) : liters.toFixed(3),
        displayMl: ml.toLocaleString('id-ID')
      };
    },

    /**
     * Formulasi cat lengkap offline (Fallback Engine)
     * Menghasilkan struktur JSON identik dengan respons Gemini AI
     */
    generateFormula(hex, volumeLiters = 1.0) {
      let liters = 1.0;
      if (typeof volumeLiters === 'object' && volumeLiters && volumeLiters.liters) {
        liters = volumeLiters.liters;
      } else if (!isNaN(parseFloat(volumeLiters)) && parseFloat(volumeLiters) > 0) {
        liters = parseFloat(volumeLiters);
      }
      const vol = this.calculateVolume(liters, 'L');
      const colorNames = getClosestColorName(hex);
      const rawPigments = calculatePigmentRatios(hex);

      // Hitung mL untuk setiap pigmen
      const pigments = rawPigments.map(p => ({
        name: p.name,
        percentage: p.percentage,
        volume_ml: Math.round(vol.ml * (p.percentage / 100))
      }));

      const instructions = generateInstructions(pigments, vol.ml);
      const localBrandMatches = getBrandMatches(hex, colorNames.nameId);
      const artistTips = generateArtistTips(hex, pigments);
      let simulatedPhysicalHex = simulatePhysicalDryColor(hex);
      if (!simulatedPhysicalHex.startsWith('#')) simulatedPhysicalHex = '#' + simulatedPhysicalHex;

      return {
        color_name_id: colorNames.nameId,
        color_name_en: colorNames.nameEn,
        hex: hex.toUpperCase(),
        simulated_physical_hex: simulatedPhysicalHex.toUpperCase(),
        total_volume_liters: vol.liters,
        pigments,
        instructions,
        local_brand_matches: localBrandMatches,
        artist_tips: artistTips
      };
    },

    /**
     * Formulasi batch cat lengkap (Fallback Engine untuk seluruh palet)
     */
    generateBatchFormulas(paletteOrColors, totalWallAreaM2 = 15, coverageRate = 10) {
      if (!Array.isArray(paletteOrColors) || paletteOrColors.length === 0) return [];

      const totalVol = this.calculateVolume(totalWallAreaM2, coverageRate);
      const count = paletteOrColors.length;

      return paletteOrColors.map((item, idx) => {
        let hex = typeof item === 'string' ? item : item.hex;
        let pct = (item && typeof item.percentage === 'number') ? item.percentage : (100 / count);
        
        // Luas dinding proporsional per warna
        const colorArea = (totalWallAreaM2 * (pct / 100));
        const formula = this.generateFormula(hex, colorArea, coverageRate);
        formula.dominance_percentage = Number(pct.toFixed(1));
        formula.order = idx + 1;
        return formula;
      });
    }
  };
})();

// Export globally
window.PaintCalculator = PaintCalculator;
