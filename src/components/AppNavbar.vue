<script setup>
import { computed } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import { useMonsakunStore } from '@/stores/monsakun'
import GirlAvatar from '@/components/GirlAvatar.vue'

const route = useRoute()
const store = useMonsakunStore()

const isHomeActive = computed(() => route.name === 'home' || route.name === 'challenge')
const isProfileActive = computed(() => route.name === 'profile')
const showMobileHomeBrand = computed(() => route.name === 'home')
</script>

<template>
  <!-- Desktop Sticky Top Navbar -->
  <header class="top-navbar">
    <div class="top-navbar-inner">
      <RouterLink to="/" class="brand-link">
        <span class="brand-badge">m</span>
        <span class="brand-name">monsakun</span>
      </RouterLink>

      <nav class="top-nav-links" aria-label="Navigasi utama">
        <RouterLink to="/" class="top-nav-pill" :class="{ 'is-active': isHomeActive }">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M3 10.5L12 3l9 7.5" />
            <path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5" />
          </svg>
          <span>Home</span>
        </RouterLink>

        <RouterLink to="/profil" class="top-nav-pill" :class="{ 'is-active': isProfileActive }">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="8" r="4" />
            <path d="M4 20c0-3.5 3.6-6 8-6s8 2.5 8 6" />
          </svg>
          <span>Profil</span>
        </RouterLink>
      </nav>

      <RouterLink to="/profil" class="nav-user-chip">
        <span class="nav-user-avatar">
          <GirlAvatar />
        </span>
        <span class="nav-user-meta">
          <span class="nav-user-name">{{ store.profile.name }}</span>
          <span class="nav-user-grade">{{ store.profile.grade }}</span>
        </span>
      </RouterLink>
    </div>
  </header>

  <!-- Mobile Brand Header (Home view only) -->
  <div v-if="showMobileHomeBrand" class="mobile-home-brand">
    <RouterLink to="/" class="brand-link">
      <span class="brand-badge">m</span>
      <span class="brand-name">monsakun</span>
    </RouterLink>
  </div>

  <!-- Mobile Fixed Bottom Navigation -->
  <nav class="bottom-navbar" aria-label="Navigasi bawah">
    <RouterLink to="/" class="bottom-nav-item" :class="{ 'is-active': isHomeActive }">
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M3 10.5L12 3l9 7.5" />
        <path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5" />
      </svg>
      <span>Home</span>
    </RouterLink>

    <RouterLink to="/profil" class="bottom-nav-item" :class="{ 'is-active': isProfileActive }">
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="8" r="4" />
        <path d="M4 20c0-3.5 3.6-6 8-6s8 2.5 8 6" />
      </svg>
      <span>Profil</span>
    </RouterLink>
  </nav>
</template>

<style src="@/styles/navbar.css"></style>
