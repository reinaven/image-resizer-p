// Логіка пакетного ресайзу — повторює поведінку Python-скрипта
// (пропорційне змінення зі збереженням формату), але з вибором, за чим
// підганяти: за шириною АБО за висотою. Другий бік завжди рахується
// пропорційно — зображення ніколи не спотворюється.
import JSZip from 'jszip'

// Формати, які браузер уміє і декодувати, і кодувати через canvas.
export const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp']

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => { URL.revokeObjectURL(url); resolve(img) }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('decode')) }
    img.src = url
  })
}

// Обчислює цільові розміри пропорційно. target = { width } АБО { height }.
function computeSize(w, h, target) {
  if (target.width) {
    return { w: target.width, h: Math.max(1, Math.round((h * target.width) / w)) }
  }
  return { w: Math.max(1, Math.round((w * target.height) / h)), h: target.height }
}

// Поетапне ділення навпіл дає якісніший результат при зменшенні,
// ніж одинарний drawImage (наближення до LANCZOS у Pillow).
function resizeImage(img, target) {
  const w = img.naturalWidth
  const h = img.naturalHeight
  const { w: tw, h: th } = computeSize(w, h, target)

  // Якщо розмір уже збігається — просто копія (як гілка copy у Python).
  if (w === tw && h === th) {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    canvas.getContext('2d').drawImage(img, 0, 0)
    return canvas
  }

  let cur = document.createElement('canvas')
  cur.width = w
  cur.height = h
  cur.getContext('2d').drawImage(img, 0, 0)

  // Зменшуємо вдвічі, поки обидва боки лишаються більшими за цільові.
  while (cur.width / 2 > tw && cur.height / 2 > th) {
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
  out.width = tw
  out.height = th
  const octx = out.getContext('2d')
  octx.imageSmoothingEnabled = true
  octx.imageSmoothingQuality = 'high'
  octx.drawImage(cur, 0, 0, tw, th)
  return out
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality))
}

function isJpeg(file) {
  return /jpe?g$/i.test(file.type) || /\.jpe?g$/i.test(file.name)
}

/**
 * Обробляє масив файлів і пакує результат у ZIP.
 * @param {File[]} files
 * @param {object} opts
 * @param {{width?:number, height?:number}} opts.target  рівно одне поле
 * @param {(done:number)=>void} [opts.onProgress]
 * @param {()=>boolean} [opts.shouldCancel]
 * @returns {Promise<{cancelled:boolean, processed:number, errors:number, blob?:Blob}>}
 */
export async function resizeBatch(files, { target, onProgress, shouldCancel }) {
  const zip = new JSZip()
  let processed = 0
  let errors = 0

  for (const file of files) {
    if (shouldCancel?.()) {
      return { cancelled: true, processed, errors }
    }
    try {
      const img = await loadImage(file)
      const canvas = resizeImage(img, target)
      const jpg = isJpeg(file)
      const type = jpg ? 'image/jpeg' : file.type
      // Якість JPEG фіксована 100% (1.0), як у Python-резайзері.
      const blob = await canvasToBlob(canvas, type, jpg ? 1 : undefined)
      if (blob) zip.file(file.name, blob)
      else errors++
    } catch (e) {
      errors++
      console.warn('Помилка:', file.name, e)
    }
    processed++
    onProgress?.(processed)
  }

  const blob = await zip.generateAsync({ type: 'blob' })
  return { cancelled: false, processed, errors, blob }
}
