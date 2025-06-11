"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    /**
     * Add altering commands here.
     *
     * Add new enum value 'AITestCaseError' to enum_audit_trail_action_type
     */
    await queryInterface.sequelize.query(`
      ALTER TYPE "enum_audit_trail_action_type"
      ADD VALUE IF NOT EXISTS 'AITestCaseError';
    `);
  },

  async down(queryInterface, Sequelize) {
    /**
     * Add reverting commands here.
     *
     * Note: PostgreSQL does not support removing enum values directly.
     * This is a no-op or log-only.
     */
    console.warn("Cannot revert enum value addition in PostgreSQL.");
  },
};
