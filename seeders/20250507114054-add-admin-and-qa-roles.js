"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    return queryInterface.bulkInsert(
      "roles",
      [
        {
          name: "Client Admin",
          description: "Can manage users(QA) and settings",
          is_active: true,
          created_at: new Date(),
          updated_at: new Date(),
        },
        {
          name: "User",
          description: "Can test features and report bugs",
          is_active: true,
          created_at: new Date(),
          updated_at: new Date(),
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
          [Sequelize.Op.in]: ["Admin", "QA"],
        },
      },
      {}
    );
  },
};
