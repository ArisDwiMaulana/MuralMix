/// <reference path="../pb_data/types.d.ts" />

routerAdd("POST", "/api/mix-paint", (e) => {
    try {
        function isValidHex(hex) {
            return typeof hex === "string" && /^#[0-9A-Fa-f]{6}$/.test(hex.trim());
        }

        const paintRecipeSchema = {
            type: "OBJECT",
            properties: {
                color_name_id: { type: "STRING" },
                color_name_en: { type: "STRING" },
                hex: { type: "STRING" },
                simulated_physical_hex: { type: "STRING" },
                total_volume_liters: { type: "NUMBER" },
                pigments: {
                    type: "ARRAY",
                    items: {
                        type: "OBJECT",
                        properties: {
                            name: { type: "STRING" },
                            percentage: { type: "NUMBER" },
                            volume_ml: { type: "NUMBER" }
                        },
                        required: ["name", "percentage", "volume_ml"]
                    }
                },
                instructions: {
                    type: "ARRAY",
                    items: { type: "STRING" }
                },
                local_brand_matches: {
                    type: "ARRAY",
                    items: {
                        type: "OBJECT",
                        properties: {
                            brand: { type: "STRING" },
                            code_or_series: { type: "STRING" }
                        },
                        required: ["brand", "code_or_series"]
                    }
                },
                artist_tips: { type: "STRING" }
            },
            required: [
                "color_name_id",
                "color_name_en",
                "hex",
                "simulated_physical_hex",
                "total_volume_liters",
                "pigments",
                "instructions",
                "local_brand_matches",
                "artist_tips"
            ]
        };

        const body = e.requestInfo().body || {};
        const hex = (body.hex || "").trim();

        if (!isValidHex(hex)) {
            return e.json(400, {
                status: "error",
                message: "Format kode HEX tidak valid. Gunakan format #RRGGBB (contoh: #E85D3A)."
            });
        }

        // Tentukan volume cat: prioritas volume_liters -> volume_ml -> wall_area_m2 / coverage_rate
        let calculatedLiters = 1.0;
        if (body.volume_liters && !isNaN(Number(body.volume_liters)) && Number(body.volume_liters) > 0) {
            calculatedLiters = Number(Number(body.volume_liters).toFixed(3));
        } else if (body.volume_ml && !isNaN(Number(body.volume_ml)) && Number(body.volume_ml) > 0) {
            calculatedLiters = Number((Number(body.volume_ml) / 1000).toFixed(3));
        } else if (body.wall_area_m2 && !isNaN(Number(body.wall_area_m2)) && Number(body.wall_area_m2) > 0) {
            const coverage = Number(body.coverage_rate) || 10;
            calculatedLiters = Number((Number(body.wall_area_m2) / coverage).toFixed(2));
        }

        if (!calculatedLiters || calculatedLiters <= 0 || calculatedLiters > 1000) {
            return e.json(400, {
                status: "error",
                message: "Volume cat harus berupa angka positif antara 0.01 sampai 1000 Liter (atau 10 sampai 1.000.000 mL)."
            });
        }

        const apiKey = $os.getenv("GEMINI_API_KEY");
        if (!apiKey) {
            return e.json(500, {
                status: "error",
                message: "Konfigurasi server bermasalah: GEMINI_API_KEY belum diset di environment."
            });
        }

        const calculatedMl = Math.round(calculatedLiters * 1000);

        const prompt = `Anda adalah ahli formulasi cat fisik profesional untuk seniman mural dinding.
Target warna digital: ${hex}
Total volume cat fisik yang ingin dibuat: ${calculatedLiters} Liter (${calculatedMl} mL)

Tugas Anda:
1. Identifikasi nama warna terdekat dalam Bahasa Indonesia (color_name_id) dan Bahasa Inggris (color_name_en).
2. Tentukan formula peracikan cat fisik menggunakan prinsip subtractive pigment mixing (perilaku pigmen fisik, bukan cahaya layar RGB).
3. Gunakan pigmen cat dasar utama berikut:
   - Putih (White)
   - Hitam (Black)
   - Merah (Red)
   - Kuning (Yellow)
   - Biru (Blue)
4. Pastikan jumlah persentase seluruh pigmen tepat 100%.
5. Hitung volume_ml setiap pigmen = ${calculatedLiters} * 1000 * (percentage / 100). Total volume_ml seluruh pigmen HARUS tepat sama dengan ${calculatedMl} mL.
6. Tentukan simulated_physical_hex dalam format #RRGGBB (perkiraan kode HEX hasil campuran fisik nyata setelah mengering pada dinding).
7. Berikan petunjuk pencampuran bertahap (step-by-step) dalam Bahasa Indonesia yang menyebutkan takaran mL tiap pigmen.
8. Berikan padanan terdekat dari katalog brand cat dinding komersial populer di Indonesia (seperti Nippon Paint, Dulux, Avian Brands, atau Jotun).
9. Berikan tips teknis khusus untuk seniman mural (artist_tips) terkait opasitas pigmen, pengeringan, atau teknik aplikasi.

Format output HARUS selalu berupa JSON yang mematuhi skema yang ditentukan.`;

        const model = "gemini-3.5-flash";
        const apiUrl = "https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent?key=" + apiKey;

        const res = $http.send({
            url: apiUrl,
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: {
                    responseMimeType: "application/json",
                    responseSchema: paintRecipeSchema,
                    thinkingConfig: { thinkingBudget: 0 },
                    temperature: 0.2,
                    maxOutputTokens: 2048
                }
            }),
            timeout: 35
        });

        if (res.statusCode !== 200) {
            return e.json(502, {
                status: "error",
                message: "Layanan Google Gemini mengembalikan status error (" + res.statusCode + ")",
                details: res.raw
            });
        }

        const jsonRes = res.json || JSON.parse(res.raw);
        const candidate = jsonRes.candidates && jsonRes.candidates[0];
        if (!candidate || !candidate.content || !candidate.content.parts || !candidate.content.parts[0]) {
            return e.json(502, {
                status: "error",
                message: "Format respons dari AI tidak valid."
            });
        }

        const recipeData = JSON.parse(candidate.content.parts[0].text);
        if (recipeData.simulated_physical_hex && !recipeData.simulated_physical_hex.startsWith("#")) {
            recipeData.simulated_physical_hex = "#" + recipeData.simulated_physical_hex;
        }
        if (recipeData.hex && !recipeData.hex.startsWith("#")) {
            recipeData.hex = "#" + recipeData.hex;
        }

        return e.json(200, {
            status: "success",
            data: recipeData
        });

    } catch (err) {
        return e.json(500, {
            status: "error",
            caught_error: err.toString()
        });
    }
});

