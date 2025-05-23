"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.changeColumn("test_case", "tags_id", {
      type: Sequelize.BIGINT,
      allowNull: true,
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.changeColumn("test_case", "tags_id", {
      type: Sequelize.BIGINT,
      allowNull: false,
    });
  },
};
