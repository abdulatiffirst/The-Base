import { useLayoutEffect, useRef } from 'react'

type CarouselTag = { id: string; name: string }

const GAP = 8

export function TagCarousel({ tags, selected, onToggle, speed = 40 }: {
  tags: CarouselTag[]
  selected: string[]
  onToggle: (id: string) => void
  speed?: number // pixels per second
}) {
  const viewport = useRef<HTMLDivElement | null>(null)
  const items = useRef<(HTMLButtonElement | null)[]>([])
  const paused = useRef(false)

  useLayoutEffect(() => {
    const vp = viewport.current
    if (!vp || tags.length === 0) return
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let bases: number[] = []
    let ring = 0
    let pad = 0
    let offset = 0

    const place = () => {
      items.current.slice(0, tags.length).forEach((el, index) => {
        if (!el) return
        const x = reduceMotion ? bases[index] : ((bases[index] + offset + pad) % ring) - pad
        el.style.transform = `translate3d(${x}px, 0, 0)`
      })
    }

    const measure = () => {
      const widths = items.current.slice(0, tags.length).map((el) => el?.offsetWidth ?? 0)
      pad = Math.max(0, ...widths)
      let x = 0
      bases = widths.map((width) => { const start = x; x += width + GAP; return start })
      // the ring is at least as wide as the screen, so a tag always leaves the right edge fully before it re-enters on the left
      ring = Math.max(x, vp.clientWidth + pad + GAP)
      place()
    }

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(vp)
    document.fonts?.ready.then(measure)
    if (reduceMotion) return () => observer.disconnect()

    let frame = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(now - last, 64) / 1000
      last = now
      if (!paused.current) {
        offset = (offset + speed * dt) % ring
        place()
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(frame); observer.disconnect() }
  }, [tags, speed])

  return <div ref={viewport} className="tag-carousel" onMouseEnter={() => { paused.current = true }} onMouseLeave={() => { paused.current = false }} onFocus={() => { paused.current = true }} onBlur={() => { paused.current = false }}>
    {tags.map((tag, index) => <button key={tag.id} ref={(el) => { items.current[index] = el }} type="button" className={`popular-tag ${selected.includes(tag.id) ? 'active' : ''}`} onClick={() => onToggle(tag.id)}>{tag.name}</button>)}
  </div>
}