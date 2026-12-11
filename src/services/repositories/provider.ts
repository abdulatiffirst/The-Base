import { isSupabaseConfigured } from '../supabase/client'
import { localRepository } from './localRepository'
import { supabaseRepository } from './supabaseRepository'
import type { DataProvider } from './providerTypes'

const localProvider: DataProvider = {
  mode: 'local',
  async getState() { return localRepository.getState() },
  async createResource(draft) { return localRepository.createResource(draft) },
  async updateResource(id, draft) { return localRepository.updateResource(id, draft) },
  async deleteResource(id) { return localRepository.deleteResource(id) },
  async createTag(name) { return localRepository.createTag(name) },
  async updateTag(id, name) { return localRepository.updateTag(id, name) },
  async deleteTag(id) { return localRepository.deleteTag(id) },
  async createType(name, icon) { return localRepository.createResourceType(name, icon) },
  async updateType(id, name, icon) { return localRepository.updateResourceType(id, name, icon) },
  async deleteType(id) { return localRepository.deleteResourceType(id) },
  async resetDemoData() { return localRepository.resetDemoData() },
}

export const dataProvider: DataProvider = isSupabaseConfigured ? supabaseRepository : localProvider
