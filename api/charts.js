// Vercel Serverless Function：即時代打 KKBOX Charts API，避免 Client Secret 曝露在前端
// 部署後路徑為 /api/charts

import { fetchChartData } from './_lib/kkbox.js'

export default async function handler(req, res) {
  try {
    const territory = req.query.territory || 'TW'
    const data = await fetchChartData(territory)
    // 讓 Vercel CDN 快取 10 分鐘，重複請求不必再跑 function；過期後先回舊資料、背景更新
    res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=300')
    res.status(200).json(data)
  } catch (err) {
    res.status(502).json({ error: err.message })
  }
}
