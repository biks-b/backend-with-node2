// redis.js - Redis client setup
import { createClient } from 'redis';

const client = createClient({
  url: 'redis://localhost:6379' // default
  // For auth: redis://username:password@localhost:6379
});

client.on('error', (err) => console.error('Redis error:', err));
client.on('connect', () => console.log('Redis connected'));

await client.connect();

export default client;