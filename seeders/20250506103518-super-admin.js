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
    // return queryInterface.bulkInsert('users', [
    //   {
    //     first_name: 'Super',
    //     last_name: 'Admin',
    //     email: 'rahul.n@moontechnolabs.com',
    //     password: '$2b$10$tPrGPHfoSfzcpXffHbkPD.uH9aBM/G8PDXRXQUTWNFeeE4lvtCGHq',  //Test@123
    //     role_id: 1,
    //     is_active: true,
    //     is_verified: true,
    //     created_at: new Date(),
    //     updated_at: new Date(),
    //   },
    //   {
    //     first_name: 'Normal',
    //     last_name: 'User',
    //     email: 'rahul.n+2@moontechnolabs.com',
    //     password: '$2b$10$tPrGPHfoSfzcpXffHbkPD.uH9aBM/G8PDXRXQUTWNFeeE4lvtCGHq',  //Test@123
    //     role_id: 2,
    //     is_active: true,
    //     is_verified: true,
    //     created_at: new Date(),
    //     updated_at: new Date(),
    //   },
    // ]);
  },

  async down(queryInterface, Sequelize) {
    /**
     * Add commands to revert seed here.
     *
     * Example:
     * await queryInterface.bulkDelete('People', null, {});
     */
    return queryInterface.bulkDelete(
      "Users",
      {
        email: "rahul.n@moontechnolabs.com",
      },
      {}
    );
  },
};
