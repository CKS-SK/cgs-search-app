import { DEMO_ITEMS } from './demoData'
import { IMAGE_BUCKET } from './supabaseClient'

export const DEMO_STORAGE_KEY = 'cgs-demo-items-v1'
export const MAX_UPLOAD_MB = 12

/* ------------------------------------------------------- 잠금(암호화) 자료 */

/** 잠긴 자료 본문 형식: 🔒LOCKED_V1:<base64(salt)>:<base64(iv)>:<base64(ciphertext)> */
export const LOCKED_PREFIX = '🔒LOCKED_V1:'
const LOCK_PBKDF2_ITERATIONS = 150000
export const LOCK_ERROR_MESSAGE = '비밀번호가 맞지 않아요.'

export function isLockedItem(item) {
  return typeof item?.body === 'string' && item.body.startsWith(LOCKED_PREFIX)
}

function bytesToBase64(bytes) {
  let binary = ''
  const chunk = 0x8000
  for (let index = 0; index < bytes.length; index += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(index, index + chunk))
  }
  return btoa(binary)
}

function base64ToBytes(text) {
  const binary = atob(text)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index)
  return bytes
}

function lockSubtle() {
  const subtle = globalThis.crypto?.subtle
  if (!subtle) throw new Error('이 브라우저에서는 잠금 기능을 사용할 수 없어요. HTTPS로 열어 주세요.')
  return subtle
}

/** PBKDF2(SHA-256)로 비밀번호에서 AES-GCM 256 키를 만듭니다. */
async function deriveLockKey(password, salt) {
  const subtle = lockSubtle()
  const material = await subtle.importKey(
    'raw',
    new TextEncoder().encode(String(password)),
    'PBKDF2',
    false,
    ['deriveKey']
  )
  return subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: LOCK_PBKDF2_ITERATIONS, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  )
}

/** { body, imageDataUrl } 를 비밀번호로 암호화해 body 컬럼에 넣을 문자열로 돌려줍니다. */
export async function encryptLockedPayload(payload, password) {
  const subtle = lockSubtle()
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16))
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12))
  const key = await deriveLockKey(password, salt)
  const plain = new TextEncoder().encode(JSON.stringify(payload))
  const cipher = await subtle.encrypt({ name: 'AES-GCM', iv }, key, plain)
  return `${LOCKED_PREFIX}${bytesToBase64(salt)}:${bytesToBase64(iv)}:${bytesToBase64(new Uint8Array(cipher))}`
}

/** 잠긴 body 문자열을 비밀번호로 풀어 { body, imageDataUrl } 를 돌려줍니다. */
export async function decryptLockedBody(body, password) {
  const parts = String(body || '').slice(LOCKED_PREFIX.length).split(':')
  if (parts.length !== 3 || parts.some((part) => !part)) {
    throw new Error('잠긴 자료 형식이 올바르지 않아요.')
  }
  const subtle = lockSubtle()
  const [saltB64, ivB64, cipherB64] = parts
  const key = await deriveLockKey(password, base64ToBytes(saltB64))
  let plain
  try {
    plain = await subtle.decrypt(
      { name: 'AES-GCM', iv: base64ToBytes(ivB64) },
      key,
      base64ToBytes(cipherB64)
    )
  } catch (error) {
    throw new Error(LOCK_ERROR_MESSAGE)
  }
  let parsed
  try {
    parsed = JSON.parse(new TextDecoder().decode(plain))
  } catch (error) {
    throw new Error('잠긴 자료를 읽지 못했어요.')
  }
  if (typeof parsed === 'string') return { body: parsed, imageDataUrl: null }
  return {
    body: typeof parsed?.body === 'string' ? parsed.body : '',
    imageDataUrl: typeof parsed?.imageDataUrl === 'string' ? parsed.imageDataUrl : null
  }
}

/* ---------------------------------------------------------------- 유틸 */

export function splitTags(value) {
  return String(value || '')
    .split(/[,\n#]/)
    .map((tag) => tag.trim())
    .filter(Boolean)
    .filter((tag, index, list) => list.indexOf(tag) === index)
    .slice(0, 20)
}

export function formatDate(iso) {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit' })
}

export function storagePathFromPublicUrl(url) {
  if (!url) return null
  const marker = `/object/public/${IMAGE_BUCKET}/`
  const index = url.indexOf(marker)
  if (index === -1) return null
  return decodeURIComponent(url.slice(index + marker.length).split('?')[0])
}

export function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('사진을 읽지 못했어요.'))
    reader.readAsDataURL(blob)
  })
}

/** 폰에서 찍은 큰 사진을 앱에 올리기 좋게 줄이고 압축합니다 */
export async function compressImage(file, maxSize = 1600, quality = 0.82) {
  const objectUrl = URL.createObjectURL(file)
  try {
    const image = await new Promise((resolve, reject) => {
      const element = new Image()
      element.onload = () => resolve(element)
      element.onerror = () => reject(new Error('이미지를 읽지 못했어요. 다른 사진으로 시도해 주세요.'))
      element.src = objectUrl
    })
    const width0 = image.naturalWidth || image.width
    const height0 = image.naturalHeight || image.height
    if (!width0 || !height0) throw new Error('이미지 크기를 확인하지 못했어요.')
    const scale = Math.min(1, maxSize / Math.max(width0, height0))
    const width = Math.max(1, Math.round(width0 * scale))
    const height = Math.max(1, Math.round(height0 * scale))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')
    if (!context) throw new Error('이미지를 처리하지 못했어요.')
    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, width, height)
    context.drawImage(image, 0, 0, width, height)
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
    if (!blob) throw new Error('이미지를 변환하지 못했어요.')
    return blob
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

export function readDemoItems() {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) return parsed
    }
  } catch {
    /* 저장된 값이 깨졌으면 기본 데모 자료를 씁니다 */
  }
  return DEMO_ITEMS
}

export function writeDemoItems(list) {
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(list))
  } catch {
    /* 저장 공간이 부족하면 화면에는 남지만 다음 실행 때 사라질 수 있습니다 */
  }
}

export function emptyForm() {
  return { id: null, title: '', tags: '', body: '', image_url: null, lockPassword: '', lockedOriginal: null }
}
