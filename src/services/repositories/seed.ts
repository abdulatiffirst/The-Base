import type { LocalState, Resource, ResourceType, Tag } from '../../types'

const iso = (daysAgo: number) => new Date(Date.now() - daysAgo * 86400000).toISOString()

export const seedTypes: ResourceType[] = [
  { id: 'type-video', name: 'YouTube Video', slug: 'youtube-video', icon: 'youtube', createdAt: iso(60) },
  { id: 'type-channel', name: 'YouTube Channel', slug: 'youtube-channel', icon: 'youtube', createdAt: iso(60) },
  { id: 'type-website', name: 'Website', slug: 'website', icon: 'globe', createdAt: iso(60) },
  { id: 'type-file', name: 'File', slug: 'file', icon: 'file', createdAt: iso(60) },
  { id: 'type-person', name: 'Person', slug: 'person', icon: 'user', createdAt: iso(60) },
]

export const seedTags: Tag[] = [
  { id: 'tag-design', name: 'Design', slug: 'design', createdAt: iso(59) },
  { id: 'tag-thinking', name: 'Thinking', slug: 'thinking', createdAt: iso(58) },
  { id: 'tag-tools', name: 'Tools', slug: 'tools', createdAt: iso(57) },
  { id: 'tag-writing', name: 'Writing', slug: 'writing', createdAt: iso(56) },
  { id: 'tag-research', name: 'Research', slug: 'research', createdAt: iso(55) },
  { id: 'tag-learning', name: 'Learning', slug: 'learning', createdAt: iso(54) },
  { id: 'tag-creative', name: 'Creative practice', slug: 'creative-practice', createdAt: iso(53) },
  { id: 'tag-reference', name: 'Reference', slug: 'reference', createdAt: iso(52) },
]

const images = {
  paper: 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=1200&q=80',
  desk: 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1200&q=80',
  hands: 'https://images.unsplash.com/photo-1456324504439-367cee3b3c32?auto=format&fit=crop&w=1200&q=80',
  library: 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1200&q=80',
  camera: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=1200&q=80',
  notes: 'https://images.unsplash.com/photo-1517842645767-c639042777db?auto=format&fit=crop&w=1200&q=80',
  studio: 'https://images.unsplash.com/photo-1523726491678-bf852e717f6a?auto=format&fit=crop&w=1200&q=80',
  map: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80',
}

