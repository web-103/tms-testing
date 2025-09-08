"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn("test_case", "old_test_case_type", {
      type: Sequelize.ENUM("MANUAL", "AI", "IMPORTED", "AUTOMATED"),
      allowNull: true,
      defaultValue: "MANUAL",
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn("test_case", "old_test_case_type");

    await queryInterface.sequelize.query(
      'DROP TYPE IF EXISTS "enum_test_case_old_test_case_type";'
    );
  },
};
