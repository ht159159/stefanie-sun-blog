// KKBOX 歌手資料抓取邏輯，供 api/artist.js（Vercel Function）與 vite.config.js（本機 dev）共用

import { getAccessToken } from './kkbox.js'
import { getRedis } from './redis.js'

const ARTIST_CACHE_TTL_SECONDS = 24 * 60 * 60
const TOP_TRACK_LIMIT = 10
const ALBUM_LIMIT = 500 // KKBOX 不照日期排序，要全部抓回來再自己排，否則可能漏掉新專輯
const RELATED_LIMIT = 12

function httpError(status, message) {
  const err = new Error(message)
  err.status = status
  return err
}

function pickImage(images = [], width) {
  return images.find((img) => img.width === width)?.url ?? images[0]?.url ?? null
}

// KKBOX 會連已下架的舊版專輯一起回傳（available_territories 是空的），濾掉後再以專輯名去重，保留較新的一張
function normalizeAlbums(albums, territory) {
  const seen = new Set()
  return albums
    .filter((album) => album.available_territories.includes(territory))
    // 發行日可能是「2002-05-00」這種不完整日期，不能轉 Date，直接用字串比較排序、只取年份
    .sort((a, b) => (b.release_date ?? '').localeCompare(a.release_date ?? ''))
    .filter((album) => {
      const key = album.name.trim().toLowerCase()
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    .map((album) => ({
      id: album.id,
      name: album.name,
      cover: pickImage(album.images, 500),
      year: album.release_date?.slice(0, 4) ?? '',
      url: album.url
    }))
}

export async function fetchArtistData(id, territory = 'TW') {
  // id 會組進網址與快取 key，先擋掉格式不對的值
  if (!/^[\w-]{10,40}$/.test(id ?? '')) throw httpError(400, '歌手 ID 格式不正確')
  if (!/^(TW|HK|JP|MY|SG)$/.test(territory)) throw httpError(400, '不支援的地區')

  const redis = getRedis()
  const cacheKey = `artist:v2:${territory}:${id}`
  if (redis) {
    const cached = await redis.get(cacheKey)
    if (cached) return cached
  }

  const accessToken = await getAccessToken()
  const get = async (path, limit) => {
    const url = new URL(`https://api.kkbox.com/v1.1/artists/${id}${path}`)
    url.searchParams.set('territory', territory)
    if (limit) url.searchParams.set('limit', String(limit))
    const res = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } })
    if (res.status === 404) throw httpError(404, '找不到這位歌手')
    if (!res.ok) throw new Error(`取得歌手資料失敗: ${res.status} ${await res.text()}`)
    return res.json()
  }

  const [artist, topTracks, albums, related] = await Promise.all([
    get(''),
    get('/top-tracks', TOP_TRACK_LIMIT),
    get('/albums', ALBUM_LIMIT),
    get('/related-artists', RELATED_LIMIT)
  ])

  const result = {
    id: artist.id,
    name: artist.name,
    image: pickImage(artist.images, 300),
    url: artist.url,
    topTracks: topTracks.data.map((track) => ({
      id: track.id,
      name: track.name,
      album: track.album.name,
      cover: pickImage(track.album.images, 160),
      url: track.url
    })),
    albums: normalizeAlbums(albums.data, territory),
    related: related.data.map((item) => ({
      id: item.id,
      name: item.name,
      image: pickImage(item.images, 160)
    }))
  }

  if (redis) await redis.set(cacheKey, result, { ex: ARTIST_CACHE_TTL_SECONDS })
  return result
}
