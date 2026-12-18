<script setup>
import { onMounted, onBeforeUnmount, ref } from 'vue'
import { withBase } from 'vitepress'
import MarkdownIt from 'markdown-it'
import coffeeRaw from '../../../posts/coffee-shops.md?raw'
import fuxikeRaw from '../../../posts/fuxike.md?raw'

/* ---------------- 资源 ---------------- */

const coverImg = withBase('/images/woman-with-parasol-wide.jpg')
const gardenImg = withBase('/gallery/v5-garden.jpg')
// A local preview can override the first frame without bundling the film in production.
const preview = import.meta.env.DEV && import.meta.env.VITE_GALLERY_FILM
const cathedralImg = withBase(preview ? import.meta.env.VITE_GALLERY_HALL : '/gallery/cathedral.webp')
const domeImg = withBase('/gallery/v4-dome.jpg')
const templeImg = withBase('/gallery/gate-sky.webp')
const libraryImg = withBase('/gallery/v6-library.jpg')
const gateLeaves = ['left', 'right'].map(side => withBase(`/gallery/gate-${side}.webp`))
const notesHref = withBase('/notes/index.html')
const homeHref = withBase('/')

/* ---------------- 文章渲染（构建期读入 md 原文） ---------------- */

function stripFrontmatter(src) {
  return src.replace(/^---[\s\S]*?---\s*/, '')
}

const md = new MarkdownIt({ html: true, linkify: true })
const defaultImageRule = md.renderer.rules.image
md.renderer.rules.image = (tokens, idx, options, env, self) => {
  const src = tokens[idx].attrGet('src')
  if (src && src.startsWith('/')) tokens[idx].attrSet('src', withBase(src))
  if (defaultImageRule) return defaultImageRule(tokens, idx, options, env, self)
  return self.renderToken(tokens, idx, options)
}

// 纸页头部已展示标题，去掉正文里的第一个 H1，避免重复
function renderArticle(raw) {
  return md
    .render(stripFrontmatter(raw))
    .replace(/<h1[^>]*>[\s\S]*?<\/h1>\s*/, '')
}

const articles = {
  coffee: { title: '咖啡探店合集', html: renderArticle(coffeeRaw) },
  fuxike: { title: '浮西容与', html: renderArticle(fuxikeRaw) }
}

// 以 1120 × 630 的设计稿为坐标系。每个画框可单独指定影像页或静态图。
const frames = [
  { x: 122, y: 406, w: 131, h: 195, ...(preview
    ? { title: import.meta.env.VITE_GALLERY_TITLE, film: withBase(preview) }
    : { title: '小镇街景', image: 'town' }) },
  { x: 312, y: 449, w: 74, h: 131, title: '窗前', image: 'dawn' },
  { x: 399, y: 470, w: 44, h: 86, title: '天使', image: 'angel' },
  { x: 721, y: 470, w: 44, h: 86, title: '河畔', image: 'river' },
  { x: 808, y: 449, w: 74, h: 131, title: '海上日出', image: 'sea' },
  { x: 998, y: 406, w: 131, h: 195, title: '雾海上的漫游者', image: 'fog' }
]
const shelfBooks = [
  { id: 'coffee', title: '咖啡探店合集', x: 111, y: 446, w: 62, h: 32 },
  { id: 'fuxike', title: '浮西容与', x: 210, y: 443, w: 62, h: 28 },
  { id: 'private', title: '私密书架', x: 957, y: 444, w: 62, h: 30, href: notesHref }
]

/* ---------------- 状态 ---------------- */

const trackRef = ref(null)
const viewportRef = ref(null)
const stageRef = ref(null)
const whiteRef = ref(null)
const gateRef = ref(null)
const templeGlowRef = ref(null)
const coverCopyRef = ref(null)
const coverBgRef = ref(null)
const progressRef = ref(null)
const galleryActive = ref(false)

const showHint = ref(true)
const libraryActive = ref(false)
const pickedId = ref('')
const reader = ref(null)
const cinema = ref(null)

let raf = 0
let reduceMotion = false
let layerNodes = []


function pos(p) {
  return {
    left: `${p.x / 1120 * 100}%`, top: `${p.y / 630 * 100}%`,
    width: `${(p.w || 66) / 1120 * 100}%`, height: `${(p.h || 39) / 630 * 100}%`
  }
}

