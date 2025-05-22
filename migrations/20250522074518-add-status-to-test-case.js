"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("test_case", "status", {
      type: Sequelize.ENUM(
        "Published",
        "Pass",
        "Fail",
        "Deprecated",
        "Blocked"
      ),
      allowNull: true,
      defaultValue: "Published",
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn("test_case", "status");
    await queryInterface.sequelize.query(
      'DROP TYPE IF EXISTS "enum_test_case_status";'
    );
  },
};
