/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await Promise.all([
      queryInterface.addColumn("plan", "features", {
        type: Sequelize.JSON,
        allowNull: true,
        defaultValue: {},
      }),

      queryInterface.addColumn("plan", "price", {
        type: Sequelize.STRING,
        allowNull: true,
        defaultValue: "0"
      }),
    ]);

    await queryInterface.removeColumn("plan", "number_of_project");
    await queryInterface.removeColumn("plan", "number_of_testcases");
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn("plan", "features");
    await queryInterface.removeColumn("plan", "price");

    await queryInterface.addColumn("plan", "number_of_project", {
      type: Sequelize.INTEGER,
      allowNull: true,
    });

    await queryInterface.addColumn("plan", "number_of_testcases", {
      type: Sequelize.INTEGER,
      allowNull: true,
    });
  }
};