const entries: Array<Omit<Resource, 'id' | 'createdAt' | 'updatedAt'>> = [
  { title: 'The Shape of Design', url: 'https://shapeofdesignbook.com/', typeId: 'type-website', imagePath: images.paper, tags: ['tag-design', 'tag-thinking'], isPublic: true },
  { title: 'The Futur — Creative Business', url: 'https://www.youtube.com/@thefuturishere', typeId: 'type-channel', imagePath: images.studio, tags: ['tag-design', 'tag-tools'], isPublic: true },
  { title: 'How to Take Smart Notes', url: 'https://zettelkasten.de/introduction/', typeId: 'type-website', imagePath: images.notes, tags: ['tag-thinking', 'tag-writing', 'tag-learning'], isPublic: true },
  { title: 'The School of Life: Attention', url: 'https://www.youtube.com/watch?v=5j7i3vJ4j1E', typeId: 'type-video', imagePath: images.library, tags: ['tag-thinking', 'tag-learning'], isPublic: true },
  { title: 'Are.na', url: 'https://www.are.na/', typeId: 'type-website', imagePath: images.map, tags: ['tag-research', 'tag-creative'], isPublic: true },
  { title: 'On Writing Well', url: 'https://www.writingwell.com/', typeId: 'type-website', imagePath: images.hands, tags: ['tag-writing', 'tag-reference'], isPublic: true },
  { title: 'Nicolas Nova', url: 'https://www.nicolasnova.net/', typeId: 'type-person', imagePath: images.camera, tags: ['tag-research', 'tag-thinking'], isPublic: true },
  { title: 'The Creative Independent', url: 'https://thecreativeindependent.com/', typeId: 'type-website', imagePath: images.studio, tags: ['tag-creative', 'tag-writing'], isPublic: true },
  { title: 'The Art of Impossible', url: 'https://www.youtube.com/watch?v=7sxpKhIbr0E', typeId: 'type-video', imagePath: images.paper, tags: ['tag-learning', 'tag-thinking'], isPublic: true },
  { title: 'Readwise Reader', url: 'https://readwise.io/read', typeId: 'type-website', imagePath: images.notes, tags: ['tag-tools', 'tag-research'], isPublic: true },
  { title: 'Steal Like an Artist', url: 'https://austinkleon.com/steal/', typeId: 'type-website', imagePath: images.desk, tags: ['tag-creative', 'tag-writing'], isPublic: true },
  { title: 'The Library of Babel', url: 'https://libraryofbabel.info/', typeId: 'type-website', imagePath: images.library, tags: ['tag-reference', 'tag-creative'], isPublic: true },
  { title: 'The Art of Photography', url: 'https://www.youtube.com/@theartofphotography', typeId: 'type-channel', imagePath: images.camera, tags: ['tag-creative', 'tag-learning'], isPublic: true },
  { title: 'Thinking in Systems', url: 'https://www.goodreads.com/book/show/3828902-thinking-in-systems', typeId: 'type-website', imagePath: images.map, tags: ['tag-thinking', 'tag-reference'], isPublic: true },
  { title: 'The Marginalian', url: 'https://www.themarginalian.org/', typeId: 'type-website', imagePath: images.paper, tags: ['tag-writing', 'tag-research'], isPublic: true },
  { title: 'The Prepared', url: 'https://theprepared.org/', typeId: 'type-website', imagePath: images.desk, tags: ['tag-tools', 'tag-reference'], isPublic: true },
  { title: 'The Work of Art in the Age of Mechanical Reproduction', url: 'https://www.marxists.org/reference/subject/philosophy/works/ge/benjamin.htm', typeId: 'type-file', imagePath: images.library, tags: ['tag-reference', 'tag-thinking'], isPublic: true },
  { title: 'Digital Garden Starter Kit', url: 'https://maggieappleton.com/garden-history', typeId: 'type-file', imagePath: images.map, tags: ['tag-tools', 'tag-creative'], isPublic: true },
  { title: 'The Knowledge Project', url: 'https://fs.blog/knowledge-project-podcast/', typeId: 'type-channel', imagePath: images.notes, tags: ['tag-thinking', 'tag-learning'], isPublic: true },
  { title: 'The Browser', url: 'https://thebrowser.com/', typeId: 'type-website', imagePath: images.hands, tags: ['tag-research', 'tag-writing'], isPublic: true },
  { title: 'Private: Draft Reading List', url: 'https://example.com/private-reading-list', typeId: 'type-file', imagePath: null, tags: ['tag-reference'], isPublic: false },
  { title: 'Private: Studio References', url: 'https://example.com/studio-references', typeId: 'type-file', imagePath: images.studio, tags: ['tag-design', 'tag-creative'], isPublic: false },
  { title: 'Private: People to Follow', url: 'https://example.com/people-to-follow', typeId: 'type-person', imagePath: images.camera, tags: ['tag-research'], isPublic: false },
  { title: 'Private: Working Notes', url: 'https://example.com/working-notes', typeId: 'type-website', imagePath: images.notes, tags: ['tag-writing'], isPublic: false },
]

export const seedResources: Resource[] = entries.map((entry, index) => ({
  ...entry,
  id: `resource-${index + 1}`,
  createdAt: iso(index + 1),
  updatedAt: iso(Math.max(index - 2, 0)),
}))

export const seedState: LocalState = { resources: seedResources, tags: seedTags, types: seedTypes }
