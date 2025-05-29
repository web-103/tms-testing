"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("audit_trail", {
      id: {
        autoIncrement: true,
        type: Sequelize.BIGINT,
        allowNull: false,
        primaryKey: true,
      },
      action_type: {
        type: Sequelize.ENUM("changeEmail", "deleteUser"),
        allowNull: false,
      },
      action_made_by: {
        type: Sequelize.BIGINT,
        allowNull: false,
      },
      action_taken_for: {
        type: Sequelize.BIGINT,
        allowNull: false,
      },
      old_email: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      new_email: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      action_reason: {
        type: Sequelize.STRING(255),
        allowNull: true,
        defaultValue: null,
      },
      created_at: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
      deleted_at: {
        type: Sequelize.DATE,
      },
      updated_at: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("audit_trail");
  },
};
