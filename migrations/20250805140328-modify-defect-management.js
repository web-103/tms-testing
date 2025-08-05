"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.removeColumn("defect_management", "assignee_id");

    await queryInterface.addColumn("defect_management", "assign_user", {
      type: Sequelize.ARRAY(Sequelize.INTEGER),
      allowNull: true,
    });

    await queryInterface.addColumn("defect_management", "defect_identifier", {
      type: Sequelize.STRING,
      allowNull: true,
    });

    await queryInterface.addColumn("defect_management", "environment", {
      type: Sequelize.STRING,
      allowNull: true,
    });

    await queryInterface.sequelize.query(`
      DO $$ BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_type typ
          JOIN pg_enum enum ON enum.enumtypid = typ.oid
          WHERE typ.typname = 'enum_defect_management_status' AND enum.enumlabel = 'Fixed'
        ) THEN
          ALTER TYPE "enum_defect_management_status" ADD VALUE 'Fixed';
        END IF;
      END $$;
    `);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn("defect_management", "assign_user");
    await queryInterface.removeColumn("defect_management", "defect_identifier");
    await queryInterface.removeColumn("defect_management", "environment");

    await queryInterface.addColumn("defect_management", "assignee_id", {
      type: Sequelize.BIGINT,
      allowNull: false,
      references: {
        model: "users",
        key: "id",
      },
    });
  },
};
