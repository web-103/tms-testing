"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const severities = [
      {
        slug: "minor",
        name: "Minor",
      },
      {
        slug: "major",
        name: "Major",
      },
      {
        slug: "critical",
        name: "Critical",
      },
    ];

    const now = new Date();

    for (const severity of severities) {
      const [existingRecord] = await queryInterface.sequelize.query(
        `SELECT id FROM defect_severity WHERE slug = :slug LIMIT 1`,
        {
          replacements: { slug: severity.slug },
          type: Sequelize.QueryTypes.SELECT,
        }
      );

      if (existingRecord) {
        await queryInterface.bulkUpdate(
          "defect_severity",
          {
            name: severity.name,
            updated_at: now,
          },
          { id: existingRecord.id }
        );
      } else {
        await queryInterface.bulkInsert("defect_severity", [
          {
            ...severity,
            created_by: 1,
            created_at: now,
            updated_at: now,
          },
        ]);
      }
    }
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete("defect_severity", {
      slug: ["minor", "major", "critical"],
    });
  },
};