/* ---------------- 抽书 / 阅读 / 影院 ---------------- */

function lockScroll(lock) {
  document.body.style.overflow = lock ? 'hidden' : ''
}

function pickBook(b) {
  if (pickedId.value || reader.value) return
  showHint.value = false

  if (b.href) {
    window.open(b.href, '_blank', 'noopener')
    return
  }

  pickedId.value = b.id
  window.setTimeout(() => {
    pickedId.value = ''
    const art = articles[b.id]
    if (art) {
      reader.value = art
      lockScroll(true)
    }
  }, 420)
}

function closeReader() {
  reader.value = null
  if (!cinema.value) lockScroll(false)
}

function openCinema(frame) {
  cinema.value = frame
  lockScroll(true)
}
function closeCinema() {
  cinema.value = null
  if (!reader.value) lockScroll(false)
}

function onKey(e) {
  if (e.key !== 'Escape') return
  if (reader.value) closeReader()
  else if (cinema.value) closeCinema()
}

/* ---------------- 滚动时间线 ----------------
   轨道是一条长滚动区，内部 16:9 舞台 sticky；
   各场景按总进度 p 做交叉溶解与轻微推进，末段白光把神庙门溶入图书馆。 */

const clamp01 = (v) => Math.min(1, Math.max(0, v))
function smooth(a, b, x) {
  const t = clamp01((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
function envelope(p, a, b, c, d) {
  if (p < a || p > d) return 0
  if (p < b) return smooth(a, b, p)
  if (p <= c) return 1
  return 1 - smooth(c, d, p)
}

// 每个场景的淡入 / 全显 / 淡出区间
// 封面是独立全屏段，不参与这条舞台时间线；这里从花园开始
const SCENES = [
  { key: 'garden',    img: gardenImg,    a: 0.0,   b: 0.0,  c: 0.15, d: 0.23, zoom: 0.09 },
  { key: 'cathedral', img: cathedralImg, a: 0.19,  b: 0.26, c: 0.39, d: 0.47, zoom: 0.05 },
  { key: 'dome',      img: domeImg,      a: 0.43,  b: 0.49, c: 0.55, d: 0.61, zoom: 0.14 },
  { key: 'temple',    img: templeImg,    a: 0.57,  b: 0.63, c: 0.72, d: 0.79, zoom: 0.035 },
  { key: 'library',   img: libraryImg,   a: 0.78,  b: 0.85, c: 1.02, d: 1.1,  zoom: 0.06 }
]

function renderTimeline() {
  const track = trackRef.value
  if (!track) return
  const total = Math.max(1, track.offsetHeight - window.innerHeight)
  const rect = track.getBoundingClientRect()
  const p = clamp01(-rect.top / total)

  // 全屏封面随原生滚动轻微视差、文字淡出
  const coverP = clamp01(window.scrollY / (window.innerHeight * 0.75))
  if (coverCopyRef.value) {
    coverCopyRef.value.style.opacity = (1 - coverP).toFixed(3)
    coverCopyRef.value.style.transform = `translateY(${(window.scrollY * -0.12).toFixed(1)}px)`
  }
  if (coverBgRef.value && !reduceMotion) {
    coverBgRef.value.style.transform =
      `translate3d(0, ${(window.scrollY * 0.06).toFixed(1)}px, 0) scale(1.1)`
  }

  for (const node of layerNodes) {
    const { el, amb, a, d, zoom } = node
    const op = envelope(p, node.a, node.b, node.c, node.d)
    if (el) el.style.opacity = op.toFixed(3)
    if (amb) amb.style.opacity = op.toFixed(3)
    if (!reduceMotion && el && op > 0) {
      const local = clamp01((p - a) / (d - a))
      const scale = (node.key === 'temple' ? 1.015 : 1.035) + local * zoom
      const ty = (local - 0.5) * -1.2
      el.style.transform = `scale(${scale.toFixed(4)}) translateY(${ty.toFixed(3)}%)`
    }
  }

  // Both pairs share the same hinges. Reverse scrolling retraces the exact pose.
  if (gateRef.value) {
    const opening = reduceMotion ? 1 : smooth(0.632, 0.708, p)
    gateRef.value.style.setProperty('--swing', `${(opening * 76).toFixed(2)}deg`)
  }
  // 神庙门内金光随推进增强
  if (templeGlowRef.value) {
    templeGlowRef.value.style.opacity = smooth(0.676, 0.785, p).toFixed(3)
  }

  // 门 → 图书馆的白金光溶解
  if (whiteRef.value) {
    const w = smooth(0.72, 0.79, p) * (1 - smooth(0.85, 0.92, p))
    whiteRef.value.style.opacity = w.toFixed(3)
  }

  // 底部进度线
  if (progressRef.value) {
    progressRef.value.style.transform = `scaleX(${p.toFixed(4)})`
  }

  // 热点仅在所属场景足够清晰时可点
  galleryActive.value = p > 0.235 && p < 0.425
  libraryActive.value = p > 0.895
}

function onScroll() {
  cancelAnimationFrame(raf)
  raf = requestAnimationFrame(renderTimeline)
}

onMounted(() => {
  reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  document.body.classList.add('gx-body')

  const stage = stageRef.value
  const vp = viewportRef.value
  if (stage) {
    layerNodes = SCENES.map((cfg) => {
      const el = stage.querySelector(`[data-scene="${cfg.key}"]`)
      const amb = vp ? vp.querySelector(`[data-ambient="${cfg.key}"]`) : null
      return { ...cfg, el, amb }
    }).filter((n) => n.el || n.amb)
  }

  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onScroll, { passive: true })
  window.addEventListener('keydown', onKey)
  renderTimeline()
})

onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onScroll)
  window.removeEventListener('keydown', onKey)
  document.body.classList.remove('gx-body')
  document.body.style.overflow = ''
})
</script>