routerAdd("POST", "/api/mix-paint-batch", (e) => {
    try {
        function isValidHex(hex) {
            return typeof hex === "string" && /^#[0-9A-Fa-f]{6}$/.test(hex.trim());
        }

        const paintRecipeSchema = {
            type: "OBJECT",
            properties: {
                color_name_id: { type: "STRING" },
                color_name_en: { type: "STRING" },
                hex: { type: "STRING" },
                simulated_physical_hex: { type: "STRING" },
                total_volume_liters: { type: "NUMBER" },
                pigments: {
                    type: "ARRAY",
                    items: {
                        type: "OBJECT",
                        properties: {
                            name: { type: "STRING" },
                            percentage: { type: "NUMBER" },
                            volume_ml: { type: "NUMBER" }
                        },
                        required: ["name", "percentage", "volume_ml"]
                    }
                },
                instructions: {
                    type: "ARRAY",
                    items: { type: "STRING" }
                },
                local_brand_matches: {
                    type: "ARRAY",
                    items: {
                        type: "OBJECT",
                        properties: {
                            brand: { type: "STRING" },
                            code_or_series: { type: "STRING" }
                        },
                        required: ["brand", "code_or_series"]
                    }
                },
                artist_tips: { type: "STRING" }
            },
            required: [
                "color_name_id",
                "color_name_en",
                "hex",
                "simulated_physical_hex",
                "total_volume_liters",
                "pigments",
                "instructions",
                "local_brand_matches",
                "artist_tips"
            ]
        };

        const body = e.requestInfo().body || {};
        const colors = body.colors;
        const totalWallArea = Number(body.wall_area_m2) || 10;
        const coverageRate = Number(body.coverage_rate) || 10;

        if (!Array.isArray(colors) || colors.length === 0) {
            return e.json(400, {
                status: "error",
                message: "Parameter colors harus berupa array yang berisi minimal 1 kode warna HEX."
            });
        }

        if (colors.length > 10) {
            return e.json(400, {
                status: "error",
                message: "Maksimal 10 warna per batch request."
            });
        }

        for (let i = 0; i < colors.length; i++) {
            if (!isValidHex(colors[i])) {
                return e.json(400, {
                    status: "error",
                    message: "Warna ke-" + (i + 1) + " (" + colors[i] + ") bukan format HEX valid (#RRGGBB)."
                });
            }
        }

        const apiKey = $os.getenv("GEMINI_API_KEY");
        if (!apiKey) {
            return e.json(500, {
                status: "error",
                message: "Konfigurasi server bermasalah: GEMINI_API_KEY belum diset di environment."
            });
        }

        const areaPerColor = Math.round((totalWallArea / colors.length) * 100) / 100;
        const litersPerColor = Math.round((areaPerColor / coverageRate) * 100) / 100;

        const batchPrompt = `Anda adalah ahli formulasi cat fisik profesional untuk seniman mural dinding.
Daftar target warna digital (${colors.length} warna): ${colors.join(", ")}
Total luas bidang mural: ${totalWallArea} m²
Estimasi luas per warna: ${areaPerColor} m²
Daya sebar cat: ${coverageRate} m² per liter
Total volume per warna: ${litersPerColor} Liter

Untuk SETIAP warna dalam daftar:
1. Hitung formula cat fisik menggunakan pigmen dasar: Putih, Hitam, Merah, Kuning, Biru.
2. Pastikan jumlah persentase pigmen per warna tepat 100%.
3. Tentukan simulated_physical_hex, nama warna (ID & EN), langkah pencampuran, rekomendasi brand lokal Indonesia, dan tips artis.

Format output HARUS berupa JSON ARRAY yang berisi objek resep sesuai skema untuk setiap warna target.`;

        const batchSchema = {
            type: "ARRAY",
            items: paintRecipeSchema
        };

        const model = "gemini-3.5-flash";
        const apiUrl = "https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent?key=" + apiKey;

        const res = $http.send({
            url: apiUrl,
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                contents: [{ parts: [{ text: batchPrompt }] }],
                generationConfig: {
                    responseMimeType: "application/json",
                    responseSchema: batchSchema,
                    thinkingConfig: { thinkingBudget: 0 },
                    temperature: 0.2,
                    maxOutputTokens: 4096
                }
            }),
            timeout: 60
        });

        if (res.statusCode !== 200) {
            return e.json(502, {
                status: "error",
                message: "Layanan Google Gemini mengembalikan status error (" + res.statusCode + ")",
                details: res.raw
            });
        }

        const jsonRes = res.json || JSON.parse(res.raw);
        const candidate = jsonRes.candidates && jsonRes.candidates[0];
        if (!candidate || !candidate.content || !candidate.content.parts || !candidate.content.parts[0]) {
            return e.json(502, {
                status: "error",
                message: "Format respons dari AI tidak valid."
            });
        }

        const recipes = JSON.parse(candidate.content.parts[0].text);
        if (Array.isArray(recipes)) {
            for (let i = 0; i < recipes.length; i++) {
                if (recipes[i].simulated_physical_hex && !recipes[i].simulated_physical_hex.startsWith("#")) {
                    recipes[i].simulated_physical_hex = "#" + recipes[i].simulated_physical_hex;
                }
                if (recipes[i].hex && !recipes[i].hex.startsWith("#")) {
                    recipes[i].hex = "#" + recipes[i].hex;
                }
            }
        }

        return e.json(200, {
            status: "success",
            count: recipes.length,
            data: recipes
        });

    } catch (err) {
        return e.json(500, {
            status: "error",
            caught_error: err.toString()
        });
    }
});
