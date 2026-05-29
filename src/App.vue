<script setup>
import { ref, computed } from 'vue'
import { resizeBatch, ALLOWED_TYPES } from './resize.js'

// --- Опції ресайзу ---
const mode = ref('width')        // за чим підганяти: 'width' | 'height'
const targetWidth = ref(1100)
const targetHeight = ref(1100)

// --- Стан ---
const files = ref([])
const isProcessing = ref(false)
const isCancelled = ref(false)
const processed = ref(0)
const total = ref(0)
const status = ref('')
const dragOver = ref(false)
const fileInput = ref(null)

const progressPct = computed(() =>
  total.value ? Math.round((processed.value / total.value) * 100) : 0
)

function pickFiles(list) {
  files.value = Array.from(list).filter((f) => ALLOWED_TYPES.includes(f.type))
  status.value = files.value.length
    ? `Обрано файлів: ${files.value.length}`
    : 'Зображень не знайдено'
}

function onDrop(e) {
  dragOver.value = false
  pickFiles(e.dataTransfer.files)
}

function cancel() {
  isCancelled.value = true
  status.value = 'Скасування...'
}

function downloadZip(blob) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'resized_images.zip'
  a.click()
  URL.revokeObjectURL(a.href)
}

async function start() {
  const byWidth = mode.value === 'width'
  const value = Number(byWidth ? targetWidth.value : targetHeight.value)
  if (!Number.isInteger(value) || value <= 0) {
    alert(`${byWidth ? 'Ширина' : 'Висота'} має бути цілим числом більшим за 0`)
    return
  }
  const target = byWidth ? { width: value } : { height: value }

  isCancelled.value = false
  isProcessing.value = true
  processed.value = 0
  total.value = files.value.length

  const result = await resizeBatch(files.value, {
    target,
    onProgress: (done) => {
      processed.value = done
      status.value = `Оброблено: ${done} / ${total.value}`
    },
    shouldCancel: () => isCancelled.value,
  })

  if (result.cancelled) {
    status.value = `Скасовано на ${result.processed} / ${total.value}`
  } else {
    status.value = 'Пакування у ZIP...'
    downloadZip(result.blob)
    status.value = `Готово: ${result.processed - result.errors} з ${total.value}`
      + (result.errors ? ` · з помилками: ${result.errors}` : '')
  }

  isProcessing.value = false
}
</script>

<template>
  <div class="card">
    <h1>Масове змінення розміру зображень</h1>
    <p class="sub">Зображення пропорційно змінюються прямо у браузері — нічого не завантажується на сервер.</p>

    <div
      class="drop"
      :class="{ over: dragOver }"
      @click="fileInput.click()"
      @dragover.prevent="dragOver = true"
      @dragenter.prevent="dragOver = true"
      @dragleave.prevent="dragOver = false"
      @drop.prevent="onDrop"
    >
      Перетягни зображення сюди або <strong>натисни, щоб обрати</strong>
      <div v-if="files.length" class="count">Обрано файлів: {{ files.length }}</div>
    </div>
    <input ref="fileInput" type="file" accept="image/png,image/jpeg,image/webp" multiple hidden
           @change="pickFiles($event.target.files)" />

    <div class="row">
      <div :class="{ active: mode === 'width' }">
        <label>Ширина (px) <span v-if="mode !== 'width'" class="auto">авто</span></label>
        <input type="number" v-model.number="targetWidth" @focus="mode = 'width'"
               min="1" max="20000" />
      </div>
      <div :class="{ active: mode === 'height' }">
        <label>Висота (px) <span v-if="mode !== 'height'" class="auto">авто</span></label>
        <input type="number" v-model.number="targetHeight" @focus="mode = 'height'"
               min="1" max="20000" />
      </div>
    </div>
    <p class="fmt-note">Другий бік рахується пропорційно. Підтримка: JPG, PNG, WEBP</p>

    <div class="bar-wrap"><div class="bar" :style="{ width: progressPct + '%' }"></div></div>
    <div class="status">{{ status }}</div>

    <div class="buttons">
      <button class="start" :disabled="!files.length || isProcessing" @click="start">Почати</button>
      <button class="cancel" :disabled="!isProcessing" @click="cancel">Скасувати</button>
    </div>
  </div>
</template>

<style scoped>
.card {
  background: var(--card);
  width: 100%;
  max-width: 560px;
  border-radius: 16px;
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.08);
  padding: 28px;
}
h1 { font-size: 22px; margin: 0 0 4px; text-align: center; }
.sub { text-align: center; color: var(--muted); font-size: 14px; margin-bottom: 22px; }
label { display: block; font-size: 13px; font-weight: 600; margin-bottom: 6px; }
.drop {
  border: 2px dashed var(--border);
  border-radius: 12px;
  padding: 28px 16px;
  text-align: center;
  color: var(--muted);
  cursor: pointer;
  transition: 0.15s;
  margin-bottom: 18px;
}
.drop:hover, .drop.over { border-color: var(--green); background: #f1f8f2; color: var(--text); }
.drop strong { color: var(--green-d); }
.count { margin-top: 8px; font-weight: 600; color: var(--text); }
.row { display: flex; gap: 14px; margin-bottom: 18px; flex-wrap: wrap; }
.row > div { flex: 1; min-width: 140px; }
input[type="number"] {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: 8px;
  font-size: 15px;
}
input[type="number"]:focus { outline: none; border-color: var(--green); }
/* Активне поле (за яким підганяємо) підсвічуємо, друге — приглушене. */
.row > div.active label { color: var(--green-d); }
.row > div.active input[type="number"] { border-color: var(--green); }
.row > div:not(.active) input[type="number"] { background: #f7f8f9; color: #9aa1a8; }
.auto { font-weight: 400; font-size: 11px; color: var(--muted); text-transform: uppercase; }
.fmt-note { font-size: 12px; color: var(--muted); margin: -8px 0 18px; }
.bar-wrap { height: 8px; background: var(--border); border-radius: 99px; overflow: hidden; margin-bottom: 8px; }
.bar { height: 100%; width: 0; background: var(--green); transition: width 0.1s; }
.status { font-size: 13px; color: var(--muted); min-height: 18px; margin-bottom: 18px; }
.buttons { display: flex; gap: 12px; }
button {
  flex: 1;
  padding: 13px;
  font-size: 15px;
  font-weight: 700;
  color: #fff;
  border: none;
  border-radius: 10px;
  cursor: pointer;
  transition: 0.15s;
}
.start { background: var(--green); }
.start:hover:not(:disabled) { background: var(--green-d); }
.cancel { background: var(--red); }
button:disabled { background: #b8c0c4; cursor: not-allowed; }
</style>
