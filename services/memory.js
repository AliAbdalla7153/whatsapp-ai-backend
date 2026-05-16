const Redis = require('ioredis');
require('dotenv').config();

let redis;

try {
  redis = new Redis(process.env.REDIS_URL, {
    tls: {
      rejectUnauthorized: false,
    },
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
    lazyConnect: false,
    retryStrategy: (times) => {
      if (times > 3) {
        console.error('Redis max retries reached, giving up');
        return null;
      }
      return Math.min(times * 200, 1000);
    },
  });

  redis.on('connect', () => {
    console.log('Redis connected');
  });

  redis.on('error', (err) => {
    console.error('Redis error:', err.message);
  });

} catch (error) {
  console.error('Redis initialization error:', error.message);
  redis = null;
}

async function getHistory(phoneNumberId, customerPhone) {
  if (!redis) return [];
  try {
    const key = `conv:${phoneNumberId}:${customerPhone}`;
    const data = await redis.get(key);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('getHistory exception:', error.message);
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
    console.error('saveHistory exception:', error.message);
  }
}

module.exports = { getHistory, saveHistory };