import { Graph } from "@quartz-community/graph/components"
import type { QuartzComponent } from "./types"
import type { QuartzPluginData } from "../plugins/vfile"
import type { FilePath } from "../util/path"

const homeGraph = Graph({
  localGraph: { depth: -1, showTags: false },
  globalGraph: { showTags: false },
})
const sidebarGraph = Graph({
  localGraph: { showTags: false },
  globalGraph: { showTags: false },
})

export function contentGraphSlugs(sourceFiles: FilePath[], allFiles: QuartzPluginData[]) {
  const sourcePaths = new Set(sourceFiles)
  return allFiles.flatMap((file) =>
    file.slug &&
    file.relativePath &&
    file.relativePath !== "index.md" &&
    sourcePaths.has(file.relativePath) &&
    file.unlisted !== true
      ? [file.slug]
      : [],
  )
}

function graphComponent(home: boolean): QuartzComponent {
  const graph: QuartzComponent = home ? homeGraph : sidebarGraph
  if (typeof graph.afterDOMLoaded !== "string") {
    throw new Error("The graph plugin must provide its browser script")
  }
  const component: QuartzComponent = (props) => {
    if ((props.fileData.slug === "index") !== home) return null
    return (
      <div
        class={home ? "content-graph content-graph-home" : "content-graph"}
        data-content-graph-slugs={JSON.stringify(
          contentGraphSlugs(props.ctx.allFiles, props.allFiles),
        )}
      >
        {graph(props)}
      </div>
    )
  }
  component.css = [
    ...(Array.isArray(graph.css) ? graph.css : graph.css ? [graph.css] : []),
    ".content-graph-home .graph-outer { height: min(65vh, 640px); min-height: 320px; }",
  ]
  component.beforeDOMLoaded = graph.beforeDOMLoaded
  // Scope the plugin's documented fetchData input to source-backed pages without changing search.
  component.afterDOMLoaded = `
    ((contentIndex) => {
      const fetchData = {
        then(resolve, reject) {
          return contentIndex.then((index) => {
            const container = document.querySelector("[data-content-graph-slugs]");
            if (!container) throw new Error("Content graph source list is missing");
            const slugs = new Set(JSON.parse(container.dataset.contentGraphSlugs));
            return Object.fromEntries(Object.entries(index).filter(([slug]) => slugs.has(slug)));
          }).then(resolve, reject);
        }
      };
      ${graph.afterDOMLoaded}
    })(fetchData);
  `
  return component
}

export const HomeGraph = graphComponent(true)
export const SidebarGraph = graphComponent(false)
