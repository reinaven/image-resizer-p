<script setup>
// Перемикання головного боку — по фокусу на полі. Другий бік авто (пропорційно).
const mode = defineModel('mode')
const width = defineModel('width')
const height = defineModel('height')
</script>

<template>
  <div class="row">
    <div class="field" :class="{ active: mode === 'width' }">
      <label>
        Ширина (px)
        <span v-if="mode !== 'width'" class="auto">авто</span>
      </label>
      <input type="number" inputmode="numeric" v-model.number="width" @focus="mode = 'width'"
             min="1" max="20000" />
    </div>
    <div class="field" :class="{ active: mode === 'height' }">
      <label>
        Висота (px)
        <span v-if="mode !== 'height'" class="auto">авто</span>
      </label>
      <input type="number" inputmode="numeric" v-model.number="height" @focus="mode = 'height'"
             min="1" max="20000" />
    </div>
  </div>
</template>

<style scoped>
.row { display: flex; gap: 12px; margin-bottom: 18px; flex-wrap: wrap; }
.field { flex: 1; min-width: 140px; }
label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 600;
  color: var(--muted);
  margin-bottom: 7px;
}
input[type="number"] {
  width: 100%;
  padding: 12px 13px;
  background: var(--inset);
  border: 1px solid var(--border);
  border-radius: var(--r-sm);
  color: var(--text);
  font-size: 15px;
  font-family: inherit;
  font-variant-numeric: tabular-nums;
  transition: 0.16s var(--ease);
}
input[type="number"]:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-soft);
}
/* Активне поле підсвічуємо, друге — приглушуємо (рахується пропорційно). */
.field.active label { color: var(--accent-hover); }
.field:not(.active) input[type="number"] { opacity: 0.5; }
.auto {
  font-weight: 700;
  font-size: 10px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--accent-hover);
  background: var(--accent-soft);
  padding: 2px 7px;
  border-radius: var(--r-full);
}
</style>
