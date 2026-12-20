<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { CHALLENGE_CATEGORIES, CHALLENGE_LEVELS } from '@/data/challenges'
import { useMonsakunStore } from '@/stores/monsakun'

const route = useRoute()
const router = useRouter()
const store = useMonsakunStore()

const categoryId = computed(() => {
  const param = route.params.category
  return CHALLENGE_LEVELS[param] ? param : 'penjumlahan'
})

const categoryInfo = computed(
  () => CHALLENGE_CATEGORIES.find((c) => c.id === categoryId.value) || CHALLENGE_CATEGORIES[0]
)

const levels = computed(() => CHALLENGE_LEVELS[categoryId.value] || [])
const currentLevelIndex = ref(0)
const showLevelPicker = ref(false)

const currentLevel = computed(() => levels.value[currentLevelIndex.value] || levels.value[0])

// State for placed card IDs in each story slot & remaining pool card IDs
const slotCardIds = ref([])
const poolCardIds = ref([])
const feedback = ref(null)
const saveNotice = ref(null)

// Drag and drop state (HTML5 + Touch/Pointer fallback)
const draggingItem = ref(null) // { cardId, source: 'pool' | 'slot', sourceSlotIndex?: number }
const dragOverSlotIndex = ref(null)
const isDragOverPool = ref(false)

// Touch/Pointer ghost state
const touchDrag = ref({
  active: false,
  cardId: null,
  source: null,
  sourceSlotIndex: null,
  text: '',
  x: 0,
  y: 0,
  startX: 0,
  startY: 0,
  moved: false,
})

function loadLevel(levelObj) {
  if (!levelObj) return
  const initial = [...levelObj.initialSlots]
  slotCardIds.value = initial

  const placedSet = new Set(initial.filter(Boolean))
  poolCardIds.value = levelObj.cards.map((c) => c.id).filter((id) => !placedSet.has(id))
  feedback.value = null
  saveNotice.value = null
  dragOverSlotIndex.value = null
  isDragOverPool.value = false
}

watch(
  [categoryId, currentLevelIndex],
  () => {
    if (currentLevelIndex.value >= levels.value.length) {
      currentLevelIndex.value = 0
    }
    loadLevel(currentLevel.value)
  },
  { immediate: true }
)

watch(categoryId, () => {
  currentLevelIndex.value = 0
  showLevelPicker.value = false
})

const cardLookup = computed(() => {
  const map = new Map()
  if (currentLevel.value) {
    for (const c of currentLevel.value.cards) {
      map.set(c.id, c)
    }
  }
  return map
})

function getCard(cardId) {
  return cardId ? cardLookup.value.get(cardId) : null
}

const emptySlotsCount = computed(() => slotCardIds.value.filter((id) => !id).length)
const isStoryComplete = computed(() => slotCardIds.value.length > 0 && emptySlotsCount.value === 0)
const progressPercent = computed(() => Math.round(((currentLevelIndex.value + 1) / levels.value.length) * 100))

function goBackHome() {
  router.push({ name: 'home' })
}

function selectLevel(index) {
  currentLevelIndex.value = index
  showLevelPicker.value = false
}

function prevLevel() {
  if (currentLevelIndex.value > 0) {
    currentLevelIndex.value -= 1
    showLevelPicker.value = false
  }
}

function nextLevel() {
  if (currentLevelIndex.value < levels.value.length - 1) {
    currentLevelIndex.value += 1
    showLevelPicker.value = false
  }
}

function resetCurrentLevel() {
  loadLevel(currentLevel.value)
}

// Core move logic shared between HTML5 drag-drop, touch drag-drop, and click-to-place
function moveCardToSlot(cardId, source, sourceSlotIndex, targetSlotIndex) {
  if (!cardId) return
  feedback.value = null
  saveNotice.value = null

  const targetExisting = slotCardIds.value[targetSlotIndex]

  if (source === 'pool') {
    poolCardIds.value = poolCardIds.value.filter((id) => id !== cardId)
    if (targetExisting) {
      poolCardIds.value = [...poolCardIds.value, targetExisting]
    }
    const nextSlots = [...slotCardIds.value]
    nextSlots[targetSlotIndex] = cardId
    slotCardIds.value = nextSlots
  } else if (source === 'slot' && typeof sourceSlotIndex === 'number') {
    if (sourceSlotIndex === targetSlotIndex) return
    const nextSlots = [...slotCardIds.value]
    nextSlots[targetSlotIndex] = cardId
    nextSlots[sourceSlotIndex] = targetExisting || null
    slotCardIds.value = nextSlots
  }
}

