import { nextTick, onBeforeUnmount } from 'vue'

let youTubeAPIPromise = null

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

  async function init(videoId) {
    const YT = await loadYouTubeIframeAPI()
    await nextTick()
    player = new YT.Player(elementId, {
      videoId,
      playerVars: { autoplay: 1 },
      events: {
        onStateChange(event) {
          if (event.data === YT.PlayerState.ENDED) onEnded?.()
        }
      }
    })
  }

  async function play(videoId) {
    if (!videoId) return
    if (player && typeof player.loadVideoById === 'function') {
      player.loadVideoById(videoId)
    } else {
      await init(videoId)
    }
  }

  function stop() {
    try {
      player?.stopVideo?.()
    } catch {
      // iframe 已被移除時忽略
    }
  }

  onBeforeUnmount(() => {
    try {
      player?.destroy?.()
    } catch {
      // iframe 已被 v-if 移除時 destroy 可能會丟錯，忽略
    }
    player = null
  })

  return { play, stop }
}
