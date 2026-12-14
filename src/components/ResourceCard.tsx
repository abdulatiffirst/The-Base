import { ArrowUpRight } from 'lucide-react'
import type { Resource, ResourceType, Tag } from '../types'
import { ResourceImage } from './ResourceImage'
import { TagChip, TypeLabel } from './ui'

export function ResourceCard({ resource, type, tags }: { resource: Resource; type?: ResourceType; tags: Tag[] }) {
  return <a className="resource-card" href={resource.url} target="_blank" rel="noopener noreferrer">
    <div className="resource-card-image-wrap"><ResourceImage path={resource.imagePath} alt="" /><span className="card-external"><ArrowUpRight size={16} /></span></div>
    <div className="resource-card-copy">
      <h2>{resource.title}</h2>
      {type && <TypeLabel name={type.name} icon={type.icon} />}
      {resource.deadline && <time className="resource-deadline" dateTime={resource.deadline}>Deadline: {new Date(`${resource.deadline}T12:00:00`).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</time>}
      {tags.length > 0 && <div className="tag-row">{tags.map((tag) => <TagChip key={tag.id} muted>{tag.name}</TagChip>)}</div>}
    </div>
  </a>
}
