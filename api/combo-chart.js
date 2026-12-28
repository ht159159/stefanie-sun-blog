// Vercel Serverless Function：KKBOX 排行榜 + YouTube 搜尋比對，避免 Client Secret / API Key 曝露在前端
// 部署後路徑為 /api/combo-chart?chartType=single|new&category=mandarin|western

import { fetchComboChartData } from './_lib/comboChart.js'

export default async function handler(req, res) {
  try {
    const chartType = req.query.chartType || 'single'
    const category = req.query.category || 'mandarin'
    const territory = req.query.territory || 'TW'
    const data = await fetchComboChartData(chartType, category, territory)
    // 讓 Vercel CDN 快取 10 分鐘，重複請求不必再跑 function；有歌配對失敗時只快取 1 分鐘，額度恢復後能盡快補上 MV
    const hasFailure = data.tracks.some((t) => t.videoIdError)
    res.setHeader(
      'Cache-Control',
      hasFailure ? 's-maxage=60' : 's-maxage=600, stale-while-revalidate=300'
    )
    res.status(200).json(data)
  } catch (err) {
    res.status(502).json({ error: err.message })
  }
}
