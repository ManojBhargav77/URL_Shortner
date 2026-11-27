const express = require('express')
const bcrypt = require('bcryptjs')
const prisma = require('../db/client')
const { getCachedSlugData, cacheSlugData, deleteCachedSlug } = require('../services/redis')
const { captureClick } = require('../services/clickWorker')

const router = express.Router()

// GET /:slug - Redis-first redirection
router.get('/:slug', async (req, res, next) => {
  try {
    const { slug } = req.params

    // 1. Check Redis cache first to bypass DB entirely on cache hit
    const cached = await getCachedSlugData(slug)
    if (cached) {
      if (cached.protected) {
        return res.redirect(302, `${process.env.CLIENT_ORIGIN}/p/${slug}`)
      }
      captureClick(req, cached.id)
      return res.redirect(302, cached.url)
    }

    // 2. Cache miss: Query PostgreSQL
    const record = await prisma.url.findUnique({ where: { slug } })

    if (!record) {
      return res.status(404).json({ error: 'Short link not found' })
    }

    // Cache destination payload: { id, url, protected }
    const cachePayload = {
      id: record.id,
      url: record.originalUrl,
      protected: !!record.passwordHash,
    }
    await cacheSlugData(slug, cachePayload)

    // Protected link — send browser to password gate UI
    if (record.passwordHash) {
      return res.redirect(302, `${process.env.CLIENT_ORIGIN}/p/${slug}`)
    }

    // Unprotected — record click and redirect immediately
    captureClick(req, record.id)
    return res.redirect(302, record.originalUrl)
  } catch (err) {
    next(err)
  }
})

// POST /api/verify/:slug — verify password and redirect
router.post('/api/verify/:slug', async (req, res, next) => {
  try {
    const { slug } = req.params
    const { password } = req.body

    if (!password) {
      return res.status(400).json({ error: 'Password is required' })
    }

    const record = await prisma.url.findUnique({ where: { slug } })

    if (!record) {
      return res.status(404).json({ error: 'Short link not found' })
    }

    if (!record.passwordHash) {
      captureClick(req, record.id)
      return res.json({ url: record.originalUrl })
    }

    const valid = await bcrypt.compare(password, record.passwordHash)
    if (!valid) {
      return res.status(401).json({ error: 'Incorrect password' })
    }

    captureClick(req, record.id)
    return res.json({ url: record.originalUrl })
  } catch (err) {
    next(err)
  }
})

module.exports = router
