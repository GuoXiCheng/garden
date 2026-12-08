import { HomeGraph as home, SidebarGraph as sidebar } from "./ContentGraph"
// @ts-expect-error inline scripts are bundled as strings
import script from "./scripts/homeGraph.inline"
import type { QuartzComponent } from "./types"

const css = `
  .content-graph > h3 { font-size: 1rem; margin: 0; }
  .content-graph .graph-outer {
    border: 1px solid var(--lightgray);
    border-radius: 5px;
    box-sizing: border-box;
    height: 250px;
    margin: 0.5em 0;
    overflow: hidden;
    position: relative;
  }
  .content-graph-home .graph-outer { height: min(65vh, 640px); min-height: 320px; }
  .content-graph .graph-container, .content-graph .global-graph-container { width: 100%; height: 100%; }
  .content-graph .home-graph-svg { width: 100%; height: 100%; touch-action: none; }
  .content-graph .home-graph-svg line { stroke: var(--lightgray); stroke-width: 1.5; }
  .content-graph .home-graph-svg circle { fill: var(--secondary); }
  .content-graph .home-graph-svg .graph-current circle { fill: var(--tertiary); }
  .content-graph .home-graph-svg text {
    fill: var(--dark);
    font: 14px var(--bodyFont);
    paint-order: stroke;
    stroke: var(--light);
    stroke-width: 4px;
    stroke-linejoin: round;
  }
  .content-graph .home-graph-svg a { cursor: pointer; }
  .content-graph .global-graph-icon, .content-graph .global-graph-close {
    position: absolute;
    top: 0.3rem;
    right: 0.3rem;
    border: 0;
    border-radius: 4px;
    background: var(--light);
    color: var(--dark);
    cursor: pointer;
    z-index: 1;
  }
  .content-graph .global-graph-icon {
    width: 24px;
    height: 24px;
    padding: 0.2rem;
    opacity: 0.5;
    background: transparent;
  }
  .content-graph .global-graph-close { font-size: 1.5rem; line-height: 1; }
  .content-graph .global-graph-icon:hover, .content-graph .global-graph-close:hover {
    background: var(--lightgray);
  }
  .content-graph .global-graph-dialog {
    position: fixed;
    width: 80vw;
    height: 80vh;
    max-width: none;
    max-height: none;
    padding: 0;
    overflow: hidden;
    border: 1px solid var(--lightgray);
    border-radius: 5px;
    background: var(--light);
  }
  .content-graph .global-graph-dialog::backdrop { background: #0006; backdrop-filter: blur(4px); }
  @media (max-width: 800px) { .content-graph .global-graph-dialog { width: 90vw; } }
`

function withGraphResources(graph: QuartzComponent): QuartzComponent {
  const component: QuartzComponent = (props) => graph(props)
  component.css = css
  component.afterDOMLoaded = script
  return component
}

export const HomeGraph = withGraphResources(home)
export const SidebarGraph = withGraphResources(sidebar)
