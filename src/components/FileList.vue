<script setup>
defineProps({
  items: { type: Array, required: true },
})
const emit = defineEmits(['remove', 'clear'])
</script>

<template>
  <div v-if="items.length" class="wrap">
    <div class="head">
      <span class="count">Обрано: {{ items.length }}</span>
      <button class="clear" @click="emit('clear')">Очистити все</button>
    </div>
    <div class="grid">
      <div v-for="item in items" :key="item.id" class="thumb">
        <img :src="item.url" :alt="item.file.name" loading="lazy" />
        <button class="x" :aria-label="`Прибрати ${item.file.name}`" @click="emit('remove', item.id)">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"
               stroke-linecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.wrap { margin-bottom: 18px; }
.head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 9px;
}
.count { font-size: 13px; font-weight: 600; color: var(--muted); font-variant-numeric: tabular-nums; }
.clear {
  background: none;
  border: none;
  color: var(--danger);
  font-family: inherit;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  padding: 0;
  transition: 0.16s var(--ease);
}
.clear:hover { color: #ff6b6b; }
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(70px, 1fr));
  gap: 8px;
  max-height: 196px;
  overflow-y: auto;
  padding-right: 2px;
}
.thumb {
  position: relative;
  aspect-ratio: 1;
  border-radius: var(--r-sm);
  overflow: hidden;
  border: 1px solid var(--border);
  background: var(--inset);
}
.thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
.x {
  position: absolute;
  top: 3px;
  right: 3px;
  width: 22px;
  height: 22px;
  border: none;
  border-radius: var(--r-full);
  background: rgba(0, 0, 0, 0.62);
  color: #fff;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: 0.16s var(--ease);
}
.thumb:hover .x, .x:focus-visible { opacity: 1; }
.x:hover { background: var(--danger); }
.x svg { width: 13px; height: 13px; }
/* На тач-пристроях немає hover — показуємо завжди. */
@media (hover: none) { .x { opacity: 1; } }

/* Скролбар сітки */
.grid::-webkit-scrollbar { width: 8px; }
.grid::-webkit-scrollbar-thumb { background: var(--border-strong); border-radius: var(--r-full); }
</style>
