"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("users", "socket_id", {
      type: Sequelize.STRING,
      allowNull: true,
      defaultValue: null,
      field: "socket_id",
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn("users", "socket_id");
  },
};
