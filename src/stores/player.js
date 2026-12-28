import { defineStore } from 'pinia'
import { ref, shallowRef, computed } from 'vue'
import { usePlaylistStore } from './playlist'

// 「我的播放清單」的全站播放狀態：側邊欄和 /playlist 頁共用同一份，兩邊顯示永遠一致
// 實際的 YouTube 播放器只有一個，放在 PlaylistDrawer（App.vue 層級，不會被卸載），由它呼叫 attach() 註冊進來
export const usePlayerStore = defineStore('player', () => {
  const playlist = usePlaylistStore()

  const controller = shallowRef(null) // useYouTubePlayer() 的回傳值
  const currentId = ref(null)
  const drawerOpen = ref(false) // 側邊欄開關，/playlist 頁的「看影片」按鈕也會用到

  const currentTrack = computed(() => playlist.tracks.find((t) => t.id === currentId.value) ?? null)
  const playing = computed(() => controller.value?.playing.value ?? false)

  function attach(ctrl) {
    controller.value = ctrl
  }

  async function playTrack(track) {
    if (!track?.videoId || !controller.value) return
    currentId.value = track.id
    await controller.value.play(track.videoId)
  }

  function currentIndex() {
    return playlist.tracks.findIndex((t) => t.id === currentId.value)
  }

  // 最後一首播完回到第一首，無限循環；正在播的歌已被移出清單（例如在 Chart Play 取消加入）時從第一首接續
  function playNext() {
    const list = playlist.tracks
    if (!list.length) return
    const index = currentIndex()
    playTrack(index === -1 ? list[0] : list[index + 1] ?? list[0])
  }

  // 第一首按上一首會跳到最後一首，跟循環播放一致
  function playPrev() {
    const list = playlist.tracks
    if (!list.length) return
    const index = currentIndex()
    playTrack(index <= 0 ? list[list.length - 1] : list[index - 1])
  }

  function playAll() {
    if (playlist.tracks.length) playTrack(playlist.tracks[0])
  }

  // ⏯：還沒播過就從第一首開始，播放中就暫停，暫停中就繼續
  function togglePause() {
    if (!currentTrack.value) return playAll()
    if (playing.value) controller.value?.pause()
    else controller.value?.resume()
  }

  function stop() {
    controller.value?.stop()
    currentId.value = null
  }

  // 刪掉正在播的歌：接下一首，刪的是最後一首就回到第一首，清單刪空才停止
  function removeTrack(id) {
    if (id !== currentId.value) {
      playlist.remove(id)
      return
    }
    const list = playlist.tracks
    const index = list.findIndex((t) => t.id === id)
    const next = list[index + 1] ?? (list.length > 1 ? list[0] : null)
    playlist.remove(id)
    if (next) playTrack(next)
    else stop()
  }

  function clear() {
    stop()
    playlist.clear()
  }

  return {
    drawerOpen,
    currentId,
    currentTrack,
    playing,
    attach,
    playTrack,
    playNext,
    playPrev,
    playAll,
    togglePause,
    stop,
    removeTrack,
    clear
  }
})
