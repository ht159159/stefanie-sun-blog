// KKBOX 排行榜 + YouTube 播放 結合版：用 KKBOX 官方榜單當排名來源，逐首用歌手+歌名去 YouTube 搜尋對應 MV
// 供 api/comboChart.js（Vercel Function）與 vite.config.js（本機 dev）共用

import { fetchChartData } from './kkbox.js'
import { searchVideoId } from './youtube.js'
import { getRedis, secondsUntilNextMidnightTaipei } from './redis.js'

// 有歌配對 MV 失敗（多半是 quota 用完）時只短暫快取，額度恢復後能自動補上，不會整天都沒有 MV
const PARTIAL_FAILURE_TTL_SECONDS = 10 * 60

const CHART_TITLES = {
  single: {
    mandarin: '華語單曲日榜',
    western: '西洋單曲日榜',
    japanese: '日語單曲日榜',
    korean: '韓語單曲日榜'
  },
  new: {
    mandarin: '華語新歌日榜',
    western: '西洋新歌日榜',
    japanese: '日語新歌日榜',
    korean: '韓語新歌日榜'
  }
}

// 榜單當天內容不會變，整包結果快取到台北時間當天 24:00（次日 00:00）過期，避免切分類頁籤重複打 KKBOX/YouTube
export async function fetchComboChartData(chartType = 'single', category = 'mandarin', territory = 'TW') {
  const chartTitle = CHART_TITLES[chartType]?.[category]
  if (!chartTitle) throw new Error(`不支援的分類：${chartType}/${category}`)

  const redis = getRedis()
  // 快取內容的格式或配對規則有改時，把版本號加 1，舊快取就不會再被讀到
  const cacheKey = `combo:v3:${territory}:${chartType}:${category}`
  if (redis) {
    const cached = await redis.get(cacheKey)
    if (cached) return cached
  }

  const kkboxData = await fetchChartData(territory, chartTitle)

  const tracks = await Promise.all(
    kkboxData.tracks.map(async (track) => {
      let videoId = null
      let videoIdError = null
      try {
        videoId = await searchVideoId(`${track.artist} ${track.name}`)
      } catch (err) {
        console.error(`[comboChart] 配對 MV 失敗：${track.artist} - ${track.name} →`, err.message)
        videoIdError = err.reason === 'quotaExceeded' ? 'quota' : 'error'
      }
      return { ...track, videoId, videoIdError }
    })
  )

  const result = {
    chartTitle: kkboxData.chartTitle,
    updatedAt: new Date().toISOString(),
    tracks
  }

  if (redis) {
    const hasFailure = tracks.some((t) => t.videoIdError)
    const ttl = hasFailure
      ? Math.min(PARTIAL_FAILURE_TTL_SECONDS, secondsUntilNextMidnightTaipei())
      : secondsUntilNextMidnightTaipei()
    await redis.set(cacheKey, result, { ex: ttl })
  }

  return result
}
