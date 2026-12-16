import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import { CHALLENGE_CATEGORIES, CHALLENGE_LEVELS } from '@/data/challenges'

const STORAGE_KEY = 'monsakun-progress-v1'
const PROFILE_STORAGE_PREFIX = 'monsakun-profile-v1'
const DEFAULT_COMPLETED = []

function loadSavedProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return [...DEFAULT_COMPLETED]
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) return parsed
    return [...DEFAULT_COMPLETED]
  } catch {
    return [...DEFAULT_COMPLETED]
  }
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
  const activeUserId = ref(null)
  const initialDetails = loadSavedProfileDetails(null)

  const profile = ref({
    name: 'Alya Putri',
    shortName: 'Alya',
    motto: 'Pelajar kecil, pemimpi besar.',
    grade: initialDetails.grade,
    school: initialDetails.school,
  })

  const completedLevelIds = ref(loadSavedProgress())

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(completedLevelIds.value))
    } catch {
      // ignore storage errors in restricted environments
    }
  }

  const totalLevelsCount = computed(() =>
    CHALLENGE_CATEGORIES.reduce((sum, cat) => sum + cat.totalLevels, 0)
  )

  const completedCount = computed(() => completedLevelIds.value.length)

  const learningPoints = computed(() => completedLevelIds.value.length * 10)

  function isLevelCompleted(levelId) {
    return completedLevelIds.value.includes(levelId)
  }

  function markLevelCompleted(levelId) {
    if (!completedLevelIds.value.includes(levelId)) {
      completedLevelIds.value.push(levelId)
      persist()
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
      markLevelCompleted(levelObj.id)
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
    totalLevelsCount,
    completedCount,
    learningPoints,
    isLevelCompleted,
    markLevelCompleted,
    getCategoryCompletedCount,
    syncProfileForUser,
    updateProfileDetails,
    evaluateStory,
  }
})
