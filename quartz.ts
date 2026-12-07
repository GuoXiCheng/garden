import { loadQuartzConfig, loadQuartzLayout } from "./quartz/plugins/loader/config-loader"
import { HomeGraph, SidebarGraph } from "./quartz/components/ContentGraph"

const config = await loadQuartzConfig()
export default config
const defaultLayout = await loadQuartzLayout()
export const layout = await loadQuartzLayout({
  defaults: {
    beforeBody: [HomeGraph, ...(defaultLayout.defaults.beforeBody ?? [])],
    right: [SidebarGraph, ...(defaultLayout.defaults.right ?? [])],
  },
})
