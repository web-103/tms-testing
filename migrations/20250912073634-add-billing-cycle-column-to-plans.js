"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn("plan", "billing_cycle", {
      type: Sequelize.STRING(25),
      allowNull: true,
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn("plan", "billing_cycle");
  },
};
