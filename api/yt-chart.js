// Vercel Serverless Function：即時代打 YouTube Data API v3，避免 API Key 曝露在前端
// 部署後路徑為 /api/yt-chart

import { fetchYtChartData } from './_lib/youtube.js'

export default async function handler(req, res) {
  try {
    const regionCode = req.query.regionCode || 'TW'
    const data = await fetchYtChartData(regionCode)
    // 讓 Vercel CDN 快取 10 分鐘，重複請求不必再跑 function；過期後先回舊資料、背景更新
    res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=300')
    res.status(200).json(data)
  } catch (err) {
    res.status(502).json({ error: err.message })
  }
}
