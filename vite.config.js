import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'
import { fetchChartData, fetchTrackArtistIds } from './api/_lib/kkbox.js'
import { fetchYtChartData } from './api/_lib/youtube.js'
import { fetchComboChartData } from './api/_lib/comboChart.js'
import { fetchArtistData } from './api/_lib/artist.js'

// 本機 `npm run dev` / `npm run preview` 用的 /api/charts 端點，
// 邏輯跟正式部署在 Vercel 上的 api/charts.js 共用同一份 api/_lib/kkbox.js
function kkboxChartsApi() {
  const handler = async (req, res) => {
    try {
      const territory = new URL(req.url, 'http://localhost').searchParams.get('territory') || 'TW'
      const data = await fetchChartData(territory)
      res.setHeader('Content-Type', 'application/json')
      res.setHeader('Cache-Control', 'no-store')
      res.end(JSON.stringify(data))
    } catch (err) {
      res.statusCode = 502
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify({ error: err.message }))
    }
  }

  return {
    name: 'kkbox-charts-api',
    configureServer(server) {
      server.middlewares.use('/api/charts', handler)
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api/charts', handler)
    }
  }
}

// 本機 `npm run dev` / `npm run preview` 用的 /api/yt-chart 端點，
// 邏輯跟正式部署在 Vercel 上的 api/yt-chart.js 共用同一份 api/_lib/youtube.js
function ytChartApi() {
  const handler = async (req, res) => {
    try {
      const regionCode = new URL(req.url, 'http://localhost').searchParams.get('regionCode') || 'TW'
      const data = await fetchYtChartData(regionCode)
      res.setHeader('Content-Type', 'application/json')
      res.setHeader('Cache-Control', 'no-store')
      res.end(JSON.stringify(data))
    } catch (err) {
      res.statusCode = 502
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify({ error: err.message }))
    }
  }

  return {
    name: 'yt-chart-api',
    configureServer(server) {
      server.middlewares.use('/api/yt-chart', handler)
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api/yt-chart', handler)
    }
  }
}

// 本機 `npm run dev` / `npm run preview` 用的 /api/combo-chart 端點，
// 邏輯跟正式部署在 Vercel 上的 api/combo-chart.js 共用同一份 api/_lib/comboChart.js
function comboChartApi() {
  const handler = async (req, res) => {
    try {
      const params = new URL(req.url, 'http://localhost').searchParams
      const chartType = params.get('chartType') || 'single'
      const category = params.get('category') || 'mandarin'
      const territory = params.get('territory') || 'TW'
      const data = await fetchComboChartData(chartType, category, territory)
      res.setHeader('Content-Type', 'application/json')
      res.setHeader('Cache-Control', 'no-store')
      res.end(JSON.stringify(data))
    } catch (err) {
      res.statusCode = 502
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify({ error: err.message }))
    }
  }

  return {
    name: 'combo-chart-api',
    configureServer(server) {
      server.middlewares.use('/api/combo-chart', handler)
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api/combo-chart', handler)
    }
  }
}

// 本機 `npm run dev` / `npm run preview` 用的 /api/artist 端點，
// 邏輯跟正式部署在 Vercel 上的 api/artist.js 共用同一份 api/_lib/artist.js
function artistApi() {
  const handler = async (req, res) => {
    res.setHeader('Content-Type', 'application/json')
    try {
      const params = new URL(req.url, 'http://localhost').searchParams
      const data = await fetchArtistData(params.get('id'), params.get('territory') || 'TW')
      res.setHeader('Cache-Control', 'no-store')
      res.end(JSON.stringify(data))
    } catch (err) {
      res.statusCode = err.status ?? 502
      res.end(JSON.stringify({ error: err.message }))
    }
  }

  return {
    name: 'artist-api',
    configureServer(server) {
      server.middlewares.use('/api/artist', handler)
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api/artist', handler)
    }
  }
}

// 本機 `npm run dev` / `npm run preview` 用的 /api/track-artists 端點，對應 api/track-artists.js
function trackArtistsApi() {
  const handler = async (req, res) => {
    res.setHeader('Content-Type', 'application/json')
    try {
      const ids = new URL(req.url, 'http://localhost').searchParams.get('ids') ?? ''
      res.end(JSON.stringify(await fetchTrackArtistIds(ids.split(','))))
    } catch (err) {
      res.statusCode = 502
      res.end(JSON.stringify({ error: err.message }))
    }
  }

  return {
    name: 'track-artists-api',
    configureServer(server) {
      server.middlewares.use('/api/track-artists', handler)
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api/track-artists', handler)
    }
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  // 只寫入有值的變數：對 process.env 指派 undefined 會變成字串 "undefined"，
  // 導致 redis.js 誤以為 UPSTASH_REDIS_REST_URL 有設定而不改用 KV_REST_API_URL
  const keys = [
    'KKBOX_CLIENT_ID',
    'KKBOX_CLIENT_SECRET',
    'YOUTUBE_API_KEY',
    'UPSTASH_REDIS_REST_URL',
    'UPSTASH_REDIS_REST_TOKEN',
    'KV_REST_API_URL',
    'KV_REST_API_TOKEN'
  ]
  for (const key of keys) {
    if (env[key]) process.env[key] = env[key]
  }

  return {
    plugins: [vue(), kkboxChartsApi(), ytChartApi(), comboChartApi(), artistApi(), trackArtistsApi()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url))
      }
    },
    css: {
      preprocessorOptions: {
        scss: {
          additionalData: `@use "@/assets/styles/_variables.scss" as *;`
        }
      }
    }
  }
})
