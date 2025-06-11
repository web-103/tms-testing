'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.sequelize.query(`
      DO $$ 
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_testcases_status') THEN
          CREATE TYPE enum_testcases_status AS ENUM ('Published', 'Pass', 'Fail', 'Deprecated', 'Blocked');
        END IF;
      END$$;

      ALTER TYPE "enum_testcases_status" ADD VALUE IF NOT EXISTS 'Skipped';
    `);
  },

  down: async (queryInterface, Sequelize) => {
    // WARNING: PostgreSQL does not support removing values from ENUMs easily
    // This is a non-reversible migration unless you recreate the ENUM type
    // Here’s a workaround for rollback (optional, advanced):

    await queryInterface.sequelize.query(`
      -- Rename the old type
      ALTER TYPE "enum_testcases_status" RENAME TO "enum_testcases_status_old";

      -- Create new type without 'Skipped'
      CREATE TYPE "enum_testcases_status" AS ENUM ('Published', 'Pass', 'Fail', 'Deprecated', 'Blocked');

      -- Alter the column to use the new type
      ALTER TABLE "TestCases"
        ALTER COLUMN "status" TYPE "enum_testcases_status"
        USING "status"::text::"enum_testcases_status";

      -- Drop the old type
      DROP TYPE "enum_testcases_status_old";
    `);
  }
};
