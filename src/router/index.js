import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '@/views/HomeView.vue'

const routes = [
  { path: '/', name: 'home', component: HomeView },
  { path: '/about', name: 'about', component: () => import('@/views/AboutView.vue') },
  { path: '/music', name: 'music', component: () => import('@/views/MusicView.vue') },
  { path: '/picture', name: 'picture', component: () => import('@/views/PictureView.vue') },
  { path: '/yt-chart', name: 'ytChart', component: () => import('@/views/YtChartView.vue') },
  { path: '/combo-chart', name: 'comboChart', component: () => import('@/views/ComboChartView.vue') },
  { path: '/artist/:id', name: 'artist', component: () => import('@/views/ArtistView.vue'), props: true },
  { path: '/playlist', name: 'playlist', component: () => import('@/views/PlaylistView.vue') },
  { path: '/join',name: 'join', component: () => import('@/views/JoinView.vue') }
]

// 頁面資料是非同步載入的，返回時要等內容撐到夠高才能捲回原位；最多等 3 秒
function waitForHeight(top) {
  const deadline = Date.now() + 3000
  return new Promise((resolve) => {
    const check = () => {
      const maxTop = document.documentElement.scrollHeight - window.innerHeight
      if (maxTop >= top || Date.now() > deadline) resolve()
      else setTimeout(check, 50)
    }
    check()
  })
}

const router = createRouter({
  history: createWebHistory(),
  routes,
  async scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      await waitForHeight(savedPosition.top)
      // 等待期間又換頁了就不要捲動新頁面；用 instant 蓋過全站的 smooth，直接回到原位
      return router.currentRoute.value.fullPath === to.fullPath ? { ...savedPosition, behavior: 'instant' } : false
    }
    // 同一頁只改 query（例如 Chart Play 切分類）時停在原位
    if (to.path === from.path) return false
    return { top: 0 }
  }
})

export default router
