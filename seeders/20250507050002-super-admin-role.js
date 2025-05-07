"use strict";
/** @type {import('sequelize-cli').Migration} */

module.exports = {
  async up(queryInterface, Sequelize) {
    // Seed a single role
    return queryInterface.bulkInsert(
      "roles",
      [
        {
          name: "Super Admin",
          description: "Can manage teams and projects",
          is_active: true,
          created_at: new Date(),
          updated_at: new Date(),
        },
      ],
      {}
    );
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
