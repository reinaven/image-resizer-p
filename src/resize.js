// Чиста логіка ресайзу — повторює поведінку Python-скрипта
// (пропорційне змінення до заданої ширини), наскільки дозволяє браузер.

// Формати, які підтримує Python-версія. У браузері TIFF не декодується,
// тож він лишається лише як підказка користувачу.
export const SUPPORTED_EXT = ['.jpg', '.jpeg', '.png', '.webp', '.bmp', '.tiff']

export function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => { URL.revokeObjectURL(url); resolve(img) }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('decode')) }
    img.src = url
  })
}

// Пропорційне масштабування до targetWidth.
// Поетапне ділення навпіл дає якісніший результат при зменшенні,
// ніж одинарний drawImage (наближення до LANCZOS у Pillow).
export function resizeToWidth(img, targetWidth) {
  const w = img.naturalWidth
  const h = img.naturalHeight

  // Якщо ширина вже дорівнює цільовій — просто копія (як у Python).
  if (w === targetWidth) {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    canvas.getContext('2d').drawImage(img, 0, 0)
    return canvas
  }

  // new_height = max(1, round(h * targetWidth / w)) — та сама формула.
  const targetHeight = Math.max(1, Math.round((h * targetWidth) / w))

  let cur = document.createElement('canvas')
  cur.width = w
  cur.height = h
  cur.getContext('2d').drawImage(img, 0, 0)

  while (cur.width / 2 > targetWidth) {
    const next = document.createElement('canvas')
    next.width = Math.round(cur.width / 2)
    next.height = Math.round(cur.height / 2)
    const ctx = next.getContext('2d')
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(cur, 0, 0, next.width, next.height)
    cur = next
  }

  const out = document.createElement('canvas')
  out.width = targetWidth
  out.height = targetHeight
  const octx = out.getContext('2d')
  octx.imageSmoothingEnabled = true
  octx.imageSmoothingQuality = 'high'
  octx.drawImage(cur, 0, 0, targetWidth, targetHeight)
  return out
}

export function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality))
}

export function isJpeg(file) {
  return /jpe?g$/i.test(file.type) || /\.jpe?g$/i.test(file.name)
}
