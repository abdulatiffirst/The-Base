import { useMemo, useState } from 'react'
import { Edit3, Plus, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { ResourceImage } from '../components/ResourceImage'
import { Button, ButtonLink, EmptyState, Modal, SmallIconButton, TagChip, TypeLabel } from '../components/ui'
import type { Visibility } from '../types'

export function AdminResources() {
  const { state, deleteResource } = useApp()
  const [filter, setFilter] = useState<'all' | Visibility>('all')
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null)
  const visible = useMemo(() => state.resources.filter((resource) => filter === 'all' || (filter === 'public' ? resource.isPublic : !resource.isPublic)), [filter, state.resources])
  const target = state.resources.find((resource) => resource.id === deleteTarget)
  return <div className="page-content">
    <header className="page-header"><div><span className="eyebrow">Admin / Library</span><h1>Resources</h1><p>Keep the public index useful and current.</p></div><ButtonLink to="/admin/resources/new" variant="primary"><Plus size={15} />Add Resource</ButtonLink></header>
    <div className="admin-filter-bar"><div className="segmented">{(['all', 'public', 'private'] as const).map((item) => <button key={item} className={filter === item ? 'active' : ''} onClick={() => setFilter(item)}>{item[0].toUpperCase() + item.slice(1)} {item === 'all' ? state.resources.length : item === 'public' ? state.resources.filter((r) => r.isPublic).length : state.resources.filter((r) => !r.isPublic).length}</button>)}</div><span className="count-label">{visible.length} shown</span></div>
    {visible.length === 0 ? <EmptyState eyebrow="Resources" title="No resources in this view" action={<ButtonLink to="/admin/resources/new" variant="secondary"><Plus size={14} />Add Resource</ButtonLink>} /> : <div className="admin-list">{visible.map((resource) => <article className="admin-resource-row" key={resource.id}><ResourceImage path={resource.imagePath} alt="" compact /><div className="admin-resource-copy"><Link to={`/admin/resources/${resource.id}/edit`} className="admin-resource-title">{resource.title}</Link><div className="admin-resource-meta"><TypeLabel name={state.types.find((type) => type.id === resource.typeId)?.name ?? 'Unassigned'} icon={state.types.find((type) => type.id === resource.typeId)?.icon ?? 'bookmark'} />{resource.tags.slice(0, 3).map((tagId) => { const tag = state.tags.find((item) => item.id === tagId); return tag ? <TagChip key={tag.id} muted>{tag.name}</TagChip> : null })}</div></div><div className="admin-resource-actions"><span className={`status-pill ${resource.isPublic ? '' : 'private'}`}>{resource.isPublic ? 'Public' : 'Private'}</span><Link className="icon-button" aria-label={`Edit ${resource.title}`} title={`Edit ${resource.title}`} to={`/admin/resources/${resource.id}/edit`}><Edit3 size={15} /></Link><SmallIconButton label={`Delete ${resource.title}`} onClick={() => setDeleteTarget(resource.id)}><Trash2 size={15} /></SmallIconButton></div></article>)}</div>}
    {target && <Modal title="Delete resource?" onClose={() => setDeleteTarget(null)} actions={<><Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button><Button variant="danger" onClick={async () => { await deleteResource(target.id); setDeleteTarget(null) }}>Delete resource</Button></>}><p>This will permanently remove <strong>{target.title}</strong> from local data. Associated tags and resource types will remain.</p></Modal>}
  </div>
}
