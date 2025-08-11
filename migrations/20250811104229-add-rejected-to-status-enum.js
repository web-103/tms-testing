"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(`
      DO $$ BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_type typ
          JOIN pg_enum enum ON enum.enumtypid = typ.oid
          WHERE typ.typname = 'enum_defect_management_status' AND enum.enumlabel = 'Rejected'
        ) THEN
          ALTER TYPE "enum_defect_management_status" ADD VALUE 'Rejected';
        END IF;
      END $$;
    `);
  },

  async down(queryInterface, Sequelize) {
    console.warn(
      "Enum values cannot be removed in PostgreSQL via ALTER TYPE. Manual intervention required."
    );
  },
};
