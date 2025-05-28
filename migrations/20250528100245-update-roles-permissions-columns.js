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
    await queryInterface.addColumn("roles_permissions", "permission_ids", {
      type: Sequelize.ARRAY(Sequelize.INTEGER),
      allowNull: true,
      defaultValue: [],
    });
    await queryInterface.removeColumn("roles_permissions", "permission_id");
  },

  async down(queryInterface, Sequelize) {
    /**
     * Add reverting commands here.
     *
     * Example:
     * await queryInterface.dropTable('users');
     */
    await queryInterface.addColumn("roles_permissions", "permission_id", {
      type: Sequelize.BIGINT,
      allowNull: false,
    });

    // Remove new column: permission_ids
    await queryInterface.removeColumn("roles_permissions", "permission_ids");
  },
};
