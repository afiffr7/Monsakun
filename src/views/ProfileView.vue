<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useMonsakunStore } from '@/stores/monsakun'
import { useAuthStore } from '@/stores/auth'
import GirlAvatar from '@/components/GirlAvatar.vue'
import TipBanner from '@/components/TipBanner.vue'

const store = useMonsakunStore()
const auth = useAuthStore()
const router = useRouter()
const signOutError = ref('')
const displayName = computed(
  () => auth.profile?.username || auth.user?.user_metadata?.username || 'Siswa Monsakun'
)

async function signOut() {
  signOutError.value = ''
  try {
    const { error } = await auth.signOut()
    if (error) {
      signOutError.value = error.message
      return
    }
    await router.replace({ name: 'login' })
  } catch (error) {
    signOutError.value =
      error instanceof Error ? error.message : 'Tidak dapat keluar dari akun.'
  }
}
</script>

<template>
  <section class="profile-page">
    <div class="profile-page-heading">
      <h1 class="profile-page-title">Profil saya</h1>
      <button type="button" class="profile-signout-btn" @click="signOut">Keluar</button>
    </div>

    <div class="profile-layout">
      <!-- Left Identity Card -->
      <div class="profile-identity-card">
        <div class="profile-avatar-wrap">
          <GirlAvatar />
        </div>
        <h2 class="profile-name">{{ displayName }}</h2>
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
              <span class="profile-detail-label">Nama pengguna</span>
              <span class="profile-detail-value">{{ displayName }}</span>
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

    <p v-if="auth.profileError" class="profile-auth-error" role="alert">
      {{ auth.profileError }}
    </p>
    <p v-if="signOutError" class="profile-auth-error" role="alert">
      {{ signOutError }}
    </p>

    <div class="profile-tip-desktop">
      <TipBanner />
    </div>
  </section>
</template>

<style src="@/styles/profile.css"></style>

<style scoped>
.profile-page-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.profile-signout-btn {
  padding: 9px 14px;
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-pill);
  color: var(--color-text-muted);
  font-size: 0.84rem;
  font-weight: 700;
}

.profile-signout-btn:hover {
  border-color: var(--color-primary-border);
  color: var(--color-primary);
}

.profile-auth-error {
  margin: 18px 0 0;
  padding: 12px 14px;
  border: 1px solid var(--color-error-border);
  border-radius: var(--radius-sm);
  background: var(--color-error-bg);
  color: var(--color-error-text);
  font-size: 0.88rem;
}
</style>
