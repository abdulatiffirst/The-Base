import type { Filters, LocalState, Resource, ResourceDraft, ResourceType, Tag } from '../../types'
import { seedState } from './seed'

const STORAGE_KEY = 'the-base-local-state-v1'
const normalize = (value: string) => value.trim().toLocaleLowerCase()
const slugify = (value: string) => normalize(value).replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T

const readState = (): LocalState | null => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) as LocalState : null
  } catch {
    return null
  }
}

const writeState = (state: LocalState) => localStorage.setItem(STORAGE_KEY, JSON.stringify(state))

export const localRepository = {
  ensureSeeded(): LocalState {
    const existing = readState()
    if (existing && existing.types?.length && existing.tags && existing.resources) return existing
    const seeded = clone(seedState)
    writeState(seeded)
    return seeded
  },
  resetDemoData(): LocalState {
    const seeded = clone(seedState)
    writeState(seeded)
    return seeded
  },
  getState(): LocalState { return clone(this.ensureSeeded()) },
  saveState(state: LocalState) { writeState(clone(state)) },
  getPublicResources(): Resource[] { const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10); return this.getState().resources.filter((resource) => resource.isPublic && (!resource.deadline || resource.deadline >= today)) },
  getAllResources(): Resource[] { return this.getState().resources },
  getResourceById(id: string): Resource | undefined { return this.getState().resources.find((resource) => resource.id === id) },
  createResource(draft: ResourceDraft): Resource {
    const state = this.getState()
    const now = new Date().toISOString()
    const resource: Resource = { ...draft, id: `resource-${crypto.randomUUID()}`, createdAt: now, updatedAt: now }
    state.resources.unshift(resource)
    this.saveState(state)
    return resource
  },
  updateResource(id: string, draft: ResourceDraft): Resource | undefined {
    const state = this.getState()
    const index = state.resources.findIndex((resource) => resource.id === id)
    if (index < 0) return undefined
    const updated = { ...state.resources[index], ...draft, updatedAt: new Date().toISOString() }
    state.resources[index] = updated
    this.saveState(state)
    return updated
  },
  deleteResource(id: string): boolean {
    const state = this.getState()
    const before = state.resources.length
    state.resources = state.resources.filter((resource) => resource.id !== id)
    this.saveState(state)
    return state.resources.length < before
  },
  filterResources(resources: Resource[], filters: Filters): Resource[] {
    const query = normalize(filters.query)
    const filtered = resources.filter((resource) => {
      const matchesQuery = !query || normalize(resource.title).includes(query)
      const matchesType = !filters.typeId || resource.typeId === filters.typeId
      const matchesTags = !filters.tagIds.length || filters.tagIds.some((tagId) => resource.tags.includes(tagId))
      return matchesQuery && matchesType && matchesTags
    })
    return [...filtered].sort((a, b) => {
      if (filters.sort === 'oldest') return a.createdAt.localeCompare(b.createdAt)
      if (filters.sort === 'updated') return b.updatedAt.localeCompare(a.updatedAt)
      return b.createdAt.localeCompare(a.createdAt)
    })
  },
  searchResources(query: string) { return this.filterResources(this.getPublicResources(), { query, typeId: '', tagIds: [], sort: 'newest' }) },
  paginateResources(resources: Resource[], page: number, pageSize = 20) { return resources.slice(0, page * pageSize) },
  getTags(): Tag[] { return this.getState().tags.sort((a, b) => a.name.localeCompare(b.name)) },
  createTag(name: string): Tag {
    const state = this.getState()
    const normalized = name.trim().replace(/\s+/g, ' ')
    const slug = slugify(normalized)
    const duplicate = state.tags.find((tag) => tag.slug === slug)
    if (duplicate) return duplicate
    const tag: Tag = { id: `tag-${crypto.randomUUID()}`, name: normalized, slug, createdAt: new Date().toISOString() }
    state.tags.push(tag)
    this.saveState(state)
    return tag
  },
  updateTag(id: string, name: string): Tag | undefined {
    const state = this.getState()
    const tag = state.tags.find((item) => item.id === id)
    if (!tag) return undefined
    const normalized = name.trim().replace(/\s+/g, ' ')
    const duplicate = state.tags.find((item) => item.id !== id && item.slug === slugify(normalized))
    if (duplicate) throw new Error('A tag with that name already exists.')
    tag.name = normalized
    tag.slug = slugify(normalized)
    this.saveState(state)
    return tag
  },
  deleteTag(id: string): boolean {
    const state = this.getState()
    state.tags = state.tags.filter((tag) => tag.id !== id)
    state.resources = state.resources.map((resource) => ({ ...resource, tags: resource.tags.filter((tagId) => tagId !== id) }))
    this.saveState(state)
    return true
  },
  getResourceTypes(): ResourceType[] { return this.getState().types.sort((a, b) => a.name.localeCompare(b.name)) },
  createResourceType(name: string, icon: ResourceType['icon']): ResourceType {
    const state = this.getState()
    const normalized = name.trim().replace(/\s+/g, ' ')
    const slug = slugify(normalized)
    const duplicate = state.types.find((type) => type.slug === slug)
    if (duplicate) return duplicate
    const type: ResourceType = { id: `type-${crypto.randomUUID()}`, name: normalized, slug, icon, createdAt: new Date().toISOString() }
    state.types.push(type)
    this.saveState(state)
    return type
  },
  updateResourceType(id: string, name: string, icon: ResourceType['icon']): ResourceType | undefined {
    const state = this.getState()
    const type = state.types.find((item) => item.id === id)
    if (!type) return undefined
    const normalized = name.trim().replace(/\s+/g, ' ')
    const duplicate = state.types.find((item) => item.id !== id && item.slug === slugify(normalized))
    if (duplicate) throw new Error('A resource type with that name already exists.')
    type.name = normalized
    type.slug = slugify(normalized)
    type.icon = icon
    this.saveState(state)
    return type
  },
  deleteResourceType(id: string): boolean {
    const state = this.getState()
    if (state.resources.some((resource) => resource.typeId === id)) return false
    state.types = state.types.filter((type) => type.id !== id)
    this.saveState(state)
    return true
  },
}
