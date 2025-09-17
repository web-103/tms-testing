"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    /**
     * Add altering commands here.
     *
     * Example:
     * await queryInterface.createTable('users', { id: Sequelize.INTEGER });
     */
    await queryInterface.createTable("api_runner_histories", {
      id: {
        type: Sequelize.BIGINT,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false,
      },
      project_id: {
        type: Sequelize.BIGINT,
        allowNull: false,
        references: {
          model: "project",
          key: "id",
        },
      },
      total_test_case: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
        allowNull: true,
      },
      pass_test_case: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
        allowNull: true,
      },
      failed_test_case: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
        allowNull: true,
      },
      skipped_test_case: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
        allowNull: true,
      },
      created_by: {
        type: Sequelize.BIGINT,
        allowNull: true,
        references: {
          key: "id",
          model: "users",
        },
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
      file_path: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
    });
  },

  async down(queryInterface, Sequelize) {

    await queryInterface.dropTable("api_runner_histories");
  },
};
