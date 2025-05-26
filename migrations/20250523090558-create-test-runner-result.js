"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("test_runner_result", {
      id: {
        type: Sequelize.BIGINT,
        autoIncrement: true,
        primaryKey: true,
      },
      created_by: {
        type: Sequelize.BIGINT,
        allowNull: false,
        references: {
          model: "users",
          key: "id",
        },
        onDelete: "CASCADE",
      },
      test_runner_id: {
        type: Sequelize.BIGINT,
        allowNull: false,
        references: {
          model: "test_runners",
          key: "id",
        },
        onDelete: "CASCADE",
      },
      project_id: {
        type: Sequelize.BIGINT,
        allowNull: false,
        references: {
          model: "project",
          key: "id",
        },
        onDelete: "CASCADE",
      },
      total_test_case: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
      },
      pass_test_case: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
      },
      failed_test_case: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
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
        defaultValue: null,
      },
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("test_runner_result");
  },
};
