module.exports = {
  async up(queryInterface, Sequelize) {
    const permissionData = [
      // Auth permissions
      [
        "Verify Email",
        "Verify",
        "Auth",
        "verify_email",
        "/api/v1/auth/verify-email/:token",
      ],
      [
        "Forgot Password",
        "Forgot",
        "Auth",
        "forgot_password",
        "/api/v1/auth/forgot-password",
      ],
      [
        "Reset Password",
        "Reset",
        "Auth",
        "reset_password",
        "/api/v1/auth/reset-password",
      ],
      [
        "Change Password",
        "Change",
        "Auth",
        "change_password",
        "/api/v1/auth/change-password",
      ],
      [
        "Set Password",
        "Set",
        "Auth",
        "set_password",
        "/api/v1/auth/set-password/:token",
      ],

      // User permissions
      [
        "Create User",
        "Create",
        "Users",
        "create_users",
        "/api/v1/users/create-user",
      ],
      [
        "Update User",
        "Update",
        "Users",
        "update_users",
        "/api/v1/users/update-user/:id",
      ],
      [
        "Updates Users",
        "Update",
        "Users",
        "updates_users",
        "/api/v1/users/updates-users/:id",
      ],
      [
        "Delete User",
        "Delete",
        "Users",
        "delete_users",
        "/api/v1/users/delete-user/:id",
      ],
      [
        "Get User By Id",
        "Get By Id",
        "Users",
        "get_by_id_users",
        "/api/v1/users/:id",
      ],
      ["List User", "List", "Users", "list_users", "/api/v1/users"],
      [
        "Dropdown User",
        "List",
        "Users",
        "dropdown_users",
        "/api/v1/users/list",
      ],
      [
        "User Tag",
        "User Tag",
        "Users",
        "list_users_tags",
        "/api/v1/users/tags",
      ],
      [
        "Generate QA Report",
        "Generate",
        "Users",
        "generate_qa_report",
        "/api/v1/users/qa/generate-report",
      ],
      [
        "Generate Test Structure",
        "Generate",
        "Users",
        "generate_test_structure",
        "/api/v1/users/generate-test-structure",
      ],
      [
        "Resend Verification Link",
        "Resend",
        "Users",
        "resend_verification",
        "/api/v1/users/resend-email-verification",
      ],
      [
        "Get Test Oragnization List",
        "Get",
        "Users",
        "get_organization_list",
        "/api/v1/users/organization-list",
      ],
      // Project permissions
      [
        "Create Project",
        "Create",
        "Project",
        "create_project",
        "/api/v1/projects/create-project",
      ],
      [
        "Update Project",
        "Update",
        "Project",
        "update_project",
        "/api/v1/projects/update-project/:id",
      ],
      [
        "Delete Project",
        "Delete",
        "Project",
        "delete_project",
        "/api/v1/projects/delete-project/:id",
      ],
      [
        "Get Project By Id",
        "Get By Id",
        "Project",
        "get_by_id_projects",
        "/api/v1/projects/:id",
      ],
      ["List Projects", "List", "Project", "list_projects", "/api/v1/projects"],

      // Module permissions
      [
        "Create Module",
        "Create",
        "Module",
        "create_modules",
        "/api/v1/module/create-module",
      ],
      ["List Module", "List", "Module", "list_modules", "/api/v1/module"],
      [
        "List Module Dropdown",
        "List",
        "Module",
        "list_module_dropdown",
        "/api/v1/module/dropdown",
      ],
      [
        "Get Module By Id",
        "Get By Id",
        "Module",
        "get_by_id_modules",
        "/api/v1/module/:id",
      ],
      [
        "Update Module",
        "Update",
        "Module",
        "update_modules",
        "/api/v1/module/update-module/:id",
      ],
      [
        "Delete Module",
        "Delete",
        "Module",
        "delete_modules",
        "/api/v1/module/delete-module/:id",
      ],

      // Test suite permissions
      [
        "Create Testsuits",
        "Create",
        "Testsuits",
        "create_testsuits",
        "/api/v1/testsuits/create-testsuite",
      ],
      [
        "Update Testsuits",
        "Update",
        "Testsuits",
        "update_testsuits",
        "/api/v1/testsuits/update-testsuite/:id",
      ],
      [
        "Delete Testsuits",
        "Delete",
        "Testsuits",
        "delete_testsuits",
        "/api/v1/testsuits/delete-testsuite/:id",
      ],
      [
        "List Testsuits",
        "List",
        "Testsuits",
        "list_testsuits",
        "/api/v1/testsuits",
      ],
      [
        "List Testsuits Dropdown",
        "List",
        "Testsuits",
        "list_testsuits_dropdown",
        "/api/v1/testsuits/dropdown",
      ],
      [
        "Get Testsuits By Id",
        "Get By Id",
        "Testsuits",
        "get_by_id_testsuits",
        "/api/v1/testsuits/:id",
      ],

      // Plans permissions
      [
        "Create plans",
        "Create",
        "Plans",
        "create_plans",
        "/api/v1/plans/create-plan",
      ],
      [
        "Update plans",
        "Update",
        "Plans",
        "update_plans",
        "/api/v1/plans/update-plan/:id",
      ],
      [
        "Update plans Status",
        "Update",
        "Plans",
        "update_plans_status",
        "/api/v1/plans/updatePlanStatus/:id",
      ],
      [
        "Delete plans",
        "Delete",
        "Plans",
        "delete_plans",
        "/api/v1/plans/delete-plan/:id",
      ],
      ["List plans", "List", "Plans", "list_plans", "/api/v1/plans"],
      [
        "Get Plan By Id",
        "Get By Id",
        "Plans",
        "get_by_id_plans",
        "/api/v1/plans/:id",
      ],

      // Dashboard permissions
      [
        "Get Dashboard Count",
        "Dashboard Count",
        "Dashboard",
        "get_dashboard_count",
        "/api/v1/dashboard",
      ],
      [
        "Get Dashboard Project Counts",
        "Dashboard Count",
        "Dashboard",
        "get_dashboard_project_counts",
        "/api/v1/dashboard/:id",
      ],

      // Testcase permissions
      [
        "Create Testcase",
        "Create",
        "Testcase",
        "create_testcase",
        "/api/v1/test-case/create-test-case",
      ],
      [
        "List Testcase",
        "List",
        "Testcase",
        "list_testcase",
        "/api/v1/test-case/list",
      ],
      [
        "List Testcase With Project",
        "List",
        "Testcase",
        "list_testcase_project",
        "/api/v1/test-case/list/:id",
      ],
      [
        "List Testcase Manage",
        "List",
        "Testcase",
        "list_testcase_manage",
        "/api/v1/test-case/list/manage",
      ],
      [
        "Update Testcase",
        "Update",
        "Testcase",
        "update_testcase",
        "/api/v1/test-case/update-test-case/:id",
      ],
      [
        "Delete Testcase",
        "Delete",
        "Testcase",
        "delete_testcase",
        "/api/v1/test-case/delete-test-case/:id",
      ],
      [
        "Get Testcase By Id",
        "Get By Id",
        "Testcase",
        "get_by_id_testcase",
        "/api/v1/test-case/:id",
      ],
      [
        "Import Test Cases",
        "Import",
        "Testcase",
        "import_testcase",
        "/api/v1/test-case/import",
      ],
      [
        "Generate Test Case",
        "Generate",
        "Testcase",
        "generate_testcase",
        "/api/v1/test-case/generate-test-case",
      ],
      [
        "Save Generated Test Case",
        "Save",
        "Testcase",
        "save_testcase",
        "/api/v1/test-case/save-ai-generated-test-case",
      ],
      [
        "Delete Test Case Attachment",
        "Delete",
        "Testcase",
        "delete_attachment",
        "/api/v1/test-case/:id/delete-attachment/:id",
      ],

      // Role permissions
      [
        "Create role",
        "Create",
        "Role",
        "create_role",
        "/api/v1/roles/create-role",
      ],
      [
        "Update role",
        "Update",
        "Role",
        "update_role",
        "/api/v1/roles/update-role/:id",
      ],
      ["List Role", "List", "Role", "list_role", "/api/v1/roles"],
      ["List Roles", "List", "Role", "list_roles", "/api/v1/roles/list"],
      [
        "Get Role By Id",
        "Get By Id",
        "Role",
        "get_by_id_roles",
        "/api/v1/roles/:id",
      ],
      ["Get Role", "Get", "Role", "get_role", "/api/v1/roles/get-role/:id"],
      [
        "Delete Role",
        "Delete",
        "Role",
        "delete_roles",
        "/api/v1/roles/delete-role/:id",
      ],

      // Permission permissions
      [
        "Create Permission",
        "Create",
        "Permission",
        "create_permission",
        "/api/v1/permissions/create-permission",
      ],
      [
        "Update Permission",
        "Update",
        "Permission",
        "update_permission",
        "/api/v1/permissions/update-permission/:id",
      ],
      [
        "Delete Permission",
        "Delete",
        "Permission",
        "delete_permission",
        "/api/v1/permissions/delete-permission/:id",
      ],
      [
        "Get Permissions",
        "Get",
        "Permission",
        "get_permissions",
        "/api/v1/permissions",
      ],
      [
        "Get All Permissions",
        "Get All",
        "Permission",
        "get_all_permissions",
        "/api/v1/permissions/getAllPermissions",
      ],
      [
        "Get Role Permission By RoleId",
        "Get",
        "Permission",
        "get_role_permission",
        "/api/v1/permissions/getRolePermissionByRoleId/:id",
      ],

      // Role Permission permissions
      [
        "Create Role Permission",
        "Create",
        "RolePermission",
        "create_role_permission",
        "/api/v1/role-permissions/create-rolepermission",
      ],
      [
        "Update Role Permission",
        "Update",
        "RolePermission",
        "update_role_permission",
        "/api/v1/role-permissions/update-rolepermission/:id",
      ],
      [
        "Get Role Permissions",
        "Get",
        "RolePermission",
        "get_role_permissions",
        "/api/v1/role-permissions",
      ],
      [
        "Revoke Permission",
        "Revoke",
        "RolePermission",
        "revoke_permission",
        "/api/v1/role-permissions/revoke-permission/:id",
      ],

      // Test Priority permissions
      [
        "List Test Priority",
        "List",
        "TestPriority",
        "list_test_priority",
        "/api/v1/test-priority/list",
      ],

      // API Test Runner permissions
      [
        "Create Collection",
        "Create",
        "Collection",
        "create_collection",
        "/api/v1/api-test-runner/create-collection",
      ],
      [
        "Get Collections By Project",
        "Get",
        "Collection",
        "get_collections_project",
        "/api/v1/api-test-runner/get-all-collection/:id",
      ],
      [
        "Get Collection Details",
        "Get",
        "Collection",
        "get_collection_details",
        "/api/v1/api-test-runner/get-single-collection/:id",
      ],
      [
        "Update Collection",
        "Update",
        "Collection",
        "update_collection",
        "/api/v1/api-test-runner/update-collection/:id",
      ],
      [
        "Delete Collection",
        "Delete",
        "Collection",
        "delete_collection",
        "/api/v1/api-test-runner/:id",
      ],
      [
        "API Send Request",
        "Send",
        "Collection",
        "api_send_request",
        "/api/v1/api-test-runner/api-send-request",
      ],
      [
        "Update Save API Request",
        "Update",
        "Collection",
        "update_save_request",
        "/api/v1/api-test-runner/update-save-api-request/:id",
      ],

      // Tags permissions
      ["Create Tag", "Create", "Tags", "create_tag", "/api/v1/tags/create-tag"],
      [
        "Update Tag",
        "Update",
        "Tags",
        "update_tag",
        "/api/v1/tags/update-tag/:id",
      ],
      [
        "Delete Tag",
        "Delete",
        "Tags",
        "delete_tag",
        "/api/v1/tags/delete-tag/:id",
      ],
      ["Get Tag By Id", "Get", "Tags", "get_tag", "/api/v1/tags/:id"],
      ["List All Tags", "List", "Tags", "list_tags", "/api/v1/tags"],

      // API Test Execute permissions
      [
        "Create Test Runner",
        "Create",
        "TestExecute",
        "create_test_runner",
        "/api/v1/apiTestExecute/create-test-runner",
      ],
      [
        "Get Test Runners",
        "Get",
        "TestExecute",
        "get_test_runners",
        "/api/v1/apiTestExecute/get-test-runner",
      ],
      [
        "Get Test Runner Details",
        "Get",
        "TestExecute",
        "get_test_runner_details",
        "/api/v1/apiTestExecute/get-test-runner/:id",
      ],
      [
        "Assign Test Cases",
        "Assign",
        "TestExecute",
        "assign_test_cases",
        "/api/v1/apiTestExecute/assign-test-cases",
      ],
      [
        "Get Test Runner With Test Cases",
        "Get",
        "TestExecute",
        "get_test_runner_cases",
        "/api/v1/apiTestExecute/assign-test-cases/:id",
      ],
      [
        "Update Test Case Status",
        "Update",
        "TestExecute",
        "update_test_case_status",
        "/api/v1/apiTestExecute/test-runners/test-cases/status",
      ],
      [
        "Update Test Runner",
        "Update",
        "TestExecute",
        "update_test_runner",
        "/api/v1/apiTestExecute/test-runners/:id",
      ],
      [
        "Delete Test Runner",
        "Delete",
        "TestExecute",
        "delete_test_runner",
        "/api/v1/apiTestExecute/test-runners/:id",
      ],
      [
        "Create Test Runner Result",
        "Create",
        "TestExecute",
        "create_test_runner_result",
        "/api/v1/apiTestExecute/test-runner-result",
      ],
      [
        "Get Test Runner Result",
        "Get",
        "TestExecute",
        "get_test_runner_result",
        "/api/v1/apiTestExecute/test-runner-result/:id",
      ],
    ];

    for (const [
      displayName,
      moduleName,
      mainModule,
      subModuleName,
      routeName,
    ] of permissionData) {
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
        await queryInterface.bulkUpdate("permission", record, {
          id: existing.id,
        });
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
    const routeNames = permissionData.map(([, , , , route]) => route);
    await queryInterface.bulkDelete("permission", {
      route_name: routeNames,
    });
  },
};