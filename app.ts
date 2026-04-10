import express, {Request, Response, NextFunction} from 'express';
import {prisma} from './lib/prisma'
import session from 'express-session';
// import client from './redisSetup';
import {RedisStore} from 'connect-redis';

const app = express();

// redis.js - Redis client setup
import { createClient } from 'redis';

const client = createClient({
  url: 'redis://redis:6379' // default
  // For auth: redis://username:password@localhost:6379
});

client.on('error', (err) => console.error('Redis error:', err));
client.on('connect', () => console.log('Redis connected'));

await client.connect();

export default client;

// 2. Initialize Store
const redisStore = new RedisStore({
  client: client,
  prefix: "sess:", // Optional: prefixes keys in Redis for organization
});

app.use(session({
  store: redisStore,
  secret: 'your-very-secure-secret', // Use an environment variable in production
  resave: false,               // Don't save session if unmodified
  saveUninitialized: false,    // Don't create session until something is stored
  cookie: {
    secure: false,             // Set to true if using HTTPS
    httpOnly: true,            // Prevents client-side JS from reading the cookie
    maxAge: 1000 * 60 * 60 * 24 // 1 day expiration
  }
}));

// Cache middleware
const cache = (ttl = 120) => async (req : Request, res: Response, next: NextFunction) => {
  const key = `cache:${req.originalUrl}`;

  try {
    const cached = await client.get(key);
    if (cached) {
      console.log('Cache HIT');
      return res.json(JSON.parse(cached));
    }
    
    // Override res.json to auto-cache the response
    const originalJson = res.json.bind(res);

    res.json = (data) => {
      client.setEx(key, ttl, JSON.stringify(data));
      return originalJson(data);
    };

    next();
  } catch (err) {
    next(); // fail gracefully
  }
};

app.get('/api/dashboard', (req, res)=>{
    console.log("this is userID", req.session.userId);
    res.send("hi form dashboard");
})

app.get('/api/login', cache(20), (req,res)=> {
    req.session.userId = 1;
    res.json({message: "Login successfull"})
})

// Apply cache middleware to route (caches for 60s)
app.get('/api/products', cache(),  async (req, res) => {
  const products = await prisma.product.findMany();
  res.json(products);
});

app.listen(3000, () => {
    console.log('app is running!');
})