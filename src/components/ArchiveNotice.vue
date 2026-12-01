<script setup>
import { nextTick, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const emit = defineEmits(['toggle-language'])
const { t, locale } = useI18n()
const dismissKey = 'opmwiki:archive-notice:2027-01-01'
const dialog = ref(null)
const continueButton = ref(null)
const remember = ref(false)
const fallbackOpen = ref(false)
let previousFocus = null

onMounted(async () => {
  try {
    if (localStorage.getItem(dismissKey) === 'dismissed') return
  } catch {
    // Storage is optional, including in private browsing.
  }

  previousFocus = document.activeElement
  if (typeof dialog.value.showModal === 'function') {
    dialog.value.showModal()
    return
  }

  fallbackOpen.value = true
  await nextTick()
  continueButton.value?.focus()
})

const dismiss = () => {
  if (remember.value) {
    try {
      localStorage.setItem(dismissKey, 'dismissed')
    } catch {
      // The current visit can still continue.
    }
  }

  if (fallbackOpen.value) {
    fallbackOpen.value = false
    previousFocus?.focus()
  } else {
    dialog.value.close()
  }
}

const keepFallbackFocus = (event) => {
  if (!fallbackOpen.value) return
  if (event.key === 'Escape') {
    event.preventDefault()
    dismiss()
  } else if (event.key === 'Tab') {
    const controls = dialog.value.querySelectorAll('button, input')
    const first = controls[0]
    const last = controls[controls.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }
}
</script>

<template>
  <Teleport to="body">
    <div v-if="fallbackOpen" class="archive-backdrop" aria-hidden="true" />
    <dialog
      ref="dialog"
      :open="fallbackOpen || undefined"
      class="archive-notice"
      aria-modal="true"
      role="dialog"
      aria-labelledby="archive-notice-title"
      aria-describedby="archive-notice-date archive-notice-summary archive-notice-access"
      @cancel.prevent="dismiss"
      @keydown="keepFallbackFocus"
    >
      <div class="archive-notice__top">
        <time id="archive-notice-date" datetime="2027-01-01">{{ t('archiveNotice.effectiveDate') }}</time>
        <div class="archive-notice__tools">
          <button
            type="button"
            :aria-label="t('archiveNotice.switchLanguage')"
            @click="emit('toggle-language')"
          >{{ locale === 'vi' ? 'EN' : 'VI' }}</button>
          <button class="archive-notice__close" type="button" :aria-label="t('archiveNotice.close')" @click="dismiss">
            <span aria-hidden="true">×</span>
          </button>
        </div>
      </div>

      <div class="archive-notice__message">
        <h2 id="archive-notice-title" tabindex="-1" autofocus>{{ t('archiveNotice.title') }}</h2>
        <p id="archive-notice-summary">{{ t('archiveNotice.summary') }}</p>
        <p>{{ t('archiveNotice.thanks') }}</p>
        <p id="archive-notice-access" class="archive-notice__access">{{ t('archiveNotice.access') }}</p>
        <p class="archive-notice__signature">{{ t('archiveNotice.signature') }}</p>
      </div>

      <div class="archive-notice__actions">
        <label><input v-model="remember" type="checkbox" /> {{ t('archiveNotice.remember') }}</label>
        <button ref="continueButton" class="archive-notice__continue" type="button" @click="dismiss">
          {{ t('archiveNotice.continue') }}
        </button>
      </div>
    </dialog>
  </Teleport>
</template>

<style scoped>
.archive-backdrop {
  position: fixed;
  inset: 0;
  z-index: 10000;
  background: rgba(3, 8, 15, .82);
}

.archive-notice {
  position: fixed;
  inset: 0;
  z-index: 10001;
  width: min(36rem, calc(100% - 2rem));
  max-height: calc(100vh - 2rem);
  max-height: calc(100dvh - 2rem);
  margin: auto;
  padding: clamp(1.25rem, 4vw, 2.25rem);
  overflow: hidden;
  border: 1px solid #344357;
  border-top: 3px solid #ffbb32;
  border-radius: 1.25rem;
  background: #111a28;
  color: #edf4ff;
  box-shadow: 0 1rem 4rem #030710;
  color-scheme: dark;
}

.archive-notice:not([open]) { display: none; }
.archive-notice[open] { display: flex; flex-direction: column; }
.archive-notice__message { min-height: 0; overflow-y: auto; }
.archive-notice__top, .archive-notice__actions { flex-shrink: 0; }
.archive-notice::backdrop { background: rgba(3, 8, 15, .82); }

.archive-notice__top, .archive-notice__tools, .archive-notice__actions {
  display: flex;
  align-items: center;
  gap: .75rem;
}

.archive-notice__top, .archive-notice__actions { justify-content: space-between; }
.archive-notice__top time { color: #ffcb65; font-size: .875rem; font-weight: 750; }

.archive-notice__tools button {
  min-width: 2.75rem;
  min-height: 2.75rem;
  padding: 0 .5rem;
  border: 1px solid #3a4b63;
  border-radius: .65rem;
  color: #e4edf9;
  font-size: .875rem;
  font-weight: 700;
}

.archive-notice__tools .archive-notice__close { font-size: 1.6rem; line-height: 1; }

.archive-notice h2 {
  margin: .8rem 0 1rem;
  font-size: clamp(1.5rem, 4.8vw, 2.15rem);
  font-weight: 800;
  letter-spacing: -.025em;
  line-height: 1.16;
  text-wrap: balance;
}

.archive-notice p {
  margin: .75rem 0;
  color: #c6d3e4;
  font-size: .95rem;
  line-height: 1.65;
}

.archive-notice .archive-notice__access {
  padding: .8rem 1rem;
  border-left: 2px solid #ffbb32;
  border-radius: .35rem;
  background: #1b2636;
  color: #f1f5fb;
}

.archive-notice .archive-notice__signature { margin-bottom: 0; color: #edf4ff; font-weight: 700; }
.archive-notice__actions { flex-wrap: wrap; margin-top: 1.15rem; }
.archive-notice__actions label { display: flex; align-items: center; gap: .55rem; padding: .55rem 0; font-size: .9rem; }
.archive-notice__actions input { width: 1.1rem; height: 1.1rem; accent-color: #ffbb32; }
.archive-notice__continue { min-height: 2.75rem; padding: .6rem 1.15rem; border-radius: .65rem; background: #ffbb32; color: #17100a; font-weight: 800; }
.archive-notice button:focus-visible, .archive-notice input:focus-visible { outline: 2px solid #ffe6aa; outline-offset: 3px; }
.archive-notice__tools button:hover { background: #23334a; }
.archive-notice__continue:hover { background: #ffcf68; }

@media (max-width: 29rem) {
  .archive-notice__top { gap: .5rem; }
  .archive-notice__tools { gap: .375rem; }
  .archive-notice__continue { width: 100%; }
}
</style>
