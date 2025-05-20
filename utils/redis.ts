// const asyncRedis = require("async-redis");
// const client = asyncRedis.createClient({
//   port: process.env.REDIS_PORT, // replace with your port
//   host: process.env.REDIS_HOST, // replace with your hostanme or IP address
//   password: process.env.REDIS_PASSWORD, // replace with your password
// });

import Redis from 'ioredis';

const redisClient = new Redis({
  host: process.env.REDIS_HOST ,
  port: Number(process.env.REDIS_PORT),
  password: process.env.REDIS_PASSWORD,
});

redisClient.on('connect', () => {
  console.log('Redis client connected');
});

redisClient.on('error', (err) => {
  console.error('Redis connection error:', err);
});

redisClient.on('ready', () => {
  console.log('Redis client ready to use');
});

export default redisClient;