function moveCardToPool(cardId, source, sourceSlotIndex) {
  if (!cardId || source !== 'slot' || typeof sourceSlotIndex !== 'number') return
  feedback.value = null
  saveNotice.value = null
  const nextSlots = [...slotCardIds.value]
  nextSlots[sourceSlotIndex] = null
  slotCardIds.value = nextSlots
  if (!poolCardIds.value.includes(cardId)) {
    poolCardIds.value = [...poolCardIds.value, cardId]
  }
}

function quickPlaceFromPool(cardId) {
  const firstEmpty = slotCardIds.value.findIndex((id) => !id)
  if (firstEmpty !== -1) {
    moveCardToSlot(cardId, 'pool', null, firstEmpty)
  }
}

function removeFromSlot(slotIndex) {
  const cardId = slotCardIds.value[slotIndex]
  if (cardId) {
    moveCardToPool(cardId, 'slot', slotIndex)
  }
}

// HTML5 Drag & Drop Handlers (Desktop)
function onDragStartFromPool(event, cardId) {
  draggingItem.value = { cardId, source: 'pool' }
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', cardId)
  }
}

function onDragStartFromSlot(event, cardId, slotIndex) {
  if (!cardId) return
  draggingItem.value = { cardId, source: 'slot', sourceSlotIndex: slotIndex }
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', cardId)
  }
}

function onDragEnd() {
  draggingItem.value = null
  dragOverSlotIndex.value = null
  isDragOverPool.value = false
}

function onDragOverSlot(event, slotIndex) {
  event.preventDefault()
  dragOverSlotIndex.value = slotIndex
}

function onDragLeaveSlot(slotIndex) {
  if (dragOverSlotIndex.value === slotIndex) {
    dragOverSlotIndex.value = null
  }
}

function onDropOnSlot(event, targetSlotIndex) {
  event.preventDefault()
  if (!draggingItem.value) return
  const { cardId, source, sourceSlotIndex } = draggingItem.value
  moveCardToSlot(cardId, source, sourceSlotIndex, targetSlotIndex)
  onDragEnd()
}

function onDragOverPool(event) {
  event.preventDefault()
  if (draggingItem.value?.source === 'slot') {
    isDragOverPool.value = true
  }
}

function onDragLeavePool() {
  isDragOverPool.value = false
}

function onDropOnPool(event) {
  event.preventDefault()
  if (!draggingItem.value) return
  const { cardId, source, sourceSlotIndex } = draggingItem.value
  moveCardToPool(cardId, source, sourceSlotIndex)
  onDragEnd()
}

// Touch / Pen Pointer Drag & Drop Fallback
function startTouchDrag(event, cardId, source, sourceSlotIndex = null) {
  if (event.pointerType === 'mouse' || !cardId) return
  const card = getCard(cardId)
  if (!card) return

  touchDrag.value = {
    active: true,
    cardId,
    source,
    sourceSlotIndex,
    text: card.text,
    x: event.clientX,
    y: event.clientY,
    startX: event.clientX,
    startY: event.clientY,
    moved: false,
  }

  window.addEventListener('pointermove', onTouchPointerMove, { passive: false })
  window.addEventListener('pointerup', onTouchPointerUp)
  window.addEventListener('pointercancel', cleanupTouchDrag)
}

