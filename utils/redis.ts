const asyncRedis = require("async-redis");
const client = asyncRedis.createClient({
  port: process.env.REDIS_PORT, // replace with your port
  host: process.env.REDIS_HOST, // replace with your hostanme or IP address
  password: process.env.REDIS_PASSWORD, // replace with your password
});

export const getClientData = () => {
  console.log("Get client data  ", client.get("demo"));
};
