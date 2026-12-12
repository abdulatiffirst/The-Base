import { useEffect, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowUpRight, BookOpen, Bookmark, BriefcaseBusiness, Camera, Check, ChevronDown, Code2, FileText, Globe2,
  Heart, Image as ImageIcon, Link2, Menu, Music2, PenTool, Plus, Radio, Star, Terminal, UserRound, Video,
  X, Youtube,
  type LucideIcon,
} from 'lucide-react'
import type { IconName } from '../types'

export const iconMap: Record<IconName, LucideIcon> = {
  youtube: Youtube, globe: Globe2, file: FileText, user: UserRound, bookmark: Bookmark, 'book-open': BookOpen,
  briefcase: BriefcaseBusiness, camera: Camera, code: Code2, heart: Heart, image: ImageIcon, link: Link2,
  music: Music2, 'pen-tool': PenTool, rss: Radio, star: Star, terminal: Terminal, video: Video,
}

export function Logo({ to = '/' }: { to?: string }) {
  return <Link to={to} className="wordmark" aria-label="The Base home">the base<span style={{color:"red"}}>.</span></Link>
}

export function Icon({ name, size = 15, strokeWidth = 1.7 }: { name: IconName; size?: number; strokeWidth?: number }) {
  const Component = iconMap[name] ?? Bookmark
  return <Component size={size} strokeWidth={strokeWidth} aria-hidden="true" />
}

export function Button({ variant = 'secondary', size = 'md', className = '', children, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'quiet' | 'danger'; size?: 'sm' | 'md' }) {
  return <button className={`button button-${variant} button-${size} ${className}`} {...props}>{children}</button>
}

export function ButtonLink({ to, variant = 'secondary', size = 'md', className = '', children }: { to: string; variant?: 'primary' | 'secondary' | 'quiet' | 'danger'; size?: 'sm' | 'md'; className?: string; children: ReactNode }) {
  return <Link to={to} className={`button button-${variant} button-${size} ${className}`}>{children}</Link>
}

export function TextInput({ label, hint, className = '', ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label?: string; hint?: string }) {
  return <label className={`field ${className}`}>
    {label && <span className="field-label">{label}</span>}
    <input className="input" {...props} />
    {hint && <span className="field-hint">{hint}</span>}
  </label>
}

export function TextArea({ label, className = '', ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string }) {
  return <label className={`field ${className}`}>
    {label && <span className="field-label">{label}</span>}
    <textarea className="input textarea" {...props} />
  </label>
}

export function SelectInput({ label, children, className = '', ...props }: React.SelectHTMLAttributes<HTMLSelectElement> & { label?: string }) {
  return <label className={`field ${className}`}>
    {label && <span className="field-label">{label}</span>}
    <span className="select-wrap"><select className="input select" {...props}>{children}</select><ChevronDown size={15} aria-hidden="true" /></span>
  </label>
}

export function Modal({ title, children, onClose, actions }: { title: string; children: ReactNode; onClose: () => void; actions?: ReactNode }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div className="modal-header"><h2 id="modal-title">{title}</h2><button className="icon-button" onClick={onClose} aria-label="Close dialog"><X size={17} /></button></div>
      <div className="modal-body">{children}</div>
      {actions && <div className="modal-actions">{actions}</div>}
    </section>
  </div>
}

export function EmptyState({ eyebrow, title, children, action }: { eyebrow?: string; title: string; children?: ReactNode; action?: ReactNode }) {
  return <div className="empty-state">
    {eyebrow && <span className="eyebrow">{eyebrow}</span>}
    <h2>{title}</h2>
    {children && <p>{children}</p>}
    {action}
  </div>
}

export function TypeLabel({ name, icon }: { name: string; icon: IconName }) {
  return <span className="type-label"><Icon name={icon} size={14} />{name}</span>
}

export function TagChip({ children, onRemove, muted = false }: { children: ReactNode; onRemove?: () => void; muted?: boolean }) {
  return <span className={`tag-chip ${muted ? 'tag-muted' : ''}`}>{children}{onRemove && <button onClick={onRemove} aria-label={`Remove ${String(children)} tag`}><X size={12} /></button>}</span>
}

export function LoadingLine({ label = 'Loading' }: { label?: string }) {
  return <div className="loading-line" role="status"><span className="spinner" />{label}</div>
}

export function SectionRule({ label, children }: { label: string; children?: ReactNode }) {
  return <div className="section-rule"><span>{label}</span>{children}</div>
}

export function SmallIconButton({ label, children, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return <button className="icon-button" aria-label={label} title={label} {...props}>{children}</button>
}

export { ArrowUpRight, Check, Menu, Plus, X }
