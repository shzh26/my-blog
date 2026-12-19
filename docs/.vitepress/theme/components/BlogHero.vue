<script setup>
import { onMounted, onUnmounted } from 'vue'
import { withBase } from 'vitepress'

const scrollDown = () => {
  if (typeof document === 'undefined') return
  document.querySelector('.blog-wrap')?.scrollIntoView({ behavior: 'smooth' })
}

let onScroll = null

onMounted(() => {
  document.body.classList.add('home-immersive')
  onScroll = () => {
    document.body.classList.toggle('home-nav-solid', window.scrollY > 80)
  }
  window.addEventListener('scroll', onScroll, { passive: true })
  onScroll()
})

onUnmounted(() => {
  document.body.classList.remove('home-immersive', 'home-nav-solid')
  if (onScroll) window.removeEventListener('scroll', onScroll)
})
</script>

<template>
  <section class="hero-full">
    <picture>
      <source
        media="(max-width: 960px)"
        :srcset="withBase('/images/woman-with-parasol.jpg')"
      />
      <img
        class="hero-bg"
        :src="withBase('/images/woman-with-parasol-wide.jpg')"
        alt="克劳德·莫奈《撑阳伞的女人》"
      />
    </picture>
    <div class="hero-shade" aria-hidden="true"></div>

    <div class="hero-content">
      <p class="hero-eyebrow">CLAUDE MONET · 1875</p>
      <h1>江绸的博客</h1>
      <p class="hero-slogan">庭院很大，可以有围墙</p>
      <div class="hero-links">
        <a :href="withBase('/posts/')">开始阅读</a>
        <a :href="withBase('/gallery')">进入画廊</a>
        <a :href="withBase('/about')">关于我</a>
      </div>
    </div>

    <p class="hero-credit">《撑阳伞的女人》克劳德·莫奈 · 1875 · 美国国家美术馆</p>

    <button class="hero-scroll" type="button" aria-label="向下滚动" @click="scrollDown">
      <span></span>
    </button>
  </section>
</template>

<style scoped>
.hero-full {
  position: relative;
  width: 100%;
  height: 100svh;
  margin-top: calc(-1 * var(--vp-nav-height, 64px));
  overflow: hidden;
  background: #22303c;
}

.hero-bg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 16%;
  filter: saturate(1.14) contrast(1.03) brightness(1.02);
}

.hero-shade {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(
      120% 95% at 50% 44%,
      rgba(12, 20, 30, 0.08) 0%,
      rgba(12, 20, 30, 0.24) 58%,
      rgba(12, 20, 30, 0.42) 100%
    ),
    linear-gradient(
      180deg,
      rgba(12, 20, 30, 0.34) 0%,
      rgba(12, 20, 30, 0) 24%,
      rgba(12, 20, 30, 0) 60%,
      rgba(12, 20, 30, 0.4) 100%
    );
}

.hero-content {
  position: relative;
  z-index: 2;
  height: 100%;
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 clamp(28px, 6vw, 84px);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  color: #f8f3e7;
}

.hero-content::before {
  content: "";
  position: absolute;
  z-index: -1;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  width: min(760px, 92%);
  height: 62%;
  background: radial-gradient(
    ellipse at center,
    rgba(9, 16, 26, 0.42) 0%,
    rgba(9, 16, 26, 0.16) 52%,
    rgba(9, 16, 26, 0) 72%
  );
  pointer-events: none;
}

.hero-eyebrow {
  margin: 0 0 20px;
  font-size: 12px;
  letter-spacing: 0.42em;
  font-weight: 500;
  color: rgba(248, 243, 231, 0.82);
  text-shadow: 0 2px 16px rgba(6, 12, 20, 0.6);
}

.hero-content h1 {
  margin: 0;
  font-family: "Noto Serif SC", "Songti SC", STSong, SimSun, Georgia, serif;
  font-weight: 700;
  font-size: clamp(46px, 6vw, 78px);
  line-height: 1.1;
  letter-spacing: 0.08em;
  color: #fbf6ea;
  text-shadow: 0 4px 26px rgba(6, 12, 22, 0.65), 0 1px 3px rgba(6, 12, 22, 0.5);
}

.hero-slogan {
  margin: 22px 0 0;
  font-family: "Noto Serif SC", "Songti SC", STSong, SimSun, Georgia, serif;
  font-size: clamp(16px, 1.5vw, 20px);
  letter-spacing: 0.1em;
  color: rgba(248, 243, 231, 0.94);
  text-shadow: 0 2px 16px rgba(6, 12, 22, 0.65);
}

.hero-links {
  margin-top: 40px;
  display: flex;
  flex-wrap: wrap;
  gap: 38px;
  justify-content: center;
}

.hero-links a {
  position: relative;
  padding-bottom: 5px;
  font-size: 15px;
  letter-spacing: 0.18em;
  color: rgba(250, 245, 234, 0.92);
  text-decoration: none;
  border-bottom: 1px solid rgba(250, 245, 234, 0.55);
  text-shadow: 0 2px 12px rgba(6, 12, 22, 0.6);
  transition: color 0.25s ease, border-color 0.25s ease;
}

.hero-links a:hover {
  color: #ffffff;
  border-bottom-color: #ffffff;
}

.hero-credit {
  position: absolute;
  z-index: 2;
  right: 22px;
  bottom: 16px;
  margin: 0;
  font-size: 11px;
  letter-spacing: 0.04em;
  color: rgba(255, 255, 255, 0.72);
  text-shadow: 0 1px 8px rgba(0, 0, 0, 0.55);
}

.hero-scroll {
  position: absolute;
  z-index: 2;
  left: 50%;
  bottom: 18px;
  transform: translateX(-50%);
  width: 30px;
  height: 46px;
  border: 1.5px solid rgba(248, 243, 231, 0.6);
  border-radius: 16px;
  background: transparent;
  cursor: pointer;
  padding: 0;
}

.hero-scroll span {
  position: absolute;
  left: 50%;
  top: 9px;
  width: 4px;
  height: 8px;
  margin-left: -2px;
  border-radius: 2px;
  background: rgba(248, 243, 231, 0.85);
  animation: hero-wheel 1.6s ease-in-out infinite;
}

@keyframes hero-wheel {
  0% { opacity: 0; transform: translateY(-2px); }
  35% { opacity: 1; }
  100% { opacity: 0; transform: translateY(12px); }
}

@media (max-width: 960px) {
  .hero-full {
    height: 100svh;
    margin-top: calc(-1 * var(--vp-nav-height-mobile, 56px));
    min-height: 500px;
  }

  .hero-bg {
    object-position: 64% 12%;
  }

  .hero-shade {
    background:
      linear-gradient(
        0deg,
        rgba(10, 17, 18, 0.72) 0%,
        rgba(10, 17, 18, 0.28) 48%,
        rgba(10, 17, 18, 0.1) 70%,
        rgba(10, 17, 18, 0.2) 100%
      );
  }

  .hero-content {
    justify-content: flex-end;
    padding: 0 24px 70px;
  }

  .hero-content::before {
    display: none;
  }

  .hero-eyebrow {
    margin-bottom: 14px;
  }

  .hero-slogan {
    margin-top: 16px;
  }

  .hero-links {
    margin-top: 30px;
    gap: clamp(12px, 5vw, 30px);
  }

  .hero-credit,
  .hero-scroll {
    display: none;
  }
}
</style>
