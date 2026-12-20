import { ref, computed, watch } from 'vue'
import { defineStore } from 'pinia'
import { CHALLENGE_CATEGORIES, CHALLENGE_LEVELS } from '@/data/challenges'
import { useAuthStore } from '@/stores/auth'
import { supabase } from '../../utils/supabase'

const PROFILE_STORAGE_PREFIX = 'monsakun-profile-v1'

const CATEGORY_TO_TYPE = {
  penjumlahan: 1,
  pengurangan: 2,
  campuran: 3,
}

const TYPE_TO_CATEGORY = {
  1: 'penjumlahan',
  2: 'pengurangan',
  3: 'campuran',
}

function parseLevelId(levelId) {
  if (typeof levelId !== 'string') return null
  const [category, levelStr] = levelId.split('-')
  const type = CATEGORY_TO_TYPE[category]
  const level = Number(levelStr)
  if (!type || !Number.isInteger(level) || level < 1 || level > 10) return null
  return { type, level }
}

function formatLevelId(type, level) {
  const category = TYPE_TO_CATEGORY[type]
  if (!category || !Number.isInteger(level)) return null
  return `${category}-${level}`
}

function getProfileStorageKey(userId) {
  return userId ? `${PROFILE_STORAGE_PREFIX}:${userId}` : PROFILE_STORAGE_PREFIX
}

function loadSavedProfileDetails(userId) {
  try {
    const raw = localStorage.getItem(getProfileStorageKey(userId))
    if (!raw) return { grade: '', school: '' }
    const parsed = JSON.parse(raw)
    return {
      grade: typeof parsed?.grade === 'string' ? parsed.grade : '',
      school: typeof parsed?.school === 'string' ? parsed.school : '',
    }
  } catch {
    return { grade: '', school: '' }
  }
}

