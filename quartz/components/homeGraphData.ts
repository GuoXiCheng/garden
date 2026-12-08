import { simplifySlug, type FullSlug } from "../util/path"
import type { ContentDetails } from "../plugins/types"

export function homeGraphData(
  index: Record<string, ContentDetails>,
  slugs: Set<string>,
  current?: string,
) {
  const nodes = Object.entries(index)
    .filter(([slug]) => slugs.has(slug))
    .map(([id, page]) => ({ id: id as FullSlug, title: page.title }))
  const bySimpleSlug = new Map(nodes.map((node) => [simplifySlug(node.id), node.id]))
  const links: { source: FullSlug; target: FullSlug }[] = []
  for (const node of nodes) {
    for (const target of index[node.id].links ?? []) {
      const targetId = bySimpleSlug.get(target)
      if (targetId && targetId !== node.id) links.push({ source: node.id, target: targetId })
    }
  }
  if (current === undefined) return { nodes, links }
  const currentId = bySimpleSlug.get(simplifySlug(current as FullSlug))
  if (!currentId) return { nodes: [], links: [] }
  const neighbours = new Set<FullSlug>([currentId])
  for (const link of links) {
    if (link.source === currentId) neighbours.add(link.target)
    if (link.target === currentId) neighbours.add(link.source)
  }
  return {
    nodes: nodes.filter((node) => neighbours.has(node.id)),
    links: links.filter((link) => neighbours.has(link.source) && neighbours.has(link.target)),
  }
}