<template>
  <div class="gx">
    <header class="gx-top" :inert="!!cinema || !!reader">
      <a class="gx-brand" :href="homeHref"><span>江绸的博客</span></a>
      <a class="gx-home" :href="homeHref"><span>返回首页</span></a>
    </header>

    <!-- 莫奈封面：保持原来的全屏首屏，不进入 16:9 舞台 -->
    <section class="gx-cover-screen">
      <div
        ref="coverBgRef"
        class="gx-cover-bg"
        :style="{ backgroundImage: `url(${coverImg})` }"
      ></div>
      <div class="gx-cover-shade"></div>
      <div ref="coverCopyRef" class="gx-cover-copy">
        <p class="gx-eyebrow"><span>CLAUDE MONET · 1875</span></p>
        <h1><span>江绸的博客</span></h1>
        <p class="gx-slogan"><span>庭院很大，可以有围墙</span></p>
      </div>
    </section>

    <!-- 长滚动轨道 + 固定 16:9 舞台 -->
    <main ref="trackRef" class="gx-track" :inert="!!cinema || !!reader">
      <div ref="viewportRef" class="gx-viewport">
        <!-- 舞台外黑边：同场景放大模糊填充，随交叉溶解同步 -->
        <div class="gx-ambient" aria-hidden="true">
          <div
            v-for="cfg in SCENES"
            :key="`amb-${cfg.key}`"
            class="gx-ambient-img"
            :data-ambient="cfg.key"
            :style="{ backgroundImage: `url(${cfg.img})` }"
          ></div>
        </div>
        <div ref="stageRef" class="gx-stage">

          <!-- 花园石阶与鸽群 -->
          <section class="gx-layer" data-scene="garden">
            <img class="gx-img" :src="gardenImg" alt="花园石阶与鸽群" />
            <div class="gx-soft-shade"></div>
          </section>

          <!-- 白石教堂与画框 -->
          <section class="gx-layer" data-scene="cathedral" :inert="!galleryActive">
            <img class="gx-img" :src="cathedralImg" alt="玫瑰窗下的白石中殿，两侧各悬三幅画" />
            <button
              v-for="frame in frames"
              :key="frame.x"
              class="gx-frame-hot"
              type="button"
              :style="pos(frame)"
              :aria-label="`${frame.film ? '播放' : '查看'}《${frame.title}》`"
              @click="openCinema(frame)"
            >
              <span class="gx-frame-hover"></span>
            </button>
          </section>

          <!-- 穹顶 -->
          <section class="gx-layer" data-scene="dome">
            <img class="gx-img" :src="domeImg" alt="教堂穹顶壁画" />
          </section>

          <!-- 静水之门 -->
          <section class="gx-layer" data-scene="temple">
            <img class="gx-img" :src="templeImg" alt="立在静水上的双扇门与倒影" />
            <div ref="gateRef" class="gx-gate" aria-hidden="true">
              <svg width="0" height="0" focusable="false">
                <filter id="gx-ripple" x="-10%" y="-5%" width="120%" height="110%" color-interpolation-filters="sRGB">
                  <feTurbulence baseFrequency="0.022 0.34" numOctaves="2" seed="12" result="waves" />
                  <feDisplacementMap in="SourceGraphic" in2="waves" scale="16" xChannelSelector="R" yChannelSelector="G" />
                </filter>
              </svg>
              <div v-for="plane in ['doors', 'water']" :key="plane" :class="`gx-${plane}`">
                <div class="gx-hinges">
                  <img v-for="src in gateLeaves" :key="src" :src="src" class="gx-leaf" alt="" />
                </div>
              </div>
            </div>
            <div ref="templeGlowRef" class="gx-temple-glow"></div>
          </section>

          <!-- 天堂图书馆 -->
          <section class="gx-layer gx-library-layer" data-scene="library" :inert="!libraryActive">
            <img class="gx-img" :src="libraryImg" alt="双层书廊环绕着正对落地窗的书桌" />

            <div class="gx-shelf-layer">
              <button
                v-for="(b, i) in shelfBooks"
                :key="b.id"
                type="button"
                class="gx-book-hot"
                :class="{ picked: pickedId === b.id, private: !!b.href }"
                :style="pos(b)"
                :aria-label="`抽出《${b.title}》`"
                @click="pickBook(b)"
              >
                <span class="gx-book-hover"></span>
                <span class="gx-book-label"><span>{{ b.title }}</span></span>
                <span v-if="i === 0 && showHint && libraryActive" class="gx-book-pulse"></span>
              </button>
            </div>

            <transition name="gx-fade">
              <div v-if="showHint && libraryActive && !reader" class="gx-hint">
                <span>书架上的书，可以抽出来，到窗前书桌上读</span>
              </div>
            </transition>
          </section>

          <!-- 门 → 图书馆 的白金光溶解 -->
          <div ref="whiteRef" class="gx-whiteout"></div>
        </div>
      </div>
    </main>

    <!-- 底部滚动进度 -->
    <div class="gx-progress"><i ref="progressRef"></i></div>

    <!-- 书桌纸页阅读 -->
    <transition name="gx-paper">
      <div
        v-if="reader"
        class="gx-reader"
        role="dialog"
        aria-modal="true"
        :aria-label="reader.title"
        @click.self="closeReader"
      >
        <article class="gx-paper">
          <header class="gx-paper-head">
            <p class="gx-paper-kicker"><span>天堂图书馆 · 展开的书</span></p>
            <h2>{{ reader.title }}</h2>
            <button class="gx-paper-close" type="button" @click="closeReader"><span>合上书 ✕</span></button>
          </header>
          <div class="gx-paper-body" v-html="reader.html"></div>
        </article>
      </div>
    </transition>

    <!-- 影像影院 -->
    <transition name="gx-fade">
      <div
        v-if="cinema"
        class="gx-cinema"
        role="dialog"
        aria-modal="true"
        :aria-label="cinema.title"
        @click.self="closeCinema"
      >
        <div class="gx-cinema-bar">
          <span class="gx-cinema-title"><span>{{ cinema.title }}{{ cinema.film ? ' · 交互影像诗' : '' }}</span></span>
          <button type="button" class="gx-cinema-close" aria-label="关闭" @click="closeCinema"><span>✕</span></button>
        </div>
        <iframe
          v-if="cinema.film"
          class="gx-cinema-frame"
          :src="cinema.film"
          :title="cinema.title"
          allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
        ></iframe>
        <img v-else class="gx-artwork" :src="withBase(`/gallery/study-${cinema.image}.jpg`)" :alt="cinema.title" @click="closeCinema" />
      </div>
    </transition>
  </div>
