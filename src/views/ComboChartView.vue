<template>
  <main class="page">
    <div class="page__hero">
      <img src="https://picsum.photos/seed/combochart/1200/400" alt="Combo Chart" />
      <div class="page__hero-overlay">
        <h1>Chart Play</h1>
      </div>
    </div>
    <div class="page__content">
      <div class="tabs-group">
        <span class="tabs-group__title">{{ $t('chart.type') }}</span>
        <div class="tabs">
          <button
            v-for="tab in chartTypeTabs"
            :key="tab"
            class="tabs__btn"
            :class="{ 'tabs__btn--active': chartType === tab }"
            @click="switchChartType(tab)"
          >{{ $t('chart.types.' + tab) }}</button>
        </div>
      </div>

      <div class="tabs-group tabs-group--sub">
        <span class="tabs-group__title">{{ $t('chart.language') }}</span>
        <div class="tabs">
          <button
            v-for="tab in categoryTabs"
            :key="tab"
            class="tabs__btn tabs__btn--sub"
            :class="{ 'tabs__btn--active': category === tab }"
            @click="switchCategory(tab)"
          >{{ $t('chart.languages.' + tab) }}</button>
        </div>
      </div>

      <h2 class="section-title">{{ $t('chart.dailyChartTitle', { language: $t('chart.languages.' + category), type: $t('chart.types.' + chartType) }) }}</h2>

      <p v-if="loading" class="status">{{ $t('chart.loading') }}</p>
      <p v-else-if="error" class="status">{{ $t('chart.error') }}{{ error }}</p>
      <div v-else-if="chartData" class="chart-layout">
        <ol class="chart-list">
          <li
            v-for="track in chartData.tracks"
            :key="track.rank"
            class="chart-item"
            :class="{ 'chart-item--active': selectedTrack?.rank === track.rank, 'chart-item--disabled': !track.videoId }"
            @click="playTrack(track)"
          >
            <span class="chart-item__rank">
              {{ track.rank }}
              <i
                v-if="trends[trackKey(track)]"
                class="chart-item__trend"
                :class="'chart-item__trend--' + trends[trackKey(track)]"
                :title="$t('chart.trend.' + trends[trackKey(track)])"
              >{{ trendSymbol(trends[trackKey(track)]) }}</i>
            </span>
            <span class="chart-item__thumb">
              <img :src="track.cover" :alt="track.name" />
            </span>
            <div class="chart-item__info">
              <span class="chart-item__title">{{ track.name }}</span>
              <p class="chart-item__artist">
                <!-- .stop：點歌手名只跳到歌手頁，不觸發整列的播放 -->
                <RouterLink
                  v-if="track.artistId"
                  class="chart-item__artist-link"
                  :to="{ name: 'artist', params: { id: track.artistId } }"
                  @click.stop
                >{{ track.artist }}</RouterLink>
                <template v-else>{{ track.artist }}</template>
              </p>
              <p v-if="!track.videoId" class="chart-item__no-video">{{ $t('chart.noVideo') }}</p>
            </div>
            <button
              v-if="track.videoId"
              class="chart-item__add"
              :class="{ 'chart-item__add--added': inPlaylist(track) }"
              :title="inPlaylist(track) ? $t('playlist.removeFrom') : $t('playlist.addTo')"
              :aria-label="inPlaylist(track) ? $t('playlist.removeFrom') : $t('playlist.addTo')"
              @click.stop="togglePlaylist(track)"
            >{{ inPlaylist(track) ? '✓' : '+' }}</button>
          </li>
        </ol>

        <div class="chart-player">
          <div class="chart-player__frame">
            <div v-show="selectedTrack?.videoId" class="chart-player__yt-wrap">
              <div id="combo-chart-player"></div>
            </div>
            <div v-if="!selectedTrack?.videoId" class="chart-player__empty">{{ $t('chart.selectPrompt') }}</div>
          </div>
          <p v-if="selectedTrack" class="chart-player__title">{{ selectedTrack.name }} — {{ selectedTrack.artist }}</p>
        </div>
      </div>
    </div>
  </main>
</template>

<script setup>
import { ref, computed, watch, onBeforeUnmount } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useYouTubePlayer } from '@/composables/useYouTubePlayer'
import { usePlaylistStore } from '@/stores/playlist'

const playlist = usePlaylistStore()
const player = useYouTubePlayer('combo-chart-player', { onEnded: playNext })

const chartTypeTabs = ['new', 'single']
const categoryTabs = ['mandarin', 'western', 'japanese', 'korean']

