"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const statuses = [
      {
        slug: "new",
        name: "New",
      },
      {
        slug: "in-progress",
        name: "In-progress",
      },
      {
        slug: "retest",
        name: "Retest",
      },
      {
        slug: "closed",
        name: "Closed",
      },
    ];

    const now = new Date();

    for (const status of statuses) {
      const [existingStatus] = await queryInterface.sequelize.query(
        `SELECT id FROM defect_status WHERE slug = :slug LIMIT 1`,
        {
          replacements: { slug: status.slug },
          type: Sequelize.QueryTypes.SELECT,
        }
      );

      if (existingStatus) {
        await queryInterface.bulkUpdate(
          "defect_status",
          {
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
    }
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete("defect_status", {
      slug: ["new", "in-progress", "retest", "closed"],
    });
  },
};
