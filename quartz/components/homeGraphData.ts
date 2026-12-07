import { simplifySlug, type FullSlug } from "../util/path"
import type { ContentDetails } from "../plugins/types"

export function homeGraphData(index: Record<string, ContentDetails>, slugs: Set<string>) {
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
  return { nodes, links }
}
