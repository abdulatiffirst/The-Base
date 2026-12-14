// The Base remote MCP server (Streamable HTTP) as a Supabase Edge Function.
// Supabase Auth is the OAuth 2.1 server; every tool call runs as the signed-in user, so RLS applies.
import 'jsr:@supabase/functions-js/edge-runtime.d.ts'
import { createMcpHandler, McpServer } from 'npm:@modelcontextprotocol/server@^2.0.0'
import { pipeline } from 'npm:@supabase/middleware@1'
import { withOAuthProtectedResource, withSupabase } from 'npm:@supabase/server@1'
import { z } from 'npm:zod@^4.3.6'

const BUCKET = Deno.env.get('IMAGE_BUCKET') ?? 'resource-images'
const ICONS = ['youtube', 'globe', 'file', 'user', 'bookmark', 'book-open', 'briefcase', 'camera', 'code', 'heart', 'image', 'link', 'music', 'pen-tool', 'rss', 'star', 'terminal', 'video'] as const
const SEL = 'id,title,url,type_id,image_path,is_public,deadline,created_at,updated_at,resource_tags(tag_id)'
const slug = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const clean = (s: string) => s.trim().replace(/\s+/g, ' ')
const isHttp = (u: string) => { try { return ['http:', 'https:'].includes(new URL(u).protocol) } catch { return false } }
const blocked = (h: string) => /^(localhost|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|0\.|\[?::1)/.test(h)

class UserError extends Error {}
// deno-lint-ignore no-explicit-any
type Row = any
// deno-lint-ignore no-explicit-any
const q = (res: { data: any; error: { message: string } | null }) => { if (res.error) throw new UserError(res.error.message); return res.data }
const text = (v: unknown) => ({ content: [{ type: 'text' as const, text: typeof v === 'string' ? v : JSON.stringify(v, null, 2) }] })
// deno-lint-ignore no-explicit-any
const wrap = <A>(fn: (a: A) => Promise<unknown>) => async (a: A): Promise<any> => {
  try { return text(await fn(a)) }
  catch (e) { return { isError: true, content: [{ type: 'text', text: e instanceof UserError ? e.message : 'Unexpected error: ' + (e as Error).message }] } }
}

function guessType(u: string) {
  const x = new URL(u), h = x.hostname.replace(/^www\./, '')
  if (/youtube\.com|youtu\.be/.test(h)) return /watch|shorts/.test(x.pathname) || h === 'youtu.be' ? 'YouTube Video' : 'YouTube Channel'
  return /\.(pdf|zip|docx?|pptx?|xlsx?)$/i.test(x.pathname) ? 'File' : 'Website'
}
async function fetchMetadata(u: string) {
  if (!isHttp(u)) throw new UserError('URL must start with http:// or https://')
  const host = new URL(u).hostname
  if (blocked(host)) throw new UserError('Refusing to fetch local or private network addresses.')
  const meta: Row = { url: u, suggestedType: guessType(u), title: null, imageUrl: null }
  const signal = AbortSignal.timeout(8000)
  try {
    if (/youtube\.com|youtu\.be/.test(host)) {
      const r = await fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent(u), { signal })
      if (r.ok) { const j = await r.json(); meta.title = j.title; meta.imageUrl = j.thumbnail_url; return meta }
    }
    const r = await fetch(u, { signal, redirect: 'follow', headers: { 'user-agent': 'TheBaseBot/1.0', accept: 'text/html' } })
    if (!(r.headers.get('content-type') || '').includes('html')) return meta
    const html = (await r.text()).slice(0, 500_000)
    const tag = (re: RegExp) => (html.match(re) || [])[1]
    const prop = (p: string) => tag(new RegExp(`<meta[^>]+(?:property|name)=["']${p}["'][^>]*content=["']([^"']*)["']`, 'i')) || tag(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${p}["']`, 'i'))
    meta.title = (prop('og:title') || tag(/<title[^>]*>([^<]*)<\/title>/i) || '').trim().replace(/\s+/g, ' ') || null
    const img = prop('og:image') || prop('twitter:image') || tag(/<link[^>]+rel=["'](?:shortcut )?icon["'][^>]*href=["']([^"']+)["']/i)
    if (img) meta.imageUrl = new URL(img, r.url).href
  } catch (e) { meta.note = 'Metadata fetch failed: ' + (e as Error).message }
  return meta
}

// deno-lint-ignore no-explicit-any
function buildServer(sb: any) {
  const server = new McpServer({ name: 'the-base', version: '1.0.0' })
  const RO = { readOnlyHint: true }, DEL = { destructiveHint: true }
  const tagsArg = z.array(z.string()).describe('Tag names; missing tags are created automatically')
  const deadlineArg = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD.').nullable().optional()
  const validateDeadline = (value: string | null | undefined) => { if (value && (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value)) || new Date(`${value}T00:00:00.000Z`).toISOString().slice(0, 10) !== value)) throw new UserError('Deadline must be a real calendar date in YYYY-MM-DD format.') }

  const ctx = async () => {
    const [t, g] = await Promise.all([sb.from('resource_types').select('*').order('name'), sb.from('tags').select('*').order('name')])
    return { types: q(t) as Row[], tags: q(g) as Row[] }
  }
  const findType = (types: Row[], ref: string) => {
    const t = types.find((x) => x.id === ref || x.slug === slug(ref))
    if (!t) throw new UserError(`Unknown resource type "${ref}". Available: ${types.map((x) => x.name).join(', ') || 'none'}.`)
    return t
  }
  const ensureTags = async (c: { tags: Row[] }, names: string[]) => {
    const wanted = [...new Map(names.map(clean).filter(Boolean).map((n) => [slug(n), n])).values()]
    const missing = wanted.filter((n) => !c.tags.some((t) => t.slug === slug(n)))
    if (missing.length) c.tags.push(...q(await sb.from('tags').insert(missing.map((name) => ({ name }))).select('*')))
    return wanted.map((n) => c.tags.find((t) => t.slug === slug(n)) as Row)
  }
  const imageOf = (p: string | null) => !p ? null : p.startsWith('supabase-image:') ? sb.storage.from(BUCKET).getPublicUrl(p.slice(15)).data.publicUrl : isHttp(p) ? p : null
  const shape = (c: { types: Row[]; tags: Row[] }, r: Row) => ({
    id: r.id, title: r.title, url: r.url, type: c.types.find((t) => t.id === r.type_id)?.name ?? 'Unknown',
    tags: (r.resource_tags ?? []).map((x: Row) => c.tags.find((t) => t.id === x.tag_id)?.name).filter(Boolean),
    isPublic: r.is_public, deadline: r.deadline ?? null, image: imageOf(r.image_path), createdAt: r.created_at, updatedAt: r.updated_at,
  })
  const getRow = async (id: string) => {
    const { data, error } = await sb.from('resources').select(SEL).eq('id', id).maybeSingle()
    if (error) throw new UserError(error.message)
    if (!data) throw new UserError(`No resource with id ${id}.`)
    return data as Row
  }
  const setTags = async (id: string, tags: Row[]) => {
    q(await sb.from('resource_tags').delete().eq('resource_id', id))
    if (tags.length) q(await sb.from('resource_tags').insert(tags.map((t) => ({ resource_id: id, tag_id: t.id }))))
  }
  const removeStored = async (p: string | null) => { if (p?.startsWith('supabase-image:')) await sb.storage.from(BUCKET).remove([p.slice(15)]) }
  const storeImage = async (u: string) => {
    if (!isHttp(u) || blocked(new URL(u).hostname)) throw new UserError('Image URL must be a public http(s) address.')
    const r = await fetch(u, { signal: AbortSignal.timeout(10000) })
    const type = (r.headers.get('content-type') || '').split(';')[0]
    if (!r.ok || !/^image\/(png|jpe?g|webp|gif)$/.test(type)) throw new UserError('That URL is not a PNG, JPEG, WebP or GIF image.')
    const buf = new Uint8Array(await r.arrayBuffer())
    if (buf.length > 5_000_000) throw new UserError('Image is larger than 5 MB.')
    const path = `${crypto.randomUUID()}-image.${type.split('/')[1].replace('jpeg', 'jpg')}`
    const { error } = await sb.storage.from(BUCKET).upload(path, buf, { contentType: type, upsert: false })
    if (error) throw new UserError('Upload failed: ' + error.message)
    return 'supabase-image:' + path
  }

  server.registerTool('list_resources', {
    title: 'List resources', description: 'Search and list resources. Filter by title text, type name, tag name and visibility. Set deadlinesOnly=true to list upcoming deadlines soonest first. Public results exclude expired resources.',
    inputSchema: z.object({ query: z.string().optional(), type: z.string().optional(), tag: z.string().optional(), visibility: z.enum(['all', 'public', 'private']).default('all'), deadlinesOnly: z.boolean().default(false), limit: z.number().int().min(1).max(200).default(50), offset: z.number().int().min(0).default(0) }), annotations: RO,
  }, wrap(async ({ query, type, tag, visibility, deadlinesOnly, limit, offset }) => {
    const c = await ctx()
    const today = new Date().toISOString().slice(0, 10)
    let qb = sb.from('resources').select(SEL, { count: 'exact' })
    if (visibility === 'public') qb = qb.or(`deadline.is.null,deadline.gte.${today}`)
    if (deadlinesOnly) qb = qb.not('deadline', 'is', null).gte('deadline', today).order('deadline', { ascending: true })
    else qb = qb.order('created_at', { ascending: false })
    qb = qb.range(offset, offset + limit - 1)
    if (query) qb = qb.ilike('title', `%${query.replace(/[%_\\]/g, '\\$&')}%`)
    if (type) qb = qb.eq('type_id', findType(c.types, type).id)
    if (visibility !== 'all') qb = qb.eq('is_public', visibility === 'public')
    if (tag) {
      const t = c.tags.find((x) => x.slug === slug(tag))
      const ids = t ? q(await sb.from('resource_tags').select('resource_id').eq('tag_id', t.id)).map((x: Row) => x.resource_id) : []
      if (!ids.length) return { total: 0, items: [] }
      qb = qb.in('id', ids)
    }
    const { data, error, count } = await qb
    if (error) throw new UserError(error.message)
    return { total: count, items: (data as Row[]).map((r) => shape(c, r)) }
  }))

  server.registerTool('get_resource', { title: 'Get resource', description: 'Get one resource by id.', inputSchema: z.object({ id: z.string() }), annotations: RO },
    wrap(async ({ id }) => shape(await ctx(), await getRow(id))))

  server.registerTool('create_resource', {
    title: 'Create resource', description: 'Add a resource. Tip: call fetch_metadata first for the title, type and image.',
    inputSchema: z.object({ url: z.string(), title: z.string().min(1), type: z.string().describe('Type name, e.g. Website'), tags: tagsArg.default([]), isPublic: z.boolean().default(true), imageUrl: z.string().optional(), deadline: deadlineArg }),
  }, wrap(async (a) => {
    if (!isHttp(a.url)) throw new UserError('URL must start with http:// or https://')
    if (a.imageUrl && !isHttp(a.imageUrl)) throw new UserError('imageUrl must be http(s).')
    validateDeadline(a.deadline)
    const c = await ctx(), type = findType(c.types, a.type)
    const dup = q(await sb.from('resources').select('id,title').eq('url', a.url).limit(1))
    if (dup.length) throw new UserError(`A resource with this URL already exists: "${dup[0].title}" (${dup[0].id}).`)
    const tags = await ensureTags(c, a.tags)
    const row = q(await sb.from('resources').insert({ title: clean(a.title), url: a.url, type_id: type.id, image_path: a.imageUrl ?? null, is_public: a.isPublic, deadline: a.deadline ?? null }).select('id').single())
    await setTags(row.id, tags)
    return shape(c, await getRow(row.id))
  }))

  server.registerTool('update_resource', {
    title: 'Update resource', description: 'Change fields of a resource. Omitted fields are unchanged. Passing tags replaces the whole tag list.',
    inputSchema: z.object({ id: z.string(), title: z.string().optional(), url: z.string().optional(), type: z.string().optional(), tags: tagsArg.optional(), isPublic: z.boolean().optional(), deadline: deadlineArg }),
  }, wrap(async (a) => {
    const c = await ctx(); await getRow(a.id)
    const patch: Row = {}
    if (a.title !== undefined) { if (!clean(a.title)) throw new UserError('Title cannot be empty.'); patch.title = clean(a.title) }
    if (a.url !== undefined) { if (!isHttp(a.url)) throw new UserError('URL must start with http:// or https://'); patch.url = a.url }
    if (a.type !== undefined) patch.type_id = findType(c.types, a.type).id
    if (a.isPublic !== undefined) patch.is_public = a.isPublic
    if (a.deadline !== undefined) { validateDeadline(a.deadline); patch.deadline = a.deadline }
    const tags = a.tags ? await ensureTags(c, a.tags) : null
    if (Object.keys(patch).length) q(await sb.from('resources').update(patch).eq('id', a.id))
    if (tags) await setTags(a.id, tags)
    return shape(c, await getRow(a.id))
  }))

  server.registerTool('set_resource_image', {
    title: 'Set resource image', description: 'Set, replace or remove a resource image. store=true (default) downloads it into the Supabase bucket; store=false keeps the link. imageUrl=null removes the image.',
    inputSchema: z.object({ id: z.string(), imageUrl: z.string().nullable(), store: z.boolean().default(true) }),
  }, wrap(async ({ id, imageUrl, store }) => {
    const c = await ctx(), old = (await getRow(id)).image_path as string | null
    let path: string | null = null
    if (imageUrl) { if (!isHttp(imageUrl)) throw new UserError('imageUrl must be http(s).'); path = store ? await storeImage(imageUrl) : imageUrl }
    q(await sb.from('resources').update({ image_path: path }).eq('id', id))
    if (old !== path) await removeStored(old).catch(() => {})
    return shape(c, await getRow(id))
  }))

  server.registerTool('delete_resource', {
    title: 'Delete resource', description: 'Permanently delete a resource and its stored image. Requires confirm=true; ask the user first.',
    inputSchema: z.object({ id: z.string(), confirm: z.literal(true) }), annotations: DEL,
  }, wrap(async ({ id }) => {
    const r = await getRow(id)
    q(await sb.from('resources').delete().eq('id', id))
    await removeStored(r.image_path).catch(() => {})
    return `Deleted "${r.title}".`
  }))

  server.registerTool('bulk_update_resources', {
    title: 'Bulk update resources', description: 'Apply one change to many resources: add/remove tags, set visibility or type.',
    inputSchema: z.object({ ids: z.array(z.string()).min(1).max(200), addTags: z.array(z.string()).optional(), removeTags: z.array(z.string()).optional(), isPublic: z.boolean().optional(), type: z.string().optional() }),
  }, wrap(async (a) => {
    const c = await ctx()
    const found = q(await sb.from('resources').select('id').in('id', a.ids))
    if (found.length !== new Set(a.ids).size) throw new UserError('One or more ids do not exist; nothing was changed.')
    const add = await ensureTags(c, a.addTags ?? [])
    const rem = (a.removeTags ?? []).map((n) => c.tags.find((t) => t.slug === slug(n))).filter(Boolean) as Row[]
    const patch: Row = {}
    if (a.isPublic !== undefined) patch.is_public = a.isPublic
    if (a.type) patch.type_id = findType(c.types, a.type).id
    if (Object.keys(patch).length) q(await sb.from('resources').update(patch).in('id', a.ids))
    if (add.length) q(await sb.from('resource_tags').upsert(a.ids.flatMap((rid) => add.map((t) => ({ resource_id: rid, tag_id: t.id }))), { onConflict: 'resource_id,tag_id', ignoreDuplicates: true }))
    if (rem.length) q(await sb.from('resource_tags').delete().in('resource_id', a.ids).in('tag_id', rem.map((t) => t.id)))
    if (!Object.keys(patch).length) q(await sb.from('resources').update({ updated_at: new Date().toISOString() }).in('id', a.ids))
    return `Updated ${a.ids.length} resources.`
  }))

  server.registerTool('fetch_metadata', {
    title: 'Fetch URL metadata', description: 'Fetch title, image and suggested type for a URL (YouTube via oEmbed, other pages via Open Graph). Saves nothing.',
    inputSchema: z.object({ url: z.string() }), annotations: { ...RO, openWorldHint: true },
  }, wrap(({ url }) => fetchMetadata(url)))

  server.registerTool('list_tags', { title: 'List tags', description: 'List all tags with resource counts.', inputSchema: z.object({}), annotations: RO },
    wrap(async () => {
      const c = await ctx(), links = q(await sb.from('resource_tags').select('tag_id')) as Row[]
      return c.tags.map((t) => ({ id: t.id, name: t.name, resources: links.filter((l) => l.tag_id === t.id).length }))
    }))

  server.registerTool('create_tag', { title: 'Create tag', description: 'Create a tag.', inputSchema: z.object({ name: z.string().min(1) }) },
    wrap(async ({ name }) => {
      const c = await ctx(), n = clean(name)
      if (c.tags.some((t) => t.slug === slug(n))) throw new UserError('That tag already exists.')
      return q(await sb.from('tags').insert({ name: n }).select('id,name').single())
    }))

  server.registerTool('rename_tag', { title: 'Rename tag', description: 'Rename a tag everywhere it is used.', inputSchema: z.object({ name: z.string(), newName: z.string().min(1) }) },
    wrap(async ({ name, newName }) => {
      const c = await ctx(), t = c.tags.find((x) => x.slug === slug(name)), n = clean(newName)
      if (!t) throw new UserError(`No tag "${name}".`)
      if (c.tags.some((x) => x.slug === slug(n) && x.id !== t.id)) throw new UserError('A tag with that name already exists.')
      return q(await sb.from('tags').update({ name: n }).eq('id', t.id).select('id,name').single())
    }))

  server.registerTool('delete_tag', { title: 'Delete tag', description: 'Delete a tag and unlink it from all resources (resources are kept). Requires confirm=true.', inputSchema: z.object({ name: z.string(), confirm: z.literal(true) }), annotations: DEL },
    wrap(async ({ name }) => {
      const c = await ctx(), t = c.tags.find((x) => x.slug === slug(name))
      if (!t) throw new UserError(`No tag "${name}".`)
      q(await sb.from('tags').delete().eq('id', t.id))
      return `Deleted tag "${t.name}".`
    }))

  server.registerTool('list_types', { title: 'List resource types', description: 'List resource types with usage counts and allowed icon names.', inputSchema: z.object({}), annotations: RO },
    wrap(async () => {
      const c = await ctx(), rows = q(await sb.from('resources').select('type_id')) as Row[]
      return { allowedIcons: ICONS, types: c.types.map((t) => ({ id: t.id, name: t.name, icon: t.icon, resources: rows.filter((r) => r.type_id === t.id).length })) }
    }))

  server.registerTool('create_type', { title: 'Create resource type', description: 'Create a resource type.', inputSchema: z.object({ name: z.string().min(1), icon: z.enum(ICONS).default('bookmark') }) },
    wrap(async ({ name, icon }) => {
      const c = await ctx(), n = clean(name)
      if (c.types.some((t) => t.slug === slug(n))) throw new UserError('That type already exists.')
      return q(await sb.from('resource_types').insert({ name: n, icon }).select('id,name,icon').single())
    }))

  server.registerTool('update_type', { title: 'Update resource type', description: 'Rename a type or change its icon.', inputSchema: z.object({ type: z.string(), newName: z.string().optional(), icon: z.enum(ICONS).optional() }) },
    wrap(async ({ type, newName, icon }) => {
      const c = await ctx(), t = findType(c.types, type), patch: Row = {}
      if (newName) { if (c.types.some((x) => x.slug === slug(newName) && x.id !== t.id)) throw new UserError('A type with that name exists.'); patch.name = clean(newName) }
      if (icon) patch.icon = icon
      if (!Object.keys(patch).length) throw new UserError('Nothing to change.')
      return q(await sb.from('resource_types').update(patch).eq('id', t.id).select('id,name,icon').single())
    }))

  server.registerTool('delete_type', { title: 'Delete resource type', description: 'Delete an unused type. Types in use cannot be deleted. Requires confirm=true.', inputSchema: z.object({ type: z.string(), confirm: z.literal(true) }), annotations: DEL },
    wrap(async ({ type }) => {
      const c = await ctx(), t = findType(c.types, type)
      const { count, error } = await sb.from('resources').select('id', { count: 'exact', head: true }).eq('type_id', t.id)
      if (error) throw new UserError(error.message)
      if (count) throw new UserError(`${count} resource(s) use "${t.name}". Reassign them with bulk_update_resources first.`)
      q(await sb.from('resource_types').delete().eq('id', t.id))
      return `Deleted type "${t.name}".`
    }))

  server.registerTool('export_library', { title: 'Export library', description: 'Return all resources, tags and types as JSON (backup).', inputSchema: z.object({}), annotations: RO },
    wrap(async () => {
      const c = await ctx(), { data, error } = await sb.from('resources').select(SEL).order('created_at', { ascending: false })
      if (error) throw new UserError(error.message)
      return { types: c.types, tags: c.tags, resources: (data as Row[]).map((r) => shape(c, r)) }
    }))

  return server
}

Deno.serve(
  pipeline(
    // 1. OAuth discovery for MCP clients  2. verify the user's token and scope a client to them (RLS applies)
    [withOAuthProtectedResource(), withSupabase({ auth: 'user' })],
    async (req, { supabase }) => {
      // Fresh server per request: Edge Functions are stateless
      const handler = createMcpHandler(() => buildServer(supabase))
      return handler.fetch(req)
    },
  ),
)
