import { HomeGraph as graph } from "./ContentGraph"
// @ts-expect-error inline scripts are bundled as strings
import script from "./scripts/homeGraph.inline"
import type { QuartzComponent } from "./types"

export const HomeGraph: QuartzComponent = (props) => graph(props)

HomeGraph.css = [
  ...(Array.isArray(graph.css) ? graph.css : graph.css ? [graph.css] : []),
  `
  .content-graph-home .graph-outer > .graph-container { display: none; }
  .content-graph-home .home-graph-svg { width: 100%; height: 100%; touch-action: none; }
  .content-graph-home .home-graph-svg line { stroke: var(--lightgray); stroke-width: 1.5; }
  .content-graph-home .home-graph-svg circle { fill: var(--secondary); }
  .content-graph-home .home-graph-svg text {
    fill: var(--dark);
    font: 14px var(--bodyFont);
    paint-order: stroke;
    stroke: var(--light);
    stroke-width: 4px;
    stroke-linejoin: round;
  }
  .content-graph-home .home-graph-svg a { cursor: pointer; }
  `,
]
HomeGraph.beforeDOMLoaded = graph.beforeDOMLoaded
HomeGraph.afterDOMLoaded = `${graph.afterDOMLoaded}\n${script}`
