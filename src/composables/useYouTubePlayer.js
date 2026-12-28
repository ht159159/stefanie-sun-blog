import { ref, nextTick, onBeforeUnmount } from 'vue'

let youTubeAPIPromise = null

// 全站所有播放器實例：任何一個開始播放，就暫停其他的，避免側邊欄播放器和頁面播放器同時出聲
const instances = new Set()

function loadYouTubeIframeAPI() {
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT)
  if (youTubeAPIPromise) return youTubeAPIPromise
  youTubeAPIPromise = new Promise((resolve) => {
    const prevCallback = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      prevCallback?.()
      resolve(window.YT)
    }
    const tag = document.createElement('script')
    tag.src = 'https://www.youtube.com/iframe_api'
    document.head.appendChild(tag)
  })
  return youTubeAPIPromise
}

// 共用 YouTube IFrame 播放器：第一次 play 時建立 player，之後切歌用 loadVideoById
// 元件卸載時自動 destroy
export function useYouTubePlayer(elementId, { onEnded } = {}) {
  let player = null
  const playing = ref(false)

  const self = {
    playing,
    pause() {
      try {
        player?.pauseVideo?.()
      } catch {
        // iframe 已被移除時忽略
      }
    }
  }
  instances.add(self)

  async function init(videoId) {
    const YT = await loadYouTubeIframeAPI()
    await nextTick()
    player = new YT.Player(elementId, {
      videoId,
      playerVars: { autoplay: 1 },
      events: {
        onStateChange(event) {
          playing.value = event.data === YT.PlayerState.PLAYING
          if (event.data === YT.PlayerState.PLAYING) {
            instances.forEach((other) => other !== self && other.pause())
          }
          if (event.data === YT.PlayerState.ENDED) onEnded?.()
        }
      }
    })
  }

  // 播放器容器若被 v-if 拿掉再重建（例如切換分頁時的 loading 狀態），舊 player 的 iframe 會脫離 DOM，
  // 此時 loadVideoById 仍可呼叫但畫面上看不到任何東西，必須重新建立 player
  function isAttached() {
    try {
      return !!player?.getIframe?.()?.isConnected
    } catch {
      return false
    }
  }

  async function play(videoId) {
    if (!videoId) return
    if (isAttached() && typeof player.loadVideoById === 'function') {
      player.loadVideoById(videoId)
      return
    }
    try {
      player?.destroy?.()
    } catch {
      // 舊 iframe 已脫離 DOM 時 destroy 可能會丟錯，忽略
    }
    player = null
    await init(videoId)
  }

  function stop() {
    try {
      player?.stopVideo?.()
    } catch {
      // iframe 已被移除時忽略
    }
    playing.value = false
  }

  onBeforeUnmount(() => {
    instances.delete(self)
    try {
      player?.destroy?.()
    } catch {
      // iframe 已被 v-if 移除時 destroy 可能會丟錯，忽略
    }
    player = null
  })

  // 是否有「別的」播放器正在播（例如側邊欄的播放清單），讓頁面決定要不要自動播放
  function isOtherPlaying() {
    return [...instances].some((other) => other !== self && other.playing.value)
  }

  function pause() {
    self.pause()
  }

  function resume() {
    try {
      player?.playVideo?.()
    } catch {
      // iframe 已被移除時忽略
    }
  }

  return { play, stop, pause, resume, playing, isOtherPlaying }
}
