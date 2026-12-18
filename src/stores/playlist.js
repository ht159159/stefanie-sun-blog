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
// 每首歌 { id, name, artist, cover, videoId }，id 沿用 combo-chart 的 trackKey（KKBOX url 或「歌手::歌名」）
export const usePlaylistStore = defineStore('playlist', () => {
  const tracks = ref(loadFromStorage())

  const count = computed(() => tracks.value.length)
  const isEmpty = computed(() => tracks.value.length === 0)

  function has(id) {
    return tracks.value.some((t) => t.id === id)
  }

  function add(track) {
    if (!track?.videoId || has(track.id)) return
    const { id, name, artist, cover, videoId } = track
    tracks.value.push({ id, name, artist, cover, videoId })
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

  return { tracks, count, isEmpty, has, add, remove, toggle, moveUp, moveDown, clear }
})
