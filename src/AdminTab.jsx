import { useEffect, useRef, useState } from 'react'
import { supabase, isSupabaseConfigured, IMAGE_BUCKET, ITEMS_TABLE, MEMBER_PROFILES_TABLE } from './supabaseClient'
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
import {
  OCR_FAIL_MESSAGE,
  OCR_SKIP_MESSAGE,
  cancelOcr,
  mergeTags,
  recognizeImageKeywords
} from './ocrKeywords'
import SearchStats from './SearchStats'
import MemberAdmin from './MemberAdmin'
import ZoomableImageViewer from './ZoomableImageViewer'

export default function AdminTab({ items, session, loading, onSignIn, onSignOut, onRefresh, showToast }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authBusy, setAuthBusy] = useState(false)
  const [form, setForm] = useState(emptyForm())
  const [saving, setSaving] = useState(false)
  const [preview, setPreview] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [viewer, setViewer] = useState(null)
  // 관리자 화면 안 나누기: 자료 관리 | 회원 승인 | 검색어 통계
  const [adminView, setAdminView] = useState('items')
  // 회원 승인 메뉴의 대기 인원 배지
  const [pendingCount, setPendingCount] = useState(0)
  // 자동 OCR(사진 속 글자 추출) — 잠금 비밀번호가 비어 있을 때만 실행합니다.
  const [ocrKeywords, setOcrKeywords] = useState([])
  const [ocrPhase, setOcrPhase] = useState('idle') // idle | running | done | error | skipped
  const [ocrPercent, setOcrPercent] = useState(0)
  const ocrRunRef = useRef(0)
  const fileRef = useRef(null)
  const formRef = useRef(null)

  // 잠금 자료(열람 비밀번호 입력 또는 이미 잠긴 자료)는 보안을 위해 OCR을 건너뜁니다.
  const ocrBlocked = Boolean(form.lockPassword || form.lockedOriginal)

  // 뒤로가기: 사진 크게 보기가 열려 있으면 먼저 닫습니다.
  useBackLayer(Boolean(viewer), () => setViewer(null))
  // 뒤로가기: 검색어 통계·회원 관리 화면에서는 자료 관리 화면으로 돌아갑니다.
  useBackLayer(
    Boolean(session) && (adminView === 'stats' || adminView === 'members'),
    () => setAdminView('items')
  )

  // 로그아웃하면 다음 로그인 때는 자료 관리 화면부터 보여 줍니다.
  useEffect(() => {
    if (!session) setAdminView('items')
  }, [session])

  // 회원 승인 메뉴 배지 — 승인 대기 중인 회원 수를 불러옵니다. (표가 아직 없으면 조용히 0)
  useEffect(() => {
    if (!session || !isSupabaseConfigured || !supabase) return undefined
    let alive = true
    supabase
      .from(MEMBER_PROFILES_TABLE)
      .select('id', { count: 'exact', head: true })
      .eq('status', 'pending')
      .then(({ count, error }) => {
        if (alive && !error) setPendingCount(Number(count) || 0)
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [session])

  // 잠금 비밀번호를 입력하는 순간 진행 중인 OCR을 멈추고 추출된 임시 키워드를 지웁니다.
  // (저장 전 추출 키워드가 평문으로 남아 잠금 자료와 섞이지 않도록)
  useEffect(() => {
    if (ocrBlocked) {
      ocrRunRef.current += 1
      cancelOcr()
      setOcrKeywords((previous) => (previous.length ? [] : previous))
      setOcrPercent(0)
      setOcrPhase('skipped')
    } else {
      setOcrPhase((previous) => (previous === 'skipped' ? 'idle' : previous))
    }
  }, [ocrBlocked])

  // 화면을 떠날 때 진행 중인 OCR 작업을 정리합니다.
  useEffect(() => () => {
    ocrRunRef.current += 1
    cancelOcr()
  }, [])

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

  function resetOcr() {
    ocrRunRef.current += 1
    cancelOcr()
    setOcrKeywords([])
    setOcrPercent(0)
    setOcrPhase('idle')
  }

  /** 사진에서 글자를 읽어 자동 키워드로 채웁니다. 실패해도 저장은 막지 않습니다. */
  async function runOcr(source) {
    if (!source || ocrBlocked) return
    ocrRunRef.current += 1
    const runId = ocrRunRef.current
    cancelOcr()
    setOcrPhase('running')
    setOcrPercent(0)
    try {
      const result = await recognizeImageKeywords(source, {
        onProgress: ({ progress }) => {
          if (runId !== ocrRunRef.current) return
          if (typeof progress === 'number') setOcrPercent(progress)
        }
      })
      if (runId !== ocrRunRef.current || !result) return
      setOcrKeywords(result.keywords || [])
      setOcrPercent(100)
      setOcrPhase('done')
    } catch (error) {
      if (runId !== ocrRunRef.current) return
      console.warn('[OCR] 글자 자동 추출 실패', error)
      setOcrKeywords([])
      setOcrPercent(0)
      setOcrPhase('error')
    }
  }

  function resetForm() {
    setForm(emptyForm())
    setPreview('')
    resetOcr()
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
    setOcrKeywords([])
    setOcrPercent(0)
    if (ocrBlocked) {
      setOcrPhase('skipped')
    } else {
      setOcrPhase('idle')
      runOcr(file)
    }
  }

  /** 수정 모드의 기존 사진이나 새로 고른 사진으로 OCR을 다시 실행합니다. */
  function handleRereadOcr() {
    if (ocrBlocked) return
    const file = fileRef.current?.files?.[0]
    const source = file || preview
    if (!source) {
      showToast('먼저 사진을 선택해 주세요.', 'error')
      return
    }
    setOcrKeywords([])
    setOcrPercent(0)
    runOcr(source)
  }

  function startEdit(item) {
    setOcrKeywords([])
    setOcrPercent(0)
    ocrRunRef.current += 1
    cancelOcr()
    setOcrPhase(isLockedItem(item) ? 'skipped' : 'idle')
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
      // 직접 입력한 태그 + 자동 추출 키워드(잠금 자료에는 절대 합치지 않음)
      const finalTags = mergeTags(splitTags(form.tags), lockPassword ? [] : ocrKeywords)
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
          tags: mergeTags(splitTags(form.tags), []),
          body: lockedBody,
          image_url: null
        }
      } else if (wasLocked) {
        // 잠긴 자료를 비밀번호 없이 수정하면 제목·키워드만 바꾸고 기존 암호문은 그대로 둡니다.
        payload = {
          title,
          tags: finalTags,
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
          tags: finalTags,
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

  const adminTop = (
    <>
      <div className="admin-head">
        <div>
          <p className="admin-who">{session.user?.email || '관리자'} 님</p>
          <p className="small">등록된 자료 {items.length}건</p>
        </div>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            setAdminView('items')
            onSignOut()
          }}
        >
          로그아웃
        </button>
      </div>

      <div className="admin-switch" role="tablist" aria-label="관리자 화면">
        <button
          type="button"
          role="tab"
          aria-selected={adminView === 'items'}
          className={adminView === 'items' ? 'admin-switch-btn active' : 'admin-switch-btn'}
          onClick={() => setAdminView('items')}
        >
          자료 관리
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={adminView === 'members'}
          className={adminView === 'members' ? 'admin-switch-btn active' : 'admin-switch-btn'}
          onClick={() => setAdminView('members')}
        >
          회원 승인
          {pendingCount > 0 ? (
            <span className="admin-switch-badge" aria-label={`승인 대기 ${pendingCount}명`}>
              {pendingCount}
            </span>
          ) : null}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={adminView === 'stats'}
          className={adminView === 'stats' ? 'admin-switch-btn active' : 'admin-switch-btn'}
          onClick={() => setAdminView('stats')}
        >
          검색어 통계
        </button>
      </div>
    </>
  )

  if (adminView === 'stats') {
    return (
      <section className="pane">
        {adminTop}
        <SearchStats showToast={showToast} />
      </section>
    )
  }

  if (adminView === 'members') {
    return (
      <section className="pane">
        {adminTop}
        <MemberAdmin
          session={session}
          showToast={showToast}
          onPendingCountChange={setPendingCount}
        />
      </section>
    )
  }

  return (
    <section className="pane">
      {adminTop}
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
              {preview && !ocrBlocked ? (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={handleRereadOcr}
                  disabled={ocrPhase === 'running'}
                >
                  사진 글자 다시 읽기
                </button>
              ) : null}
              {preview ? (
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => {
                    if (preview.startsWith('blob:')) URL.revokeObjectURL(preview)
                    setPreview('')
                    setForm({ ...form, image_url: null })
                    resetOcr()
                    if (fileRef.current) fileRef.current.value = ''
                  }}
                >
                  사진 빼기
                </button>
              ) : null}
              <p className="small">큰 사진은 자동으로 줄여서 올려요 (최대 {MAX_UPLOAD_MB}MB)</p>
            </div>
          </div>

          <div className="ocr-panel">
            {ocrBlocked ? (
              <p className="ocr-note ocr-note-muted" role="status">
                {OCR_SKIP_MESSAGE}
              </p>
            ) : null}

            {!ocrBlocked && ocrPhase === 'running' ? (
              <p className="ocr-note ocr-note-running" role="status">
                <span className="ocr-spinner" aria-hidden="true" />
                사진 속 글자 읽는 중... {ocrPercent}%
              </p>
            ) : null}

            {!ocrBlocked && ocrPhase === 'done' && ocrKeywords.length > 0 ? (
              <p className="ocr-note ocr-note-done" role="status">
                자동 추출 키워드 {ocrKeywords.length}개 추가됨
              </p>
            ) : null}

            {!ocrBlocked && ocrPhase === 'done' && ocrKeywords.length === 0 ? (
              <p className="ocr-note ocr-note-muted" role="status">
                사진에서 찾을 만한 글자가 없었어요. 직접 키워드를 입력해 주세요.
              </p>
            ) : null}

            {!ocrBlocked && ocrPhase === 'error' ? (
              <p className="ocr-note ocr-note-error" role="status">
                {OCR_FAIL_MESSAGE}
              </p>
            ) : null}

            {!ocrBlocked && ocrKeywords.length > 0 ? (
              <div className="ocr-keywords">
                <div className="ocr-keywords-head">
                  <span className="small">자동 추출 키워드 — 눌러서 빼기 (저장할 때 키워드에 함께 들어가요)</span>
                  <button type="button" className="link-btn" onClick={() => setOcrKeywords([])}>
                    모두 지우기
                  </button>
                </div>
                <div className="tag-preview ocr-tag-list">
                  {ocrKeywords.map((keyword) => (
                    <button
                      type="button"
                      key={keyword}
                      className="tag ocr-tag"
                      onClick={() => setOcrKeywords((previous) => previous.filter((entry) => entry !== keyword))}
                      aria-label={`${keyword} 키워드 빼기`}
                      title="눌러서 이 키워드 빼기"
                    >
                      #{keyword}
                      <span className="ocr-tag-x" aria-hidden="true">
                        ×
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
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
                {item.image_url ? <img src={item.image_url} alt="" loading="lazy" decoding="async" /> : <ImageIcon />}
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
        <ZoomableImageViewer src={viewer} alt="자료 사진 크게 보기" onClose={() => setViewer(null)} />
      ) : null}
    </section>
  )
}
