"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn(
      "test_runner_test_cases_history",
      "test_case_status",
      {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: "Published",
      }
    );
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn(
      "test_runner_test_cases_history",
      "test_case_status"
    );
  },
};
