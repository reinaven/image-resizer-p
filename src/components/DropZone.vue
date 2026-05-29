<script setup>
import { ref } from 'vue'

defineProps({
  count: { type: Number, default: 0 },
})
const emit = defineEmits(['files'])

const dragOver = ref(false)
const input = ref(null)

function onDrop(e) {
  dragOver.value = false
  emit('files', e.dataTransfer.files)
}
</script>

<template>
  <button
    type="button"
    class="drop"
    :class="{ over: dragOver }"
    @click="input.click()"
    @dragover.prevent="dragOver = true"
    @dragenter.prevent="dragOver = true"
    @dragleave.prevent="dragOver = false"
    @drop.prevent="onDrop"
  >
    <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
         stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M12 16V4m0 0L7 9m5-5 5 5" />
      <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
    </svg>
    <span class="title">Перетягни зображення сюди</span>
    <span class="hint">або <strong>натисни, щоб обрати</strong></span>
  </button>
  <input ref="input" type="file" accept="image/png,image/jpeg,image/webp" multiple hidden
         @change="emit('files', $event.target.files)" />
</template>

<style scoped>
.drop {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  width: 100%;
  border: 1.5px dashed var(--border-strong);
  border-radius: var(--r-md);
  background: var(--inset);
  padding: 30px 16px;
  margin-bottom: 16px;
  color: var(--muted);
  font-family: inherit;
  cursor: pointer;
  transition: 0.2s var(--ease);
}
.drop:hover, .drop.over {
  border-color: var(--accent);
  background: var(--accent-soft);
  color: var(--text);
}
.drop.over { transform: scale(1.01); }
.icon { width: 30px; height: 30px; color: var(--accent); margin-bottom: 4px; }
.title { font-size: 15px; font-weight: 700; color: var(--text); }
.hint { font-size: 13px; }
.hint strong { color: var(--accent-hover); font-weight: 700; }
</style>
