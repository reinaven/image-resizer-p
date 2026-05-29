// Чисті, тестовані помічники — спільні для UI та воркера.

// Формати, які браузер уміє і декодувати, і кодувати через canvas.
export const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp']

// Обчислює цільові розміри пропорційно. target = { width } АБО { height }.
export function computeSize(w, h, target) {
  if (target.width) {
    return { w: target.width, h: Math.max(1, Math.round((h * target.width) / w)) }
  }
  return { w: Math.max(1, Math.round((w * target.height) / h)), h: target.height }
}

export function isJpeg(file) {
  return /jpe?g$/i.test(file.type) || /\.jpe?g$/i.test(file.name)
}
