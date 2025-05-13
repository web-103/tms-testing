module.exports = {
  async up(queryInterface, Sequelize) {
    const permissionData = [
      ["Create User", "Create", "Users", "create_users", "/api/v1/users/create-user"],
      ["Update User", "Update", "Users", "update_users", "/api/v1/users/update-user/:id"],
      ["Delete User", "Delete", "Users", "delete_users", "/api/v1/users/delete-user/:id"],
      ["Get User By Id", "Get By Id", "Users", "get_by_id_users", "/api/v1/users/:id"],
      ["List User", "List", "Users", "list_users", "/api/v1/users/"],
      ["User Tag", "User Tag", "Users", "list_users_tags", "/api/v1/users/tags"],
      ["Create Project", "Create", "Project", "create_project", "/api/v1/projects/create-project"],
      ["Update Project", "Update", "Project", "update_project", "/api/v1/projects/:id"],
      ["Delete Project", "Delete", "Project", "delete_project", "/api/v1/projects/delete-project/:id"],
      ["Get Project By Ids", "Get By Id", "Project", "get_by_id_projects", "/api/v1/projects/:id"],
      ["List Projects", "List", "Project", "list_projects", "/api/v1/projects/"],
      ["Create Module", "Create", "Module", "create_modules", "/api/v1/module/create-module"],
      ["List Module", "List", "Module", "list_modules", "/api/v1/module"],
      ["Get Module By Ids", "Get By Id", "Module", "get_by_id_modules", "/api/v1/module/:id"],
      ["Update Module", "Update", "Module", "update_modules", "/api/v1/module/update-module/:id"],
      ["Delete Module", "Delete", "Module", "delete_modules", "/api/v1/module/delete-module/:id"],
      ["Create Testsuits", "Create", "Testsuits", "create_testsuits", "/api/v1/testsuits/create-testsuite"],
      ["Update Testsuits", "Update", "Testsuits", "update_testsuits", "/api/v1/testsuits/update-testsuite/:id"],
      ["Delete Testsuits", "Delete", "Testsuits", "delete_testsuits", "/api/v1/testsuits/delete-testsuite/:id"],
      ["List Testsuits", "List", "Testsuits", "list_testsuits", "/api/v1/testsuits"],
      ["Get Testsuits By Id", "Get By Id", "Testsuits", "get_by_id_testsuits", "/api/v1/testsuits/:id"],
      ["Create plans", "Create", "Plans", "create_plans", "/api/v1/plans/create-plan"],
      ["Update plans", "Update", "Plans", "update_plans", "/api/v1/plans/update-plan/:id"],
      ["Update plans Status", "Update", "Plans", "update_plans_status", "/api/v1/plans/updatePlanStatus/:id"],
      ["Delete plans", "Delete", "Plans", "delete_plans", "/api/v1/plans/delete-plan/:id"],
      ["List plans", "List", "Plans", "List_plans", "/api/v1/plans"],
      ["Get Plan By Id", "Get By Id", "Plans", "get_by_id_plans", "/api/v1/plans/:id"],
      ["Get Dashboard Count", "Dashboard Count", "Dashboard", "get_dashboard_count", "/api/v1/dashboard"],
      ["Create Testcase", "Create", "Testcase", "create_testcase", "/api/v1/test-case/create-test-case"],
      ["List Testcase", "List", "Testcase", "List_testcase", "/api/v1/test-case/list"],
      ["Update Testcase", "Update", "Testcase", "update_testcase", "/api/v1/test-case/update-test-case/:id"],
      ["Delete Testcase", "Delete", "Testcase", "delete_testcase", "/api/v1/test-case/delete-test-case/:id"],
      ["Get Testcase By Ids", "Get By Id", "Testcase", "get_by_id_testcase", "/api/v1/test-case/:id"],
      ["Create role", "Create", "Role", "create-role", "/api/v1/roles/create-role"],
      ["Update role", "Update", "Role", "update_role", "/api/v1/roles/update-role/:id"],
      ["List Role", "List role", "Role", "list_role", "/api/v1/roles"],
      ["Get By Id Role", "Get By Id", "Role", "get_by_id_roles", "/api/v1/roles/:id"],
      ["Delete Role", "Delete role", "Role", "delete_roles", "/api/v1/roles/delete-role/:id"],
    ];

    for (const [displayName, moduleName, mainModule, subModuleName, routeName] of permissionData) {
      const [existing] = await queryInterface.sequelize.query(
        `SELECT id FROM permission WHERE route_name = :routeName LIMIT 1`,
        {
          replacements: { routeName },
          type: Sequelize.QueryTypes.SELECT,
        }
      );

      const record = {
        display_name: displayName,
        module_name: moduleName,
        main_module: mainModule,
        sub_module_name: subModuleName,
        route_name: routeName,
        updated_at: new Date(),
      };

      if (existing) {
        await queryInterface.bulkUpdate("permission", record, { id: existing.id });
      } else {
        await queryInterface.bulkInsert("permission", [
          {
            ...record,
            created_at: new Date(),
          },
        ]);
      }
    }
  },

  async down(queryInterface, Sequelize) {
    const routeNames = [
      "/api/v1/users/create-user",
      "/api/v1/users/update-user/:id",
      "/api/v1/users/delete-user/:id",
      "/api/v1/users/:id",
      "/api/v1/users/",
      "/api/v1/users/tags",
      "/api/v1/projects/create-project",
      "/api/v1/projects/:id",
      "/api/v1/projects/delete-project/:id",
      "/api/v1/projects/:id",
      "/api/v1/projects/",
      "/api/v1/module/create-module",
      "/api/v1/module",
      "/api/v1/module/:id",
      "/api/v1/module/update-module/:id",
      "/api/v1/module/delete-module/:id",
      "/api/v1/testsuits/create-testsuite",
      "/api/v1/testsuits/update-testsuite/:id",
      "/api/v1/testsuits/delete-testsuite/:id",
      "/api/v1/testsuits",
      "/api/v1/testsuits/:id",
      "/api/v1/plans/create-plan",
      "/api/v1/plans/update-plan/:id",
      "/api/v1/plans/updatePlanStatus/:id",
      "/api/v1/plans/delete-plan/:id",
      "/api/v1/plans",
      "/api/v1/plans/:id",
      "/api/v1/dashboard",
      "/api/v1/test-case/create-test-case",
      "/api/v1/test-case/list",
      "/api/v1/test-case/update-test-case/:id",
      "/api/v1/test-case/delete-test-case/:id",
      "/api/v1/test-case/:id",
      "/api/v1/roles/create-role",
      "/api/v1/roles/update-role/:id",
      "/api/v1/roles",
      "/api/v1/roles/:id",
      "/api/v1/roles/delete-role/:id",
    ];

    await queryInterface.bulkDelete("permission", {
      route_name: routeNames,
    });
  },
};
