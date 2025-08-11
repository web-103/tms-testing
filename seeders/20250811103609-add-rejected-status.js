"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const status = {
      slug: "rejected",
      name: "Rejected",
    };

    const now = new Date();

    const [existingStatus] = await queryInterface.sequelize.query(
      `SELECT id FROM defect_status WHERE slug = :slug OR name = :name LIMIT 1`,
      {
        replacements: { slug: status.slug, name: status.name },
        type: Sequelize.QueryTypes.SELECT,
      }
    );

    if (existingStatus) {
      await queryInterface.bulkUpdate(
        "defect_status",
        {
          slug: status.slug,
          name: status.name,
          updated_at: now,
        },
        { id: existingStatus.id }
      );
    } else {
      await queryInterface.bulkInsert("defect_status", [
        {
          ...status,
          created_by: 1,
          created_at: now,
          updated_at: now,
        },
      ]);
    }
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete("defect_status", {
      slug: "rejected",
    });
  },
};