export const useMonsakunStore = defineStore('monsakun', () => {
  const auth = useAuthStore()
  const activeUserId = ref(null)
  const initialDetails = loadSavedProfileDetails(null)

  const profile = ref({
    name: 'Alya Putri',
    shortName: 'Alya',
    motto: 'Pelajar kecil, pemimpi besar.',
    grade: initialDetails.grade,
    school: initialDetails.school,
  })

  const completedLevelIds = ref([])
  const progressLoading = ref(false)
  const progressSaving = ref(false)
  const progressError = ref('')

  const totalLevelsCount = computed(() =>
    CHALLENGE_CATEGORIES.reduce((sum, cat) => sum + cat.totalLevels, 0)
  )

  const completedCount = computed(() => completedLevelIds.value.length)

  const learningPoints = computed(() => completedLevelIds.value.length * 10)

  function isLevelCompleted(levelId) {
    return completedLevelIds.value.includes(levelId)
  }

  async function fetchCompletedLevels(userId = auth.user?.id ?? null) {
    progressError.value = ''

    if (!userId) {
      completedLevelIds.value = []
      progressLoading.value = false
      return
    }

    progressLoading.value = true
    try {
      const { data, error } = await supabase
        .from('level')
        .select('type, level')
        .eq('user_id', userId)

      if ((auth.user?.id ?? null) !== userId) return

      if (error) {
        progressError.value = error.message
        return
      }

      const ids = []
      for (const row of data || []) {
        const levelId = formatLevelId(row.type, row.level)
        if (levelId && !ids.includes(levelId)) {
          ids.push(levelId)
        }
      }
      completedLevelIds.value = ids
    } catch (error) {
      if ((auth.user?.id ?? null) === userId) {
        progressError.value =
          error instanceof Error ? error.message : 'Gagal memuat progres level dari Supabase.'
      }
    } finally {
      if ((auth.user?.id ?? null) === userId) {
        progressLoading.value = false
      }
    }
  }

  async function refreshCompletedLevels() {
    await fetchCompletedLevels(auth.user?.id ?? null)
  }

  async function markLevelCompleted(levelId) {
    progressError.value = ''

    const userId = auth.user?.id
    if (!userId) {
      return { saved: false, reason: 'unauthenticated' }
    }

    const parsed = parseLevelId(levelId)
    if (!parsed) {
      return { saved: false, error: 'Level tidak valid.' }
    }

    if (completedLevelIds.value.includes(levelId)) {
      return { saved: true, alreadyCompleted: true }
    }

    progressSaving.value = true
    try {
      const { error } = await supabase.from('level').insert({
        user_id: userId,
        type: parsed.type,
        level: parsed.level,
      })

      if (error && error.code !== '23505') {
        progressError.value = error.message
        return { saved: false, error: error.message }
      }

      if (!completedLevelIds.value.includes(levelId)) {
        completedLevelIds.value = [...completedLevelIds.value, levelId]
      }

      await auth.refreshProfile()
      return { saved: true }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Gagal menyimpan progres level ke Supabase.'
      progressError.value = message
      return { saved: false, error: message }
    } finally {
      progressSaving.value = false
    }
  }

  function getCategoryCompletedCount(categoryId) {
    const levels = CHALLENGE_LEVELS[categoryId] || []
    return levels.filter((lvl) => completedLevelIds.value.includes(lvl.id)).length
  }

  function syncProfileForUser(userId) {
    const normalizedId = userId || null
    if (activeUserId.value === normalizedId) return
    activeUserId.value = normalizedId
    const saved = loadSavedProfileDetails(normalizedId)
    profile.value.grade = saved.grade
    profile.value.school = saved.school
  }

  function updateProfileDetails({ grade, school }) {
    const nextGrade = typeof grade === 'string' ? grade.trim() : ''
    const nextSchool = typeof school === 'string' ? school.trim() : ''
    profile.value.grade = nextGrade
    profile.value.school = nextSchool
    try {
      localStorage.setItem(
        getProfileStorageKey(activeUserId.value),
        JSON.stringify({ grade: nextGrade, school: nextSchool })
      )
    } catch {
      // ignore storage errors in restricted environments
    }
  }

  watch(
    () => auth.user?.id ?? null,
    (userId) => {
      syncProfileForUser(userId)
      void fetchCompletedLevels(userId)
    },
    { immediate: true }
  )

  function evaluateStory(levelObj, slotCardIds) {
    if (!levelObj) {
      return { isCorrect: false, title: 'Data tidak ditemukan', message: 'Level tidak valid.' }
    }

    if (slotCardIds.some((id) => !id)) {
      return {
        isCorrect: false,
        title: 'Cerita belum lengkap',
        message: 'Lengkapi semua kotak cerita terlebih dahulu sebelum memeriksa.',
      }
    }

    const matchesPrimary = levelObj.solution.every((id, idx) => slotCardIds[idx] === id)
    const matchesAlternative =
      Array.isArray(levelObj.alternativeSolutions) &&
      levelObj.alternativeSolutions.some((alt) =>
        alt.every((id, idx) => slotCardIds[idx] === id)
      )

    if (matchesPrimary || matchesAlternative) {
      return {
        isCorrect: true,
        title: 'Cerita Tepat!',
        message: levelObj.explanation,
      }
    }

    // Diagnose specific Monsakun mistake
    const cardMap = new Map(levelObj.cards.map((c) => [c.id, c]))
    const chosenCards = slotCardIds.map((id) => cardMap.get(id)).filter(Boolean)

    // 1. Check if any distractor card was picked
    const distractor = chosenCards.find((c) => c.role.startsWith('distractor'))
    if (distractor) {
      return {
        isCorrect: false,
        title: 'Kalimat pengecoh terpilih',
        message:
          distractor.feedbackHint ||
          'Salah satu kalimat belum sesuai dengan operasi matematika pada soal ini.',
      }
    }

    // 2. Check sentence ordering (Question must be at the end, Init at the start)
    const lastCard = chosenCards[chosenCards.length - 1]
    if (lastCard && lastCard.role !== 'question') {
      return {
        isCorrect: false,
        title: 'Urutan cerita belum tepat',
        message:
          'Kalimat pertanyaan seharusnya diletakkan di kotak paling akhir setelah kalimat cerita.',
      }
    }

    const firstCard = chosenCards[0]
    if (firstCard && firstCard.role !== 'init') {
      return {
        isCorrect: false,
        title: 'Urutan awal belum tepat',
        message:
          'Mulailah dengan kalimat kondisi awal sebelum kalimat perubahan atau pertanyaan.',
      }
    }

    return {
      isCorrect: false,
      title: 'Urutan langkah belum sesuai',
      message:
        'Periksa kembali urutan perubahan cerita agar sesuai dengan urutan operasi matematika target.',
    }
  }

  return {
    profile,
    completedLevelIds,
    progressLoading,
    progressSaving,
    progressError,
    totalLevelsCount,
    completedCount,
    learningPoints,
    isLevelCompleted,
    fetchCompletedLevels,
    refreshCompletedLevels,
    markLevelCompleted,
    getCategoryCompletedCount,
    syncProfileForUser,
    updateProfileDetails,
    evaluateStory,
  }
})
