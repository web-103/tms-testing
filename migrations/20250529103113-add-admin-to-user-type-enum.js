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
      DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_users_user_type') THEN
          CREATE TYPE "enum_users_user_type" AS ENUM ('super_admin', 'client_admin', 'qa_user', 'admin');
        ELSE
          ALTER TYPE "enum_users_user_type" ADD VALUE IF NOT EXISTS 'admin';
        END IF;
      END $$;
    `);
  },

  async down (queryInterface, Sequelize) {
    /**
     * Add reverting commands here.
     *
     * Example:
     * await queryInterface.dropTable('users');
     */
    await queryInterface.sequelize.query(`
      CREATE TYPE "enum_users_user_type_new" AS ENUM ('super_admin', 'client_admin', 'qa_user');

      ALTER TABLE "users"
      ALTER COLUMN "user_type" TYPE "enum_users_user_type_new"
      USING "user_type"::text::"enum_users_user_type_new";

      DROP TYPE "enum_users_user_type";

      ALTER TYPE "enum_users_user_type_new" RENAME TO "enum_users_user_type";
    `);
  }
};
