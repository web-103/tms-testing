'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    /**
     * Add altering commands here.
     *
     * Example:
     * await queryInterface.createTable('users', { id: Sequelize.INTEGER });
     */
    await Promise.all([
      queryInterface.addColumn("project", "organization_id", {
        type: Sequelize.STRING,
        allowNull: true,
      })
      ,
      queryInterface.addColumn("tags", "organization_id", {
        type: Sequelize.STRING,
        allowNull: true,
      }),
      queryInterface.addColumn("roles", "organization_id", {
        type: Sequelize.STRING,
        allowNull: true,
      })
    ]);
  },

  async down(queryInterface, Sequelize) {
    /**
     * Add reverting commands here.
     *
     * Example:
     * await queryInterface.dropTable('users');
     */
    await Promise.all([
      queryInterface.removeColumn("project", "organization_id"),
      queryInterface.removeColumn("tags", "organization_id"),
      queryInterface.removeColumn("roles", "organization_id")])
  }
};
