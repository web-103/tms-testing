"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn("wiki_pages", "project_id", {
      type: Sequelize.BIGINT,
      allowNull: true,
      references: {
        model: "project",
        key: "id",
      },
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn("wiki_pages", "project_id");
  },
};
