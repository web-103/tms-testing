"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("api_requests", {
      id: {
        type: Sequelize.BIGINT,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      name: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      method: {
        type: Sequelize.ENUM("GET", "POST", "PUT", "DELETE", "PATCH"),
        allowNull: false,
      },
      url: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      headers: {
        type: Sequelize.JSON,
        allowNull: true,
      },
      body: {
        type: Sequelize.JSON,
        allowNull: true,
      },
      collection_id: {
        type: Sequelize.BIGINT,
        allowNull: false,
        references: {
          model: "collections",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      created_by: {
        type: Sequelize.BIGINT,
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
      response_body: {
        type: Sequelize.JSON,
        allowNull: true,
      },
      response_status: {
        type: Sequelize.BIGINT,
        allowNull: true,
      },
      response_time: {
        type: Sequelize.BIGINT,
        allowNull: true,
      },
      response_size: {
        type: Sequelize.BIGINT,
        allowNull: true,
      },
      is_save: {
        type: Sequelize.BOOLEAN, // or DataTypes.JSON if supported
        allowNull: false,
        defaultValue: false,
      },
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("api_requests");
  },
};
