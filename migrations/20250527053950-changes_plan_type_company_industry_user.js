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
      queryInterface.addColumn("users", "company_name", {
        type: Sequelize.STRING,
        allowNull: true,
      }),

      queryInterface.addColumn("users", "industry", {
        type: Sequelize.STRING,
        allowNull: true,
      }),


      queryInterface.addColumn("user_plans", "plan_type", {
        type: Sequelize.ENUM("free", "trial", "paid"),
        allowNull: true,
        field: "plan_type",
        defaultValue: "free",
      }),

      queryInterface.addColumn("user_plans", "is_paid", {
        type: Sequelize.BOOLEAN,
        allowNull: true,
        field: "is_paid",
        defaultValue: false,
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
    await Promise.all([
      queryInterface.removeColumn("users", "company_name"),
      queryInterface.removeColumn("users", "industry"),
      queryInterface.removeColumn("user_plans", "plan_type"),
      queryInterface.removeColumn("user_plans", "is_paid")

    ]);
  }
};
