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
        const wallArea = Number(body.wall_area_m2);
        const coverageRate = Number(body.coverage_rate) || 10;

        if (!isValidHex(hex)) {
            return e.json(400, {
                status: "error",
                message: "Format kode HEX tidak valid. Gunakan format #RRGGBB (contoh: #E85D3A)."
            });
        }

        if (!wallArea || isNaN(wallArea) || wallArea <= 0 || wallArea > 1000) {
            return e.json(400, {
                status: "error",
                message: "Parameter wall_area_m2 harus berupa angka antara 0.1 sampai 1000."
            });
        }

        const apiKey = $os.getenv("GEMINI_API_KEY");
        if (!apiKey) {
            return e.json(500, {
                status: "error",
                message: "Konfigurasi server bermasalah: GEMINI_API_KEY belum diset di environment."
            });
        }

        const calculatedLiters = Math.round((wallArea / coverageRate) * 100) / 100;

        const prompt = `Anda adalah ahli formulasi cat fisik profesional untuk seniman mural dinding.
Target warna digital: ${hex}
Luas bidang mural: ${wallArea} m²
Daya sebar cat standar: ${coverageRate} m² per liter
Total volume cat yang dibutuhkan: ${calculatedLiters} Liter (${calculatedLiters * 1000} mL)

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
5. Hitung volume_ml setiap pigmen = total_volume_liters * 1000 * (percentage / 100).
6. Tentukan simulated_physical_hex (perkiraan kode HEX hasil campuran fisik nyata setelah mengering).
7. Berikan petunjuk pencampuran bertahap (step-by-step) dalam Bahasa Indonesia.
8. Berikan padanan terdekat dari katalog brand cat dinding komersial populer di Indonesia (seperti Nippon Paint, Dulux, Avian Brands, atau Jotun).
9. Berikan tips teknis khusus untuk seniman mural (artist_tips) terkait opasitas pigmen, pengeringan, atau teknik aplikasi.

Format output HARUS selalu berupa JSON yang mematuhi skema yang ditentukan.`;

        const model = "gemini-2.5-flash";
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

        const model = "gemini-2.5-flash";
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
