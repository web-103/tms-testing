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
  await queryInterface.sequelize.query(`
      UPDATE users SET company_name = 'Unknown Company' WHERE company_name IS NULL
    `);

    // Step 2: Alter column to disallow NULLs
    await queryInterface.changeColumn('users', 'company_name', {
      type: Sequelize.STRING,
      allowNull: false,
    });
  },

  async down (queryInterface, Sequelize) {
    /**
     * Add reverting commands here.
     *
     * Example:
     * await queryInterface.dropTable('users');
     */
     await queryInterface.changeColumn('users', 'company_name', {
      type: Sequelize.STRING,
      allowNull: true, 
    });
  }
};
