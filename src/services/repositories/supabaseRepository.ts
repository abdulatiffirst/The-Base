import type { IconName, LocalState, Resource, ResourceDraft, ResourceType, Tag } from '../../types'
import { supabase } from '../supabase/client'
import type { DataProvider } from './providerTypes'

interface ResourceRow { id: string; title: string; url: string; type_id: string; image_path: string | null; is_public: boolean; deadline: string | null; created_at: string; updated_at: string; resource_tags?: Array<{ tag_id: string }> }
interface TagRow { id: string; name: string; slug: string; created_at: string }
interface TypeRow { id: string; name: string; slug: string; icon: IconName; created_at: string }

const requireClient = () => {
  if (!supabase) throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local.')
  return supabase
}
const assertNoError = (result: { data: unknown; error: { message: string } | null }): unknown => {
  if (result.error) throw new Error(result.error.message)
  return result.data
}
const mapTag = (row: TagRow): Tag => ({ id: row.id, name: row.name, slug: row.slug, createdAt: row.created_at })
const mapType = (row: TypeRow): ResourceType => ({ id: row.id, name: row.name, slug: row.slug, icon: row.icon, createdAt: row.created_at })
const mapResource = (row: ResourceRow): Resource => ({ id: row.id, title: row.title, url: row.url, typeId: row.type_id, imagePath: row.image_path, isPublic: row.is_public, deadline: row.deadline ?? null, createdAt: row.created_at, updatedAt: row.updated_at, tags: row.resource_tags?.map((tag) => tag.tag_id) ?? [] })

export const supabaseRepository: DataProvider = {
  mode: 'supabase',
  async getState() {
    const client = requireClient()
    const [resources, tags, types] = await Promise.all([
      client.from('resources').select('id,title,url,type_id,image_path,is_public,deadline,created_at,updated_at,resource_tags(tag_id)').order('created_at', { ascending: false }),
      client.from('tags').select('id,name,slug,created_at').order('name'),
      client.from('resource_types').select('id,name,slug,icon,created_at').order('name'),
    ])
    return {
      resources: (assertNoError(resources) as ResourceRow[]).map((row) => mapResource(row)),
      tags: (assertNoError(tags) as TagRow[]).map((row) => mapTag(row)),
      types: (assertNoError(types) as TypeRow[]).map((row) => mapType(row)),
    }
  },
  async createResource(draft) {
    const client = requireClient()
    const resource = assertNoError(await client.from('resources').insert({ title: draft.title, url: draft.url, type_id: draft.typeId, image_path: draft.imagePath, is_public: draft.isPublic, deadline: draft.deadline ?? null }).select('id,title,url,type_id,image_path,is_public,deadline,created_at,updated_at').single()) as ResourceRow
    if (draft.tags.length) assertNoError(await client.from('resource_tags').insert(draft.tags.map((tagId) => ({ resource_id: resource.id, tag_id: tagId }))))
    return mapResource({ ...resource, resource_tags: draft.tags.map((tagId) => ({ tag_id: tagId })) })
  },
  async updateResource(id, draft) {
    const client = requireClient()
    const resource = assertNoError(await client.from('resources').update({ title: draft.title, url: draft.url, type_id: draft.typeId, image_path: draft.imagePath, is_public: draft.isPublic, deadline: draft.deadline ?? null }).eq('id', id).select('id,title,url,type_id,image_path,is_public,deadline,created_at,updated_at').single()) as ResourceRow
    assertNoError(await client.from('resource_tags').delete().eq('resource_id', id))
    if (draft.tags.length) assertNoError(await client.from('resource_tags').insert(draft.tags.map((tagId) => ({ resource_id: id, tag_id: tagId }))))
    return mapResource({ ...resource, resource_tags: draft.tags.map((tagId) => ({ tag_id: tagId })) })
  },
  async deleteResource(id) { const result = await requireClient().from('resources').delete().eq('id', id); assertNoError(result); return true },
  async createTag(name) {
    const normalized = name.trim().replace(/\s+/g, ' ')
    const row = assertNoError(await requireClient().from('tags').insert({ name: normalized }).select('id,name,slug,created_at').single()) as TagRow
    return mapTag(row)
  },
  async updateTag(id, name) {
    const normalized = name.trim().replace(/\s+/g, ' ')
    const row = assertNoError(await requireClient().from('tags').update({ name: normalized }).eq('id', id).select('id,name,slug,created_at').single()) as TagRow
    return mapTag(row)
  },
  async deleteTag(id) { const result = await requireClient().from('tags').delete().eq('id', id); assertNoError(result); return true },
  async createType(name, icon) {
    const normalized = name.trim().replace(/\s+/g, ' ')
    const row = assertNoError(await requireClient().from('resource_types').insert({ name: normalized, icon }).select('id,name,slug,icon,created_at').single()) as TypeRow
    return mapType(row)
  },
  async updateType(id, name, icon) {
    const normalized = name.trim().replace(/\s+/g, ' ')
    const row = assertNoError(await requireClient().from('resource_types').update({ name: normalized, icon }).eq('id', id).select('id,name,slug,icon,created_at').single()) as TypeRow
    return mapType(row)
  },
  async deleteType(id) {
    const client = requireClient()
    const usageResult = await client.from('resources').select('id', { count: 'exact', head: true }).eq('type_id', id)
    if (usageResult.error) throw new Error(usageResult.error.message)
    if ((usageResult.count ?? 0) > 0) return false
    const result = await client.from('resource_types').delete().eq('id', id)
    assertNoError(result)
    return true
  },
  async resetDemoData() { throw new Error('Demo reset is available only in local mode.') },
}
