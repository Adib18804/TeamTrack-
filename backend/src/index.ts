import 'dotenv/config'
import cors from 'cors'
import express from 'express'
import rateLimit from 'express-rate-limit'
import helmet from 'helmet'
import { healthRouter } from './routes/health.js'
import { teamsRouter } from './routes/teams.js'

const app = express()
const port = Number(process.env.PORT ?? 10000)

const allowedOrigins = (process.env.ALLOWED_ORIGINS ?? 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean)

app.set('trust proxy', 1)

app.use(helmet())
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true)
      const normalized = origin.replace(/\/+$/, '')
      if (allowedOrigins.includes('*') || allowedOrigins.includes(normalized)) {
        return callback(null, true)
      }
      return callback(new Error(`CORS blocked origin: ${origin}`))
    },
    credentials: true,
  })
)

app.use(
  rateLimit({
    windowMs: 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
  })
)

app.use(express.json({ limit: '1mb' }))

app.use(healthRouter)
app.use('/api', teamsRouter)

app.get('/', (_req, res) => {
  res.json({
    service: 'TeamTracks API',
    status: 'running',
    health: '/health',
  })
})

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (err.message.startsWith('CORS blocked')) {
    res.status(403).json({ error: err.message })
    return
  }
  console.error('[teamtracks-api error]', err.message)
  res.status(500).json({ error: 'Internal server error' })
})

const server = app.listen(port, () => {
  console.log(`TeamTracks API listening on port ${port}`)
})

process.on('SIGTERM', () => {
  server.close(() => {
    process.exit(0)
  })
})
