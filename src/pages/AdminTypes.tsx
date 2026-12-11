import { useMemo, useState } from 'react'
import { Check, Edit3, Plus, Trash2, X } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { Button, EmptyState, Icon, Modal, SelectInput, SmallIconButton, TextInput } from '../components/ui'
import { ICON_OPTIONS, type IconName } from '../types'

export function AdminTypes() {
  const { state, createType, updateType, deleteType } = useApp()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [icon, setIcon] = useState<IconName>('globe')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const types = useMemo(() => state.types, [state.types])
  const openCreate = () => { setEditingId(null); setName(''); setIcon('globe'); setDialogOpen(true) }
  const openEdit = (type: typeof types[number]) => { setEditingId(type.id); setName(type.name); setIcon(type.icon); setDialogOpen(true) }
  const save = async () => { if (!name.trim()) return; try { if (editingId) await updateType(editingId, name, icon); else await createType(name, icon); setDialogOpen(false); setMessage(editingId ? 'Resource type updated.' : 'Resource type created.') } catch (caught) { setMessage(caught instanceof Error ? caught.message : 'Unable to save type.') } }
  const target = types.find((type) => type.id === deleteId)
  const usage = target ? state.resources.filter((resource) => resource.typeId === target.id).length : 0
  return <div className="page-content"><header className="page-header"><div><span className="eyebrow">Admin / Taxonomy</span><h1>Resource Types</h1><p>Types shape the public filter shelf and editor forms.</p></div><Button variant="primary" onClick={openCreate}><Plus size={15} />Add type</Button></header>
    {message && <div className="form-error" role="status">{message}<button className="icon-button" onClick={() => setMessage('')} aria-label="Dismiss message"><X size={14} /></button></div>}
    <section className="management-card">{types.length === 0 ? <EmptyState eyebrow="Resource types" title="No types yet" action={<Button onClick={openCreate}><Plus size={14} />Create type</Button>} /> : types.map((type) => { const count = state.resources.filter((resource) => resource.typeId === type.id).length; return <div className="management-row" key={type.id}><div className="inline-type"><span className="type-icon-box"><Icon name={type.icon} size={16} /></span><div><h3>{type.name}</h3><p>{type.slug}</p></div></div><span className="management-stat">{count} {count === 1 ? 'resource' : 'resources'}</span><div className="management-actions"><SmallIconButton label={`Edit ${type.name}`} onClick={() => openEdit(type)}><Edit3 size={15} /></SmallIconButton><SmallIconButton label={`Delete ${type.name}`} onClick={() => setDeleteId(type.id)}><Trash2 size={15} /></SmallIconButton></div></div> })}</section>
    {dialogOpen && <Modal title={editingId ? 'Edit resource type' : 'Add resource type'} onClose={() => setDialogOpen(false)} actions={<><Button variant="secondary" onClick={() => setDialogOpen(false)}>Cancel</Button><Button variant="primary" onClick={save}><Check size={14} />Save type</Button></>}><TextInput label="Name" value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Podcast" autoFocus /><div className="field"><span className="field-label">Icon</span><div className="icon-choice-grid">{ICON_OPTIONS.map((option) => <button type="button" className={`icon-choice ${icon === option.value ? 'selected' : ''}`} key={option.value} onClick={() => setIcon(option.value)} title={option.label} aria-label={option.label}><Icon name={option.value} size={16} /></button>)}</div></div></Modal>}
    {target && <Modal title="Delete resource type?" onClose={() => setDeleteId(null)} actions={<><Button variant="secondary" onClick={() => setDeleteId(null)}>Cancel</Button>{usage === 0 && <Button variant="danger" onClick={async () => { await deleteType(target.id); setDeleteId(null); setMessage('Resource type deleted.') }}>Delete type</Button>}</>}><p>{usage > 0 ? <><strong>{target.name}</strong> is used by {usage} resource{usage === 1 ? '' : 's'}. Reassign or remove those resources before deleting this type.</> : <>Delete <strong>{target.name}</strong>? This cannot be undone.</>}</p></Modal>}
  </div>
}