// 分類記在網址 query（?type=single&lang=western），從歌手頁返回或重新整理時才會停在原本的分類
const route = useRoute()
const router = useRouter()
const chartType = computed(() => (chartTypeTabs.includes(route.query.type) ? route.query.type : 'new'))
const category = computed(() => (categoryTabs.includes(route.query.lang) ? route.query.lang : 'mandarin'))
const chartData = ref(null)
const loading = ref(true)
const error = ref(null)
const selectedTrack = ref(null)
const trends = ref({})

function playNext() {
  const tracks = chartData.value?.tracks
  if (!tracks || !selectedTrack.value) return
  const currentIndex = tracks.findIndex((t) => t.rank === selectedTrack.value.rank)
  // 往後找下一首有 MV 的歌，找不到（已是最後一首）就回到榜首第一首有 MV 的，無限循環
  const next =
    tracks.slice(currentIndex + 1).find((t) => t.videoId) ??
    tracks.find((t) => t.videoId)
  if (next) playTrack(next)
}

async function playTrack(track) {
  if (!track?.videoId) return
  selectedTrack.value = track
  await player.play(track.videoId)
}

function trackKey(track) {
  return track.url || `${track.artist}::${track.name}`
}

function inPlaylist(track) {
  return playlist.has(trackKey(track))
}

function togglePlaylist(track) {
  playlist.toggle({ ...track, id: trackKey(track) })
}

function trendSymbol(trend) {
  return { up: '▲', down: '▼', same: '–', new: 'NEW' }[trend] ?? ''
}

function computeTrends(tracks) {
  const storageKey = `comboChartRank:${chartType.value}:${category.value}`
  const stored = localStorage.getItem(storageKey)
  const currentMap = {}
  tracks.forEach((track) => {
    currentMap[trackKey(track)] = track.rank
  })

  if (stored) {
    const prevMap = JSON.parse(stored)
    const result = {}
    tracks.forEach((track) => {
      const key = trackKey(track)
      const prevRank = prevMap[key]
      if (prevRank == null) result[key] = 'new'
      else if (prevRank > track.rank) result[key] = 'up'
      else if (prevRank < track.rank) result[key] = 'down'
      else result[key] = 'same'
    })
    trends.value = result
  } else {
    trends.value = {}
  }

  localStorage.setItem(storageKey, JSON.stringify(currentMap))
}

function logVideoIdErrors(tracks) {
  const missing = tracks.filter((t) => !t.videoId)
  if (!missing.length) return
  console.warn(`[combo-chart] ${missing.length} 首歌沒有 MV`)
  missing.forEach((t) => {
    const label = t.videoIdError === 'quota' ? 'YouTube API quota 打滿' : '找不到對應 MV'
    console.warn(`  - ${t.artist} - ${t.name} → ${label}`)
  })
}

let loadId = 0

async function loadChart() {
  const currentLoad = ++loadId
  loading.value = true
  error.value = null
  selectedTrack.value = null
  try {
    const res = await fetch(`/api/combo-chart?chartType=${chartType.value}&category=${category.value}`)
    if (!res.ok) throw new Error((await res.json()).error ?? res.statusText)
    const data = await res.json()
    // 載入期間又切了分類或離開頁面，就丟掉這份過期的結果
    if (currentLoad !== loadId) return
    chartData.value = data
    loading.value = false
    logVideoIdErrors(chartData.value.tracks)
    // 側邊欄正在播我的播放清單時不自動播放，避免把正在聽的歌暫停掉
    const firstPlayable = chartData.value.tracks.find((t) => t.videoId) ?? null
    computeTrends(data.tracks)
    if (firstPlayable && !player.isOtherPlaying()) await playTrack(firstPlayable)
  } catch (err) {
    if (currentLoad === loadId) error.value = err.message
  } finally {
    if (currentLoad === loadId) loading.value = false
  }
}

function switchChartType(value) {
  if (chartType.value === value) return
  router.replace({ query: { type: value, lang: category.value } })
}

function switchCategory(value) {
  if (category.value === value) return
  router.replace({ query: { type: chartType.value, lang: value } })
}

watch(
  [chartType, category],
  () => {
    // 離開這頁時 query 也會變，不要因此重新載入
    if (route.name === 'comboChart') loadChart()
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  loadId++
})
</script>

<style lang="scss" scoped>
@use '@/assets/styles/variables' as *;

.page {
  padding-top: $header-height;

  &__hero {
    position: relative;
    height: 400px;
    overflow: hidden;

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    &-overlay {
      position: absolute;
      inset: 0;
      background: rgba($black, 0.5);
      @include flex-center;

      h1 {
        font-family: $font-serif;
        font-size: clamp(2rem, 5vw, 4rem);
        color: $white;
        letter-spacing: 0.1em;
      }
    }
  }

  &__content {
    @include container;
    padding-top: 64px;
    padding-bottom: 80px;
  }
}

