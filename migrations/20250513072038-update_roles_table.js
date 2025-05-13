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
    return Promise.all([
      queryInterface.addColumn("roles", "display_register", {
        type: Sequelize.BOOLEAN,
        allowNull: true,
        default: false,
      }),
      queryInterface.addColumn("roles", "display_login", {
        type: Sequelize.BOOLEAN,
        allowNull: true,
        default: false,
      }),
    ]);
  },

  async down(queryInterface, Sequelize) {
    /**
     * Add reverting commands here.
     *
     * Example:
     * await queryInterface.dropTable('users');
     */
  },
};
