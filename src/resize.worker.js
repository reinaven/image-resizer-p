// Web Worker: декодування + ресайз поза головним потоком, щоб UI не підвисав.
import { computeSize, isJpeg } from './sizing.js'

async function resizeOne(file, target) {
  // imageOrientation:'from-image' застосовує EXIF-поворот (фото з телефонів).
  const src = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const { w: tw, h: th } = computeSize(src.width, src.height, target)

  const canvas = new OffscreenCanvas(tw, th)
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'

  if (tw === src.width && th === src.height) {
    ctx.drawImage(src, 0, 0)
    src.close()
  } else {
    // Нативний високоякісний ресайз під час растеризації (де підтримується).
    // Якщо браузер ігнорує resize-опції — drawImage з явними розмірами однаково
    // масштабує коректно, тож результат завжди правильний.
    let scaled = src
    try {
      scaled = await createImageBitmap(src, {
        resizeWidth: tw,
        resizeHeight: th,
        resizeQuality: 'high',
      })
      src.close()
    } catch {
      /* лишаємо src — масштабує drawImage нижче */
    }
    ctx.drawImage(scaled, 0, 0, tw, th)
    scaled.close()
  }

  const jpg = isJpeg(file)
  const type = jpg ? 'image/jpeg' : file.type || 'image/png'
  // Якість JPEG фіксована 100% (1.0), як у Python-резайзері.
  const blob = await canvas.convertToBlob(jpg ? { type, quality: 1 } : { type })
  // mime, а не type — щоб не конфліктувати з типом повідомлення воркера.
  return { name: file.name, blob, w: tw, h: th, mime: type }
}

self.onmessage = async (e) => {
  const { files, target } = e.data
  let done = 0
  for (const file of files) {
    try {
      const result = await resizeOne(file, target)
      self.postMessage({ type: 'file', ...result })
    } catch (err) {
      self.postMessage({ type: 'error', name: file.name })
    }
    self.postMessage({ type: 'progress', done: ++done })
  }
  self.postMessage({ type: 'done' })
}
