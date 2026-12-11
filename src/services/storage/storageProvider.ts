import { imageStorage } from './imageStorage'
import { isSupabaseConfigured, supabase, SUPABASE_IMAGE_BUCKET } from '../supabase/client'

export const storageProvider = {
  mode: isSupabaseConfigured ? 'supabase' as const : 'local' as const,
  async uploadImage(file: File): Promise<string> {
    if (!isSupabaseConfigured || !supabase) return imageStorage.uploadImage(file)
    const path = `${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '-')}`
    const { error } = await supabase.storage.from(SUPABASE_IMAGE_BUCKET).upload(path, file, { upsert: false, contentType: file.type })
    if (error) throw new Error(error.message)
    return `supabase-image:${path}`
  },
  async getImageUrl(path: string | null): Promise<string | null> {
    if (!path) return null
    if (!path.startsWith('supabase-image:')) return imageStorage.getImageUrl(path)
    if (!supabase) return null
    const { data } = supabase.storage.from(SUPABASE_IMAGE_BUCKET).getPublicUrl(path.replace('supabase-image:', ''))
    return data.publicUrl
  },
  async deleteImage(path: string | null) {
    if (!path?.startsWith('supabase-image:') || !supabase) return imageStorage.deleteImage(path)
    const { error } = await supabase.storage.from(SUPABASE_IMAGE_BUCKET).remove([path.replace('supabase-image:', '')])
    if (error) throw new Error(error.message)
  },
}
