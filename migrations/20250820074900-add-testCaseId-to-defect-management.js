"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("defect_management", "test_case_id", {
      type: Sequelize.BIGINT,
      allowNull: true,
      defaultValue: null,
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn("defect_management", "test_case_id");
  },
};
