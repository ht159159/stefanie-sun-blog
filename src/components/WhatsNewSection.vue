<template>
  <section class="whats-new">
    <div class="whats-new__inner">
      <h2 class="whats-new__title">{{ $t('whatsNew.title') }}</h2>

      <p v-if="loading" class="whats-new__status">{{ $t('chart.loading') }}</p>
      <p v-else-if="error" class="whats-new__status">{{ $t('chart.error') }}{{ error }}</p>
      <div v-else class="whats-new__grid">
        <div v-for="track in tracks" :key="track.rank" class="card">
          <span class="card__rank">{{ track.rank }}</span>
          <div class="card__cover">
            <img :src="track.cover" :alt="track.name" />
          </div>
          <h3 class="card__title">{{ track.name }}</h3>
          <p class="card__body">
            <RouterLink v-if="track.artistId" class="card__artist-link" :to="{ name: 'artist', params: { id: track.artistId } }">{{ track.artist }}</RouterLink>
            <template v-else>{{ track.artist }}</template>
          </p>
        </div>
      </div>

      <div class="whats-new__more">
        <RouterLink to="/combo-chart" class="whats-new__more-btn">{{ $t('whatsNew.viewMore') }}</RouterLink>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { RouterLink } from 'vue-router'

const tracks = ref([])
const loading = ref(true)
const error = ref(null)

onMounted(async () => {
  try {
    const res = await fetch('/api/combo-chart?chartType=new&category=mandarin')
    if (!res.ok) throw new Error((await res.json()).error ?? res.statusText)
    const data = await res.json()
    tracks.value = data.tracks.slice(0, 3)
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
})
</script>

<style lang="scss" scoped>
@use '@/assets/styles/variables' as *;

.whats-new {
  padding: 80px 0;
  background: $white;

  &__inner {
    @include container;
  }

  &__title {
    font-family: $font-serif;
    font-size: 1.75rem;
    font-weight: 700;
    color: $text-dark;
    text-align: center;
    margin-bottom: 40px;
  }

  &__status {
    font-size: 0.9rem;
    color: $text-body;
    text-align: center;
  }

  &__grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 48px;

    @include respond-to(mobile) {
      grid-template-columns: 1fr;
      gap: 40px;
    }
  }

  &__more {
    text-align: center;
    margin-top: 48px;
  }

  &__more-btn {
    display: inline-block;
    padding: 12px 32px;
    border: 2px solid $text-dark;
    font-size: 0.9rem;
    font-weight: 500;
    letter-spacing: 0.05em;
    color: $text-dark;
    transition: background 0.25s, color 0.25s, border-color 0.25s;

    &:hover {
      background: $primary;
      color: $white;
      border-color: $primary;
    }
  }
}

.card {
  text-align: center;

  &__rank {
    display: block;
    font-family: $font-serif;
    font-size: 1.5rem;
    font-weight: 700;
    color: $primary;
    margin-bottom: 16px;
  }

  &__cover {
    width: 160px;
    height: 160px;
    margin: 0 auto 20px;

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }

  &__title {
    font-family: $font-serif;
    font-size: 1.1rem;
    font-weight: 700;
    color: $text-dark;
    margin-bottom: 8px;
  }

  &__body {
    font-size: 0.9rem;
    color: $text-body;
  }

  &__artist-link:hover {
    color: $primary;
    text-decoration: underline;
  }
}
</style>
