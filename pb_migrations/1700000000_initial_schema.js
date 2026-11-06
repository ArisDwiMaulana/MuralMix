/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
    // 1. Koleksi: projects
    const projects = new Collection({
        name: "projects",
        type: "base",
        listRule: "",
        viewRule: "",
        createRule: "",
        updateRule: "",
        deleteRule: "",
        fields: [
            {
                name: "title",
                type: "text",
                required: true
            },
            {
                name: "image",
                type: "file",
                maxSelect: 1,
                maxSize: 15728640, // 15MB
                mimeTypes: ["image/png", "image/jpeg", "image/webp"]
            },
            {
                name: "wall_area_m2",
                type: "number",
                required: true,
                min: 0.1
            },
            {
                name: "notes",
                type: "text"
            }
        ]
    });
    app.save(projects);

    // 2. Koleksi: color_recipes
    const recipes = new Collection({
        name: "color_recipes",
        type: "base",
        listRule: "",
        viewRule: "",
        createRule: "",
        updateRule: "",
        deleteRule: "",
        fields: [
            {
                name: "project",
                type: "relation",
                required: true,
                collectionId: projects.id,
                cascadeDelete: true,
                maxSelect: 1
            },
            {
                name: "hex_code",
                type: "text",
                required: true
            },
            {
                name: "color_name",
                type: "text",
                required: true
            },
            {
                name: "pigment_ratios",
                type: "json",
                required: true
            },
            {
                name: "total_volume_liters",
                type: "number",
                required: true
            },
            {
                name: "mixing_instructions",
                type: "json",
                required: true
            },
            {
                name: "local_brand_matches",
                type: "json"
            }
        ]
    });
    app.save(recipes);
}, (app) => {
    try {
        const recipes = app.findCollectionByNameOrId("color_recipes");
        if (recipes) {
            app.delete(recipes);
        }
    } catch (_) {}

    try {
        const projects = app.findCollectionByNameOrId("projects");
        if (projects) {
            app.delete(projects);
        }
    } catch (_) {}
});
