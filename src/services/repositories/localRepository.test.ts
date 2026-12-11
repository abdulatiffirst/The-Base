import { beforeEach, describe, expect, it } from 'vitest'
import { localRepository } from './localRepository'

beforeEach(() => {
  localStorage.clear()
  localRepository.resetDemoData()
})

describe('localRepository filtering', () => {
  it('keeps private resources out of public results', () => {
    expect(localRepository.getPublicResources().every((resource) => resource.isPublic)).toBe(true)
    expect(localRepository.getPublicResources().length).toBeLessThan(localRepository.getAllResources().length)
  })

  it('matches a query against title and selected tags with AND across groups', () => {
    const result = localRepository.filterResources(localRepository.getPublicResources(), {
      query: 'notes', typeId: '', tagIds: ['tag-writing'], sort: 'newest',
    })
    expect(result).toHaveLength(1)
    expect(result[0].title).toContain('Notes')
  })

  it('allows any selected tag to match', () => {
    const result = localRepository.filterResources(localRepository.getPublicResources(), {
      query: '', typeId: '', tagIds: ['tag-design', 'tag-research'], sort: 'newest',
    })
    expect(result.length).toBeGreaterThan(1)
    expect(result.every((resource) => resource.tags.some((tag) => ['tag-design', 'tag-research'].includes(tag)))).toBe(true)
  })
})
