/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
    // 1. Tambahkan created dan updated ke projects
    const projects = app.findCollectionByNameOrId("projects");
    if (projects) {
        if (!projects.fields.getByName("created")) {
            projects.fields.add(new AutodateField({
                name: "created",
                onCreate: true
            }));
        }
        if (!projects.fields.getByName("updated")) {
            projects.fields.add(new AutodateField({
                name: "updated",
                onCreate: true,
                onUpdate: true
            }));
        }
        app.save(projects);
    }

    // 2. Tambahkan created dan updated ke color_recipes
    const recipes = app.findCollectionByNameOrId("color_recipes");
    if (recipes) {
        if (!recipes.fields.getByName("created")) {
            recipes.fields.add(new AutodateField({
                name: "created",
                onCreate: true
            }));
        }
        if (!recipes.fields.getByName("updated")) {
            recipes.fields.add(new AutodateField({
                name: "updated",
                onCreate: true,
                onUpdate: true
            }));
        }
        app.save(recipes);
    }
}, (app) => {
    // Revert
});
