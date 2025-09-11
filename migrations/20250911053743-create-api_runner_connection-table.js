"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable("api_runner_connection", {
      id: {
        type: Sequelize.BIGINT,
        primaryKey: true,
        autoIncrement: true,
      },
      user_id: {
        type: Sequelize.BIGINT,
        allowNull: false,
      },
      collection_id: {
        type: Sequelize.BIGINT,
        allowNull: false,
      },
      project_id: {
        type: Sequelize.BIGINT,
        allowNull: false,
      },
      github_repo: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      github_sourcebranch: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      github_branch: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      github_token_response: {
        type: Sequelize.JSON,
        allowNull: true,
      },
      connection_type: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
      deleted_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable("api_runner_connection");
  },
};
