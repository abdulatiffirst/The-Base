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


describe('resource deadlines', () => {
 it('hides expired public resources but keeps them in admin data', () => {
  const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const yesterday = new Date(new Date(today + 'T12:00:00').getTime() - 86400000).toISOString().slice(0, 10);
  const state = localRepository.getState(); const expired = { ...state.resources[0], id: 'expired-deadline', isPublic: true, deadline: yesterday }; state.resources.push(expired); localRepository.saveState(state);
  expect(localRepository.getPublicResources().some((r) => r.id === expired.id)).toBe(false); expect(localRepository.getAllResources().some((r) => r.id === expired.id)).toBe(true);
 });
 it('keeps resources public through their deadline date', () => {
  const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10); const state = localRepository.getState(); const due = { ...state.resources[0], id: 'due-today', isPublic: true, deadline: today }; state.resources.push(due); localRepository.saveState(state);
  expect(localRepository.getPublicResources().some((r) => r.id === due.id)).toBe(true);
 });
});
