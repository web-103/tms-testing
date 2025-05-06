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
        slug: "smoke",
        value: "Smoke",
      },
      {
        slug: "regression",
        value: "Regression",
      },
      {
        slug: "unit_case",
        value: "Unit Case",
      },
    ];

    for (const tag of tags) {
      const [existingRole] = await queryInterface.sequelize.query(
        `SELECT id FROM tags WHERE slug = :label LIMIT 1`,
        {
          replacements: { label: tag.slug },
          type: Sequelize.QueryTypes.SELECT,
        }
      );

      if (existingRole) {
        await queryInterface.bulkUpdate(
          "tags",
          {
            is_active: true,
            value: tag.value,
          },
          { id: existingRole.id }
        );
      } else {
        await queryInterface.bulkInsert("tags", [tag]);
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