</template>

<style scoped>
.gx {
  --gold: #c8a45d;
  --gold-light: #ecd9a6;
  --paper: #f3ead8;
  --ink: #211a12;
  --serif: "Noto Serif SC", "Songti SC", "STSong", "SimSun", Georgia, serif;

  position: relative;
  width: 100%;
  background: #05060a;
  color: #ece2cf;
  font-family: var(--serif);
  overflow-x: clip;
}

:global(body.gx-body) {
  margin: 0;
  background: #05060a;
}

.gx * { box-sizing: border-box; }
.gx a { color: inherit; text-decoration: none; }
.gx button { font-family: var(--serif); }

/* ============ 顶栏 ============ */
.gx-top {
  position: fixed;
  top: 0; left: 0; right: 0;
  z-index: 40;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 22px clamp(20px, 4vw, 54px);
  background: linear-gradient(180deg, rgba(0, 0, 0, 0.42), transparent);
  pointer-events: none;
}
.gx-top a { pointer-events: auto; }
.gx-brand, .gx-home {
  font-size: 0.92rem;
  letter-spacing: 0.28em;
  color: rgba(246, 239, 225, 0.92);
  text-shadow: 0 1px 14px rgba(0, 0, 0, 0.7);
  transition: color 0.25s;
}
.gx-home { font-size: 0.82rem; letter-spacing: 0.22em; }
.gx-brand:hover, .gx-home:hover { color: var(--gold-light); }

