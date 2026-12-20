import { useEffect, useRef, useState } from 'react'
import { supabase, isSupabaseConfigured, IMAGE_BUCKET, ITEMS_TABLE } from './supabaseClient'
import {
  emptyForm,
  isLockedItem,
  splitTags,
  formatDate,
  encryptLockedPayload,
  compressImage,
  blobToDataUrl,
  storagePathFromPublicUrl,
  readDemoItems,
  writeDemoItems,
  MAX_UPLOAD_MB
} from './itemUtils'
import { AdminIcon, CloseIcon, ImageIcon } from './icons'
import { useBackLayer } from './backNav'

export default function AdminTab({ items, session, loading, onSignIn, onSignOut, onRefresh, showToast }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authBusy, setAuthBusy] = useState(false)
  const [form, setForm] = useState(emptyForm())
  const [saving, setSaving] = useState(false)
  const [preview, setPreview] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [viewer, setViewer] = useState(null)
  const fileRef = useRef(null)
  const formRef = useRef(null)

  // 뒤로가기: 사진 크게 보기가 열려 있으면 먼저 닫습니다.
  useBackLayer(Boolean(viewer), () => setViewer(null))

  useEffect(() => {
    if (!viewer) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') setViewer(null)
    }
    window.addEventListener('keydown', onKey)
    document.body.classList.add('no-scroll')
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.classList.remove('no-scroll')
    }
  }, [viewer])

  useEffect(() => () => {
    if (preview && preview.startsWith('blob:')) URL.revokeObjectURL(preview)
  }, [preview])

  async function handleLogin(event) {
    event.preventDefault()
    setAuthBusy(true)
    try {
      await onSignIn(email, password)
      setPassword('')
      showToast('로그인했어요.')
    } catch (error) {
      showToast(error?.message || '로그인하지 못했어요.', 'error')
    } finally {
      setAuthBusy(false)
    }
  }

  function resetForm() {
    setForm(emptyForm())
    setPreview('')
    if (fileRef.current) fileRef.current.value = ''
  }

  function handlePickFile(event) {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      showToast('이미지 파일만 올릴 수 있어요.', 'error')
      event.target.value = ''
      return
    }
    if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
      showToast(`사진은 ${MAX_UPLOAD_MB}MB 이하만 올릴 수 있어요.`, 'error')
      event.target.value = ''
      return
    }
    if (preview && preview.startsWith('blob:')) URL.revokeObjectURL(preview)
    setPreview(URL.createObjectURL(file))
  }

  function startEdit(item) {
    if (isLockedItem(item)) {
      setForm({
        id: item.id,
        title: item.title || '',
        tags: (item.tags || []).join(', '),
        body: '',
        image_url: null,
        lockPassword: '',
        lockedOriginal: item.body
      })
      setPreview('')
    } else {
      setForm({
        id: item.id,
        title: item.title || '',
        tags: (item.tags || []).join(', '),
        body: item.body || '',
        image_url: item.image_url || null,
        lockPassword: '',
        lockedOriginal: null
      })
      setPreview(item.image_url || '')
    }
    if (fileRef.current) fileRef.current.value = ''
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const title = form.title.trim()
    if (!title) {
      showToast('제목을 입력해 주세요.', 'error')
      return
    }
    const lockPassword = form.lockPassword
    const wasLocked = Boolean(form.lockedOriginal)
    setSaving(true)
    try {
      const file = fileRef.current?.files?.[0]
      let payload

      if (lockPassword) {
        // 잠금 자료: 본문과 사진을 비밀번호로 암호화해 body 컬럼에만 넣습니다 (공개 저장소·image_url 에는 남기지 않음)
        let imageDataUrl = null
        if (file) {
          const blob = await compressImage(file, 1600, 0.82)
          imageDataUrl = await blobToDataUrl(blob)
        } else if (preview && preview.startsWith('data:')) {
          imageDataUrl = preview
        } else if (preview && preview.startsWith('blob:')) {
          const blob = await (await fetch(preview)).blob()
          imageDataUrl = await blobToDataUrl(blob)
        } else if (form.image_url) {
          try {
            const response = await fetch(form.image_url)
            if (response.ok) imageDataUrl = await blobToDataUrl(await response.blob())
          } catch (fetchError) {
            /* 기존 사진을 읽지 못하면 사진 없이 잠급니다 */
          }
        }
        const lockedBody = await encryptLockedPayload(
          { body: form.body.trim(), imageDataUrl },
          lockPassword
        )
        payload = {
          title,
          tags: splitTags(form.tags),
          body: lockedBody,
          image_url: null
        }
      } else if (wasLocked) {
        // 잠긴 자료를 비밀번호 없이 수정하면 제목·키워드만 바꾸고 기존 암호문은 그대로 둡니다.
        payload = {
          title,
          tags: splitTags(form.tags),
          body: form.lockedOriginal,
          image_url: null
        }
      } else {
        let imageUrl = form.image_url
        if (file) {
          const blob = await compressImage(file, isSupabaseConfigured ? 1600 : 1000, 0.82)
          if (isSupabaseConfigured) {
            const path = `items/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`
            const { error: uploadError } = await supabase.storage
              .from(IMAGE_BUCKET)
              .upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false })
            if (uploadError) throw new Error(`사진 업로드에 실패했어요: ${uploadError.message}`)
            const { data: publicUrl } = supabase.storage.from(IMAGE_BUCKET).getPublicUrl(path)
            imageUrl = publicUrl?.publicUrl || null
          } else {
            imageUrl = await blobToDataUrl(blob)
          }
        }
        payload = {
          title,
          tags: splitTags(form.tags),
          body: form.body.trim(),
          image_url: imageUrl || null
        }
      }

      if (form.id) {
        if (isSupabaseConfigured) {
          const { error } = await supabase.from(ITEMS_TABLE).update(payload).eq('id', form.id)
          if (error) throw error
          const oldPath = storagePathFromPublicUrl(form.image_url)
          const newPath = storagePathFromPublicUrl(payload.image_url)
          if (oldPath && oldPath !== newPath) {
            await supabase.storage.from(IMAGE_BUCKET).remove([oldPath])
          }
        } else {
          const list = readDemoItems().map((item) =>
            item.id === form.id ? { ...item, ...payload } : item
          )
          writeDemoItems(list)
        }
        showToast('자료를 수정했어요.')
      } else {
        if (isSupabaseConfigured) {
          const { error } = await supabase.from(ITEMS_TABLE).insert(payload)
          if (error) throw error
        } else {
          const list = [
            { id: `demo-${Date.now()}`, created_at: new Date().toISOString(), ...payload },
            ...readDemoItems()
          ]
          writeDemoItems(list)
        }
        showToast(lockPassword ? '자료를 잠금 등록했어요.' : '자료를 등록했어요.')
      }

      resetForm()
      await onRefresh()
    } catch (error) {
      showToast(error?.message || '저장하는 중에 문제가 생겼어요.', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(item) {
    if (!window.confirm(`“${item.title}” 자료를 삭제할까요?\n삭제하면 되돌릴 수 없어요.`)) return
    setBusyId(item.id)
    try {
      if (isSupabaseConfigured) {
        const { error } = await supabase.from(ITEMS_TABLE).delete().eq('id', item.id)
        if (error) throw error
        const path = storagePathFromPublicUrl(item.image_url)
        if (path) await supabase.storage.from(IMAGE_BUCKET).remove([path])
      } else {
        writeDemoItems(readDemoItems().filter((entry) => entry.id !== item.id))
      }
      if (form.id === item.id) resetForm()
      showToast('삭제했어요.')
      await onRefresh()
    } catch (error) {
      showToast(error?.message || '삭제하지 못했어요.', 'error')
    } finally {
      setBusyId(null)
    }
  }

  if (!session) {
    return (
      <section className="pane">
        <div className="login-card">
          <div className="login-head">
            <div className="login-badge">
              <AdminIcon />
            </div>
            <h2>관리자 로그인</h2>
            <p className="small">자료를 등록·수정·삭제할 수 있는 관리자 전용 화면이에요.</p>
          </div>

          <form onSubmit={handleLogin} className="stack">
            <label className="field">
              <span>이메일</span>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="admin@example.com"
                autoComplete="username"
                inputMode="email"
                required
              />
            </label>
            <label className="field">
              <span>비밀번호</span>
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={isSupabaseConfigured ? '비밀번호' : '데모 모드에서는 아무 값이나 괜찮아요'}
                autoComplete="current-password"
                required
              />
            </label>
            <button type="submit" className="btn btn-primary" disabled={authBusy}>
              {authBusy ? '로그인 중…' : '로그인'}
            </button>
          </form>

          <p className="hint">
            {isSupabaseConfigured
              ? '관리자 계정은 Supabase > Authentication > Users 에서 직접 만들어 주세요. (README 3-5단계)'
              : '지금은 데모 모드예요. 아무 이메일/비밀번호로 로그인해 등록 화면을 미리 써 볼 수 있고, 등록한 자료는 이 브라우저에만 저장돼요.'}
          </p>
        </div>
      </section>
    )
  }

  return (
    <section className="pane">
      <div className="admin-head">
        <div>
          <p className="admin-who">{session.user?.email || '관리자'} 님</p>
          <p className="small">등록된 자료 {items.length}건</p>
        </div>
        <button type="button" className="btn btn-ghost" onClick={onSignOut}>
          로그아웃
        </button>
      </div>

      <form ref={formRef} className="editor" onSubmit={handleSubmit}>
        <div className="editor-head">
          <h2>{form.id ? '자료 수정' : '새 자료 등록'}</h2>
          {form.id ? (
            <button type="button" className="link-btn" onClick={resetForm}>
              새 자료로 바꾸기
            </button>
          ) : null}
        </div>

        <label className="field">
          <span>제목 *</span>
          <input
            type="text"
            value={form.title}
            onChange={(event) => setForm({ ...form, title: event.target.value })}
            placeholder="예: WiFi 7 공유기 설치 정리"
            maxLength={120}
            required
          />
        </label>

        <label className="field">
          <span>키워드 (쉼표로 구분)</span>
          <input
            type="text"
            value={form.tags}
            onChange={(event) => setForm({ ...form, tags: event.target.value })}
            placeholder="예: WiFi7, 공유기, 설치"
          />
          {form.tags.trim() ? (
            <span className="tag-preview">
              {splitTags(form.tags).map((tag) => (
                <span key={tag} className="tag tag-static">
                  #{tag}
                </span>
              ))}
            </span>
          ) : null}
        </label>

        <label className="field">
          <span>본문</span>
          <textarea
            value={form.body}
            onChange={(event) => setForm({ ...form, body: event.target.value })}
            placeholder={
              form.lockedOriginal
                ? '잠긴 자료예요. 잠금을 새로 걸려면 본문을 다시 입력하고 새 열람 비밀번호를 넣어 주세요.'
                : '자료 내용을 붙여넣거나 입력하세요. 검색은 제목·키워드·본문 전체에서 찾아요.'
            }
            rows={7}
          />
        </label>

        <label className="field">
          <span>열람 비밀번호 (선택)</span>
          <input
            type="text"
            value={form.lockPassword}
            onChange={(event) => setForm({ ...form, lockPassword: event.target.value })}
            placeholder="비워 두면 누구나 볼 수 있어요"
            autoComplete="off"
            spellCheck="false"
          />
          <span className="field-help">
            비밀번호를 넣으면 본문과 사진을 암호화해 잠가요. 검색은 제목·키워드로만 되고, 비밀번호를 아는 사람만 열람할 수 있어요.
            {form.lockedOriginal ? ' (지금 잠긴 자료 — 비워 두면 기존 내용 그대로 유지)' : ''}
          </span>
        </label>

        <div className="field">
          <span>사진 (선택)</span>
          <div className="upload-row">
            <div className="upload-preview">
              {preview ? <img src={preview} alt="올릴 사진 미리보기" /> : <ImageIcon />}
            </div>
            <div className="upload-actions">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handlePickFile}
                id="photo-input"
                className="file-input"
              />
              <label htmlFor="photo-input" className="btn btn-ghost">
                사진 선택
              </label>
              {preview ? (
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => {
                    if (preview.startsWith('blob:')) URL.revokeObjectURL(preview)
                    setPreview('')
                    setForm({ ...form, image_url: null })
                    if (fileRef.current) fileRef.current.value = ''
                  }}
                >
                  사진 빼기
                </button>
              ) : null}
              <p className="small">큰 사진은 자동으로 줄여서 올려요 (최대 {MAX_UPLOAD_MB}MB)</p>
            </div>
          </div>
        </div>

        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? '저장 중…' : form.id ? '수정 저장' : '등록하기'}
        </button>
      </form>

      <div className="admin-list-head">
        <h2>등록된 자료</h2>
        <button type="button" className="link-btn" onClick={onRefresh} disabled={loading}>
          새로고침
        </button>
      </div>

      {loading ? (
        <div className="skeleton-list">
          <div className="skeleton" />
        </div>
      ) : items.length ? (
        <ul className="admin-list">
          {items.map((item) => (
            <li key={item.id} className="admin-item">
              <button
                type="button"
                className="admin-thumb"
                onClick={() => (item.image_url ? setViewer(item.image_url) : null)}
                aria-label={item.image_url ? '사진 크게 보기' : '사진 없음'}
              >
                {item.image_url ? <img src={item.image_url} alt="" loading="lazy" /> : <ImageIcon />}
              </button>
              <div className="admin-item-main">
                <p className="admin-item-title">
                  {isLockedItem(item) ? '🔒 ' : ''}
                  {item.title}
                </p>
                <p className="small">
                  {(item.tags || []).map((tag) => `#${tag}`).join(' ')} {formatDate(item.created_at)}
                </p>
              </div>
              <div className="admin-item-actions">
                <button type="button" className="link-btn" onClick={() => startEdit(item)}>
                  수정
                </button>
                <button
                  type="button"
                  className="link-btn danger"
                  onClick={() => handleDelete(item)}
                  disabled={busyId === item.id}
                >
                  {busyId === item.id ? '삭제 중…' : '삭제'}
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty small">아직 등록된 자료가 없어요. 위에서 첫 자료를 등록해 보세요.</p>
      )}

      {viewer ? (
        <div className="viewer" onClick={() => setViewer(null)} role="dialog" aria-modal="true">
          <button type="button" className="viewer-close" onClick={() => setViewer(null)} aria-label="닫기">
            <CloseIcon />
          </button>
          <img src={viewer} alt="자료 사진 크게 보기" onClick={(event) => event.stopPropagation()} />
        </div>
      ) : null}
    </section>
  )
}
