"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    const now = new Date();
    const roleId = 2;
    const permissionIds = [
      14, 15, 18, 16, 17, 19, 56, 57, 58, 60, 59, 61, 62, 1, 2, 3, 5, 4, 20, 23,
      24, 21, 22, 25, 27, 28, 26, 29, 30, 32, 33, 34, 31, 47, 49, 48, 53, 51,
      55, 50, 54, 52, 35, 41, 44, 37, 42, 38, 43, 45, 36, 39, 40, 46, 63, 64,
      68, 69, 65, 66, 67, 71, 70, 75, 76, 77, 78, 72, 73, 74, 6, 7, 8, 9,
    ];

    const [existingEntry] = await queryInterface.sequelize.query(
      `SELECT id FROM roles_permissions WHERE role_id = :roleId LIMIT 1`,
      {
        replacements: { roleId },
        type: Sequelize.QueryTypes.SELECT,
      }
    );

    if (!existingEntry) {
      await queryInterface.bulkInsert("roles_permissions", [
        {
          role_id: roleId,
          is_active: true,
          created_at: now,
          updated_at: now,
          deleted_at: null,
          permission_ids: permissionIds,
        },
      ]);
    }
  },

  async down(queryInterface, Sequelize) {
    const roleId = 2;
    await queryInterface.bulkDelete("roles_permissions", { role_id: roleId });
  },
};
