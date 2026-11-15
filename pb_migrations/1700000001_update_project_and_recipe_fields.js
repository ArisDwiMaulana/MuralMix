/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
    // 1. Perbarui koleksi projects: jadikan wall_area_m2 opsional, tambahkan target_volume_liters
    const projects = app.findCollectionByNameOrId("projects");
    if (projects) {
        const wallArea = projects.fields.getByName("wall_area_m2");
        if (wallArea) {
            wallArea.required = false;
        }
        if (!projects.fields.getByName("target_volume_liters")) {
            projects.fields.add(new NumberField({
                name: "target_volume_liters",
                required: false
            }));
        }
        app.save(projects);
    }

    // 2. Perbarui koleksi color_recipes: tambahkan simulated_physical_hex & artist_tips
    const recipes = app.findCollectionByNameOrId("color_recipes");
    if (recipes) {
        if (!recipes.fields.getByName("simulated_physical_hex")) {
            recipes.fields.add(new TextField({
                name: "simulated_physical_hex",
                required: false
            }));
        }
        if (!recipes.fields.getByName("artist_tips")) {
            recipes.fields.add(new TextField({
                name: "artist_tips",
                required: false
            }));
        }
        app.save(recipes);
    }
}, (app) => {
    // Revert
});
