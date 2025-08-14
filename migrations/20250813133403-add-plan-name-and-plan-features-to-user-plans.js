"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("user_plans", "planName", {
      type: Sequelize.STRING(100),
      allowNull: true,
    });

    await queryInterface.addColumn("user_plans", "planFeatures", {
      type: Sequelize.JSON,
      allowNull: true,
      defaultValue: {},
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn("user_plans", "planName");
    await queryInterface.removeColumn("user_plans", "planFeatures");
  },
};
