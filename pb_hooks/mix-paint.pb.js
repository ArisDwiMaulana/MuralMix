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

        // Tentukan volume cat: prioritas volume_liters -> volume_ml
        let calculatedLiters = 1.0;
        if (body.volume_liters && !isNaN(Number(body.volume_liters)) && Number(body.volume_liters) > 0) {
            calculatedLiters = Number(Number(body.volume_liters).toFixed(3));
        } else if (body.volume_ml && !isNaN(Number(body.volume_ml)) && Number(body.volume_ml) > 0) {
            calculatedLiters = Number((Number(body.volume_ml) / 1000).toFixed(3));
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

        const model = $os.getenv("GEMINI_MODEL") || "gemini-3.5-flash-lite";
        const apiUrl = "https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent?key=" + apiKey;

        const generationConfig = {
            responseMimeType: "application/json",
            responseSchema: paintRecipeSchema,
            temperature: 0.2,
            maxOutputTokens: 2048
        };

        // Model Gemini 3.x (seperti gemini-3.8-flash) menggunakan thinkingLevel ("low", "medium", "high")
        // Sedangkan model generasi sebelumnya menggunakan thinkingBudget
        if (model.indexOf("3.") !== -1) {
            generationConfig.thinkingConfig = { thinkingLevel: "low" };
        } else {
            generationConfig.thinkingConfig = { thinkingBudget: 0 };
        }

        const res = $http.send({
            url: apiUrl,
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: generationConfig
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
        if (!candidate || !candidate.content || !candidate.content.parts || !candidate.content.parts.length) {
            return e.json(502, {
                status: "error",
                message: "Format respons dari AI tidak valid."
            });
        }

        // Cari part yang berisi teks JSON (mengantisipasi jika ada part thinking terpisah)
        let textPart = candidate.content.parts.find(p => p.text && !p.thought);
        if (!textPart) {
            textPart = candidate.content.parts[candidate.content.parts.length - 1];
        }
        if (!textPart || !textPart.text) {
            return e.json(502, {
                status: "error",
                message: "Format respons dari AI tidak valid."
            });
        }

        const recipeData = JSON.parse(textPart.text);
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
}, $apis.requireAuth());

