<script setup>
import { useResizer } from './composables/useResizer.js'
import DropZone from './components/DropZone.vue'
import FileList from './components/FileList.vue'
import SizeFields from './components/SizeFields.vue'

const {
  mode, targetWidth, targetHeight, output,
  items, isProcessing, status, progressPct, canStart,
  addFiles, removeFile, clearFiles, start, cancel,
} = useResizer()
</script>

<template>
  <main class="card">
    <header>
      <h1>Змінення розміру зображень</h1>
      <p class="sub">Масовий пропорційний ресайз прямо у браузері — нічого не завантажується на сервер.</p>
    </header>

    <DropZone :count="items.length" @files="addFiles" />
    <FileList :items="items" @remove="removeFile" @clear="clearFiles" />

    <SizeFields v-model:mode="mode" v-model:width="targetWidth" v-model:height="targetHeight" />

    <div class="output">
      <span class="lbl">Зберегти як</span>
      <div class="seg" role="radiogroup" aria-label="Формат виходу">
        <label :class="{ on: output === 'zip' }">
          <input type="radio" value="zip" v-model="output" /> ZIP
        </label>
        <label :class="{ on: output === 'pdf' }">
          <input type="radio" value="pdf" v-model="output" /> PDF
        </label>
      </div>
    </div>
    <p class="fmt-note">Другий бік рахується пропорційно · підтримка JPG, PNG, WEBP</p>

    <div class="bar-wrap" role="progressbar" :aria-valuenow="progressPct" aria-valuemin="0" aria-valuemax="100">
      <div class="bar" :style="{ width: progressPct + '%' }"></div>
    </div>
    <div class="status" aria-live="polite">{{ status }}</div>

    <div class="buttons">
      <button class="start" :disabled="!canStart" @click="start">Почати</button>
      <button class="cancel" :disabled="!isProcessing" @click="cancel">Скасувати</button>
    </div>
  </main>
</template>

<style scoped>
.card {
  background: var(--surface);
  width: 100%;
  max-width: 580px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  box-shadow: var(--shadow-card);
  padding: 32px;
}
header { text-align: center; margin-bottom: 26px; }
h1 { font-size: 25px; font-weight: 800; letter-spacing: -0.02em; margin: 0 0 7px; }
.sub { color: var(--muted); font-size: 14px; line-height: 1.55; margin: 0; }

.output { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 12px; }
.output .lbl { font-size: 13px; font-weight: 600; color: var(--muted); }
.seg {
  display: inline-flex;
  background: var(--inset);
  border: 1px solid var(--border);
  border-radius: var(--r-full);
  padding: 4px;
  gap: 2px;
}
.seg label {
  font-size: 13px;
  font-weight: 700;
  color: var(--muted);
  padding: 7px 18px;
  border-radius: var(--r-full);
  cursor: pointer;
  transition: 0.18s var(--ease);
}
.seg label.on { background: var(--accent); color: #fff; box-shadow: var(--shadow-pop); }
.seg input { position: absolute; opacity: 0; pointer-events: none; }

.fmt-note { font-size: 12px; color: var(--faint); margin: 0 0 20px; }

.bar-wrap { height: 8px; background: var(--inset); border-radius: var(--r-full); overflow: hidden; margin-bottom: 8px; }
.bar {
  height: 100%;
  width: 0;
  border-radius: var(--r-full);
  background: linear-gradient(90deg, var(--accent), var(--accent-hover));
  transition: width 0.18s var(--ease);
}
.status { font-size: 13px; color: var(--muted); min-height: 18px; margin-bottom: 20px; font-variant-numeric: tabular-nums; }

.buttons { display: flex; gap: 12px; }
button {
  flex: 1;
  padding: 14px;
  font-size: 15px;
  font-weight: 700;
  font-family: inherit;
  border-radius: var(--r-md);
  cursor: pointer;
  transition: 0.18s var(--ease);
}
.start {
  color: #fff;
  border: none;
  background: linear-gradient(180deg, var(--accent-hover), var(--accent));
  box-shadow: 0 8px 20px -8px var(--ring);
}
.start:hover:not(:disabled) { filter: brightness(1.07); transform: translateY(-1px); }
.start:active:not(:disabled) { transform: translateY(0); }
.cancel {
  color: var(--danger);
  background: transparent;
  border: 1px solid var(--border-strong);
}
.cancel:hover:not(:disabled) { background: var(--danger-soft); border-color: var(--danger); }
button:disabled { opacity: 0.4; cursor: not-allowed; }

@media (max-width: 480px) {
  .card { padding: 24px 20px; }
  .output { flex-direction: column; align-items: flex-start; gap: 8px; }
}
</style>
