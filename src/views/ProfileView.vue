<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useMonsakunStore } from '@/stores/monsakun'
import { useAuthStore } from '@/stores/auth'
import Avatar from '@/components/Avatar.vue'
import TipBanner from '@/components/TipBanner.vue'

const store = useMonsakunStore()
const auth = useAuthStore()
const router = useRouter()
const signOutError = ref('')
const isEditing = ref(false)
const draftGrade = ref('')
const draftSchool = ref('')

const displayName = computed(
  () => auth.profile?.username || auth.user?.user_metadata?.username || 'Siswa Monsakun'
)

watch(
  () => auth.user?.id ?? null,
  (userId) => {
    store.syncProfileForUser(userId)
    isEditing.value = false
  },
  { immediate: true }
)

onMounted(() => {
  void store.refreshCompletedLevels()
})

function startEdit() {
  draftGrade.value = store.profile.grade
  draftSchool.value = store.profile.school
  isEditing.value = true
}

function cancelEdit() {
  isEditing.value = false
}

function saveProfileDetails() {
  store.updateProfileDetails({
    grade: draftGrade.value,
    school: draftSchool.value,
  })
  isEditing.value = false
}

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
          <Avatar />
        </div>
        <h2 class="profile-name">{{ displayName }}</h2>
        <p class="profile-motto">{{ store.profile.motto }}</p>
        <span v-if="store.profile.grade" class="profile-grade-badge">{{ store.profile.grade }}</span>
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
              v-if="!isEditing"
              type="button"
              class="profile-edit-btn"
              @click="startEdit"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
              </svg>
              <span>Edit</span>
            </button>
          </div>

          <form v-if="isEditing" class="profile-detail-list" @submit.prevent="saveProfileDetails">
            <div class="profile-detail-row">
              <span class="profile-detail-label">Nama pengguna</span>
              <span class="profile-detail-value">{{ displayName }}</span>
            </div>
            <label class="profile-detail-row profile-detail-row-edit">
              <span class="profile-detail-label">Kelas</span>
              <input
                v-model="draftGrade"
                type="text"
                class="profile-detail-input"
                placeholder="Contoh: 3 SD"
                maxlength="40"
              />
            </label>
            <label class="profile-detail-row profile-detail-row-edit">
              <span class="profile-detail-label">Sekolah</span>
              <input
                v-model="draftSchool"
                type="text"
                class="profile-detail-input"
                placeholder="Contoh: SD Nusantara"
                maxlength="80"
              />
            </label>
            <div class="profile-edit-actions">
              <button type="button" class="profile-cancel-btn" @click="cancelEdit">
                Batal
              </button>
              <button type="submit" class="profile-save-btn">
                Simpan
              </button>
            </div>
          </form>

          <div v-else class="profile-detail-list">
            <div class="profile-detail-row">
              <span class="profile-detail-label">Nama pengguna</span>
              <span class="profile-detail-value">{{ displayName }}</span>
            </div>
            <div class="profile-detail-row">
              <span class="profile-detail-label">Kelas</span>
              <span
                class="profile-detail-value"
                :class="{ 'is-empty': !store.profile.grade }"
              >
                {{ store.profile.grade || 'Belum diisi' }}
              </span>
            </div>
            <div class="profile-detail-row">
              <span class="profile-detail-label">Sekolah</span>
              <span
                class="profile-detail-value"
                :class="{ 'is-empty': !store.profile.school }"
              >
                {{ store.profile.school || 'Belum diisi' }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <p v-if="store.progressError" class="profile-auth-error" role="alert">
      {{ store.progressError }}
    </p>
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
