"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn(
      "playwright_script_test_histories", // table name
      "file_path", // column name in DB
      {
        type: Sequelize.TEXT,
        allowNull: true,
      }
    );
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn(
      "playwright_script_test_histories", // table name
      "file_path" // column name in DB
    );
  },
};
