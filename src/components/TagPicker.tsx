import { useState } from 'react'
import { Check, ChevronDown, Plus, X } from 'lucide-react'
import type { Tag } from '../types'
import { Button, TagChip } from './ui'

export function TagPicker({ tags, selected, onChange, onCreate }: { tags: Tag[]; selected: string[]; onChange: (next: string[]) => void; onCreate?: (name: string) => void | Promise<void> }) {
  const [open, setOpen] = useState(false)
  const [newTag, setNewTag] = useState('')
  const selectedTags = tags.filter((tag) => selected.includes(tag.id))
  const toggle = (id: string) => onChange(selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id])
  const create = () => { const value = newTag.trim(); if (value && onCreate) { onCreate(value); setNewTag('') } }
  return <div className="tag-picker">
    <div className="selected-tags">{selectedTags.map((tag) => <TagChip key={tag.id} onRemove={() => toggle(tag.id)}>{tag.name}</TagChip>)}{selectedTags.length === 0 && <span className="field-placeholder">No tags selected</span>}</div>
    <div className="tag-picker-control"><button type="button" className="picker-trigger" onClick={() => setOpen(!open)} aria-expanded={open}><span>{selected.length ? `${selected.length} selected` : 'Select tags'}</span><ChevronDown size={15} /></button>{open && <div className="picker-menu">
      {tags.map((tag) => <button type="button" className="picker-option" key={tag.id} onClick={() => toggle(tag.id)}><span>{tag.name}</span>{selected.includes(tag.id) && <Check size={14} />}</button>)}
      {onCreate && <div className="picker-create"><input value={newTag} onChange={(event) => setNewTag(event.target.value)} placeholder="New tag name" onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); create() } }} /><Button type="button" size="sm" variant="quiet" onClick={create}><Plus size={14} />Add</Button></div>}
    </div>}</div>
    {open && <button className="picker-away" type="button" aria-label="Close tag picker" onClick={() => setOpen(false)} />}
  </div>
}

export function SelectedTagBar({ tags, selected, onRemove, onClear }: { tags: Tag[]; selected: string[]; onRemove: (id: string) => void; onClear: () => void }) {
  if (!selected.length) return null
  return <div className="selected-filter-row"><span className="filter-caption">Selected</span>{tags.filter((tag) => selected.includes(tag.id)).map((tag) => <TagChip key={tag.id} onRemove={() => onRemove(tag.id)}>{tag.name}</TagChip>)}<button type="button" className="clear-link" onClick={onClear}><X size={13} />Clear all</button></div>
}
