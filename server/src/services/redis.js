const Redis = require('ioredis')

const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
  lazyConnect: true,
  maxRetriesPerRequest: 1,
  retryStrategy(times) {
    // Stop retrying after 3 attempts — don't spam logs
    if (times > 3) return null
    return Math.min(times * 200, 1000)
  },
  reconnectOnError() {
    return false
  },
})

let redisAvailable = false

redis.on('connect', () => {
  redisAvailable = true
  console.log('[Redis] connected')
})

redis.on('error', (err) => {
  if (redisAvailable) {
    console.error('[Redis] connection error:', err.message)
  } else {
    redisAvailable = false
  }
})

redis.on('close', () => {
  if (redisAvailable) {
    console.warn('[Redis] unavailable — running without cache')
    redisAvailable = false
  }
})

const SLUG_TTL = 60 * 60 * 24 // 24 hours

async function cacheSlugData(slug, data) {
  if (!redisAvailable) return
  try {
    await redis.set(`slug:${slug}`, JSON.stringify(data), 'EX', SLUG_TTL)
  } catch {
    // Silently skip cache on failure
  }
}

async function getCachedSlugData(slug) {
  if (!redisAvailable) return null
  try {
    const raw = await redis.get(`slug:${slug}`)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

async function cacheSlug(slug, originalUrl) {
  return cacheSlugData(slug, { url: originalUrl, protected: false })
}

async function getCachedSlug(slug) {
  const data = await getCachedSlugData(slug)
  return data ? data.url : null
}

async function deleteCachedSlug(slug) {
  if (!redisAvailable) return
  try {
    await redis.del(`slug:${slug}`)
  } catch {
    // Silently skip
  }
}

module.exports = {
  redis,
  cacheSlug,
  getCachedSlug,
  cacheSlugData,
  getCachedSlugData,
  deleteCachedSlug,
}
