import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'

const STORAGE_KEY = 'playlist'

function loadFromStorage() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
    return Array.isArray(saved) ? saved : []
  } catch {
    return []
  }
}

// 播放清單：從 Chart Play 加入歌曲，/playlist 頁面依序播放
// 每首歌 { id, name, artist, artistId, cover, videoId }，id 沿用 combo-chart 的 trackKey（KKBOX url 或「歌手::歌名」）
export const usePlaylistStore = defineStore('playlist', () => {
  const tracks = ref(loadFromStorage())

  const count = computed(() => tracks.value.length)
  const isEmpty = computed(() => tracks.value.length === 0)

  function has(id) {
    return tracks.value.some((t) => t.id === id)
  }

  function add(track) {
    if (!track?.videoId || has(track.id)) return
    const { id, name, artist, artistId, cover, videoId } = track
    tracks.value.push({ id, name, artist, artistId, cover, videoId })
  }

  function remove(id) {
    tracks.value = tracks.value.filter((t) => t.id !== id)
  }

  function toggle(track) {
    if (has(track.id)) remove(track.id)
    else add(track)
  }

  function move(id, offset) {
    const from = tracks.value.findIndex((t) => t.id === id)
    const to = from + offset
    if (from === -1 || to < 0 || to >= tracks.value.length) return
    const list = [...tracks.value]
    const [item] = list.splice(from, 1)
    list.splice(to, 0, item)
    tracks.value = list
  }

  const moveUp = (id) => move(id, -1)
  const moveDown = (id) => move(id, 1)

  function clear() {
    tracks.value = []
  }

  watch(
    tracks,
    (value) => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
      } catch {
        // localStorage 不可用（無痕模式等）時就只存在記憶體
      }
    },
    { deep: true }
  )

  // 歌手頁上線前存的歌沒有 artistId，用 KKBOX 歌曲網址裡的 ID 反查補上
  // artistId 為 null 代表合輯（沒有歌手頁），只有 undefined 才需要補；失敗就維持純文字，下次開站再試
  async function backfillArtistIds() {
    const songId = (track) => track.id?.match(/\/song\/([\w-]+)/)?.[1]
    const ids = tracks.value.filter((t) => t.artistId === undefined).map(songId).filter(Boolean).slice(0, 50)
    if (!ids.length) return
    try {
      const res = await fetch(`/api/track-artists?ids=${ids.join(',')}`)
      if (!res.ok) return
      const artistIds = await res.json()
      tracks.value.forEach((track) => {
        const artistId = artistIds[songId(track)]
        if (track.artistId === undefined && artistId !== undefined) track.artistId = artistId
      })
    } catch {
      // 補不到只是少了連結，不影響播放
    }
  }
  backfillArtistIds()

  return { tracks, count, isEmpty, has, add, remove, toggle, moveUp, moveDown, clear }
})
