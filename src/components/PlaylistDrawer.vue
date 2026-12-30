<template>
  <!-- 右側把手：每一頁都看得到，點開滑出播放清單 -->
  <button
    class="drawer-handle"
    :class="{ 'drawer-handle--playing': player.playing, 'drawer-handle--hidden': player.drawerOpen }"
    :title="$t('drawer.open')"
    :aria-label="$t('drawer.open')"
    :aria-expanded="player.drawerOpen"
    aria-controls="playlist-drawer"
    @click="player.drawerOpen = true"
  >
    <span class="drawer-handle__icon">♪</span>
    <span v-if="playlist.count" class="drawer-handle__count">{{ playlist.count }}</span>
  </button>

  <div class="drawer-backdrop" :class="{ 'drawer-backdrop--open': player.drawerOpen }" @click="close"></div>

  <!-- 收合只用 transform 移出畫面，不用 v-if：播放器 iframe 必須一直留在 DOM，關起來時音樂才會繼續播 -->
  <aside
    id="playlist-drawer"
    class="drawer"
    :class="{ 'drawer--open': player.drawerOpen }"
    :aria-hidden="!player.drawerOpen"
    :inert="player.drawerOpen ? null : ''"
  >
    <header class="drawer__head">
      <h2 class="drawer__title">{{ $t('playlist.title') }}</h2>
      <span class="drawer__count">{{ $t('playlist.count', { n: playlist.count }) }}</span>
      <button class="drawer__close" :title="$t('drawer.close')" :aria-label="$t('drawer.close')" @click="close">✕</button>
    </header>

    <div class="drawer__player">
      <div class="drawer__frame">
        <div v-show="player.currentTrack" class="drawer__yt-wrap">
          <div id="drawer-player"></div>
        </div>
        <div v-if="!player.currentTrack" class="drawer__frame-empty">{{ $t('drawer.selectPrompt') }}</div>
      </div>
      <p v-if="player.currentTrack" class="drawer__now">{{ player.currentTrack.name }} — {{ player.currentTrack.artist }}</p>
    </div>

    <div v-if="playlist.isEmpty" class="drawer__empty">
      <p>{{ $t('playlist.empty') }}</p>
      <RouterLink to="/combo-chart" class="drawer__link" @click="close">{{ $t('playlist.goChart') }}</RouterLink>
    </div>

    <ol v-else class="drawer__list">
      <li
        v-for="(track, index) in playlist.tracks"
        :key="track.id"
        class="drawer-item"
        :class="{ 'drawer-item--active': player.currentId === track.id }"
        @click="player.playTrack(track)"
      >
        <span class="drawer-item__rank">{{ index + 1 }}</span>
        <img class="drawer-item__thumb" :src="track.cover" :alt="track.name" />
        <div class="drawer-item__info">
          <span class="drawer-item__title">{{ track.name }}</span>
          <p class="drawer-item__artist">
            <RouterLink
              v-if="track.artistId"
              class="drawer-item__artist-link"
              :to="{ name: 'artist', params: { id: track.artistId } }"
              @click.stop="close"
            >{{ track.artist }}</RouterLink>
            <template v-else>{{ track.artist }}</template>
          </p>
        </div>
        <div class="drawer-item__ops" @click.stop>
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

    <RouterLink v-if="!playlist.isEmpty" to="/playlist" class="drawer__more" @click="close">
      {{ $t('drawer.goPlaylist') }} →
    </RouterLink>
  </aside>
</template>

<script setup>
import { onMounted, onBeforeUnmount } from 'vue'
import { RouterLink } from 'vue-router'
import { usePlaylistStore } from '@/stores/playlist'
import { usePlayerStore } from '@/stores/player'
import { useYouTubePlayer } from '@/composables/useYouTubePlayer'

// 全站共用的播放清單側邊欄，放在 App.vue 的 RouterView 外面，換頁不會被卸載、音樂不中斷
// 全站唯一的「我的播放清單」播放器在這裡建立，播放狀態與操作都在 player store，/playlist 頁共用同一份
const playlist = usePlaylistStore()
const player = usePlayerStore()
player.attach(useYouTubePlayer('drawer-player', { onEnded: () => player.playNext() }))

function close() {
  player.drawerOpen = false
}

