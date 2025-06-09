'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('test_runner_result', 'blocked_test_case', {
      type: Sequelize.INTEGER,
      defaultValue: 0,
    });

    await queryInterface.addColumn('test_runner_result', 'skipped_test_case', {
      type: Sequelize.INTEGER,
      defaultValue: 0,
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('test_runner_result', 'blocked_test_case');
    await queryInterface.removeColumn('test_runner_result', 'skipped_test_case');
  }
};