/* ============ 滚动轨道与固定舞台 ============ */
.gx-track {
  position: relative;
  height: 620vh;
}
.gx-viewport {
  position: sticky;
  top: 0;
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  background: #07080c;
}

/* 舞台外的模糊环境填充（旧版做法） */
.gx-ambient {
  position: absolute;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  background: #07080c;
}
.gx-ambient-img {
  position: absolute;
  inset: -8%;
  background-size: cover;
  background-position: center;
  filter: blur(52px) brightness(0.72) saturate(1.16);
  transform: scale(1.18);
  opacity: 0;
  will-change: opacity;
}
.gx-ambient::after {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    radial-gradient(120% 100% at 50% 42%, rgba(5, 6, 10, 0.08) 0%, rgba(3, 4, 7, 0.42) 100%);
}

.gx-stage {
  position: relative;
  z-index: 1;
  width: min(100vw, calc(100vh * 16 / 9));
  aspect-ratio: 16 / 9;
  overflow: hidden;
  container-type: inline-size;
  box-shadow: 0 50px 140px -50px rgba(0, 0, 0, 0.95);
  background: #0b0d12;
}

.gx-layer {
  position: absolute;
  inset: 0;
  opacity: 0;
  will-change: opacity, transform;
  pointer-events: none;
}
.gx-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  will-change: transform;
}
.gx-soft-shade {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    radial-gradient(120% 90% at 50% 38%, transparent 58%, rgba(8, 10, 14, 0.32) 100%);
}

/* ============ 封面（保持原全屏设计） ============ */
.gx-cover-screen {
  position: relative;
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  background: #0b0d12;
}
.gx-cover-bg {
  position: absolute;
  inset: -8%;
  background-size: cover;
  background-position: center 30%;
  transform: scale(1.08);
  will-change: transform;
}
.gx-cover-shade {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(120% 78% at 50% 42%, rgba(8, 13, 22, 0.3), transparent 70%),
    linear-gradient(180deg, rgba(8, 13, 22, 0.42) 0%, rgba(8, 13, 22, 0.08) 34%, rgba(8, 13, 22, 0) 60%, rgba(126, 146, 84, 0.2) 100%);
}
.gx-cover-copy {
  position: relative;
  z-index: 2;
  text-align: center;
  padding: 0 24px;
  text-shadow: 0 3px 30px rgba(0, 0, 0, 0.65);
  will-change: opacity, transform;
}
.gx-eyebrow {
  margin: 0 0 16px;
  font-size: 0.76rem;
  letter-spacing: 0.46em;
  text-indent: 0.46em;
  color: rgba(240, 230, 210, 0.82);
}
.gx-cover-copy h1 {
  margin: 0 0 18px;
  font-size: clamp(2.6rem, 7vw, 4.8rem);
  font-weight: 900;
  letter-spacing: 0.2em;
  text-indent: 0.2em;
  color: #f6efe1;
}
.gx-slogan {
  margin: 0;
  font-size: clamp(1rem, 2.2vw, 1.25rem);
  letter-spacing: 0.22em;
  color: rgba(246, 239, 225, 0.88);
}

