// Vercel Serverless Function：KKBOX 歌手資料，避免 Client Secret 曝露在前端
// 部署後路徑為 /api/artist?id=<KKBOX 歌手 ID>

import { fetchArtistData } from './_lib/artist.js'

export default async function handler(req, res) {
  try {
    const data = await fetchArtistData(req.query.id, req.query.territory || 'TW')
    // 歌手資料很少變動，讓 Vercel CDN 快取 1 小時
    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=600')
    res.status(200).json(data)
  } catch (err) {
    res.status(err.status ?? 502).json({ error: err.message })
  }
}
