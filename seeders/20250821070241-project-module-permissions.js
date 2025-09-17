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
        "View Project",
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
      ["List All Tags", "List", "Tags", "list_tags", "/api/v1/tags"],

      // Plans permissions
      [
        "Create Plan",
        "Create",
        "Plans",
        "create_plans",
        "/api/v1/plans/create-plan",
      ],
      [
        "Update Plan",
        "Update",
        "Plans",
        "update_plans",
        "/api/v1/plans/update-plan/:id",
      ],
      [
        "Delete Plan",
        "Delete",
        "Plans",
        "delete_plans",
        "/api/v1/plans/delete-plan/:id",
      ],
      ["List plans", "List", "Plans", "list_plans", "/api/v1/plans"],

      // Role permissions
      [
        "Create Role",
        "Create",
        "Role & Permissions",
        "create_role",
        "/api/v1/roles/create-role",
      ],
      [
        "Update Role",
        "Update",
        "Role & Permissions",
        "update_role",
        "/api/v1/roles/update-role/:id",
      ],
      [
        "List Roles",
        "List",
        "Role & Permissions",
        "list_roles",
        "/api/v1/roles/list",
      ],
      [
        "View Role",
        "Get",
        "Role & Permissions",
        "get_role",
        "/api/v1/roles/get-role/:id",
      ],
      [
        "Delete Role",
        "Delete",
        "Role & Permissions",
        "delete_roles",
        "/api/v1/roles/delete-role/:id",
      ],
      [
        "View All Permissions",
        "Get All",
        "Role & Permissions",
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
        "View Module",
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

      // Test Case Management permissions
      [
        "Create Test Case",
        "Create",
        "Test Case Management",
        "create_testcase",
        "/api/v1/test-case/create-test-case",
      ],
      [
        "List Test Case",
        "List",
        "Test Case Management",
        "list_testcase",
        "/api/v1/test-case/list",
      ],
      [
        "Update Test Case",
        "Update",
        "Test Case Management",
        "update_testcase",
        "/api/v1/test-case/update-test-case/:id",
      ],
      [
        "Delete Test Case",
        "Delete",
        "Test Case Management",
        "delete_testcase",
        "/api/v1/test-case/delete-test-case/:id",
      ],
      [
        "View Test Case",
        "Get By Id",
        "Test Case Management",
        "get_by_id_testcase",
        "/api/v1/test-case/:id",
      ],
      [
        "Import Test Cases",
        "Import",
        "Test Case Management",
        "import_testcase",
        "/api/v1/test-case/import",
      ],
      [
        "Generate AI Test Case",
        "Generate",
        "AI Test Generation",
        "generate_testcase",
        "/api/v1/test-case/generate-test-case",
      ],
      [
        "Save AI Generated Test Case",
        "Save",
        "AI Test Generation",
        "save_testcase",
        "/api/v1/test-case/save-ai-generated-test-case",
      ],
      [
        "Regenerate AI Test Case",
        "Save",
        "AI Test Generation",
        "regenerate_ai_test_case",
        "/api/v1/test-case/re-generate-test-case",
      ],
      [
        "Edit AI Test Case",
        "Save",
        "AI Test Generation",
        "update_ai_test_case",
        "/api/v1/test-case/update_ai_test_case",
      ],

      // API Test Runner permissions (Collections)
      [
        "Create Collection",
        "Create",
        "API Runner",
        "create_collection",
        "/api/v1/api-test-runner/create-collection",
      ],
      [
        "List Collections",
        "Get",
        "API Runner",
        "get_collections_project",
        "/api/v1/api-test-runner/get-all-collection/:id",
      ],
      [
        "Update Collection",
        "Update",
        "API Runner",
        "update_collection",
        "/api/v1/api-test-runner/update-collection/:id",
      ],
      [
        "Delete Collection",
        "Delete",
        "API Runner",
        "delete_collection",
        "/api/v1/api-test-runner/:id",
      ],
      [
        "API Send Request",
        "Send",
        "API Runner",
        "api_send_request",
        "/api/v1/api-test-runner/api-send-request",
      ],
      [
        "Save API Request",
        "Update",
        "API Runner",
        "update_save_request",
        "/api/v1/api-test-runner/update-save-api-request/:id",
      ],

      // Environment permissions
      [
        "Create Environment",
        "Create",
        "API Runner",
        "create_environment",
        "/api/v1/environment/create",
      ],
      [
        "Update Environment",
        "Update",
        "API Runner",
        "update_environment",
        "/api/v1/environment/update/:id",
      ],
      [
        "Delete Environment",
        "Delete",
        "API Runner",
        "delete_environment",
        "/api/v1/environment/delete/:id",
      ],

      // Request permissions
      [
        "Create Request",
        "Create",
        "API Runner",
        "create_request",
        "/api/v1/request/create",
      ],
      [
        "Delete Request",
        "Delete",
        "API Runner",
        "delete_request",
        "/api/v1/request/delete/:id",
      ],
      [
        "Export Collection",
        "Export",
        "API Runner",
        "export_collection",
        "/api/v1/export-collection",
      ],

      // API Test Execute permissions (Test Runner)
      [
        "Create Test Suite",
        "Create",
        "Execute & Run",
        "create_test_runner",
        "/api/v1/apiTestExecute/create-test-runner",
      ],
      [
        "Update Test Case Status",
        "Update",
        "Execute & Run",
        "update_test_case_status",
        "/api/v1/apiTestExecute/test-runners/test-cases/status",
      ],
      [
        "Create Test Suite Result",
        "Create",
        "Execute & Run",
        "create_test_runner_result",
        "/api/v1/apiTestExecute/test-runner-result",
      ],
      [
        "List Test Runner",
        "Get",
        "Execute & Run",
        "get_test_runner_result",
        "/api/v1/apiTestExecute/test-runner-result/:id",
      ],
      [
        "Delete Test Suite",
        "Delete",
        "Execute & Run",
        "delete_test_runner",
        "/api/v1/apiTestExecute/test-runners/:id",
      ],
      [
        "Execute Test Suite",
        "Execute",
        "Execute & Run",
        "execute_testcase",
        "/api/v1/apiTestExecute/test-runners/:id/execute",
      ],
      [
        "Update Test Suite",
        "Execute",
        "Execute & Run",
        "update_test_runner",
        "/api/v1/apiTestExecute/test-runners/:id/update",
      ],
      [
        "View Test Run",
        "Execute",
        "Execute & Run",
        "view_test_runner_result",
        "/api/v1/apiTestExecute/test-runners/:id/view",
      ],
      [
        "Delete Test Run",
        "Execute",
        "Execute & Run",
        "delete_test_runner_result",
        "/api/v1/apiTestExecute/test-runners/:id/delete",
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
        "View User",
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
        "Test Builder",
        "generate_test_script",
        "/api/v1/test-script/generate",
      ],
      [
        "Save Test Script",
        "Save",
        "Test Builder",
        "save_test_script",
        "/api/v1/test-script/save",
      ],

      // UI Execution
      [
        "List Executions",
        "List",
        "Execute Tests",
        "ui_execution_list",
        "/api/v1/ui-execution/list",
      ],
      [
        "View Execution",
        "View",
        "Execute Tests",
        "ui_execution_view",
        "/api/v1/ui-execution/:id",
      ],
      [
        "Execute Test",
        "Execute",
        "Execute Tests",
        "ui_execution_execute",
        "/api/v1/ui-execution/execute/:id",
      ],
      [
        "Update Execute Test",
        "Execute",
        "Execute Tests",
        "update_execution_execute",
        "/api/v1/ui-execution/update-execute/:id",
      ],
      [
        "Delete Execution",
        "Delete",
        "Execute Tests",
        "ui_execution_delete",
        "/api/v1/ui-execution/delete/:id",
      ],

      [
        "List Execution History",
        "List",
        "Execution History",
        "ui_execution_history_list",
        "/api/v1/ui-execution/history",
      ],
      [
        "Delete Execution History",
        "Delete",
        "Execution History",
        "ui_execution_history_delete",
        "/api/v1/ui-execution/history/delete/:id",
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

      // CICD
      [
        "Authenticate",
        "Create",
        "CI-CD Integration",
        "authenticate",
        "/api/v1/cicd/authenticate",
      ],
      [
        "Run Workflow",
        "Update",
        "CI-CD Integration",
        "run_workflow",
        "/api/v1/cicd/runworkflow",
      ],
      [
        "Run Collection",
        "Delete",
        "CI-CD Integration",
        "run_collection",
        "/api/v1/cicd/run-collection",
      ],
      [
        "Connect Repo",
        "Delete",
        "CI-CD Integration",
        "connect_collection",
        "/api/v1/cicd/connect-collection",
      ],
      [
        "Disconnect Repo",
        "Delete",
        "CI-CD Integration",
        "disconnect_collection",
        "/api/v1/cicd/disconnect-collection",
      ],
      [
        "Allow Commit & Push",
        "Delete",
        "CI-CD Integration",
        "commit_push",
        "/api/v1/cicd/commit-push",
      ],
      [
        "API Runner History",
        "Delete",
        "CI-CD Integration",
        "runner_history",
        "/api/v1/cicd/runner-history",
      ],

      // Defect permissions
      [
        "Create Defect",
        "Create",
        "Defect Management",
        "create_defect",
        "/api/v1/defect/create",
      ],
      [
        "Update Defect",
        "Update",
        "Defect Management",
        "update_defect",
        "/api/v1/defect/update/:id",
      ],
      [
        "Delete Defect",
        "Delete",
        "Defect Management",
        "delete_defect",
        "/api/v1/defect/delete/:id",
      ],
      [
        "View Defect",
        "View",
        "Defect Management",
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

      // Test Case Management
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
