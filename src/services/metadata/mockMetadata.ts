import type { ResourceType } from '../../types'

const youtubeVideo = /(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([^&?/]+)/i
const youtubeChannel = /youtube\.com\/(?:@|channel\/|c\/)/i

export const mockMetadata = {
  detectResourceType(url: string, types: ResourceType[]): ResourceType | undefined {
    if (youtubeVideo.test(url)) return types.find((type) => type.slug === 'youtube-video')
    if (youtubeChannel.test(url)) return types.find((type) => type.slug === 'youtube-channel')
    return types.find((type) => type.slug === 'website') ?? types[0]
  },
  async fetchMetadata(url: string, types: ResourceType[]) {
    await new Promise((resolve) => setTimeout(resolve, 600))
    const parsed = new URL(url)
    const detectedType = this.detectResourceType(url, types)
    const host = parsed.hostname.replace(/^www\./, '')
    const title = detectedType?.slug === 'youtube-video' ? 'YouTube video' : host.split('.')[0].replace(/[-_]/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
    const image = detectedType?.slug === 'youtube-video' && youtubeVideo.test(url)
      ? `https://i.ytimg.com/vi/${url.match(youtubeVideo)?.[1]}/hqdefault.jpg`
      : `https://www.google.com/s2/favicons?domain=${host}&sz=256`
    return { title, imagePath: image, typeId: detectedType?.id ?? '' }
  },
}
