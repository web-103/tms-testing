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
        description: "Super Admin",
      },
      {
        name: "Client Admin",
        slug: "client_admin",
        is_active: true,
        description: "Client Admin",
      },
      {
        name: "QA",
        slug: "qa",
        is_active: true,
        description: "QA",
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
