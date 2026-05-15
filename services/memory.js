const Redis = require('ioredis');
require('dotenv').config();

let redis;

try {
  const isSsl = process.env.REDIS_URL && process.env.REDIS_URL.startsWith('rediss://');
  redis = new Redis(process.env.REDIS_URL, {
    tls: isSsl ? { rejectUnauthorized: false } : undefined,
    maxRetriesPerRequest: 3,
    enableReadyCheck: false,
    lazyConnect: false,
  });

  redis.on('connect', () => {
    console.log('Redis connected');
  });

  redis.on('error', (err) => {
    console.error('Redis error:', err.message);
  });

} catch (error) {
  console.error('Redis initialization error:', error);
  redis = null;
}

async function getHistory(phoneNumberId, customerPhone) {
  if (!redis) return [];
  try {
    const key = `conv:${phoneNumberId}:${customerPhone}`;
    const data = await redis.get(key);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('getHistory exception:', error);
    return [];
  }
}

async function saveHistory(phoneNumberId, customerPhone, userMsg, assistantMsg) {
  if (!redis) return;
  try {
    const key = `conv:${phoneNumberId}:${customerPhone}`;
    const history = await getHistory(phoneNumberId, customerPhone);
    
    history.push(userMsg, assistantMsg);
    
    const trimmedHistory = history.slice(-10);
    
    await redis.set(key, JSON.stringify(trimmedHistory), 'EX', 86400);
  } catch (error) {
    console.error('saveHistory exception:', error);
  }
}

module.exports = { getHistory, saveHistory };