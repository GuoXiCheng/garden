import {
  drag,
  forceCenter,
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  select,
  zoom,
  type D3DragEvent,
  type D3ZoomEvent,
  type SimulationLinkDatum,
  type SimulationNodeDatum,
} from "d3"
import { simplifySlug, type FullSlug } from "../../util/path"
import { homeGraphData } from "../homeGraphData"

interface GraphNode extends SimulationNodeDatum {
  id: FullSlug
  title: string
}

interface GraphLink extends SimulationLinkDatum<GraphNode> {
  source: FullSlug | GraphNode
  target: FullSlug | GraphNode
}

let dispose: (() => void) | undefined
let generation = 0

document.addEventListener("prenav", () => {
  generation++
  dispose?.()
  dispose = undefined
})

document.addEventListener("nav", async () => {
  dispose?.()
  dispose = undefined
  const currentGeneration = ++generation
  const container = document.querySelector<HTMLElement>(".content-graph-home")
  const outer = container?.querySelector<HTMLElement>(".graph-outer")
  if (!container || !outer) return

  try {
    const slugs = new Set<string>(JSON.parse(container.dataset.contentGraphSlugs ?? "[]"))
    const index = await fetchData
    if (generation !== currentGeneration || !outer.isConnected) return
    const data = homeGraphData(index, slugs)
    const nodes: GraphNode[] = data.nodes
    const links: GraphLink[] = data.links

    outer.querySelector(".home-graph-svg")?.remove()
    const svg = select(outer)
      .insert("svg", ".global-graph-icon")
      .attr("class", "home-graph-svg")
      .attr("aria-label", "知识图谱")
    const layer = svg.append("g")
    const lines = layer.append("g").selectAll("line").data(links).join("line")
    const root = new URL("../", window.quartzStaticUrl)
    const labels = layer
      .append("g")
      .selectAll<SVGAElement, GraphNode>("a")
      .data(nodes)
      .join((enter) => enter.append<SVGAElement>("svg:a"))
      .attr("href", (node) => new URL(simplifySlug(node.id), root).href)
      .on("click", (event: MouseEvent, node) => {
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.ctrlKey ||
          event.metaKey ||
          event.shiftKey ||
          event.altKey ||
          !window.spaNavigate
        ) {
          return
        }
        event.preventDefault()
        window.spaNavigate(new URL(simplifySlug(node.id), root), false)
      })
    labels.append("circle").attr("r", 5)
    const text = labels
      .append("text")
      .attr("text-anchor", "middle")
      .attr("y", -11)
      .text((node) => node.title)
    const radii = new Map<FullSlug, number>()
    text.each(function (node) {
      radii.set(node.id, Math.max(55, this.getComputedTextLength() / 2 + 12))
    })

    const center = forceCenter<GraphNode>(outer.clientWidth / 2, outer.clientHeight / 2)
    const simulation = forceSimulation(nodes)
      .force("center", center)
      .force("charge", forceManyBody().strength(-250))
      .force(
        "collision",
        forceCollide<GraphNode>((node) => radii.get(node.id) ?? 55),
      )
      .force(
        "links",
        forceLink<GraphNode, GraphLink>(links)
          .id((node) => node.id)
          .distance(120),
      )
      .on("tick", () => {
        lines
          .attr("x1", (link) => (link.source as GraphNode).x ?? 0)
          .attr("y1", (link) => (link.source as GraphNode).y ?? 0)
          .attr("x2", (link) => (link.target as GraphNode).x ?? 0)
          .attr("y2", (link) => (link.target as GraphNode).y ?? 0)
        labels.attr("transform", (node) => `translate(${node.x ?? 0},${node.y ?? 0})`)
      })

    labels.call(
      drag<SVGAElement, GraphNode>()
        .on("start", (event: D3DragEvent<SVGAElement, GraphNode, GraphNode>, node) => {
          if (!event.active) simulation.alphaTarget(0.3).restart()
          node.fx = node.x
          node.fy = node.y
        })
        .on("drag", (event: D3DragEvent<SVGAElement, GraphNode, GraphNode>, node) => {
          node.fx = event.x
          node.fy = event.y
        })
        .on("end", (event: D3DragEvent<SVGAElement, GraphNode, GraphNode>, node) => {
          if (!event.active) simulation.alphaTarget(0)
          node.fx = null
          node.fy = null
        }),
    )
    svg.call(
      zoom<SVGSVGElement, unknown>()
        .scaleExtent([0.25, 4])
        .on("zoom", (event: D3ZoomEvent<SVGSVGElement, unknown>) => {
          layer.attr("transform", event.transform.toString())
        }),
    )

    const resize = new ResizeObserver(() => {
      center.x(outer.clientWidth / 2).y(outer.clientHeight / 2)
      simulation.alpha(0.3).restart()
    })
    resize.observe(outer)
    dispose = () => {
      resize.disconnect()
      simulation.stop()
      svg.remove()
    }
  } catch (error) {
    console.error("[HomeGraph] Failed to render graph:", error)
    const message = document.createElement("p")
    message.textContent = "知识图谱加载失败，请刷新页面重试。"
    outer.prepend(message)
  }
})
