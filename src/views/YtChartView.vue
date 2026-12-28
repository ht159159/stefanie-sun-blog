<template>
  <main class="page">
    <div class="page__hero">
      <img src="https://picsum.photos/seed/ytchart/1200/400" alt="YT Chart" />
      <div class="page__hero-overlay">
        <h1>YT Chart</h1>
      </div>
    </div>
    <div class="page__content">
      <h2 class="section-title">{{ chartData?.chartTitle ?? $t('ytChart.title') }}</h2>

      <p v-if="loading" class="status">{{ $t('chart.loading') }}</p>
      <p v-else-if="error" class="status">{{ $t('chart.error') }}{{ error }}</p>
      <div v-else-if="chartData" class="chart-layout">
        <ol class="chart-list">
          <li
            v-for="video in chartData.videos"
            :key="video.rank"
            class="chart-item"
            :class="{ 'chart-item--active': selectedVideo?.videoId === video.videoId }"
            @click="playVideo(video)"
          >
            <span class="chart-item__rank">{{ video.rank }}</span>
            <span class="chart-item__thumb">
              <img :src="video.thumbnail" :alt="video.title" />
            </span>
            <div class="chart-item__info">
              <span class="chart-item__title">{{ video.title }}</span>
              <p class="chart-item__channel">{{ video.channel }}</p>
              <p class="chart-item__views">{{ video.viewCount.toLocaleString() }} {{ $t('chart.views') }}</p>
            </div>
          </li>
        </ol>

        <div class="chart-player">
          <div class="chart-player__frame">
            <div v-show="selectedVideo" class="chart-player__yt-wrap">
              <div id="yt-chart-player"></div>
            </div>
            <div v-if="!selectedVideo" class="chart-player__empty">{{ $t('chart.selectPrompt') }}</div>
          </div>
          <p v-if="selectedVideo" class="chart-player__title">{{ selectedVideo.title }}</p>
          <a v-if="selectedVideo" :href="selectedVideo.url" target="_blank" rel="noopener" class="chart-player__link">
            {{ $t('chart.openOnYoutube') }}
          </a>
        </div>
      </div>
    </div>
  </main>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useYouTubePlayer } from '@/composables/useYouTubePlayer'

// 用共用的 useYouTubePlayer，才會跟側邊欄播放器互相暫停，不會同時出聲
const player = useYouTubePlayer('yt-chart-player')

const chartData = ref(null)
const loading = ref(true)
const error = ref(null)
const selectedVideo = ref(null)

async function playVideo(video) {
  if (!video?.videoId) return
  selectedVideo.value = video
  await player.play(video.videoId)
}

onMounted(async () => {
  try {
    const res = await fetch('/api/yt-chart')
    if (!res.ok) throw new Error((await res.json()).error ?? res.statusText)
    chartData.value = await res.json()
    loading.value = false
    // 側邊欄正在播我的播放清單時不自動播放，跟 Chart Play 一致
    const first = chartData.value.videos[0] ?? null
    if (first && !player.isOtherPlaying()) await playVideo(first)
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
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

  &__rank {
    width: 32px;
    flex-shrink: 0;
    font-family: $font-serif;
    font-size: 1.25rem;
    font-weight: 700;
    color: $primary;
    text-align: center;
  }

  &__thumb {
    flex-shrink: 0;
    display: block;

    img {
      width: 120px;
      height: 68px;
      object-fit: cover;
    }
  }

  &__info {
    min-width: 0;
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

  &__channel {
    font-size: 0.85rem;
    color: $text-body;
  }

  &__views {
    font-size: 0.8rem;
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

  // iframe 由 YouTube IFrame API 動態產生，scoped 樣式要用 :deep 才套得到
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

  &__link {
    display: inline-block;
    margin-top: 6px;
    font-size: 0.8rem;
    color: $text-body;
    text-decoration: underline;

    &:hover {
      color: $primary;
    }
  }
}
</style>