function onTouchPointerMove(event) {
  if (!touchDrag.value.active) return
  const dx = event.clientX - touchDrag.value.startX
  const dy = event.clientY - touchDrag.value.startY
  if (!touchDrag.value.moved && Math.hypot(dx, dy) > 6) {
    touchDrag.value.moved = true
    draggingItem.value = {
      cardId: touchDrag.value.cardId,
      source: touchDrag.value.source,
      sourceSlotIndex: touchDrag.value.sourceSlotIndex,
    }
  }

  if (touchDrag.value.moved) {
    event.preventDefault()
    touchDrag.value.x = event.clientX
    touchDrag.value.y = event.clientY

    const el = document.elementFromPoint(event.clientX, event.clientY)
    const slotEl = el?.closest('[data-slot-index]')
    const poolEl = el?.closest('[data-pool-drop]')

    if (slotEl) {
      dragOverSlotIndex.value = Number(slotEl.dataset.slotIndex)
      isDragOverPool.value = false
    } else if (poolEl && touchDrag.value.source === 'slot') {
      dragOverSlotIndex.value = null
      isDragOverPool.value = true
    } else {
      dragOverSlotIndex.value = null
      isDragOverPool.value = false
    }
  }
}

function onTouchPointerUp(event) {
  if (!touchDrag.value.active) return

  if (touchDrag.value.moved) {
    const el = document.elementFromPoint(event.clientX, event.clientY)
    const slotEl = el?.closest('[data-slot-index]')
    const poolEl = el?.closest('[data-pool-drop]')

    if (slotEl) {
      const targetIndex = Number(slotEl.dataset.slotIndex)
      moveCardToSlot(
        touchDrag.value.cardId,
        touchDrag.value.source,
        touchDrag.value.sourceSlotIndex,
        targetIndex
      )
    } else if (poolEl && touchDrag.value.source === 'slot') {
      moveCardToPool(
        touchDrag.value.cardId,
        touchDrag.value.source,
        touchDrag.value.sourceSlotIndex
      )
    }
  } else if (touchDrag.value.source === 'pool') {
    quickPlaceFromPool(touchDrag.value.cardId)
  }

  cleanupTouchDrag()
}

function cleanupTouchDrag() {
  touchDrag.value.active = false
  touchDrag.value.moved = false
  draggingItem.value = null
  dragOverSlotIndex.value = null
  isDragOverPool.value = false
  window.removeEventListener('pointermove', onTouchPointerMove)
  window.removeEventListener('pointerup', onTouchPointerUp)
  window.removeEventListener('pointercancel', cleanupTouchDrag)
}

onMounted(() => {
  void store.refreshCompletedLevels()
})

onBeforeUnmount(() => {
  cleanupTouchDrag()
})

async function checkStory() {
  if (!isStoryComplete.value || store.progressSaving) return
  saveNotice.value = null
  const result = store.evaluateStory(currentLevel.value, slotCardIds.value)
  feedback.value = result

  if (result.isCorrect) {
    const saveResult = await store.markLevelCompleted(currentLevel.value.id)
    if (!saveResult.saved) {
      if (saveResult.reason === 'unauthenticated') {
        saveNotice.value = {
          type: 'info',
          text: 'Masuk ke akun untuk menyimpan progres level ke database.',
        }
      } else if (saveResult.error) {
        saveNotice.value = {
          type: 'error',
          text: `Gagal menyimpan level ke Supabase: ${saveResult.error}`,
        }
      }
    }
  }
}

const hasNextLevel = computed(() => currentLevelIndex.value < levels.value.length - 1)

function getSlotStatusClass(index) {
  if (!feedback.value) return ''
  if (feedback.value.isCorrect) return 'is-correct-slot'
  const cardId = slotCardIds.value[index]
  const expectedId = currentLevel.value?.solution[index]
  const matchesAlt = currentLevel.value?.alternativeSolutions?.some((alt) => alt[index] === cardId)
  if (cardId === expectedId || matchesAlt) return 'is-correct-slot'
  return 'is-wrong-slot'
}
</script>

