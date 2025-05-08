"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("test_case", "actual_result", {
      type: Sequelize.TEXT,
      allowNull: true,
    });

    await queryInterface.addColumn("test_case", "test_case_identifier", {
      type: Sequelize.TEXT,
      allowNull: true,
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn("test_case", "actual_result");
    await queryInterface.removeColumn("test_case", "test_case_identifier");
  },
};
