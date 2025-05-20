"use strict";
/** @type {import('sequelize-cli').Migration} */

module.exports = {
  async up(queryInterface, Sequelize) {
    // Seed a single role
    const roles = [
      {
        name: "Super Admin",
        slug: "super_admin",
        is_active: true,
        description: "Has full access to all system features",
      },
      {
        name: "Client Admin",
        slug: "client_admin",
        is_active: true,
        description: "Can manage users (QA) and settings",
      },
      {
        name: "QA",
        slug: "qa_user",
        is_active: true,
        description: "Can test features and report bugs",
      },
    ];
    for (const role of roles) {
      const [existingRole] = await queryInterface.sequelize.query(
        `SELECT id FROM roles WHERE slug = :label LIMIT 1`,
        {
          replacements: { label: role.slug },
          type: Sequelize.QueryTypes.SELECT,
        }
      );

      if (existingRole) {
        await queryInterface.bulkUpdate(
          "roles",
          {
            is_active: true,
            name: role.name,
            description: role.description,
          },
          { id: existingRole.id }
        );
      } else {
        await queryInterface.bulkInsert("roles", [role]);
      }
    }
  },

  async down(queryInterface, Sequelize) {
    // Remove the seeded role
    return queryInterface.bulkDelete(
      "roles",
      {
        name: "Super Admin",
      },
      {}
    );
  },
};
