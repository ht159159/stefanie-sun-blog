# stefanie-sun-blog

Vue 3 + Vite 專案。

## 部署 / CI-CD

- GitHub repo: https://github.com/ht159159/stefanie-sun-blog
- 部署平台: Vercel（Team: sheepblog）
- 線上網址: https://stefanie-sun-blog.vercel.app
- 流程: push 到 `main` 分支 → Vercel 自動 build（`npm run build`）+ 部署，開 PR 會自動產生 Preview 網址
- 不需要額外的 GitHub Actions workflow，CI/CD 由 Vercel 串接 GitHub 處理

## KKBOX 排行榜（首頁 ChartSection）

- 首頁的排行榜區塊即時打 KKBOX Open API 取得資料，不是靜態資料
- 架構:
  - `api/_lib/kkbox.js` — 抓資料的核心邏輯（token + charts + tracks）
  - `api/charts.js` — Vercel Serverless Function，正式站的 `/api/charts` 路由
  - `vite.config.js` 的 `kkboxChartsApi` plugin — 本機 `npm run dev` / `npm run preview` 用的對應路由，跟 `api/charts.js` 共用同一份 `_lib/kkbox.js`
  - `src/components/ChartSection.vue` — 進頁面時 `fetch('/api/charts')`
- 需要的環境變數: `KKBOX_CLIENT_ID`、`KKBOX_CLIENT_SECRET`（KKBOX Open API 的 App 憑證，Client Credentials Flow）
  - 本機開發: 寫在專案根目錄 `.env`（已加入 `.gitignore`，不會進 git）
  - Vercel 正式站: Vercel 專案 → Settings → Environment Variables 新增這兩組 key，Production / Preview / Development 都勾選
  - **改動環境變數後要手動觸發一次重新 deploy 才會生效**
- 若這兩個環境變數在 Vercel 上沒設定，`/api/charts` 會回傳 502

### 取得 KKBOX App 憑證

