const dotenv = require("dotenv");

// Load configuration from .env file
dotenv.config();

const { decrypt } = require("./decrypt");

module.exports = {
  host: decrypt(process.env.DB_HOST).data,
  port: decrypt(process.env.DB_PORT).data,
  username: decrypt(process.env.DB_USERNAME).data,
  password: decrypt(process.env.DB_PASSWORD).data,
  database: decrypt(process.env.DB_DATABASE).data,
  dialect: decrypt(process.env.DB_DIALECT).data,
  pool: {
    max: 5,
    min: 0,
    acquire: 30000,
    idle: 10000,
  },
};
