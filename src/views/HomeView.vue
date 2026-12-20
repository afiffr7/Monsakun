<script setup>
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useMonsakunStore } from '@/stores/monsakun'
import { CHALLENGE_CATEGORIES } from '@/data/challenges'
import TipBanner from '@/components/TipBanner.vue'

const router = useRouter()
const store = useMonsakunStore()

onMounted(() => {
  void store.refreshCompletedLevels()
})

function openChallenge(categoryId) {
  router.push({ name: 'challenge', params: { category: categoryId } })
}
</script>

<template>
  <section class="home-page">
    <div class="home-greeting">
      <h1 class="home-greeting-title">Halo! 👋</h1>
      <p class="home-greeting-subtitle">Siap merangkai cerita matematika?</p>
    </div>

    <div class="home-hero">
      <div class="home-hero-copy">
        <p class="home-hero-eyebrow">SEDIKIT DEMI SEDIKIT, JADI HEBAT</p>
        <h2 class="home-hero-title">
          Ceritamu,<br />
          petualangan angkamu.
        </h2>
        <div class="home-hero-pill">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="20 6 9 17 4 12" />
          </svg>
          <span>{{ store.completedCount }} dari {{ store.totalLevelsCount }} level</span>
        </div>
      </div>

      <div class="home-hero-visual" aria-hidden="true">
        <div class="hero-equation-card">
          <span>5 + 3</span>
          <span>= 8</span>
        </div>
      </div>
    </div>

    <div class="home-section-header">
      <h2 class="home-section-title">Pilih tantanganmu</h2>
      <p class="home-section-subtitle">3 tantangan, masing-masing 10 level.</p>
    </div>

    <div class="challenge-grid">
      <button
        v-for="cat in CHALLENGE_CATEGORIES"
        :key="cat.id"
        type="button"
        class="challenge-card"
        :class="cat.themeClass"
        @click="openChallenge(cat.id)"
      >
        <div>
          <div class="challenge-card-top">
            <span class="challenge-card-kicker">TANTANGAN</span>
            <span class="challenge-card-symbol" aria-hidden="true">{{ cat.symbol }}</span>
          </div>
          <div class="challenge-card-body">
            <h3 class="challenge-card-title">{{ cat.title }}</h3>
            <p class="challenge-card-desc">{{ cat.subtitle }}</p>
          </div>
        </div>

        <div class="challenge-card-footer">
          <span class="challenge-card-levels">{{ cat.totalLevels }} LEVEL</span>
          <span class="challenge-card-arrow" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="5" y1="12" x2="19" y2="12" />
              <polyline points="12 5 19 12 12 19" />
            </svg>
          </span>
        </div>
      </button>
    </div>

    <TipBanner />
  </section>
</template>

<style src="@/styles/home.css"></style>
