<script setup>
import { useMonsakunStore } from '@/stores/monsakun'
import GirlAvatar from '@/components/GirlAvatar.vue'
import TipBanner from '@/components/TipBanner.vue'

const store = useMonsakunStore()
</script>

<template>
  <section class="profile-page">
    <h1 class="profile-page-title">Profil saya</h1>

    <div class="profile-layout">
      <!-- Left Identity Card -->
      <div class="profile-identity-card">
        <div class="profile-avatar-wrap">
          <GirlAvatar />
        </div>
        <h2 class="profile-name">{{ store.profile.name }}</h2>
        <p class="profile-motto">{{ store.profile.motto }}</p>
        <span class="profile-grade-badge">{{ store.profile.grade }}</span>
      </div>

      <!-- Right Column -->
      <div class="profile-right-col">
        <!-- Stats Banner -->
        <div class="profile-stats-card">
          <div class="profile-stat-item">
            <div class="profile-stat-top">
              <span class="profile-stat-icon" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </span>
              <span class="profile-stat-value">{{ store.completedCount }}</span>
            </div>
            <span class="profile-stat-label">Level selesai</span>
          </div>

          <div class="profile-stat-item">
            <div class="profile-stat-top">
              <span class="profile-stat-icon" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                  <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                </svg>
              </span>
              <span class="profile-stat-value">{{ store.activeChallengesCount }}</span>
            </div>
            <span class="profile-stat-label">Tantangan aktif</span>
          </div>

          <div class="profile-stat-item">
            <div class="profile-stat-top">
              <span class="profile-stat-icon" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                </svg>
              </span>
              <span class="profile-stat-value">{{ store.learningPoints }}</span>
            </div>
            <span class="profile-stat-label">Poin belajar</span>
          </div>
        </div>

        <!-- Data Diri Card -->
        <div class="profile-details-card">
          <div class="profile-details-header">
            <h2 class="profile-details-title">Data diri</h2>
            <button
              v-if="store.completedCount > 0"
              type="button"
              class="profile-reset-btn"
              title="Mulai ulang seluruh progres level"
              @click="store.resetProgress()"
            >
              Reset progres
            </button>
          </div>

          <div class="profile-detail-list">
            <div class="profile-detail-row">
              <span class="profile-detail-label">Nama lengkap</span>
              <span class="profile-detail-value">{{ store.profile.name }}</span>
            </div>
            <div class="profile-detail-row">
              <span class="profile-detail-label">Kelas</span>
              <span class="profile-detail-value">{{ store.profile.grade }}</span>
            </div>
            <div class="profile-detail-row">
              <span class="profile-detail-label">Sekolah</span>
              <span class="profile-detail-value">{{ store.profile.school }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="profile-tip-desktop">
      <TipBanner />
    </div>
  </section>
</template>

<style src="@/styles/profile.css"></style>
