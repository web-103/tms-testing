'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.sequelize.query(`
      ALTER TYPE "enum_test_case_status" ADD VALUE IF NOT EXISTS 'Skipped';
    `);
  },

  down: async (queryInterface, Sequelize) => {
    console.warn("Cannot safely remove 'Skipped' from enum_test_cases_status");
  }
};
