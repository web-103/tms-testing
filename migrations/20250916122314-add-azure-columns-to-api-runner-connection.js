"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn(
      "api_runner_connection",
      "azure_project_id",
      {
        type: Sequelize.STRING,
        allowNull: true,
      }
    );

    await queryInterface.addColumn("api_runner_connection", "azure_repo_name", {
      type: Sequelize.STRING,
      allowNull: true,
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn(
      "api_runner_connection",
      "azure_project_id"
    );
    await queryInterface.removeColumn(
      "api_runner_connection",
      "azure_repo_name"
    );
  },
};
