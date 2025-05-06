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
        slug: "pass",
        value: "Pass",
      },
      {
        slug: "blocked",
        value: "Blocked",
      },
      {
        slug: "fail",
        value: "Fail",
      },
      {
        slug: "shipped",
        value: "Shipped",
      },
    ];

    for (const tag of tags) {
      const [existingRole] = await queryInterface.sequelize.query(
        `SELECT id FROM result_status WHERE slug = :label LIMIT 1`,
        {
          replacements: { label: tag.slug },
          type: Sequelize.QueryTypes.SELECT,
        }
      );

      if (existingRole) {
        await queryInterface.bulkUpdate(
          "result_status",
          {
            is_active: true,
            value: tag.value,
          },
          { id: existingRole.id }
        );
      } else {
        await queryInterface.bulkInsert("result_status", [tag]);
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
