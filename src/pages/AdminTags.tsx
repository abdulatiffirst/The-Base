import { useMemo, useState } from 'react'
import { Check, Edit3, Plus, Search, Trash2, X } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { Button, EmptyState, Modal, SmallIconButton, TextInput } from '../components/ui'

export function AdminTags() {
  const { state, createTag, updateTag, deleteTag } = useApp()
  const [query, setQuery] = useState('')
  const [newTag, setNewTag] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [editingName, setEditingName] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const tags = useMemo(() => state.tags.filter((tag) => tag.name.toLowerCase().includes(query.toLowerCase().trim())), [query, state.tags])
  const add = async () => { if (!newTag.trim()) return; try { await createTag(newTag); setNewTag(''); setMessage('Tag saved to the local library.') } catch (caught) { setMessage(caught instanceof Error ? caught.message : 'Unable to create tag.') } }
  const rename = async (id: string) => { if (!editingName.trim()) return; try { await updateTag(id, editingName); setEditing(null); setMessage('Tag renamed.') } catch (caught) { setMessage(caught instanceof Error ? caught.message : 'Unable to rename tag.') } }
  const target = state.tags.find((tag) => tag.id === deleteTarget)
  return <div className="page-content"><header className="page-header"><div><span className="eyebrow">Admin / Taxonomy</span><h1>Tags</h1><p>Keep the vocabulary of the archive consistent.</p></div></header>
    {message && <div className="form-error" role="status">{message}<button className="icon-button" onClick={() => setMessage('')} aria-label="Dismiss message"><X size={14} /></button></div>}
    <section className="management-card"><div className="management-toolbar"><div className="inline-edit"><input className="input" value={newTag} onChange={(event) => setNewTag(event.target.value)} placeholder="Create a new tag" onKeyDown={(event) => { if (event.key === 'Enter') add() }} /><Button size="sm" variant="primary" onClick={add}><Plus size={14} />Create</Button></div><label className="search-box management-search"><Search size={15} /><span className="sr-only">Search tags</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search tags" /></label></div>
      {tags.length === 0 ? <EmptyState eyebrow="Tags" title="No tags found">Create a tag or try a different search.</EmptyState> : tags.map((tag) => { const count = state.resources.filter((resource) => resource.tags.includes(tag.id)).length; return <div className="management-row" key={tag.id}>{editing === tag.id ? <div className="inline-edit"><input className="input" value={editingName} onChange={(event) => setEditingName(event.target.value)} autoFocus /><SmallIconButton label="Save tag name" onClick={() => rename(tag.id)}><Check size={15} /></SmallIconButton><SmallIconButton label="Cancel rename" onClick={() => setEditing(null)}><X size={15} /></SmallIconButton></div> : <div><h3>{tag.name}</h3><p>{tag.slug}</p></div>}<span className="management-stat">{count} {count === 1 ? 'resource' : 'resources'}</span><div className="management-actions">{editing !== tag.id && <><SmallIconButton label={`Rename ${tag.name}`} onClick={() => { setEditing(tag.id); setEditingName(tag.name) }}><Edit3 size={15} /></SmallIconButton><SmallIconButton label={`Delete ${tag.name}`} onClick={() => setDeleteTarget(tag.id)}><Trash2 size={15} /></SmallIconButton></>}</div></div> })}
    </section>
    {target && <Modal title="Delete tag?" onClose={() => setDeleteTarget(null)} actions={<><Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button><Button variant="danger" onClick={async () => { await deleteTag(target.id); setDeleteTarget(null); setMessage('Tag removed from associated resources.') }}>Delete tag</Button></>}><p><strong>{target.name}</strong> will be removed from associated resources. The resources themselves will not be deleted.</p></Modal>}
  </div>
}
