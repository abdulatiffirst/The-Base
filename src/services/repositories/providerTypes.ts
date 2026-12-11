import type { IconName, LocalState, Resource, ResourceDraft, ResourceType, Tag } from '../../types'

export interface DataProvider {
  readonly mode: 'local' | 'supabase'
  getState: () => Promise<LocalState>
  createResource: (draft: ResourceDraft) => Promise<Resource>
  updateResource: (id: string, draft: ResourceDraft) => Promise<Resource | undefined>
  deleteResource: (id: string) => Promise<boolean>
  createTag: (name: string) => Promise<Tag>
  updateTag: (id: string, name: string) => Promise<Tag | undefined>
  deleteTag: (id: string) => Promise<boolean>
  createType: (name: string, icon: IconName) => Promise<ResourceType>
  updateType: (id: string, name: string, icon: IconName) => Promise<ResourceType | undefined>
  deleteType: (id: string) => Promise<boolean>
  resetDemoData: () => Promise<LocalState>
}
