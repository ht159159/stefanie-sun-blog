// 共用的 Upstash Redis client，供 youtube.js / comboChart.js 快取用
// 透過 Vercel Marketplace 裝 Upstash 時，環境變數可能是 UPSTASH_REDIS_REST_* 或舊版 KV_REST_API_* 命名，兩種都相容

import { Redis } from '@upstash/redis'

// 第一次用到時才建立 client，而不是在 import 時就讀環境變數：
// vite.config.js 是先 import 這支檔案、之後才在 defineConfig 裡把 .env 寫進 process.env，
// 若在 import 時建立，本機 dev 會永遠拿到 null，所有請求都直接打 YouTube API
let client

export function getRedis() {
  if (client !== undefined) return client
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN
  client = url && token ? new Redis({ url, token }) : null
  if (!client) console.warn('[redis] 未設定 Upstash 環境變數，快取停用，每次請求都會直接打外部 API')
  return client
}

// 距離下一個台北時間 00:00 還有幾秒，讓「每日快取」在台北午夜整點過期，而不是從呼叫當下算滿 24 小時
const TAIPEI_OFFSET_MS = 8 * 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

export function secondsUntilNextMidnightTaipei() {
  const msIntoTaipeiDay = (Date.now() + TAIPEI_OFFSET_MS) % DAY_MS
  return Math.round((DAY_MS - msIntoTaipeiDay) / 1000)
}
