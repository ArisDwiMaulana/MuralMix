/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
    // 1. Matikan registrasi publik pada koleksi users (hanya admin yang bisa membuat user)
    const users = app.findCollectionByNameOrId("users");
    if (users) {
        users.createRule = null;
        users.listRule = "id = @request.auth.id";
        users.viewRule = "id = @request.auth.id";
        users.updateRule = "id = @request.auth.id";
        users.deleteRule = null;
        app.save(users);
    }

    // 2. Tambahkan relasi user pada koleksi projects & batasi akses per pemilik
    const projects = app.findCollectionByNameOrId("projects");
    if (projects && users) {
        if (!projects.fields.getByName("user")) {
            projects.fields.add(new RelationField({
                name: "user",
                collectionId: users.id,
                maxSelect: 1,
                cascadeDelete: true,
                required: false
            }));
        }
        const ownerRule = "@request.auth.id != '' && user = @request.auth.id";
        projects.listRule = ownerRule;
        projects.viewRule = ownerRule;
        projects.createRule = ownerRule;
        projects.updateRule = ownerRule;
        projects.deleteRule = ownerRule;
        app.save(projects);
    }

    // 3. Batasi akses color_recipes hanya untuk pemilik proyek terkait
    const recipes = app.findCollectionByNameOrId("color_recipes");
    if (recipes) {
        const recipeOwnerRule = "@request.auth.id != '' && project.user = @request.auth.id";
        recipes.listRule = recipeOwnerRule;
        recipes.viewRule = recipeOwnerRule;
        recipes.createRule = recipeOwnerRule;
        recipes.updateRule = recipeOwnerRule;
        recipes.deleteRule = recipeOwnerRule;
        app.save(recipes);
    }
}, (app) => {
    const projects = app.findCollectionByNameOrId("projects");
    if (projects) {
        projects.listRule = "";
        projects.viewRule = "";
        projects.createRule = "";
        projects.updateRule = "";
        projects.deleteRule = "";
        app.save(projects);
    }

    const recipes = app.findCollectionByNameOrId("color_recipes");
    if (recipes) {
        recipes.listRule = "";
        recipes.viewRule = "";
        recipes.createRule = "";
        recipes.updateRule = "";
        recipes.deleteRule = "";
        app.save(recipes);
    }

    const users = app.findCollectionByNameOrId("users");
    if (users) {
        users.createRule = "";
        users.listRule = "id = @request.auth.id";
        users.viewRule = "id = @request.auth.id";
        users.updateRule = "id = @request.auth.id";
        users.deleteRule = "id = @request.auth.id";
        app.save(users);
    }
});
