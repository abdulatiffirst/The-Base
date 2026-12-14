import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDownAZ,
  ArrowUpAZ,
  ChevronDown,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { localRepository } from "../services/repositories/localRepository";
import { ResourceCard } from "../components/ResourceCard";
import { SelectedTagBar, TagPicker } from "../components/TagPicker";
import {
  EmptyState,
  Icon,
  Logo,
  LoadingLine,
  SectionRule,
} from "../components/ui";
import type { Filters } from "../types";
import { TagCarousel } from "../components/TagCarousel";

const BATCH_SIZE = 20;

export function PublicLibrary() {
  const { state, loading: providerLoading } = useApp();
  const [filters, setFilters] = useState<Filters>({
    query: "",
    typeId: "",
    tagIds: [],
    sort: "newest",
  });
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);
  const [loading, setLoading] = useState(false);
  const [mobileFilters, setMobileFilters] = useState(false);
  const [deadlinesOnly, setDeadlinesOnly] = useState(false);
  const normalize = (value: string) =>
    value
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim();
  const sentinel = useRef<HTMLDivElement | null>(null);
  const publicResources = useMemo(() => {
    const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    return state.resources.filter((resource) => resource.isPublic && (!resource.deadline || resource.deadline >= today));
  }, [state.resources]);
  const filteredResources = useMemo(() => {
    // type and tag filters still go through the repository; text search is handled here
    const base = localRepository.filterResources(publicResources, {
      ...filters,
      query: "",
    });
    const deadlineFiltered = deadlinesOnly ? base.filter((resource) => Boolean(resource.deadline)).sort((a, b) => (a.deadline ?? "").localeCompare(b.deadline ?? "")) : base;
    const words = normalize(filters.query).split(/\s+/).filter(Boolean);
    if (words.length === 0) return deadlineFiltered;

    const tagNames = new Map(
      state.tags.map((tag) => [tag.id, normalize(tag.name)]),
    );
    const typeNames = new Map(
      state.types.map((type) => [type.id, normalize(type.name)]),
    );

    const scored = deadlineFiltered
      .map((resource) => {
        const title = normalize(resource.title);
        const tags = resource.tags
          .map((id) => tagNames.get(id) ?? "")
          .join(" ");
        const type = typeNames.get(resource.typeId) ?? "";
        const haystack = `${title} ${tags} ${type}`;
        if (!words.every((word) => haystack.includes(word))) return null;
        const score = words.reduce(
          (sum, word) =>
            sum + (title.startsWith(word) ? 3 : title.includes(word) ? 2 : 1),
          0,
        );
        return { resource, score };
      })
      .filter(
        (item): item is { resource: (typeof base)[number]; score: number } =>
          item !== null,
      );

    // higher score first; equal scores keep the existing newest-first order
    return scored
      .sort((a, b) => b.score - a.score)
      .map((item) => item.resource);
  }, [filters, publicResources, state.tags, state.types, deadlinesOnly]);
  const visibleResources = filteredResources.slice(0, visibleCount);
  const marqueeTags = useMemo(() => {
    if (state.tags.length === 0) return [];
    const repeats = Math.max(1, Math.ceil(14 / state.tags.length));
    return Array.from({ length: repeats }).flatMap(() => state.tags);
  }, [state.tags]);
  const toggleTag = (id: string) =>
    setFilter(
      "tagIds",
      filters.tagIds.includes(id)
        ? filters.tagIds.filter((tagId) => tagId !== id)
        : [...filters.tagIds, id],
    );
  useEffect(() => {
    setVisibleCount(BATCH_SIZE);
  }, [filters]);
  useEffect(() => {
    const node = sentinel.current;
    if (!node || visibleCount >= filteredResources.length) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || loading) return;
        setLoading(true);
        window.setTimeout(() => {
          setVisibleCount((count) =>
            Math.min(count + BATCH_SIZE, filteredResources.length),
          );
          setLoading(false);
        }, 260);
      },
      { rootMargin: "320px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [filteredResources.length, loading, visibleCount]);

  const reset = () => { setFilters({ query: "", typeId: "", tagIds: [], sort: "newest" }); setDeadlinesOnly(false); };
  const setFilter = <K extends keyof Filters>(key: K, value: Filters[K]) =>
    setFilters((current) => ({ ...current, [key]: value }));
  return (
    <div className="public-shell">
      <header className="public-header">
        <div className="public-header-inner page-rail">
          <Logo />
          <label className="search-box">
            <Search size={17} />
            <span className="sr-only">Search resource titles</span>
            <input
              value={filters.query}
              onChange={(event) => setFilter("query", event.target.value)}
              placeholder="Search titles, tags and types"
            />
            {filters.query && (
              <button
                type="button"
                onClick={() => setFilter("query", "")}
                aria-label="Clear search"
              >
                <X size={15} />
              </button>
            )}
          </label>
        
        </div>
      </header>{" "}
      <main className="public-main page-rail">
        <section className="library-controls" aria-label="Library controls">
          <div className={`filter-panel ${mobileFilters ? "open" : ""}`}>
            <div className="filter-group">
              <SectionRule label="Type" />
              <div className="type-filter-row">
                <button
                  className={`type-filter ${!filters.typeId ? "active" : ""}`}
                  onClick={() => setFilter("typeId", "")}
                >
                  All
                </button>
                <button className={`type-filter ${deadlinesOnly ? "active" : ""}`} onClick={() => { setDeadlinesOnly((value) => !value); setFilter("typeId", ""); }} aria-pressed={deadlinesOnly}>Deadlines</button>
                {state.types.map((type) => (
                  <button
                    key={type.id}
                    className={`type-filter ${filters.typeId === type.id ? "active" : ""}`}
                    onClick={() => setFilter("typeId", type.id)}
                  >
                    <Icon name={type.icon} size={14} />
                    {type.name}
                  </button>
                ))}
              </div>
            </div>
            <div className="filter-group tag-filter-group">
              <SectionRule label="Tags" />
              <TagCarousel
                tags={state.tags}
                selected={filters.tagIds}
                onToggle={toggleTag}
              />
            </div>
          </div>
        </section>
        <div className="catalog-heading">
          <span className="eyebrow">
            {filteredResources.length}{" "}
            {filteredResources.length === 1 ? "resource" : "resources"}
          </span>
          {(filters.query || filters.typeId || filters.tagIds.length || deadlinesOnly) && (
            <button className="clear-link" onClick={reset}>
              Reset filters <X size={13} />
            </button>
          )}
        </div>
        {providerLoading ? (
          <LoadingLine label="Loading the archive" />
        ) : state.resources.length === 0 ? (
          <EmptyState eyebrow="Library" title="No resources yet">
            Add your first resource from the admin panel.
          </EmptyState>
        ) : filteredResources.length === 0 ? (
          <EmptyState
            eyebrow="No matches"
            title="Nothing in this part of the archive"
          >
            Try a different search or clear your filters.
          </EmptyState>
        ) : (
          <>
            <section className="resource-grid" aria-live="polite">
              {visibleResources.map((resource) => (
                <ResourceCard
                  key={resource.id}
                  resource={resource}
                  type={state.types.find((type) => type.id === resource.typeId)}
                  tags={state.tags.filter((tag) =>
                    resource.tags.includes(tag.id),
                  )}
                />
              ))}
            </section>
            <div ref={sentinel} className="infinite-status">
              {loading && <LoadingLine label="Loading more" />}
              {!loading && visibleCount < filteredResources.length && (
                <span>Keep scrolling for more</span>
              )}
              {!loading && visibleCount >= filteredResources.length && (
                <span>End of the index</span>
              )}
            </div>
          </>
        )}
      </main>
      <footer className="page-rail public-footer">
        <span>The Base / An editorial resource archive</span>

        <nav className="footer-links" aria-label="Contact links">
          <a
            href="https://forms.gle/kkgkTrHEMfV1EzJXA"
            target="_blank"
            rel="noopener noreferrer"
          >
            Feedback
          </a>

          <a
            href="https://t.me/aabdunazirov"
            target="_blank"
            rel="noopener noreferrer"
          >
            Telegram
          </a>

          <a href="mailto:abdulatifabdunazirov@gmail.com">Email</a>
            <Link className="admin-link" to="/admin/login">
           {"Admin>"}
          </Link>
        </nav>
      </footer>
    </div>
  );
}
