'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('jira_integrations', {
      id: {
        type: Sequelize.BIGINT,
        autoIncrement: true,
        primaryKey: true,
      },
      user_id: {
        type: Sequelize.BIGINT,
        allowNull: false,
      },
      project_id: {
        type: Sequelize.BIGINT,
        allowNull: true,
      },
      jira_project_id: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      jira_base_url: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      jira_email: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      status:{
        type: Sequelize.BOOLEAN,
        allowNull: false,
      },
      jira_api_token: {
        type: Sequelize.TEXT, 
        allowNull: false,
      },
      created_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updated_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      deleted_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
    });
  },

  down: async (queryInterface) => {
    await queryInterface.dropTable('jira_integrations');
  },
};
