"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("collections", "github_repo", {
      type: Sequelize.STRING,
      allowNull: true,
    });
    await queryInterface.addColumn("collections", "github_sourcebranch", {
      type: Sequelize.STRING,
      allowNull: true,
    });
    await queryInterface.addColumn("collections", "github_branch", {
      type: Sequelize.STRING,
      allowNull: true,
    });
    await queryInterface.addColumn("collections", "github_token_response", {
      type: Sequelize.JSON,
      allowNull: true,
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn("collections", "github_repo");
    await queryInterface.removeColumn("collections", "github_sourcebranch");
    await queryInterface.removeColumn("collections", "github_branch");
    await queryInterface.removeColumn("collections", "github_token_response");
  },
};
