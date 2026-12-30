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
          <button class="btn btn--primary" @click="player.playAll()">▶ {{ $t('playlist.playAll') }}</button>
          <button class="btn" @click="clearAll">{{ $t('playlist.clear') }}</button>
        </div>

        <div class="chart-layout">
          <ol class="chart-list">
            <li
              v-for="(track, index) in playlist.tracks"
              :key="track.id"
              class="chart-item"
              :class="{ 'chart-item--active': player.currentId === track.id }"
              @click="player.playTrack(track)"
            >
              <span class="chart-item__rank">{{ index + 1 }}</span>
              <span class="chart-item__thumb">
                <img :src="track.cover" :alt="track.name" />
              </span>
              <div class="chart-item__info">
                <span class="chart-item__title">{{ track.name }}</span>
                <p class="chart-item__artist">
                  <RouterLink
                    v-if="track.artistId"
                    class="chart-item__artist-link"
                    :to="{ name: 'artist', params: { id: track.artistId } }"
                    @click.stop
                  >{{ track.artist }}</RouterLink>
                  <template v-else>{{ track.artist }}</template>
                </p>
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
                  @click="player.removeTrack(track.id)"
                >✕</button>
              </div>
            </li>
          </ol>

          <!-- 正在播放卡片：控制側邊欄的全站播放器，不另外建 iframe -->
          <div class="now-playing">
            <div class="now-playing__cover">
              <img v-if="player.currentTrack" :src="player.currentTrack.cover" :alt="player.currentTrack.name" />
              <div v-else class="now-playing__empty">{{ $t('playlist.selectPrompt') }}</div>
              <span v-if="player.currentTrack" class="now-playing__badge" :class="{ 'now-playing__badge--paused': !player.playing }">
                {{ player.playing ? $t('nowPlaying.playing') : $t('nowPlaying.paused') }}
              </span>
            </div>
            <p v-if="player.currentTrack" class="now-playing__title">{{ player.currentTrack.name }}</p>
            <p v-if="player.currentTrack" class="now-playing__artist">{{ player.currentTrack.artist }}</p>

            <div class="now-playing__controls">
              <button class="ctrl-btn" :title="$t('nowPlaying.prev')" :aria-label="$t('nowPlaying.prev')" @click="player.playPrev()">⏮</button>
              <button
                class="ctrl-btn ctrl-btn--main"
                :title="player.playing ? $t('nowPlaying.pause') : $t('nowPlaying.play')"
                :aria-label="player.playing ? $t('nowPlaying.pause') : $t('nowPlaying.play')"
                @click="player.togglePause()"
              >{{ player.playing ? '⏸' : '▶' }}</button>
              <button class="ctrl-btn" :title="$t('nowPlaying.next')" :aria-label="$t('nowPlaying.next')" @click="player.playNext()">⏭</button>
            </div>

            <button v-if="player.currentTrack" class="now-playing__video" @click="player.drawerOpen = true">
              🎬 {{ $t('nowPlaying.watchVideo') }}
            </button>
          </div>
        </div>
      </template>
    </div>
  </main>
</template>

<script setup>
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { usePlaylistStore } from '@/stores/playlist'
import { usePlayerStore } from '@/stores/player'

// 這頁沒有自己的播放器：播放狀態與操作都在 player store，實際播放的是側邊欄那個全站唯一的播放器，
// 所以這頁和側邊欄的「正在播哪首／播放中或暫停」永遠一致，換頁也不會中斷
const { t } = useI18n()
const playlist = usePlaylistStore()
const player = usePlayerStore()

function clearAll() {
  if (!window.confirm(t('playlist.clearConfirm'))) return
  player.clear()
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

  &__artist-link:hover {
    color: $primary;
    text-decoration: underline;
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

.now-playing {
  position: sticky;
  top: calc($header-height + 24px);
  text-align: center;

  @include respond-to(tablet) {
    position: static;
    order: 1;
    margin-bottom: 24px;
  }

  &__cover {
    position: relative;
    width: 100%;
    aspect-ratio: 1;
    background: $black;
    overflow: hidden;

    @include respond-to(tablet) {
      max-width: 320px;
      margin: 0 auto;
    }

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }

  &__empty {
    position: absolute;
    inset: 0;
    @include flex-center;
    padding: 0 24px;
    font-size: 0.85rem;
    color: rgba($white, 0.6);
  }

  &__badge {
    position: absolute;
    top: 12px;
    left: 12px;
    padding: 2px 10px;
    font-family: $font-sans;
    font-size: 0.75rem;
    font-weight: 700;
    color: $white;
    background: $primary;
    border-radius: 12px;

    &--paused {
      background: rgba($black, 0.6);
    }
  }

  &__title {
    margin-top: 16px;
    font-family: $font-sans;
    font-size: 1.1rem;
    font-weight: 700;
    color: $text-dark;
  }

  &__artist {
    margin-top: 4px;
    font-size: 0.9rem;
    color: $text-body;
  }

  &__controls {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 16px;
    margin-top: 16px;
  }

  &__video {
    margin-top: 16px;
    padding: 6px 16px;
    font-family: $font-sans;
    font-size: 0.85rem;
    font-weight: 700;
    color: $primary;
    background: none;
    border: 1px solid $primary;
    cursor: pointer;
    transition: background 0.2s, color 0.2s;

    &:hover {
      color: $white;
      background: $primary;
    }
  }
}

.ctrl-btn {
  width: 44px;
  height: 44px;
  @include flex-center;
  font-size: 1.1rem;
  color: $text-dark;
  background: $white;
  border: 1px solid rgba($black, 0.15);
  border-radius: 50%;
  cursor: pointer;
  transition: color 0.2s, border-color 0.2s, background 0.2s;

  &:hover {
    color: $primary;
    border-color: $primary;
  }

  &--main {
    width: 56px;
    height: 56px;
    font-size: 1.3rem;
    color: $white;
    background: $primary;
    border-color: $primary;

    &:hover {
      color: $white;
      background: $primary-dark;
      border-color: $primary-dark;
    }
  }
}
</style>
