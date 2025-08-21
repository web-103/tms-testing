module.exports = {
  async up(queryInterface, Sequelize) {
    const permissionData = [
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
        "Delete plans",
        "Delete",
        "Plans",
        "delete_plans",
        "/api/v1/plans/delete-plan/:id",
      ],
      ["List plans", "List", "Plans", "list_plans", "/api/v1/plans"],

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
      ["List Roles", "List", "Role", "list_roles", "/api/v1/roles/list"],
      ["Get Role", "Get", "Role", "get_role", "/api/v1/roles/get-role/:id"],
      [
        "Delete Role",
        "Delete",
        "Role",
        "delete_roles",
        "/api/v1/roles/delete-role/:id",
      ],
      [
        "Get All Permissions",
        "Get All",
        "Permission",
        "get_all_permissions",
        "/api/v1/permissions/getAllPermissions",
      ],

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

      // API Test Runner permissions (Collections)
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

      // API Test Execute permissions (Test Runner)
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
        "Update Test Case Status",
        "Update",
        "TestExecute",
        "update_test_case_status",
        "/api/v1/apiTestExecute/test-runners/test-cases/status",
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
      [
        "Delete Test Runner",
        "Delete",
        "TestExecute",
        "delete_test_runner",
        "/api/v1/apiTestExecute/test-runners/:id",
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
        "Generate QA Report",
        "Generate",
        "Users",
        "generate_qa_report",
        "/api/v1/users/qa/generate-report",
      ],
      [
        "Resend Verification Link",
        "Resend",
        "Users",
        "resend_verification",
        "/api/v1/users/resend-email-verification",
      ],

      // Test Script permissions
      [
        "Generate Test Script",
        "Generate",
        "TestScript",
        "generate_test_script",
        "/api/v1/test-script/generate",
      ],
      [
        "Save Test Script",
        "Save",
        "TestScript",
        "save_test_script",
        "/api/v1/test-script/save",
      ],

      // UI Execution
      [
        "List UI Executions",
        "List",
        "UIExecution",
        "ui_execution_list",
        "/api/v1/ui-execution/list",
      ],
      [
        "View UI Execution",
        "View",
        "UIExecution",
        "ui_execution_view",
        "/api/v1/ui-execution/:id",
      ],
      [
        "Execute UI Test",
        "Execute",
        "UIExecution",
        "ui_execution_execute",
        "/api/v1/ui-execution/execute/:id",
      ],
      [
        "Delete UI Execution",
        "Delete",
        "UIExecution",
        "ui_execution_delete",
        "/api/v1/ui-execution/delete/:id",
      ],

      // Wiki permissions
      [
        "Create Wiki",
        "Create",
        "Wiki",
        "create_wiki",
        "/api/v1/wiki/create-wiki",
      ],
      [
        "Update Wiki",
        "Update",
        "Wiki",
        "update_wiki",
        "/api/v1/wiki/update-wiki/:id",
      ],
      [
        "Delete Wiki",
        "Delete",
        "Wiki",
        "delete_wiki",
        "/api/v1/wiki/delete-wiki/:id",
      ],
      ["View Wiki", "View", "Wiki", "get_by_id_wiki", "/api/v1/wiki/:id"],

      // Environment permissions
      [
        "Create Environment",
        "Create",
        "Environment",
        "create_environment",
        "/api/v1/environment/create",
      ],
      [
        "Update Environment",
        "Update",
        "Environment",
        "update_environment",
        "/api/v1/environment/update/:id",
      ],
      [
        "Delete Environment",
        "Delete",
        "Environment",
        "delete_environment",
        "/api/v1/environment/delete/:id",
      ],
      [
        "View Environment",
        "View",
        "Environment",
        "get_by_id_environment",
        "/api/v1/environment/:id",
      ],

      // Request permissions
      [
        "Create Request",
        "Create",
        "Request",
        "create_request",
        "/api/v1/request/create",
      ],
      [
        "Update Request",
        "Update",
        "Request",
        "update_request",
        "/api/v1/request/update/:id",
      ],
      [
        "Delete Request",
        "Delete",
        "Request",
        "delete_request",
        "/api/v1/request/delete/:id",
      ],
      [
        "View Request",
        "View",
        "Request",
        "get_by_id_request",
        "/api/v1/request/:id",
      ],
      [
        "Send Request",
        "Send",
        "Request",
        "send_request",
        "/api/v1/request/send",
      ],

      // Defect permissions
      [
        "Create Defect",
        "Create",
        "Defect",
        "create_defect",
        "/api/v1/defect/create",
      ],
      [
        "Update Defect",
        "Update",
        "Defect",
        "update_defect",
        "/api/v1/defect/update/:id",
      ],
      [
        "Delete Defect",
        "Delete",
        "Defect",
        "delete_defect",
        "/api/v1/defect/delete/:id",
      ],
      [
        "View Defect",
        "View",
        "Defect",
        "get_by_id_defect",
        "/api/v1/defect/:id",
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
          { ...record, created_at: new Date() },
        ]);
      }
    }
  },

  async down(queryInterface, Sequelize) {
    const routeNames = [
      // Projects
      "/api/v1/projects/create-project",
      "/api/v1/projects/update-project/:id",
      "/api/v1/projects/delete-project/:id",
      "/api/v1/projects/:id",
      "/api/v1/projects",

      // Tags
      "/api/v1/tags/create-tag",
      "/api/v1/tags/update-tag/:id",
      "/api/v1/tags/delete-tag/:id",
      "/api/v1/tags/:id",
      "/api/v1/tags",

      // Plans
      "/api/v1/plans/create-plan",
      "/api/v1/plans/update-plan/:id",
      "/api/v1/plans/delete-plan/:id",
      "/api/v1/plans",

      // Roles
      "/api/v1/roles/create-role",
      "/api/v1/roles/update-role/:id",
      "/api/v1/roles/list",
      "/api/v1/roles/get-role/:id",
      "/api/v1/roles/delete-role/:id",
      "/api/v1/permissions/getAllPermissions",

      // Module
      "/api/v1/module/create-module",
      "/api/v1/module",
      "/api/v1/module/:id",
      "/api/v1/module/update-module/:id",
      "/api/v1/module/delete-module/:id",

      // Testcase
      "/api/v1/test-case/create-test-case",
      "/api/v1/test-case/list",
      "/api/v1/test-case/update-test-case/:id",
      "/api/v1/test-case/delete-test-case/:id",
      "/api/v1/test-case/:id",
      "/api/v1/test-case/import",
      "/api/v1/test-case/generate-test-case",
      "/api/v1/test-case/save-ai-generated-test-case",

      // Collections
      "/api/v1/api-test-runner/create-collection",
      "/api/v1/api-test-runner/get-all-collection/:id",
      "/api/v1/api-test-runner/get-single-collection/:id",
      "/api/v1/api-test-runner/update-collection/:id",
      "/api/v1/api-test-runner/:id",
      "/api/v1/api-test-runner/api-send-request",
      "/api/v1/api-test-runner/update-save-api-request/:id",

      // TestExecute
      "/api/v1/apiTestExecute/create-test-runner",
      "/api/v1/apiTestExecute/get-test-runner",
      "/api/v1/apiTestExecute/test-runners/test-cases/status",
      "/api/v1/apiTestExecute/test-runner-result",
      "/api/v1/apiTestExecute/test-runner-result/:id",
      "/api/v1/apiTestExecute/test-runners/:id",

      // Users
      "/api/v1/users/create-user",
      "/api/v1/users/update-user/:id",
      "/api/v1/users/delete-user/:id",
      "/api/v1/users/:id",
      "/api/v1/users",
      "/api/v1/users/qa/generate-report",
      "/api/v1/users/resend-email-verification",

      // Test Script
      "/api/v1/test-script/generate",
      "/api/v1/test-script/save",

      // UI Execution
      "/api/v1/ui-execution/list",
      "/api/v1/ui-execution/:id",
      "/api/v1/ui-execution/execute/:id",
      "/api/v1/ui-execution/delete/:id",

      // Wiki
      "/api/v1/wiki/create-wiki",
      "/api/v1/wiki/update-wiki/:id",
      "/api/v1/wiki/delete-wiki/:id",
      "/api/v1/wiki/:id",

      // Environment
      "/api/v1/environment/create",
      "/api/v1/environment/update/:id",
      "/api/v1/environment/delete/:id",
      "/api/v1/environment/:id",

      // Request
      "/api/v1/request/create",
      "/api/v1/request/update/:id",
      "/api/v1/request/delete/:id",
      "/api/v1/request/:id",
      "/api/v1/request/send",

      // Defect
      "/api/v1/defect/create",
      "/api/v1/defect/update/:id",
      "/api/v1/defect/delete/:id",
      "/api/v1/defect/:id",
    ];

    await queryInterface.bulkDelete("permission", { route_name: routeNames });
  },
};
