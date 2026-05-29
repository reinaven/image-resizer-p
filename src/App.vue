<script setup>
import { ref, computed } from 'vue'
import JSZip from 'jszip'
import { loadImage, resizeToWidth, canvasToBlob, isJpeg } from './resize.js'

// --- Опції (як у Python-резайзері) ---
const targetWidth = ref(1100)        // Ширина (px), дефолт 1100
const quality = ref(100)             // Якість JPEG (%), дефолт 100
const files = ref([])                // Обрані зображення

// --- Стан обробки ---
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
  files.value = Array.from(list).filter((f) => f.type.startsWith('image/'))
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

async function start() {
  const width = Number(targetWidth.value)
  if (!Number.isInteger(width) || width <= 0) {
    alert('Ширина має бути цілим числом більшим за 0')
    return
  }
  let q = Number(quality.value)
  if (!Number.isInteger(q) || q < 1 || q > 100) q = 100

  isCancelled.value = false
  isProcessing.value = true
  processed.value = 0
  total.value = files.value.length

  const zip = new JSZip()
  let errors = 0

  for (const file of files.value) {
    if (isCancelled.value) {
      status.value = `Скасовано на ${processed.value} / ${total.value}`
      isProcessing.value = false
      return
    }
    try {
      const img = await loadImage(file)
      const canvas = resizeToWidth(img, width)
      const jpg = isJpeg(file)
      const type = jpg ? 'image/jpeg' : file.type || 'image/png'
      const blob = await canvasToBlob(canvas, type, jpg ? q / 100 : undefined)
      if (blob) zip.file(file.name, blob)
      else errors++
    } catch (e) {
      errors++
      console.warn('Помилка:', file.name, e)
    }
    processed.value++
    status.value = `Оброблено: ${processed.value} / ${total.value}`
  }

  status.value = 'Пакування у ZIP...'
  const content = await zip.generateAsync({ type: 'blob' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(content)
  a.download = 'resized_images.zip'
  a.click()
  URL.revokeObjectURL(a.href)

  let msg = `Готово: ${processed.value - errors} з ${total.value}`
  if (errors) msg += ` · з помилками: ${errors}`
  status.value = msg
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
    <input ref="fileInput" type="file" accept="image/*" multiple hidden
           @change="pickFiles($event.target.files)" />

    <div class="row">
      <div>
        <label>Ширина (px)</label>
        <input type="number" v-model.number="targetWidth" min="1" max="20000" />
      </div>
      <div>
        <label>Якість JPEG (%)</label>
        <input type="number" v-model.number="quality" min="1" max="100" />
      </div>
    </div>
    <p class="fmt-note">Підтримка: JPG, PNG, WEBP, BMP, GIF. (TIFF браузер не декодує.)</p>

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
