"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const priorities = [
      { name: "Low", slug: "low" },
      { name: "Medium", slug: "medium" },
      { name: "High", slug: "high" },
    ];

    const now = new Date();

    for (const priority of priorities) {
      const [existing] = await queryInterface.sequelize.query(
        `SELECT id FROM defect_priority WHERE slug = :slug LIMIT 1`,
        {
          replacements: { slug: priority.slug },
          type: Sequelize.QueryTypes.SELECT,
        }
      );

      if (existing) {
        await queryInterface.bulkUpdate(
          "defect_priority",
          {
            name: priority.name,
            updated_at: now,
          },
          { id: existing.id }
        );
      } else {
        await queryInterface.bulkInsert("defect_priority", [
          {
            ...priority,
            created_by: 1,
            created_at: now,
            updated_at: now,
          },
        ]);
      }
    }
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete("defect_priority", {
      slug: ["low", "medium", "high"],
    });
  },
};
