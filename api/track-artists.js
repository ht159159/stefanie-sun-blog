// Vercel Serverless Function：用 KKBOX 歌曲 ID 反查歌手 ID，替舊的播放清單補上歌手連結
// 部署後路徑為 /api/track-artists?ids=<歌曲ID>,<歌曲ID>

import { fetchTrackArtistIds } from './_lib/kkbox.js'

export default async function handler(req, res) {
  try {
    const data = await fetchTrackArtistIds(String(req.query.ids ?? '').split(','))
    res.status(200).json(data)
  } catch (err) {
    res.status(502).json({ error: err.message })
  }
}
