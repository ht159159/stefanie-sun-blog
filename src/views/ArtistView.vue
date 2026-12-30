<template>
  <main class="page">
    <div class="page__content">
      <button class="back-btn" @click="goBack">← {{ $t('artist.back') }}</button>

      <p v-if="loading" class="status">{{ $t('artist.loading') }}</p>
      <p v-else-if="error" class="status">{{ $t('artist.error') }}{{ error }}</p>
      <template v-else-if="artist">
        <header class="artist-head">
          <img v-if="artist.image" class="artist-head__image" :src="artist.image" :alt="artist.name" />
          <div>
            <h1 class="artist-head__name">{{ artist.name }}</h1>
            <a class="artist-head__link" :href="artist.url" target="_blank" rel="noopener">{{ $t('artist.openOnKkbox') }} ↗</a>
          </div>
        </header>

        <section v-if="artist.topTracks.length" class="block">
          <h2 class="section-title">{{ $t('artist.topTracks') }}</h2>
          <ol class="track-list">
            <li v-for="(track, index) in artist.topTracks" :key="track.id">
              <a class="track" :href="track.url" target="_blank" rel="noopener">
                <span class="track__rank">{{ index + 1 }}</span>
                <img class="track__cover" :src="track.cover" alt="" />
                <span class="track__info">
                  <span class="track__name">{{ track.name }}</span>
                  <span class="track__album">{{ track.album }}</span>
                </span>
              </a>
            </li>
          </ol>
        </section>

        <section v-if="artist.albums.length" class="block">
          <h2 class="section-title">{{ $t('artist.albums') }}</h2>
          <div class="album-grid">
            <a
              v-for="album in visibleAlbums"
              :key="album.id"
              class="album"
              :href="album.url"
              target="_blank"
              rel="noopener"
            >
              <img class="album__cover" :src="album.cover" alt="" loading="lazy" />
              <span class="album__name">{{ album.name }}</span>
              <span class="album__year">{{ album.year }}</span>
            </a>
          </div>
          <button v-if="hiddenAlbumCount > 0" class="more-btn" @click="expandAlbums">
            {{ $t('artist.showMore', { n: hiddenAlbumCount }) }}
          </button>
        </section>

        <section v-if="artist.related.length" class="block">
          <h2 class="section-title">{{ $t('artist.related') }}</h2>
          <div class="related-grid">
            <RouterLink
              v-for="item in artist.related"
              :key="item.id"
              class="related"
              :to="{ name: 'artist', params: { id: item.id } }"
            >
              <img class="related__image" :src="item.image" alt="" loading="lazy" />
              <span class="related__name">{{ item.name }}</span>
            </RouterLink>
          </div>
        </section>
      </template>
    </div>
  </main>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'

const ALBUM_PREVIEW_COUNT = 12

const props = defineProps({
  id: { type: String, required: true }
})
const router = useRouter()

const artist = ref(null)
const loading = ref(true)
const error = ref(null)
const showAllAlbums = ref(false)

const visibleAlbums = computed(() =>
  showAllAlbums.value ? artist.value.albums : artist.value.albums.slice(0, ALBUM_PREVIEW_COUNT)
)
const hiddenAlbumCount = computed(() => artist.value.albums.length - visibleAlbums.value.length)

// 展開狀態記在這一筆瀏覽紀錄裡，從相關歌手返回時頁面高度才會一樣，捲動位置才還原得回來
function expandAlbums() {
  showAllAlbums.value = true
  window.history.replaceState({ ...window.history.state, showAllAlbums: true }, '')
}

// history.state.back 由 vue-router 寫入，沒有值代表是直接開網址進來的，站內沒有上一頁可回
function goBack() {
  if (window.history.state?.back) router.back()
  else router.push({ name: 'comboChart' })
}

