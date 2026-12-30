// KKBOX Charts 抓取邏輯，供 api/charts.js（Vercel Function）與 vite.config.js（本機 dev）共用

const CHART_TITLE = '華語單曲日榜'
const TRACK_LIMIT = 10

export async function getAccessToken() {
  const res = await fetch('https://account.kkbox.com/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: process.env.KKBOX_CLIENT_ID,
      client_secret: process.env.KKBOX_CLIENT_SECRET
    })
  })
  if (!res.ok) throw new Error(`取得 token 失敗: ${res.status} ${await res.text()}`)
  const data = await res.json()
  return data.access_token
}

async function getCharts(accessToken, territory) {
  const res = await fetch(`https://api.kkbox.com/v1.1/charts?territory=${territory}`, {
    headers: { Authorization: `Bearer ${accessToken}` }
  })
  if (!res.ok) throw new Error(`取得排行榜清單失敗: ${res.status} ${await res.text()}`)
  return res.json()
}

async function getChartTracks(accessToken, playlistId, territory) {
  const res = await fetch(
    `https://api.kkbox.com/v1.1/charts/${playlistId}/tracks?territory=${territory}`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  )
  if (!res.ok) throw new Error(`取得排行榜歌曲失敗: ${res.status} ${await res.text()}`)
  return res.json()
}

// KKBOX API 只給專輯歌手、沒有單曲演唱者，合輯會是「Various Artists」；改用專輯名，顯示與搜尋 MV 都比較準
function isCompilation(album) {
  return /^various artists$/i.test(album.artist.name.trim())
}

function getArtistLabel(album) {
  return isCompilation(album) ? album.name : album.artist.name
}

// 合輯沒有歌手頁可連，回傳 null
function getArtistId(album) {
  return isCompilation(album) ? null : album.artist.id
}

const TRACK_IDS_LIMIT = 50

// 用歌曲 ID 反查歌手 ID，回傳 { 歌曲ID: 歌手ID 或 null }；查詢失敗的歌不會出現在結果裡
export async function fetchTrackArtistIds(ids, territory = 'TW') {
  const validIds = [...new Set(ids)].filter((id) => /^[\w-]{10,40}$/.test(id)).slice(0, TRACK_IDS_LIMIT)
  if (!validIds.length) return {}
  const accessToken = await getAccessToken()
  const entries = await Promise.all(
    validIds.map(async (id) => {
      try {
        const res = await fetch(`https://api.kkbox.com/v1.1/tracks/${id}?territory=${territory}`, {
          headers: { Authorization: `Bearer ${accessToken}` }
        })
        if (!res.ok) return null
        return [id, getArtistId((await res.json()).album)]
      } catch {
        return null
      }
    })
  )
  return Object.fromEntries(entries.filter(Boolean))
}

export async function fetchChartData(territory = 'TW', chartTitle = CHART_TITLE) {
  const accessToken = await getAccessToken()
  const charts = await getCharts(accessToken, territory)
  const target = charts.data.find((c) => c.title === chartTitle)
  if (!target) throw new Error(`找不到榜單：${chartTitle}`)

  const tracks = await getChartTracks(accessToken, target.id, territory)

  return {
    chartTitle: target.title,
    updatedAt: new Date().toISOString(),
    tracks: tracks.data.slice(0, TRACK_LIMIT).map((track, i) => ({
      rank: i + 1,
      name: track.name,
      artist: getArtistLabel(track.album),
      artistId: getArtistId(track.album),
      cover: track.album.images.find((img) => img.width === 300)?.url ?? track.album.images[0]?.url,
      url: track.url
    }))
  }
}
