<template>
  <AppHeader />
  <RouterView />
  <AppFooter />
  <PlaylistDrawer />
</template>

<script setup>
import { RouterView } from 'vue-router'
import AppHeader from '@/components/AppHeader.vue'
import AppFooter from '@/components/AppFooter.vue'
import PlaylistDrawer from '@/components/PlaylistDrawer.vue'
</script>