.tabs-group {
  margin-bottom: 24px;

  &--sub {
    margin-bottom: 32px;
  }

  &__title {
    display: block;
    font-family: $font-sans;
    font-size: 0.85rem;
    font-weight: 700;
    color: $text-body;
    margin-bottom: 8px;
  }
}

.tabs {
  display: flex;
  gap: 12px;

  &__btn {
    padding: 8px 20px;
    font-family: $font-sans;
    font-size: 0.9rem;
    font-weight: 700;
    color: $text-body;
    border: 2px solid rgba($black, 0.15);
    background: $white;
    cursor: pointer;
    transition: color 0.2s, border-color 0.2s, background 0.2s;

    &:hover {
      border-color: $primary;
      color: $primary;
    }

    &--active {
      background: $primary;
      border-color: $primary;
      color: $white;
    }

    &--sub {
      padding: 6px 16px;
      font-size: 0.8rem;
      border-width: 1px;
    }
  }
}

.section-title {
  font-family: $font-serif;
  font-size: 1.8rem;
  font-weight: 700;
  margin-bottom: 40px;
  padding-bottom: 16px;
  border-bottom: 2px solid $primary;
  display: inline-block;
}

.status {
  font-size: 0.9rem;
  color: $text-body;
}

.chart-layout {
  display: grid;
  grid-template-columns: 1fr 380px;
  gap: 32px;
  align-items: start;

  @include respond-to(tablet) {
    grid-template-columns: 1fr;
  }
}

.chart-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 12px;

  @include respond-to(tablet) {
    order: 2;
  }
}

.chart-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 8px;
  cursor: pointer;
  border: 2px solid transparent;
  transition: background 0.2s, border-color 0.2s;

  &:hover {
    background: $gray-light;
  }

  &--active {
    border-color: $primary;
    background: $gray-light;
  }

  &--disabled {
    cursor: not-allowed;
    opacity: 0.5;

    &:hover {
      background: none;
    }
  }

  &__rank {
    width: 52px;
    flex-shrink: 0;
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: center;
    gap: 8px;
    font-family: $font-serif;
    font-size: 1.25rem;
    font-weight: 700;
    color: $primary;
    text-align: center;
  }

  &__trend {
    font-style: normal;
    font-family: $font-sans;
    font-size: 0.65rem;
    font-weight: 700;
    line-height: 1;

    &--up {
      color: #2e7d32;
    }

    &--down {
      color: #d32f2f;
    }

    &--same {
      color: $gray-mid;
    }

    &--new {
      color: $white;
      background: $primary;
      padding: 1px 4px;
      border-radius: 2px;
      font-size: 0.6rem;
    }
  }

  &__thumb {
    flex-shrink: 0;
    display: block;

    img {
      width: 56px;
      height: 56px;
      object-fit: cover;
    }
  }

  &__info {
    min-width: 0;
    flex: 1;
  }

  &__add {
    flex-shrink: 0;
    width: 32px;
    height: 32px;
    @include flex-center;
    font-family: $font-sans;
    font-size: 1.1rem;
    font-weight: 700;
    line-height: 1;
    color: $primary;
    border: 1.5px solid $primary;
    border-radius: 50%;
    background: $white;
    cursor: pointer;
    transition: background 0.2s, color 0.2s;

    &:hover {
      background: $primary;
      color: $white;
    }

    &--added {
      background: $primary;
      color: $white;
      font-size: 0.9rem;
    }
  }

  &__title {
    display: block;
    font-family: $font-sans;
    font-size: 0.95rem;
    font-weight: 700;
    color: $text-dark;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &--active &__title {
    color: $primary;
  }

  &__artist {
    font-size: 0.85rem;
    color: $text-body;
  }

  &__artist-link:hover {
    color: $primary;
    text-decoration: underline;
  }

  &__no-video {
    font-size: 0.75rem;
    color: $gray-mid;
  }
}

.chart-player {
  position: sticky;
  top: calc($header-height + 24px);

  @include respond-to(tablet) {
    position: static;
    order: 1;
    margin-bottom: 24px;
  }

  &__frame {
    position: relative;
    width: 100%;
    padding-top: 56.25%;
    background: $black;
    overflow: hidden;
  }

  &__yt-wrap {
    position: absolute;
    inset: 0;

    :deep(iframe) {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      border: 0;
    }
  }

  &__empty {
    position: absolute;
    inset: 0;
    @include flex-center;
    color: rgba($white, 0.6);
    font-size: 0.85rem;
    text-align: center;
    padding: 0 24px;
  }

  &__title {
    margin-top: 12px;
    font-family: $font-sans;
    font-size: 0.95rem;
    font-weight: 700;
    color: $text-dark;
  }
}
</style>
