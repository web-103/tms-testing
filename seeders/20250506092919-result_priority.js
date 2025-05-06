"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    /**
     * Add seed commands here.
     *
     * Example:
     * await queryInterface.bulkInsert('People', [{
     *   name: 'John Doe',
     *   isBetaMember: false
     * }], {});
     */
    const tags = [
      {
        slug: "low",
        value: "Low",
      },
      {
        slug: "medium",
        value: "Medium",
      },
      {
        slug: "high",
        value: "High",
      },
    ];

    for (const tag of tags) {
      const [existingRole] = await queryInterface.sequelize.query(
        `SELECT id FROM test_priority WHERE slug = :label LIMIT 1`,
        {
          replacements: { label: tag.slug },
          type: Sequelize.QueryTypes.SELECT,
        }
      );

      if (existingRole) {
        await queryInterface.bulkUpdate(
          "test_priority",
          {
            is_active: true,
            value: tag.value,
          },
          { id: existingRole.id }
        );
      } else {
        await queryInterface.bulkInsert("test_priority", [tag]);
      }
    }
  },

  async down(queryInterface, Sequelize) {
    /**
     * Add commands to revert seed here.
     *
     * Example:
     * await queryInterface.bulkDelete('People', null, {});
     */
  },
};
