"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    return queryInterface.bulkInsert(
      "roles",
      [
        {
          name: "Super Admin",
          description: "Has full access to all system features",
          is_active: true,
          created_at: new Date(),
          updated_at: new Date(),
          slug: "super_admin",
        },
        {
          name: "Client Admin",
          description: "Can manage users (QA) and settings",
          is_active: true,
          created_at: new Date(),
          updated_at: new Date(),
          slug: "client_admin",
        },
        {
          name: "QA",
          description: "Can test features and report bugs",
          is_active: true,
          created_at: new Date(),
          updated_at: new Date(),
          slug: "qa",
        },
      ],
      {}
    );
  },

  async down(queryInterface, Sequelize) {
    return queryInterface.bulkDelete(
      "roles",
      {
        name: {
          [Sequelize.Op.in]: ["Super Admin", "Client Admin", "QA"],
        },
      },
      {}
    );
  },
};
