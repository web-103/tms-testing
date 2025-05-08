'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    /**
     * Add altering commands here.
     *
     * Example:
     * await queryInterface.createTable('users', { id: Sequelize.INTEGER });
     */
    await Promise.all([
      queryInterface.addColumn('modules', 'module_identifier', {
        type: Sequelize.STRING,
        allowNull: true,
      }),
      queryInterface.addColumn('test_suites', 'testsuite_identifier', {
        type: Sequelize.STRING,
        allowNull: true,
      }),
    ]);
  },

  async down (queryInterface, Sequelize) {
    /**
     * Add reverting commands here.
     *
     * Example:
     * await queryInterface.dropTable('users');
     */
    await Promise.all([
      queryInterface.removeColumn('modules', 'module_identifier'),
      queryInterface.removeColumn('test_suites', 'testsuite_identifier'),
    ]);
  }
};
