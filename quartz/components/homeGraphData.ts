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
  const neighboursBySlug = new Map<FullSlug, Set<FullSlug>>()
  const addNeighbour = (source: FullSlug, target: FullSlug) => {
    let neighbours = neighboursBySlug.get(source)
    if (!neighbours) {
      neighbours = new Set()
      neighboursBySlug.set(source, neighbours)
    }
    neighbours.add(target)
  }
  for (const node of nodes) {
    for (const target of index[node.id].links ?? []) {
      const targetId = bySimpleSlug.get(target)
      if (targetId && targetId !== node.id) {
        links.push({ source: node.id, target: targetId })
        addNeighbour(node.id, targetId)
        addNeighbour(targetId, node.id)
      }
    }
  }
  if (current === undefined) return { nodes, links }
  const currentId = bySimpleSlug.get(simplifySlug(current as FullSlug))
  if (!currentId) return { nodes: [], links: [] }
  const connected = new Set<FullSlug>([currentId])
  const pending = [currentId]
  for (let i = 0; i < pending.length; i++) {
    for (const neighbour of neighboursBySlug.get(pending[i]) ?? []) {
      if (!connected.has(neighbour)) {
        connected.add(neighbour)
        pending.push(neighbour)
      }
    }
  }
  return {
    nodes: nodes.filter((node) => connected.has(node.id)),
    links: links.filter((link) => connected.has(link.source) && connected.has(link.target)),
  }
}
