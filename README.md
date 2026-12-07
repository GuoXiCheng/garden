# 数字花园

The homepage displays a graph of published, source-backed pages in `content/`. The homepage
itself and generated folder and tag pages are excluded. Node titles are visible by default; drag
nodes or zoom the graph to explore it. Edit `content/index.md` to change the homepage title or text.

## GitHub Pages 部署

在仓库的 **Settings → Pages → Build and deployment** 中，将 Source 设为
**GitHub Actions**。推送或合并到 `main` 后，工作流会自动构建并部署站点，也可在
Actions 页面手动运行。

站点已在 `quartz.config.yaml` 中配置域名 `garden.guoxicheng.top`。使用该域名时，
还需在 GitHub Pages 设置中配置自定义域名，并正确设置 DNS。
