import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDownAZ, ArrowUpAZ, ChevronDown, Search, SlidersHorizontal, X } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { localRepository } from '../services/repositories/localRepository'
import { ResourceCard } from '../components/ResourceCard'
import { SelectedTagBar, TagPicker } from '../components/TagPicker'
import { Button, EmptyState, Icon, Logo, LoadingLine, SectionRule, TagChip } from '../components/ui'
import type { Filters } from '../types'

const BATCH_SIZE = 20

export function PublicLibrary() {
  const { state, loading: providerLoading } = useApp()
  const [filters, setFilters] = useState<Filters>({ query: '', typeId: '', tagIds: [], sort: 'newest' })
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE)
  const [loading, setLoading] = useState(false)
  const [mobileFilters, setMobileFilters] = useState(false)
  const sentinel = useRef<HTMLDivElement | null>(null)
  const publicResources = useMemo(() => state.resources.filter((resource) => resource.isPublic), [state.resources])
  const filteredResources = useMemo(() => localRepository.filterResources(publicResources, filters), [filters, publicResources])
  const visibleResources = filteredResources.slice(0, visibleCount)
  const popularTags = useMemo(() => state.tags.slice(0, 5), [state.tags])

  useEffect(() => { setVisibleCount(BATCH_SIZE) }, [filters])
  useEffect(() => {
    const node = sentinel.current
    if (!node || visibleCount >= filteredResources.length) return
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || loading) return
      setLoading(true)
      window.setTimeout(() => { setVisibleCount((count) => Math.min(count + BATCH_SIZE, filteredResources.length)); setLoading(false) }, 260)
    }, { rootMargin: '320px' })
    observer.observe(node)
    return () => observer.disconnect()
  }, [filteredResources.length, loading, visibleCount])

  const reset = () => setFilters({ query: '', typeId: '', tagIds: [], sort: 'newest' })
  const setFilter = <K extends keyof Filters>(key: K, value: Filters[K]) => setFilters((current) => ({ ...current, [key]: value }))

  return <div className="public-shell">
    <header className="public-header page-rail"><Logo /><Link className="admin-link" to="/admin/login">Admin</Link></header>
    <main className="public-main page-rail">
      <section className="intro-block"><span className="eyebrow">The Base / Index 01</span><h1>A curated collection<br className="desktop-only" /> of useful resources.</h1><p>Keep the useful things close. Browse a quiet index of links, references, people, and tools.</p></section>
      <section className="library-controls" aria-label="Library controls">
        <div className="search-row"><label className="search-box"><Search size={17} /><span className="sr-only">Search resource titles</span><input value={filters.query} onChange={(event) => setFilter('query', event.target.value)} placeholder="Search the library" />{filters.query && <button type="button" onClick={() => setFilter('query', '')} aria-label="Clear search"><X size={15} /></button>}</label><button className="filter-toggle mobile-only" type="button" onClick={() => setMobileFilters(!mobileFilters)}><SlidersHorizontal size={15} /> Filters</button><label className="sort-control"><span>Sort</span><span className="select-wrap"><select value={filters.sort} onChange={(event) => setFilter('sort', event.target.value as Filters['sort'])} aria-label="Sort resources"><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="updated">Recently updated</option></select><ChevronDown size={14} /></span></label></div>
        <div className={`filter-panel ${mobileFilters ? 'open' : ''}`}>
          <div className="filter-group"><SectionRule label="Type" /><div className="type-filter-row"><button className={`type-filter ${!filters.typeId ? 'active' : ''}`} onClick={() => setFilter('typeId', '')}>All</button>{state.types.map((type) => <button key={type.id} className={`type-filter ${filters.typeId === type.id ? 'active' : ''}`} onClick={() => setFilter('typeId', type.id)}><Icon name={type.icon} size={14} />{type.name}</button>)}</div></div>
          <div className="filter-group tag-filter-group"><SectionRule label="Tags" /><div className="popular-tag-row">{popularTags.map((tag) => <button className={`popular-tag ${filters.tagIds.includes(tag.id) ? 'active' : ''}`} key={tag.id} onClick={() => setFilter('tagIds', filters.tagIds.includes(tag.id) ? filters.tagIds.filter((id) => id !== tag.id) : [...filters.tagIds, tag.id])}>{tag.name}</button>)}<TagPicker tags={state.tags} selected={filters.tagIds} onChange={(next) => setFilter('tagIds', next)} /></div><SelectedTagBar tags={state.tags} selected={filters.tagIds} onRemove={(id) => setFilter('tagIds', filters.tagIds.filter((tagId) => tagId !== id))} onClear={() => setFilter('tagIds', [])} /></div>
        </div>
      </section>
      <div className="catalog-heading"><span className="eyebrow">{filteredResources.length} {filteredResources.length === 1 ? 'resource' : 'resources'}</span>{(filters.query || filters.typeId || filters.tagIds.length) && <button className="clear-link" onClick={reset}>Reset filters <X size={13} /></button>}</div>
      {providerLoading ? <LoadingLine label="Loading the archive" /> : state.resources.length === 0 ? <EmptyState eyebrow="Library" title="No resources yet">Add your first resource from the admin panel.</EmptyState> : filteredResources.length === 0 ? <EmptyState eyebrow="No matches" title="Nothing in this part of the archive">Try a different search or clear your filters.</EmptyState> : <>
        <section className="resource-grid" aria-live="polite">{visibleResources.map((resource) => <ResourceCard key={resource.id} resource={resource} type={state.types.find((type) => type.id === resource.typeId)} tags={state.tags.filter((tag) => resource.tags.includes(tag.id))} />)}</section>
        <div ref={sentinel} className="infinite-status">{loading && <LoadingLine label="Loading more" />}{!loading && visibleCount < filteredResources.length && <span>Keep scrolling for more</span>}{!loading && visibleCount >= filteredResources.length && <span>End of the index</span>}</div>
      </>}
    </main>
    <footer className="page-rail public-footer"><span>The Base / An editorial resource archive</span><span>Local edition · 2026</span></footer>
  </div>
}
