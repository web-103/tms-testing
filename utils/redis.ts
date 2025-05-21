import Redis from 'ioredis';

const redisClient = new Redis({
  host: process.env.REDIS_HOST ,
  port: Number(process.env.REDIS_PORT),
  username: process.env.REDIS_USER,    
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