1. 到 [developer.kkbox.com](https://developer.kkbox.com/) 註冊開發者帳號
2. 建立一個 App，取得 App ID（= `KKBOX_CLIENT_ID`）與 App Secret（= `KKBOX_CLIENT_SECRET`）
3. 因為只是抓公開排行榜資料（不需要使用者登入），走 **Client Credentials Flow** 就夠了，App 的 Redirect Uri 欄位不用填
4. Charts API 端點: `GET https://api.kkbox.com/v1.1/charts?territory=TW`（territory 只支援 HK / JP / MY / SG / TW），單一榜單歌曲清單: `GET https://api.kkbox.com/v1.1/charts/{playlist_id}/tracks?territory=TW`
5. 目前程式寫死抓「華語單曲日榜」前 10 首，要改榜單或地區的話改 `api/_lib/kkbox.js` 裡的 `CHART_TITLE` / `TRACK_LIMIT`

## YouTube 音樂排行榜（獨立頁面 `/yt-chart`）

- 獨立頁面，走 `/yt-chart` route，跟首頁的 KKBOX 排行榜是各自獨立的兩個功能
- 用官方 **YouTube Data API v3** 的 `videos.list?chart=mostPopular&videoCategoryId=10`，抓「音樂類別」熱門影片
  - 注意：這不是 YouTube Music 官方排行榜（無串流播放量加權等演算法），YouTube 沒有公開該榜單的 API；`videos.list` 的 mostPopular chart 是唯一有官方文件支援、穩定可用的替代方案
- 架構跟 KKBOX 排行榜一致:
  - `api/_lib/youtube.js` — 抓資料的核心邏輯
  - `api/yt-chart.js` — Vercel Serverless Function，正式站的 `/api/yt-chart` 路由（**檔名必須跟路由一致**，Vercel 用檔名自動對應路由，跟本機 vite plugin 手動掛路徑不同）
  - `vite.config.js` 的 `ytChartApi` plugin — 本機 `npm run dev` / `npm run preview` 用的對應路由，跟 `api/yt-chart.js` 共用同一份 `_lib/youtube.js`
  - `src/views/YtChartView.vue` — 進頁面時 `fetch('/api/yt-chart')`
- 需要的環境變數: `YOUTUBE_API_KEY`
  - 本機開發: 寫在專案根目錄 `.env`（已加入 `.gitignore`，不會進 git）
  - Vercel 正式站: Vercel 專案 → Settings → Environment Variables 新增這組 key，Production / Preview / Development 都勾選
  - **改動環境變數後要手動觸發一次重新 deploy 才會生效**
- 若這個環境變數在 Vercel 上沒設定，`/api/yt-chart` 會回傳 502
- 目前寫死抓台灣（`regionCode=TW`）前 10 名，要改地區或筆數的話改 `api/_lib/youtube.js` 裡呼叫 `fetchYtChartData` 的 `regionCode` 參數 / `RESULT_LIMIT`

### 取得 YouTube Data API Key

1. 前往 [Google Cloud Console](https://console.cloud.google.com/)，建立一個新專案（或用現有的）
2. 左側選單「APIs & Services」→「Library」，搜尋 **YouTube Data API v3**，點進去按「Enable」啟用
3. 左側選單「APIs & Services」→「Credentials」→「Create Credentials」→「API key」，會直接產生一組 key
4. 建議點「Edit API key」加上限制，避免 key 被盜用：
   - **Application restrictions**：本機開發階段可先選 None，正式上線後可改成 HTTP referrers 限制只給自己的網域用
   - **API restrictions**：選「Restrict key」，只勾選 YouTube Data API v3
5. 複製 key 貼到專案根目錄 `.env` 的 `YOUTUBE_API_KEY=` 後面即可
6. 免費額度預設每天 10,000 units，這個查詢每次只花 1 unit，練習用完全夠

## KKBOX + YouTube 結合版排行榜（獨立頁面 `/combo-chart`）

- 背景：YouTube 官方沒有「華語/西洋」這種語言分類的排行榜（見上面 `/yt-chart` 的限制），但 KKBOX 有官方定義好的日榜可以拆分類；這個功能用 **KKBOX 榜單當排名來源**，再逐首用「歌手 歌名」去 YouTube 搜尋比對出對應 MV，讓使用者可以直接在頁面上點播放
- 頁面有兩層分頁：上層「單曲 / 新歌」（`chartType`），下層「華語 / 西洋」（`category`），交叉對應 KKBOX 的「華語單曲日榜」「西洋單曲日榜」「華語新歌日榜」「西洋新歌日榜」四種榜單
- 架構:
  - `api/_lib/comboChart.js` — 核心邏輯，`CHART_TITLES[chartType][category]` 查出榜單名稱，呼叫 `kkbox.js` 的 `fetchChartData(territory, chartTitle)` 拿榜單，再對每首歌呼叫 `youtube.js` 的 `searchVideoId(query)` 比對 MV；`fetchComboChartData(chartType, category, territory)`
  - `api/_lib/youtube.js` 的 `searchVideoId()` — 用 YouTube Data API 的 `search.list`（`q=歌手 歌名`、`videoCategoryId=10`）搜尋最相關的一支影片
  - `api/combo-chart.js` — Vercel Serverless Function，正式站路由 `/api/combo-chart?chartType=single|new&category=mandarin|western`（檔名需跟路由一致，見上面 yt-chart 的說明）
  - `vite.config.js` 的 `comboChartApi` plugin — 本機 dev 對應路由
  - `src/views/ComboChartView.vue` — 兩層分頁切換 + 左清單右播放器（跟 `/yt-chart` 同一套播放器 UI），某首歌若找不到對應 MV（`videoId` 為 `null`）該項目會顯示「找不到對應 MV」且不能點
- **quota 注意**：`search.list` 每次呼叫要花 **100 units**（`videos.list` 只要 1 unit），一份榜單 10 首歌 = 每次刷新約 1000 units，免費額度一天 10,000 units 大約能刷新 10 次。`searchVideoId()` 的快取已改用 **Upstash Redis**（TTL 24 小時），跨 Serverless Function 執行個體、跨冷啟動都共用同一份快取，不會像記憶體快取那樣每次冷啟動就重置
  - 快取層級：`yt:search:*` 單首搜尋 24 小時；`combo:v3:*` 整份榜單到台北午夜（有歌配對失敗時只存 10 分鐘）；`yt:chart:*` 熱門影片榜 1 小時；`artist:v2:*` 歌手資料 24 小時；各支 API 另外有 Vercel CDN `s-maxage` 快取
  - `api/_lib/redis.js` 用 `getRedis()` 在第一次呼叫時才建立 client，**不要改回 import 時建立**：`vite.config.js` 會先 import 再寫入 `process.env`，import 時建立會讓本機 dev 完全沒有快取
  - 需要的環境變數：`UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`（或透過 Vercel Marketplace 安裝時可能是舊版命名 `KV_REST_API_URL` / `KV_REST_API_TOKEN`，程式碼兩種都支援）
  - 安裝方式：Vercel 專案 → Storage 或 Marketplace → 搜尋「Upstash」→ Install → 選 Redis → Connect 到這個專案，會自動寫入對應環境變數（Production / Preview / Development）
  - 本機開發：從 Vercel Dashboard 複製這兩組 key 貼到專案根目錄 `.env`，或用 `vercel env pull .env` 拉下來
  - 若沒有設定這兩個環境變數，`searchVideoId()` 會直接跳過快取、每次都打 API，不會噴錯，但等於沒有快取效果
- **合輯的歌手**：KKBOX API 只有專輯歌手（`track.album.artist`），沒有單曲演唱者，合輯會拿到「Various Artists」。`kkbox.js` 的 `getArtistLabel()` 遇到這種情況改用專輯名，顯示與 MV 搜尋都用它
- 這個功能同時需要 `KKBOX_CLIENT_ID`、`KKBOX_CLIENT_SECRET`、`YOUTUBE_API_KEY` 三組環境變數都設定好才能動

## 歌手頁（`/artist/:id`）

- 從首頁「華語新歌最新消息」、`/combo-chart`、播放清單側邊欄與 `/playlist` 點歌手名進入，`:id` 是 KKBOX 歌手 ID（榜單資料的 `artistId`）；合輯的 `artistId` 是 `null`，只顯示純文字
- 架構：`api/_lib/artist.js`（核心邏輯）、`api/artist.js`（正式站 `/api/artist?id=`）、`vite.config.js` 的 `artistApi`（本機路由）、`src/views/ArtistView.vue`
- 舊的播放清單沒有 `artistId`，`playlist` store 建立時會打 `/api/track-artists?ids=` 用歌曲 ID 反查補上
- 只用 KKBOX API，不花 YouTube 額度；熱門歌曲與專輯都是連到 KKBOX
- KKBOX 的發行日可能是 `2002-05-00` 這種不完整日期，不要轉成 `Date`；也會回傳已下架的舊版專輯（`available_territories` 為空），已在 `normalizeAlbums()` 濾掉並去重
- 「回上一頁」：站內有上一頁就 `router.back()`，直接開網址進來的則回 `/combo-chart`
- `/combo-chart` 的分類記在 query（`?type=single&lang=western`），返回時才能停在原本的分類；捲動位置由 router 的 `scrollBehavior` 還原（會等非同步內容載入）

## 播放清單（側邊欄 + 獨立頁面 `/playlist`）

- 純前端功能，不需要後端或環境變數：在 `/combo-chart` 每首有 MV 的歌右側按「＋」加入，再按一次（✓）移除
- 播放方式：每一頁右側都有把手，點開滑出側邊欄播放；`/playlist` 頁控制的是**同一個**播放器，兩邊狀態永遠一致，換頁音樂不中斷
- 循環播放：最後一首播完回到第一首（Chart Play 與我的播放清單都是）；刪除正在播的歌會接下一首，刪的是最後一首就回到第一首，清單刪空才停止
- 架構:
  - `src/stores/playlist.js` — 清單資料。Pinia Setup Store：`tracks`（`{ id, name, artist, artistId, cover, videoId }`）、`count` / `isEmpty` / `has(id)`、`add` / `remove` / `toggle` / `moveUp` / `moveDown` / `clear`；用 `watch` deep 寫入 localStorage（key: `playlist`），store 建立時讀回
  - 歌曲 `id` 沿用 combo-chart 的 `trackKey()`（KKBOX url，沒有則 `歌手::歌名`），同一首歌不會重複加入
  - `src/stores/player.js` — 播放狀態，側邊欄與 `/playlist` 頁共用：`currentId` / `currentTrack` / `playing`、`playTrack` / `playNext` / `playPrev` / `playAll` / `togglePause` / `stop` / `removeTrack` / `clear`，以及側邊欄開關 `drawerOpen`。本身不建立播放器，由 `PlaylistDrawer` 呼叫 `attach()` 把 `useYouTubePlayer()` 的回傳值註冊進來
  - `src/components/PlaylistDrawer.vue` — 放在 `App.vue` 的 `RouterView` 外面，全站唯一的「我的播放清單」播放器（`#drawer-player`）在這裡。Esc／遮罩／✕ 關閉
  - `src/views/PlaylistView.vue` — 左清單（上移 / 下移 / 移除）＋右「正在播放」卡片（封面、播放中／已暫停、⏮ ⏯ ⏭、「看影片」打開側邊欄），**沒有自己的 iframe**
  - `src/composables/useYouTubePlayer.js` — 共用 YouTube IFrame 播放器：`play(videoId)` / `stop()` / `pause()` / `resume()`、`playing` ref、`onEnded` callback、`isOtherPlaying()`；元件卸載自動 destroy。`ComboChartView`、`YtChartView`、`PlaylistDrawer` 都用它。**新增任何播放 YouTube 的頁面都要用這個 composable，不要直接寫 `<iframe>`**，否則不會跟其他播放器互相暫停
  - `AppHeader.vue` 導覽列的 Playlist 旁用 badge 顯示曲數（桌機 + 手機選單）
- 多個播放器的協調（`useYouTubePlayer.js` 模組層級的 `instances` Set）：任一播放器開始播放，就暫停其他所有播放器，避免同時出聲；Chart Play 與 YT Chart 載入榜單時若 `isOtherPlaying()`（側邊欄正在播）就不自動播放第一首
- 踩過的坑，修改時注意:
  - **側邊欄收合只能用 CSS transform／visibility，不能用 `v-if`**：播放器 iframe 必須一直留在 DOM，關起來音樂才會繼續播
  - **同一個 iframe 不能搬到另一個位置**：搬動 DOM 會讓 iframe 重新載入、音樂中斷，這也是 `/playlist` 頁改用卡片控制側邊欄播放器、而不是把影片搬過去的原因
  - 頁面播放器容器若被 `v-if` 拿掉再重建（例如切換分頁時的 loading 狀態），舊 player 的 iframe 會脫離 DOM；`play()` 會用 `getIframe().isConnected` 偵測並自動重建 player，別拿掉這個檢查
- 文字在 `locales/*.js` 的 `playlist`、`drawer`、`nowPlaying` 區塊
