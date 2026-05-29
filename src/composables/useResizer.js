import { ref, computed } from 'vue'
import JSZip from 'jszip'
import { ALLOWED_TYPES } from '../sizing.js'
import ResizeWorker from '../resize.worker.js?worker'

// Увесь стан і логіка ресайзера. App.vue лишається суто розміткою.
export function useResizer() {
  // --- Опції ---
  const mode = ref('width')        // за чим підганяти: 'width' | 'height'
  const targetWidth = ref(1100)
  const targetHeight = ref(1100)
  const output = ref('zip')        // формат виходу: 'zip' | 'pdf'

  // --- Обрані файли (з прев'ю) ---
  const items = ref([])            // { id, file, url }
  let nextId = 0

  // --- Стан обробки ---
  const isProcessing = ref(false)
  const processed = ref(0)
  const total = ref(0)
  const status = ref('')
  let worker = null
  let rejectRun = null             // щоб cancel() міг перервати поточний прогін

  const progressPct = computed(() =>
    total.value ? Math.round((processed.value / total.value) * 100) : 0
  )
  const canStart = computed(() => items.value.length > 0 && !isProcessing.value)

  function refreshStatus() {
    status.value = items.value.length
      ? `Обрано файлів: ${items.value.length}`
      : 'Зображень не знайдено'
  }

  const fileKey = (f) => `${f.name}|${f.size}|${f.lastModified}`

  function addFiles(list) {
    const seen = new Set(items.value.map((x) => fileKey(x.file)))
    Array.from(list)
      .filter((f) => ALLOWED_TYPES.includes(f.type) && !seen.has(fileKey(f)))
      .forEach((file) => {
        seen.add(fileKey(file))             // дедуп і в межах одного вибору
        items.value.push({ id: nextId++, file, url: URL.createObjectURL(file) })
      })
    refreshStatus()
  }

  function removeFile(id) {
    const i = items.value.findIndex((x) => x.id === id)
    if (i !== -1) {
      URL.revokeObjectURL(items.value[i].url)
      items.value.splice(i, 1)
    }
    refreshStatus()
  }

  function clearFiles() {
    items.value.forEach((x) => URL.revokeObjectURL(x.url))
    items.value = []
    refreshStatus()
  }

  function teardownWorker() {
    if (worker) {
      worker.terminate()
      worker = null
    }
    rejectRun = null
  }

  function cancel() {
    const reject = rejectRun
    teardownWorker()
    if (reject) reject(Object.assign(new Error('cancelled'), { cancelled: true }))
  }

  function download(blob, name) {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = name
    document.body.appendChild(a)   // потрібно для Firefox
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  // Проганяє пачку у воркері; повертає зібрані результати + кількість помилок.
  function runWorker(files, target) {
    return new Promise((resolve, reject) => {
      rejectRun = reject
      const results = []
      let errors = 0

      worker = new ResizeWorker()
      worker.onerror = (ev) => {
        teardownWorker()
        reject(new Error(ev.message || 'Помилка обробки'))
      }
      worker.onmessage = (e) => {
        const m = e.data
        if (m.type === 'file') {
          results.push(m)
        } else if (m.type === 'error') {
          errors++
        } else if (m.type === 'progress') {
          processed.value = m.done
          status.value = `Оброблено: ${m.done} / ${total.value}`
        } else if (m.type === 'done') {
          teardownWorker()
          resolve({ results, errors })
        }
      }
      worker.postMessage({ files, target })
    })
  }

  async function buildZip(results) {
    const zip = new JSZip()
    results.forEach((r) => zip.file(r.name, r.blob))
    download(await zip.generateAsync({ type: 'blob' }), 'resized_images.zip')
  }

  async function buildPdf(results) {
    // Лінивий імпорт — jsPDF (з html2canvas/dompurify) вантажиться лише
    // коли користувач реально обрав PDF.
    const { jsPDF } = await import('jspdf')
    let pdf = null
    for (const r of results) {
      const orientation = r.w >= r.h ? 'landscape' : 'portrait'
      if (!pdf) {
        pdf = new jsPDF({ unit: 'px', orientation, format: [r.w, r.h], hotfixes: ['px_scaling'] })
      } else {
        pdf.addPage([r.w, r.h], orientation)
      }
      // Перекодовуємо у JPEG — формат, який jsPDF приймає надійно для всіх
      // вхідних типів (PNG/JPEG/WEBP); прозорість лягає на білий фон.
      pdf.addImage(await blobToJpegDataURL(r.blob, r.w, r.h), 'JPEG', 0, 0, r.w, r.h)
    }
    if (pdf) download(pdf.output('blob'), 'resized_images.pdf')
  }

  async function blobToJpegDataURL(blob, w, h) {
    const bmp = await createImageBitmap(blob)
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, w, h)
    ctx.drawImage(bmp, 0, 0, w, h)
    bmp.close()
    return canvas.toDataURL('image/jpeg', 0.92)
  }

  async function start() {
    if (isProcessing.value) return

    const byWidth = mode.value === 'width'
    const value = Number(byWidth ? targetWidth.value : targetHeight.value)
    if (!Number.isInteger(value) || value <= 0) {
      alert(`${byWidth ? 'Ширина' : 'Висота'} має бути цілим числом більшим за 0`)
      return
    }

    isProcessing.value = true
    processed.value = 0
    total.value = items.value.length

    try {
      const target = byWidth ? { width: value } : { height: value }
      const { results, errors } = await runWorker(items.value.map((i) => i.file), target)

      status.value = output.value === 'pdf' ? 'Створення PDF...' : 'Пакування у ZIP...'
      if (output.value === 'pdf') await buildPdf(results)
      else await buildZip(results)

      status.value =
        `Готово: ${results.length} з ${total.value}` +
        (errors ? ` · з помилками: ${errors}` : '')
    } catch (err) {
      if (err.cancelled) {
        status.value = `Скасовано на ${processed.value} / ${total.value}`
      } else {
        console.error(err)
        status.value = `Помилка: ${err.message}`
      }
    } finally {
      isProcessing.value = false
    }
  }

  return {
    mode, targetWidth, targetHeight, output,
    items, isProcessing, status, progressPct, canStart,
    addFiles, removeFile, clearFiles, start, cancel,
  }
}
