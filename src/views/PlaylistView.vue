<template>
  <main class="page">
    <div class="page__hero">
      <img src="https://picsum.photos/seed/playlist/1200/400" alt="Playlist" />
      <div class="page__hero-overlay">
        <h1>My Playlist</h1>
      </div>
    </div>
    <div class="page__content">
      <div class="playlist-head">
        <h2 class="section-title">{{ $t('playlist.title') }}</h2>
        <span class="playlist-head__count">{{ $t('playlist.count', { n: playlist.count }) }}</span>
      </div>

      <div v-if="playlist.isEmpty" class="empty">
        <p>{{ $t('playlist.empty') }}</p>
        <RouterLink to="/combo-chart" class="btn btn--primary">{{ $t('playlist.goChart') }}</RouterLink>
      </div>

      <template v-else>
        <div class="actions">
          <button class="btn btn--primary" @click="playAll">▶ {{ $t('playlist.playAll') }}</button>
          <button class="btn" @click="clearAll">{{ $t('playlist.clear') }}</button>
        </div>

        <div class="chart-layout">
          <ol class="chart-list">
            <li
              v-for="(track, index) in playlist.tracks"
              :key="track.id"
              class="chart-item"
              :class="{ 'chart-item--active': currentId === track.id }"
              @click="playTrack(track)"
            >
              <span class="chart-item__rank">{{ index + 1 }}</span>
              <span class="chart-item__thumb">
                <img :src="track.cover" :alt="track.name" />
              </span>
              <div class="chart-item__info">
                <span class="chart-item__title">{{ track.name }}</span>
                <p class="chart-item__artist">{{ track.artist }}</p>
              </div>
              <div class="chart-item__ops" @click.stop>
                <button
                  class="op-btn"
                  :disabled="index === 0"
                  :title="$t('playlist.moveUp')"
                  :aria-label="$t('playlist.moveUp')"
                  @click="playlist.moveUp(track.id)"
                >↑</button>
                <button
                  class="op-btn"
                  :disabled="index === playlist.count - 1"
                  :title="$t('playlist.moveDown')"
                  :aria-label="$t('playlist.moveDown')"
                  @click="playlist.moveDown(track.id)"
                >↓</button>
                <button
                  class="op-btn op-btn--danger"
                  :title="$t('playlist.remove')"
                  :aria-label="$t('playlist.remove')"
                  @click="removeTrack(track.id)"
                >✕</button>
              </div>
            </li>
          </ol>

          <div class="chart-player">
            <div class="chart-player__frame">
              <div v-show="currentTrack" class="chart-player__yt-wrap">
                <div id="playlist-player"></div>
              </div>
              <div v-if="!currentTrack" class="chart-player__empty">{{ $t('playlist.selectPrompt') }}</div>
            </div>
            <p v-if="currentTrack" class="chart-player__title">{{ currentTrack.name }} — {{ currentTrack.artist }}</p>
          </div>
        </div>
      </template>
    </div>
  </main>
</template>

<script setup>
import { ref, computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { usePlaylistStore } from '@/stores/playlist'
import { useYouTubePlayer } from '@/composables/useYouTubePlayer'

const { t } = useI18n()
const playlist = usePlaylistStore()
const player = useYouTubePlayer('playlist-player', { onEnded: playNext })

const currentId = ref(null)
const currentTrack = computed(() => playlist.tracks.find((t) => t.id === currentId.value) ?? null)

async function playTrack(track) {
  if (!track?.videoId) return
  currentId.value = track.id
  await player.play(track.videoId)
}

function playNext() {
  const list = playlist.tracks
  const index = list.findIndex((t) => t.id === currentId.value)
  // 最後一首播完回到第一首，無限循環
  const next = index === -1 ? null : list[index + 1] ?? list[0]
  if (next) playTrack(next)
}

function playAll() {
  if (playlist.tracks.length) playTrack(playlist.tracks[0])
}

function removeTrack(id) {
  if (id === currentId.value) {
    // 刪掉正在播的歌：直接接下一首；刪的是最後一首就回到第一首（跟循環播放一致），清單刪空才停止
    const list = playlist.tracks
    const index = list.findIndex((t) => t.id === id)
    const next = list[index + 1] ?? (list.length > 1 ? list[0] : null)
    playlist.remove(id)
    if (next) playTrack(next)
    else {
      player.stop()
      currentId.value = null
    }
    return
  }
  playlist.remove(id)
}

function clearAll() {
  if (!window.confirm(t('playlist.clearConfirm'))) return
  player.stop()
  currentId.value = null
  playlist.clear()
}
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

.playlist-head {
  display: flex;
  align-items: baseline;
  gap: 16px;
  margin-bottom: 32px;

  &__count {
    font-size: 0.9rem;
    color: $gray-mid;
  }
}

.section-title {
  font-family: $font-serif;
  font-size: 1.8rem;
  font-weight: 700;
  padding-bottom: 16px;
  border-bottom: 2px solid $primary;
  display: inline-block;
}

.empty {
  padding: 48px 0;
  text-align: center;
  color: $text-body;

  p {
    margin-bottom: 24px;
  }
}

.actions {
  display: flex;
  gap: 12px;
  margin-bottom: 24px;
}

.btn {
  display: inline-block;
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

  &--primary {
    background: $primary;
    border-color: $primary;
    color: $white;

    &:hover {
      background: $primary-dark;
      border-color: $primary-dark;
      color: $white;
    }
  }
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

  @include respond-to(mobile) {
    gap: 10px;
  }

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
      width: 56px;
      height: 56px;
      object-fit: cover;
    }
  }

  &__info {
    min-width: 0;
    flex: 1;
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

  &__ops {
    flex-shrink: 0;
    display: flex;
    gap: 4px;
  }
}

.op-btn {
  width: 28px;
  height: 28px;
  @include flex-center;
  font-size: 0.85rem;
  color: $text-body;
  border: 1px solid rgba($black, 0.15);
  background: $white;
  cursor: pointer;
  transition: color 0.2s, border-color 0.2s;

  &:hover:not(:disabled) {
    color: $primary;
    border-color: $primary;
  }

  &:disabled {
    opacity: 0.3;
    cursor: not-allowed;
  }

  &--danger:hover:not(:disabled) {
    color: $white;
    background: $primary;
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