function onKeydown(e) {
  if (e.key === 'Escape' && player.drawerOpen) close()
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<style lang="scss" scoped>
@use '@/assets/styles/variables' as *;

$drawer-width: 360px;

.drawer-handle {
  position: fixed;
  right: 0;
  top: 50%;
  transform: translateY(-50%);
  z-index: 150;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 12px 8px;
  font-family: $font-sans;
  color: $white;
  background: $primary;
  border: 0;
  border-radius: 8px 0 0 8px;
  box-shadow: -2px 2px 8px rgba($black, 0.2);
  cursor: pointer;
  transition: background 0.2s, opacity 0.2s;

  &:hover {
    background: $primary-dark;
  }

  &--hidden {
    opacity: 0;
    pointer-events: none;
  }

  &__icon {
    font-size: 1.2rem;
    line-height: 1;
  }

  &--playing &__icon {
    animation: pulse 1.2s ease-in-out infinite;
  }

  &__count {
    min-width: 20px;
    padding: 1px 5px;
    font-size: 0.7rem;
    font-weight: 700;
    color: $primary;
    background: $white;
    border-radius: 10px;
    text-align: center;
  }
}

@keyframes pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.25); }
}

.drawer-backdrop {
  position: fixed;
  inset: 0;
  z-index: 190;
  background: rgba($black, 0.4);
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.3s;

  &--open {
    opacity: 1;
    pointer-events: auto;
  }
}

.drawer {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  z-index: 200;
  width: $drawer-width;
  max-width: 85vw;
  display: flex;
  flex-direction: column;
  background: $white;
  box-shadow: -4px 0 16px rgba($black, 0.15);
  transform: translateX(100%);
  visibility: hidden;
  // 關閉時等滑出動畫跑完才隱藏；visibility 不影響 iframe 播放
  transition: transform 0.3s ease, visibility 0s linear 0.3s;

  &--open {
    transform: translateX(0);
    visibility: visible;
    transition: transform 0.3s ease, visibility 0s;
  }

  &__head {
    display: flex;
    align-items: baseline;
    gap: 12px;
    padding: 20px 20px 16px;
    border-bottom: 2px solid $primary;
  }

  &__title {
    font-family: $font-serif;
    font-size: 1.3rem;
    font-weight: 700;
    color: $text-dark;
  }

  &__count {
    flex: 1;
    font-size: 0.8rem;
    color: $gray-mid;
  }

  &__close {
    align-self: center;
    width: 32px;
    height: 32px;
    @include flex-center;
    font-size: 1rem;
    color: $text-body;
    background: none;
    border: 0;
    cursor: pointer;

    &:hover {
      color: $primary;
    }
  }

  &__player {
    padding: 16px 20px 0;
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

  &__frame-empty {
    position: absolute;
    inset: 0;
    @include flex-center;
    padding: 0 24px;
    font-size: 0.8rem;
    color: rgba($white, 0.6);
    text-align: center;
  }

  &__now {
    margin-top: 10px;
    font-family: $font-sans;
    font-size: 0.85rem;
    font-weight: 700;
    color: $primary;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__empty {
    padding: 32px 20px;
    font-size: 0.9rem;
    color: $text-body;
    text-align: center;

    p {
      margin-bottom: 16px;
    }
  }

  &__link,
  &__more {
    font-family: $font-sans;
    font-size: 0.85rem;
    font-weight: 700;
    color: $primary;
    text-decoration: none;

    &:hover {
      color: $primary-dark;
    }
  }

  &__list {
    flex: 1;
    overflow-y: auto;
    list-style: none;
    margin: 16px 0 0;
    padding: 0 12px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  &__more {
    display: block;
    padding: 14px 20px;
    border-top: 1px solid rgba($black, 0.08);
    text-align: right;
  }
}

.drawer-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 8px;
  border: 2px solid transparent;
  cursor: pointer;
  transition: background 0.2s, border-color 0.2s;

  &:hover {
    background: $gray-light;
  }

  &--active {
    border-color: $primary;
    background: $gray-light;
  }

  &__rank {
    width: 20px;
    flex-shrink: 0;
    font-family: $font-serif;
    font-size: 0.95rem;
    font-weight: 700;
    color: $primary;
    text-align: center;
  }

  &__thumb {
    flex-shrink: 0;
    width: 40px;
    height: 40px;
    object-fit: cover;
  }

  &__info {
    flex: 1;
    min-width: 0;
  }

  &__title {
    display: block;
    font-family: $font-sans;
    font-size: 0.85rem;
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
    font-size: 0.75rem;
    color: $text-body;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__artist-link:hover {
    color: $primary;
    text-decoration: underline;
  }

  &__ops {
    flex-shrink: 0;
    display: flex;
    gap: 2px;
  }
}

.op-btn {
  width: 24px;
  height: 24px;
  @include flex-center;
  font-size: 0.75rem;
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
</style>
