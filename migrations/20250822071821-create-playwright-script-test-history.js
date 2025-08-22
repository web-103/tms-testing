"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("playwright_script_test_histories", {
      id: {
        type: Sequelize.BIGINT,
        autoIncrement: true,
        primaryKey: true,
      },
      created_by: {
        type: Sequelize.BIGINT,
        allowNull: true,
      },
      playwright_script_test_ids: {
        type: Sequelize.ARRAY(Sequelize.BIGINT),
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
      },
      pass_test_case: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
      },
      failed_test_case: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
      },
      skipped_test_case: {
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
      },
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("playwright_script_test_histories");
  },
};
