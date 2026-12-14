import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react'
import { ArrowLeft, Check, FileUp, RefreshCw, Trash2 } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { ResourceCard } from '../components/ResourceCard'
import { ResourceImage } from '../components/ResourceImage'
import { TagPicker } from '../components/TagPicker'
import { Button, ButtonLink, EmptyState, Icon, SelectInput, TextInput } from '../components/ui'
import { mockMetadata } from '../services/metadata/mockMetadata'
import { storageProvider } from '../services/storage/storageProvider'
import type { ResourceDraft } from '../types'

const isHttpUrl = (value: string) => { try { const url = new URL(value); return url.protocol === 'http:' || url.protocol === 'https:' } catch { return false } }

export function ResourceForm() {
  const { id } = useParams()
  const isEditing = Boolean(id)
  const navigate = useNavigate()
  const { state, createResource, updateResource, createTag } = useApp()
  const existing = id ? state.resources.find((resource) => resource.id === id) : undefined
  const defaultDraft = useMemo<ResourceDraft>(() => existing ? { title: existing.title, url: existing.url, typeId: existing.typeId, imagePath: existing.imagePath, tags: existing.tags, isPublic: existing.isPublic, deadline: existing.deadline ?? null } : { title: '', url: '', typeId: state.types[0]?.id ?? '', imagePath: null, tags: [], isPublic: true, deadline: null }, [existing, state.types])
  const [draft, setDraft] = useState<ResourceDraft>(defaultDraft)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [metadataLoading, setMetadataLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [imageError, setImageError] = useState('')
  const [error, setError] = useState('')
  useEffect(() => { setDraft(defaultDraft); setDirty(false) }, [id]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => { if (dirty) event.preventDefault() }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [dirty])
  const preview = { ...draft, id: 'preview', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
  const update = <K extends keyof ResourceDraft>(key: K, value: ResourceDraft[K]) => { setDraft((current) => ({ ...current, [key]: value })); setDirty(true); setErrors((current) => ({ ...current, [key]: '' })) }
  const detect = async () => {
    if (!isHttpUrl(draft.url)) { setErrors((current) => ({ ...current, url: 'Enter a valid HTTP or HTTPS URL first.' })); return }
    setMetadataLoading(true); setError('')
    try { const result = await mockMetadata.fetchMetadata(draft.url, state.types); setDraft((current) => ({ ...current, title: current.title || result.title, imagePath: current.imagePath || result.imagePath, typeId: result.typeId || current.typeId })); setDirty(true) } catch { setError('Metadata could not be detected. You can enter the fields manually.') } finally { setMetadataLoading(false) }
  }
  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) { setImageError('Choose a common image format.'); return }
    if (file.size > 5 * 1024 * 1024) { setImageError('Images must be smaller than 5MB.'); return }
    setImageError('')
    try { const path = await storageProvider.uploadImage(file); update('imagePath', path) } catch { setImageError('The image could not be stored.') }
  }
  const validate = () => {
    const next: Record<string, string> = {}
    if (!isHttpUrl(draft.url)) next.url = 'Use a valid HTTP or HTTPS URL.'
    if (!draft.title.trim()) next.title = 'A title is required.'
    if (!draft.typeId) next.typeId = 'Choose a resource type.'
    setErrors(next)
    return Object.keys(next).length === 0
  }
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    if (!validate()) return
    setSaving(true)
    try { if (isEditing && id) await updateResource(id, { ...draft, title: draft.title.trim() }); else await createResource({ ...draft, title: draft.title.trim() }); setDirty(false); navigate('/admin/resources') } catch { setError('The resource could not be saved. Try again.') } finally { setSaving(false) }
  }
  if (isEditing && !existing) return <div className="form-page"><EmptyState eyebrow="Resource" title="This resource does not exist" action={<ButtonLink to="/admin/resources">Back to resources</ButtonLink>} /></div>
  return <div className="form-page"><Link className="back-link" to="/admin/resources"><ArrowLeft size={14} />Back to resources</Link><header className="form-header"><span className="eyebrow">Admin / {isEditing ? 'Edit resource' : 'New resource'}</span><h1>{isEditing ? 'Edit Resource' : 'Add Resource'}</h1></header>
    <form onSubmit={submit}>
      {error && <div className="form-error" role="alert">{error}</div>}
      <section className="form-section"><div className="form-section-heading"><h2>Source</h2><span>01 / URL & metadata</span></div><TextInput label="Resource URL" value={draft.url} onChange={(event) => update('url', event.target.value)} placeholder="https://example.com/resource" type="url" hint="Use a canonical HTTP or HTTPS link." />{errors.url && <span className="field-error">{errors.url}</span>}<Button type="button" variant="secondary" size="sm" className="metadata-button" onClick={detect} disabled={metadataLoading}>{metadataLoading ? <><RefreshCw size={14} className="spin-icon" />Detecting metadata…</> : <><Check size={14} />Detect metadata</>}</Button></section>
      <section className="form-section"><div className="form-section-heading"><h2>Details</h2><span>02 / Editorial information</span></div><TextInput label="Title" value={draft.title} onChange={(event) => update('title', event.target.value)} placeholder="A useful title" />{errors.title && <span className="field-error">{errors.title}</span>}<SelectInput label="Resource type" value={draft.typeId} onChange={(event) => update('typeId', event.target.value)}>{state.types.map((type) => <option key={type.id} value={type.id}>{type.name}</option>)}</SelectInput>{errors.typeId && <span className="field-error">{errors.typeId}</span>}<label className="field deadline-field"><span className="field-label">Deadline (optional)</span><input className="input" type="date" value={draft.deadline ?? ''} onChange={(event) => update('deadline', event.target.value || null)} /><span className="field-hint">The resource is hidden from the public library after this date. It remains visible in admin.</span></label><label className="field"><span className="field-label">Tags</span><TagPicker tags={state.tags} selected={draft.tags} onChange={(next) => update('tags', next)} onCreate={async (name) => { const tagId = await createTag(name); update('tags', [...new Set([...draft.tags, tagId])]) }} /></label></section>
      <section className="form-section"><div className="form-section-heading"><h2>Image</h2><span>03 / Optional visual</span></div><div className="upload-zone"><div className="upload-preview"><ResourceImage path={draft.imagePath} alt="Selected resource preview" /></div><div className="upload-actions"><label className="button button-secondary button-sm"><FileUp size={14} />{draft.imagePath ? 'Replace image' : 'Upload image'}<input className="file-input" type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={upload} /></label>{draft.imagePath && <Button type="button" variant="quiet" size="sm" onClick={() => update('imagePath', null)}><Trash2 size={14} />Remove</Button>}<span className="field-hint">PNG, JPG, WEBP or GIF up to 5MB. Stored locally in IndexedDB.</span>{imageError && <span className="field-error">{imageError}</span>}</div></div></section>
      <section className="form-section"><div className="form-section-heading"><h2>Visibility</h2><span>04 / Public catalog</span></div><div className="visibility-options"><label className="visibility-option"><input type="radio" checked={draft.isPublic} onChange={() => update('isPublic', true)} /><span><strong>Public</strong><small>Show in the public resource library.</small></span></label><label className="visibility-option"><input type="radio" checked={!draft.isPublic} onChange={() => update('isPublic', false)} /><span><strong>Private</strong><small>Keep visible only inside admin.</small></span></label></div></section>
      <div className="form-actions"><ButtonLink to="/admin/resources" variant="quiet">Cancel</ButtonLink><Button type="submit" variant="primary" disabled={saving}>{saving ? 'Saving…' : 'Save Resource'}</Button></div>
    </form>
    <section className="preview-section"><div className="preview-heading"><h2>Live preview</h2><span>Public card presentation</span></div><div className="preview-card"><ResourceCard resource={preview} type={state.types.find((type) => type.id === draft.typeId)} tags={state.tags.filter((tag) => draft.tags.includes(tag.id))} /></div>{!draft.isPublic && <p className="private-note">This resource is private and will not appear in the public library.</p>}</section>
  </div>
}