<template>
  <section class="challenge-page">
    <!-- Top Challenge Header -->
    <div class="challenge-header">
      <div class="challenge-header-left">
        <button type="button" class="challenge-back-btn" aria-label="Kembali ke Home" @click="goBackHome">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 5 12 12 5" />
          </svg>
        </button>

        <div class="challenge-title-group">
          <h1 class="challenge-title">{{ categoryInfo.title }}</h1>
          <p class="challenge-subtitle">Level {{ currentLevel.level }} dari {{ levels.length }}</p>
        </div>
      </div>

      <div class="challenge-level-controls">
        <button
          type="button"
          class="level-step-btn"
          :disabled="currentLevelIndex === 0"
          aria-label="Level sebelumnya"
          @click="prevLevel"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>

        <button
          type="button"
          class="challenge-level-pill"
          @click="showLevelPicker = !showLevelPicker"
        >
          {{ currentLevel.level }} / {{ levels.length }}
        </button>

        <button
          type="button"
          class="level-step-btn"
          :disabled="currentLevelIndex === levels.length - 1"
          aria-label="Level berikutnya"
          @click="nextLevel"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>

        <div v-if="showLevelPicker" class="level-picker-popover">
          <p class="level-picker-title">Pilih Level {{ categoryInfo.title }}</p>
          <div class="level-picker-grid">
            <button
              v-for="(lvl, idx) in levels"
              :key="lvl.id"
              type="button"
              class="level-picker-item"
              :class="{
                'is-current': idx === currentLevelIndex,
                'is-completed': store.isLevelCompleted(lvl.id) && idx !== currentLevelIndex,
              }"
              @click="selectLevel(idx)"
            >
              {{ lvl.level }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Progress Bar -->
    <div class="challenge-progress-wrap">
      <div class="challenge-progress-meta">
        <span class="challenge-progress-label">Progres tantangan</span>
        <span class="challenge-progress-percent">{{ progressPercent }}%</span>
      </div>
      <div class="challenge-progress-track">
        <div class="challenge-progress-fill" :style="{ width: progressPercent + '%' }"></div>
      </div>
    </div>

    <!-- Target Arithmetic Operation Card -->
    <div class="equation-banner">
      <div>
        <p class="equation-eyebrow">BUAT CERITA DARI OPERASI INI</p>
        <p class="equation-text">{{ currentLevel.equation }}</p>
      </div>
      <span class="equation-op-badge">{{ currentLevel.operationLabel }}</span>
    </div>

    <!-- Drag & Drop Story Workspace -->
    <div class="workspace-grid">
      <!-- Left: Story Slots -->
      <div class="workspace-panel">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">Susun soal ceritamu</h2>
            <p class="panel-subtitle">Tarik kalimat ke kotak sesuai urutannya.</p>
          </div>
          <button
            type="button"
            class="panel-reset-btn"
            title="Ulangi susunan level ini"
            aria-label="Ulangi susunan level ini"
            @click="resetCurrentLevel"
          >
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
              <path d="M3 3v5h5" />
            </svg>
          </button>
        </div>

        <div class="story-slots-list">
          <div
            v-for="(cardId, idx) in slotCardIds"
            :key="idx"
            :data-slot-index="idx"
            class="story-slot"
            :class="[
              cardId ? 'is-filled' : 'is-empty',
              {
                'is-drag-over': dragOverSlotIndex === idx,
                'is-dragging': draggingItem?.source === 'slot' && draggingItem?.sourceSlotIndex === idx,
              },
              getSlotStatusClass(idx),
            ]"
            :draggable="Boolean(cardId)"
            @dragstart="onDragStartFromSlot($event, cardId, idx)"
            @dragend="onDragEnd"
            @dragover="onDragOverSlot($event, idx)"
            @dragleave="onDragLeaveSlot(idx)"
            @drop="onDropOnSlot($event, idx)"
            @pointerdown="cardId ? startTouchDrag($event, cardId, 'slot', idx) : null"
          >
            <div class="slot-left">
              <span class="slot-number-badge">{{ idx + 1 }}</span>
              <span v-if="cardId" class="slot-sentence-text">{{ getCard(cardId)?.text }}</span>
              <span v-else class="slot-placeholder">{{ currentLevel.slotPlaceholders[idx] }}</span>
            </div>

            <div v-if="cardId" class="slot-actions">
              <button
                type="button"
                class="slot-remove-btn"
                title="Keluarkan kalimat dari kotak"
                aria-label="Keluarkan kalimat"
                @click.stop="removeFromSlot(idx)"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
              <span class="grip-icon" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                  <circle cx="5.5" cy="3.5" r="1.3" />
                  <circle cx="10.5" cy="3.5" r="1.3" />
                  <circle cx="5.5" cy="8" r="1.3" />
                  <circle cx="10.5" cy="8" r="1.3" />
                  <circle cx="5.5" cy="12.5" r="1.3" />
                  <circle cx="10.5" cy="12.5" r="1.3" />
                </svg>
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          class="check-story-btn"
          :class="isStoryComplete && !store.progressSaving ? 'is-ready' : 'is-disabled'"
          :disabled="!isStoryComplete || store.progressSaving"
          @click="checkStory"
        >
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="20 6 9 17 4 12" />
          </svg>
          <span>{{ store.progressSaving ? 'Menyimpan...' : 'Periksa cerita' }}</span>
        </button>

        <!-- Evaluation Feedback -->
        <div
          v-if="feedback"
          class="feedback-banner"
          :class="feedback.isCorrect ? 'is-success' : 'is-error'"
          role="status"
        >
          <div class="feedback-header">
            <svg v-if="feedback.isCorrect" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="10" />
              <polyline points="8.5 12.5 11 15 16 9.5" />
            </svg>
            <svg v-else width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <h3 class="feedback-title">{{ feedback.title }}</h3>
          </div>
          <p class="feedback-message">{{ feedback.message }}</p>
          <p
            v-if="saveNotice"
            class="feedback-save-notice"
            :class="saveNotice.type === 'error' ? 'is-error' : 'is-info'"
          >
            {{ saveNotice.text }}
          </p>

          <button
            v-if="feedback.isCorrect && hasNextLevel"
            type="button"
            class="feedback-next-btn"
            @click="nextLevel"
          >
            <span>Lanjut Level {{ currentLevel.level + 1 }}</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
              <line x1="5" y1="12" x2="19" y2="12" />
              <polyline points="12 5 19 12 12 19" />
            </svg>
          </button>

          <button
            v-else-if="feedback.isCorrect && !hasNextLevel"
            type="button"
            class="feedback-next-btn"
            @click="goBackHome"
          >
            <span>Kembali ke Daftar Tantangan</span>
          </button>
        </div>
      </div>

      <!-- Right: Sentence Choices Pool -->
      <div class="workspace-panel">
        <div class="panel-header">
          <h2 class="panel-title">Pilihan kalimat</h2>
          <span class="pool-count-hint">
            {{ emptySlotsCount > 0 ? `Pilih ${emptySlotsCount} yang sesuai` : 'Semua kotak terisi' }}
          </span>
        </div>

        <div
          data-pool-drop="true"
          class="pool-dropzone"
          :class="{ 'is-drag-over': isDragOverPool }"
          @dragover="onDragOverPool"
          @dragleave="onDragLeavePool"
          @drop="onDropOnPool"
        >
          <div
            v-for="cardId in poolCardIds"
            :key="cardId"
            class="pool-card"
            :class="{
              'is-dragging': draggingItem?.source === 'pool' && draggingItem?.cardId === cardId,
            }"
            draggable="true"
            @dragstart="onDragStartFromPool($event, cardId)"
            @dragend="onDragEnd"
            @click="quickPlaceFromPool(cardId)"
            @pointerdown="startTouchDrag($event, cardId, 'pool')"
          >
            <span class="grip-icon" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                <circle cx="5.5" cy="3.5" r="1.3" />
                <circle cx="10.5" cy="3.5" r="1.3" />
                <circle cx="5.5" cy="8" r="1.3" />
                <circle cx="10.5" cy="8" r="1.3" />
                <circle cx="5.5" cy="12.5" r="1.3" />
                <circle cx="10.5" cy="12.5" r="1.3" />
              </svg>
            </span>
            <span class="pool-card-text">{{ getCard(cardId)?.text }}</span>
          </div>

          <div v-if="poolCardIds.length === 0" class="pool-empty-state">
            Semua kartu kalimat telah disusun ke dalam cerita.
          </div>
        </div>
      </div>
    </div>

    <!-- Floating Drag Ghost for Touchscreens -->
    <div
      v-if="touchDrag.active && touchDrag.moved"
      class="drag-ghost"
      :style="{ left: touchDrag.x + 'px', top: touchDrag.y + 'px' }"
    >
      {{ touchDrag.text }}
    </div>
  </section>
</template>

<style src="@/styles/challenge.css"></style>
