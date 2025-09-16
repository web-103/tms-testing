"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const now = new Date();

    const userEmail = "superadmin@yopmail.com";

    const [existingUser] = await queryInterface.sequelize.query(
      `SELECT id FROM users WHERE email = :email LIMIT 1`,
      {
        replacements: { email: userEmail },
        type: Sequelize.QueryTypes.SELECT,
      }
    );

    if (!existingUser) {
      await queryInterface.bulkInsert("users", [
        {
          first_name: "Super",
          last_name: "Admin",
          email: userEmail,
          password:
            "$2b$10$tPrGPHfoSfzcpXffHbkPD.uH9aBM/G8PDXRXQUTWNFeeE4lvtCGHq",
          role_id: 1,
          is_active: true,
          is_verified: true,
          verification_token: null,
          verification_token_expiry: null,
          forgot_token: null,
          forgot_token_expiry: null,
          created_at: now,
          updated_at: now,
          deleted_at: null,
          phone_number: "",
          client_id: null,
          created_by: null,
          user_type: "super_admin",
          unique_identifier: "SUID-01",
          company_name: "Tech Corp",
          industry: "Software",
          plan_type: "free",
          socket_id: null,
          organization_id: "ORGID-1",
        },
      ]);
    }
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete("users", {
      email: "superadmin@yopmail.com",
    });
  },
};
