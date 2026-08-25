// 共用的 Upstash Redis client，供 youtube.js / comboChart.js 快取用
// 透過 Vercel Marketplace 裝 Upstash 時，環境變數可能是 UPSTASH_REDIS_REST_* 或舊版 KV_REST_API_* 命名，兩種都相容

import { Redis } from '@upstash/redis'

const redisUrl = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN

export const redis = redisUrl && redisToken ? new Redis({ url: redisUrl, token: redisToken }) : null

// 距離下一個台北時間 00:00 還有幾秒，讓「每日快取」在台北午夜整點過期，而不是從呼叫當下算滿 24 小時
const TAIPEI_OFFSET_MS = 8 * 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

export function secondsUntilNextMidnightTaipei() {
  const msIntoTaipeiDay = (Date.now() + TAIPEI_OFFSET_MS) % DAY_MS
  return Math.round((DAY_MS - msIntoTaipeiDay) / 1000)
}