/* ============ 神庙门光与白场 ============ */
/* Design space 1120 × 630. Hinges (451,111) and (669,111), waterline y=399. */
.gx-gate {
  --swing: 0deg;
  position: absolute;
  left: 40.267857%;
  top: 17.619048%;
  width: 19.464286%;
  height: 45.238095%;
}
.gx-doors, .gx-water, .gx-hinges { position: absolute; inset: 0; }
.gx-hinges {
  display: flex;
  perspective: 86cqw;
  perspective-origin: 50% 88%;
}
.gx-leaf {
  width: 50%;
  height: 100%;
  transform-origin: left center;
  transform: rotateY(var(--swing));
  box-shadow: inset -1px 0 #633d19, 1px 0 1px #573918;
}
.gx-leaf:last-child {
  transform-origin: right center;
  transform: rotateY(calc(-1 * var(--swing)));
  box-shadow: -1px 0 1px #573918;
}
.gx-water {
  top: 102.105263%;
  bottom: auto;
  height: 100%;
  filter: url(#gx-ripple) blur(0.055cqw);
  mask-image: linear-gradient(transparent, #000 2%, #0009 80%);
}
.gx-water .gx-hinges { transform: scaleY(-1); }
.gx-temple-glow {
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: 0;
  background:
    radial-gradient(23% 56% at 50% 43%, rgba(255, 244, 214, 0.95) 0%, rgba(247, 214, 140, 0.5) 38%, rgba(255, 236, 190, 0.12) 66%, transparent 78%);
  mix-blend-mode: screen;
}
.gx-whiteout {
  position: absolute;
  inset: 0;
  z-index: 30;
  pointer-events: none;
  opacity: 0;
  background:
    radial-gradient(70% 70% at 50% 50%, #fffdf6 0%, #f6e9cf 55%, #e7d3a8 100%);
}

/* ============ 教堂画框热点（无提示，悬停仅微光） ============ */
.gx-frame-hot {
  position: absolute;
  transform: translate(-50%, -50%);
  min-width: 24px;
  padding: 0;
  border: none;
  background: transparent;
  cursor: pointer;
  pointer-events: auto;
  z-index: 4;
}
.gx-frame-hover {
  position: absolute;
  inset: 0;
  border: 1.5px solid rgba(236, 214, 158, 0);
  border-radius: 4px;
  box-shadow: 0 0 0 rgba(236, 214, 158, 0);
  transition: border-color 0.3s, box-shadow 0.3s, background 0.3s;
}
.gx-frame-hot:hover .gx-frame-hover,
.gx-frame-hot:focus-visible .gx-frame-hover {
  border-color: rgba(236, 214, 158, 0.85);
  background: rgba(255, 238, 196, 0.08);
  box-shadow: 0 0 34px -6px rgba(236, 214, 158, 0.65), inset 0 0 26px rgba(236, 214, 158, 0.18);
}

/* ============ 图书馆书脊热区（对齐真实书架，不放假书色块） ============ */
.gx-shelf-layer { position: absolute; inset: 0; z-index: 3; }
.gx-book-hot {
  position: absolute;
  transform: translate(-50%, -50%);
  min-width: 24px;
  min-height: 24px;
  padding: 0;
  border: none;
  background: transparent;
  cursor: pointer;
  pointer-events: auto;
}
.gx-book-hover {
  position: absolute;
  inset: 0;
  border-radius: 3px 5px 2px 2px;
  border: 1px solid rgba(236, 214, 158, 0);
  background: rgba(236, 214, 158, 0);
  transition: border-color 0.28s, background 0.28s, box-shadow 0.28s, transform 0.28s;
}
.gx-book-hot:hover .gx-book-hover,
.gx-book-hot:focus-visible .gx-book-hover {
  border-color: rgba(236, 214, 158, 0.9);
  background: linear-gradient(180deg, rgba(255, 240, 200, 0.16), rgba(120, 90, 40, 0.18));
  box-shadow: 0 14px 30px -12px rgba(0, 0, 0, 0.7), 0 0 26px -8px rgba(236, 214, 158, 0.7);
  transform: translateY(-0.9cqw);
}
.gx-book-hot.picked .gx-book-hover {
  animation: gx-extract 0.42s cubic-bezier(0.5, 0, 0.75, 0) forwards;
}
@keyframes gx-extract {
  0% { transform: translate(0, 0) scale(1); opacity: 1; }
  40% { transform: translate(0, -1.2cqw) scale(1.05); opacity: 1; }
  100% { transform: translate(10cqw, 7cqw) rotate(10deg) scale(0.6); opacity: 0; }
}
.gx-book-label {
  position: absolute;
  left: 50%;
  bottom: -2.1cqw;
  transform: translateX(-50%) translateY(4px);
  white-space: nowrap;
  font-size: max(10px, 1.05cqw);
  letter-spacing: 0.14em;
  color: #f6e7c2;
  text-shadow: 0 2px 10px #000, 0 0 4px #000;
  opacity: 0;
  transition: opacity 0.22s, transform 0.22s;
  pointer-events: none;
}
.gx-book-hot:hover .gx-book-label,
.gx-book-hot:focus-visible .gx-book-label {
  opacity: 1;
  transform: translateX(-50%) translateY(0);
}
.gx-book-pulse {
  position: absolute;
  left: 50%;
  top: -1.5cqw;
  width: 0.8cqw;
  height: 0.8cqw;
  min-width: 7px;
  min-height: 7px;
  margin-left: -0.4cqw;
  border-radius: 50%;
  background: var(--gold-light);
  box-shadow: 0 0 0 0 rgba(236, 217, 166, 0.7);
  animation: gx-dot 1.9s ease-out infinite;
  pointer-events: none;
}
@keyframes gx-dot {
  0% { box-shadow: 0 0 0 0 rgba(236, 217, 166, 0.6); }
  70% { box-shadow: 0 0 0 16px rgba(236, 217, 166, 0); }
  100% { box-shadow: 0 0 0 0 rgba(236, 217, 166, 0); }
}

.gx-hint {
  position: absolute;
  left: 50%;
  bottom: 5.5%;
  transform: translateX(-50%);
  z-index: 6;
  padding: max(9px, 1cqw) max(20px, 2.2cqw);
  border-radius: 999px;
  background: rgba(24, 19, 11, 0.66);
  border: 1px solid rgba(214, 184, 120, 0.45);
  backdrop-filter: blur(8px);
  font-size: max(11px, 1.12cqw);
  letter-spacing: 0.14em;
  color: var(--paper);
  white-space: nowrap;
  box-shadow: 0 18px 50px -20px rgba(0, 0, 0, 0.8);
}

/* ============ 底部滚动进度 ============ */
.gx-progress {
  position: fixed;
  left: 0; right: 0; bottom: 0;
  height: 2px;
  z-index: 45;
  background: rgba(236, 217, 166, 0.12);
  pointer-events: none;
}
.gx-progress i {
  display: block;
  height: 100%;
  width: 100%;
  transform: scaleX(0);
  transform-origin: left center;
  background: linear-gradient(90deg, rgba(200, 164, 93, 0.5), var(--gold-light));
}

/* ============ 书桌纸页阅读 ============ */
.gx-reader {
  position: fixed;
  inset: 0;
  z-index: 80;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: clamp(16px, 4vh, 46px) 20px;
  background: rgba(8, 7, 4, 0.5);
  backdrop-filter: blur(4px);
}
.gx-paper {
  width: min(860px, 100%);
  max-height: 92vh;
  display: flex;
  flex-direction: column;
  background:
    linear-gradient(180deg, rgba(120, 90, 50, 0.06), transparent 120px),
    var(--paper);
  color: var(--ink);
  border-radius: 6px;
  box-shadow:
    0 40px 90px -20px rgba(0, 0, 0, 0.85),
    inset 0 0 60px rgba(120, 90, 50, 0.12);
  overflow: hidden;
  transform-origin: center 70%;
}
.gx-paper-head {
  position: relative;
  padding: 34px clamp(26px, 5vw, 60px) 20px;
  border-bottom: 1px solid rgba(90, 66, 36, 0.25);
  text-align: center;
}
.gx-paper-kicker {
  margin: 0 0 10px;
  font-size: 0.72rem;
  letter-spacing: 0.34em;
  color: #9a7b46;
}
.gx-paper-head h2 {
  margin: 0;
  font-size: clamp(1.5rem, 3.4vw, 2.1rem);
  letter-spacing: 0.14em;
  color: #2a2014;
}
.gx-paper-close {
  position: absolute;
  top: 20px; right: 24px;
  background: none;
  border: 1px solid rgba(90, 66, 36, 0.4);
  border-radius: 999px;
  padding: 6px 16px;
  font-size: 0.8rem;
  letter-spacing: 0.12em;
  color: #6b4e28;
  cursor: pointer;
  transition: background 0.2s;
}
.gx-paper-close:hover { background: rgba(120, 90, 50, 0.12); }
.gx-paper-body {
  overflow-y: auto;
  padding: 30px clamp(26px, 5vw, 64px) 56px;
  font-size: 1rem;
  line-height: 2;
  color: #33291d;
}
.gx-paper-body :deep(h2) {
  margin: 2.2em 0 0.8em;
  padding-left: 13px;
  border-left: 4px solid #7a5a30;
  font-size: 1.34rem;
  letter-spacing: 0.08em;
  color: #2a2014;
}
.gx-paper-body :deep(h3) {
  margin: 1.8em 0 0.4em;
  font-size: 1.1rem;
  color: #3a2c18;
}
.gx-paper-body :deep(p) { margin: 0.9em 0; }
.gx-paper-body :deep(img) {
  display: block;
  max-width: 100%;
  height: auto;
  margin: 18px auto;
  border-radius: 8px;
  box-shadow: 0 16px 36px -16px rgba(60, 40, 16, 0.5);
}
.gx-paper-body :deep(blockquote) {
  margin: 1.2em 0;
  padding: 14px 22px;
  border-left: 4px solid #b3915a;
  background: rgba(150, 116, 64, 0.1);
  color: #5a4626;
  border-radius: 0 8px 8px 0;
}
.gx-paper-body :deep(a) { color: #7a5a30; text-decoration: underline; text-underline-offset: 3px; }
.gx-paper-body :deep(ul), .gx-paper-body :deep(ol) { padding-left: 1.6em; }

.gx-paper-enter-active { transition: all 0.5s cubic-bezier(0.22, 0.61, 0.36, 1); }
.gx-paper-leave-active { transition: all 0.3s ease; }
.gx-paper-enter-from { opacity: 0; transform: translateY(40px) scale(0.94) rotateX(8deg); }
.gx-paper-leave-to { opacity: 0; transform: translateY(20px) scale(0.97); }

.gx-fade-enter-active, .gx-fade-leave-active { transition: opacity 0.35s; }
.gx-fade-enter-from, .gx-fade-leave-to { opacity: 0; }

/* ============ 影院 ============ */
.gx-cinema {
  position: fixed;
  inset: 0;
  z-index: 85;
  display: flex;
  flex-direction: column;
  background: rgba(4, 6, 5, 0.97);
}
.gx-cinema-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 22px;
  color: var(--paper);
  background: linear-gradient(180deg, rgba(0, 0, 0, 0.7), transparent);
}
.gx-cinema-title { font-size: 0.9rem; letter-spacing: 0.16em; }
.gx-cinema-close {
  width: 38px; height: 38px;
  border-radius: 50%;
  border: 1px solid rgba(236, 226, 207, 0.35);
  background: rgba(255, 255, 255, 0.06);
  color: var(--paper);
  cursor: pointer;
}
.gx-cinema-frame { flex: 1; width: 100%; border: 0; background: #000; }

.gx-artwork {
  display: block;
  width: 100%;
  min-height: 0;
  flex: 1;
  object-fit: contain;
  padding: 0 4vw 5vh;
  cursor: zoom-out;
}

/* ============ 响应式 ============ */
@media (max-width: 860px) {
  .gx-top { padding: 14px 18px; }
  .gx-book-label { display: none; }
  .gx-hint { white-space: normal; width: calc(100% - 40px); text-align: center; }
  .gx-paper-head { padding: 28px 22px 16px; }
  .gx-paper-close { top: 14px; right: 14px; padding: 5px 12px; }
  .gx-paper-body { padding: 24px 22px 44px; }
}

@media (prefers-reduced-motion: reduce) {
  .gx-book-pulse { animation: none; }
  .gx-book-hot, .gx-book-hover { transition: none; }
}
</style>