// 點相關歌手時元件會重複使用、只有 id 改變，所以用 watch 而不是 onMounted
watch(
  () => props.id,
  async (id, _oldId, onCleanup) => {
    const controller = new AbortController()
    onCleanup(() => controller.abort())

    loading.value = true
    error.value = null
    artist.value = null
    showAllAlbums.value = !!window.history.state?.showAllAlbums
    try {
      const res = await fetch(`/api/artist?id=${encodeURIComponent(id)}`, { signal: controller.signal })
      if (!res.ok) throw new Error((await res.json()).error ?? res.statusText)
      artist.value = await res.json()
    } catch (err) {
      if (controller.signal.aborted) return
      error.value = err.message
    }
    if (!controller.signal.aborted) loading.value = false
  },
  { immediate: true }
)
</script>

<style lang="scss" scoped>
@use '@/assets/styles/variables' as *;

.page {
  padding-top: $header-height;

  &__content {
    @include container;
    padding-top: 32px;
    padding-bottom: 80px;
  }
}

.back-btn,
.more-btn {
  padding: 8px 20px;
  font-family: $font-sans;
  font-size: 0.9rem;
  font-weight: 700;
  color: $text-body;
  border: 2px solid rgba($black, 0.15);
  background: $white;
  cursor: pointer;
  transition: color 0.2s, border-color 0.2s;

  &:hover {
    border-color: $primary;
    color: $primary;
  }
}

.back-btn {
  margin-bottom: 32px;
}

.more-btn {
  display: block;
  margin: 32px auto 0;
}

.status {
  font-size: 0.9rem;
  color: $text-body;
}

.artist-head {
  display: flex;
  align-items: center;
  gap: 32px;

  @include respond-to(mobile) {
    gap: 20px;
  }

  &__image {
    flex-shrink: 0;
    width: 200px;
    height: 200px;
    object-fit: cover;
    border-radius: 50%;

    @include respond-to(mobile) {
      width: 104px;
      height: 104px;
    }
  }

  &__name {
    font-family: $font-serif;
    font-size: clamp(1.5rem, 4vw, 2.75rem);
    color: $text-dark;
    overflow-wrap: anywhere;
    margin-bottom: 12px;
  }

  &__link {
    font-size: 0.9rem;
    font-weight: 700;
    color: $primary;

    &:hover {
      color: $primary-dark;
    }
  }
}

.block {
  margin-top: 56px;
}

.section-title {
  display: inline-block;
  margin-bottom: 24px;
  padding-bottom: 12px;
  font-family: $font-serif;
  font-size: 1.5rem;
  font-weight: 700;
  border-bottom: 2px solid $primary;
}

.track-list {
  list-style: none;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px 32px;

  @include respond-to(mobile) {
    grid-template-columns: minmax(0, 1fr);
  }
}

.track {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px;
  transition: background 0.2s;

  &:hover {
    background: $gray-light;
  }

  &__rank {
    flex-shrink: 0;
    width: 28px;
    font-family: $font-serif;
    font-size: 1.1rem;
    font-weight: 700;
    color: $primary;
    text-align: center;
  }

  &__cover {
    flex-shrink: 0;
    width: 48px;
    height: 48px;
    object-fit: cover;
  }

  &__info {
    min-width: 0;
  }

  &__name,
  &__album {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__name {
    font-size: 0.95rem;
    font-weight: 700;
    color: $text-dark;
  }

  &__album {
    font-size: 0.8rem;
    color: $text-body;
  }
}

.album-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 24px;

  @include respond-to(mobile) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }
}

.album {
  &__cover {
    display: block;
    width: 100%;
    aspect-ratio: 1;
    object-fit: cover;
    background: $gray-light;
    margin-bottom: 8px;
  }

  &__name {
    display: block;
    font-size: 0.9rem;
    font-weight: 700;
    color: $text-dark;
    overflow-wrap: anywhere;
  }

  &__year {
    font-size: 0.8rem;
    color: $text-body;
  }

  &:hover &__name {
    color: $primary;
  }
}

.related-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 24px 16px;

  @include respond-to(mobile) {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

.related {
  text-align: center;

  &__image {
    display: block;
    width: 100%;
    max-width: 112px;
    aspect-ratio: 1;
    margin: 0 auto 8px;
    object-fit: cover;
    background: $gray-light;
    border-radius: 50%;
  }

  &__name {
    font-size: 0.85rem;
    color: $text-dark;
    overflow-wrap: anywhere;
  }

  &:hover &__name {
    color: $primary;
  }
}
</style>
