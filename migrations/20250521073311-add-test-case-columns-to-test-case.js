"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_test_case_test_case_type') THEN
          CREATE TYPE "enum_test_case_test_case_type" AS ENUM ('MANUAL','AI','IMPORTED');
        END IF;
      END$$;
    `);

    return Promise.all([
      queryInterface.addColumn("test_case", "test_case_type", {
        type: Sequelize.ENUM("MANUAL", "AI", "IMPORTED"),
        allowNull: true,
        field: "test_case_type",
      }),
      queryInterface.addColumn("test_case", "test_case_result", {
        type: Sequelize.TEXT,
        allowNull: true,
        field: "test_case_result",
      }),
      queryInterface.addColumn("test_case", "test_code_result", {
        type: Sequelize.TEXT,
        allowNull: true,
        field: "test_code_result",
      }),
    ]);
  },

  async down(queryInterface, Sequelize) {
    return Promise.all([
      queryInterface.removeColumn("test_case", "test_case_type"),
      queryInterface.removeColumn("test_case", "test_case_result"),
      queryInterface.removeColumn("test_case", "test_code_result"),
      queryInterface.sequelize.query(
        `DROP TYPE IF EXISTS "enum_test_case_test_case_type";`
      ),
    ]);
  },
};
