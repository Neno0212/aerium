# AERIUM · 机场博物馆

**[从地球出发](https://neno0212.github.io/aerium/)**　·　[新千岁沙盘](https://neno0212.github.io/aerium/#CTS)　·　[翻开新千岁图册](https://neno0212.github.io/aerium/#CTS/album)

在新千岁下飞机，先看见机翼下的雪。往上走几层，经过像商场一样的中庭，就能找到 Snow Miku 的店。

AERIUM 把九座机场的建筑轮廓、跑道和旅行笔记收进一本可以转动、翻阅的图鉴。打开首页，东亚的灯光正在眼前缓缓移动。点地图上的机场牌，走进对应的航站楼沙盘。

| 东亚 · 夜间地球 | 新千岁 · 日光沙盘 |
| :---: | :---: |
| ![铺满画面的东亚海岸线与城市灯火渲染图](docs/earth.png) | ![新千岁机场弧形候机楼、连接楼与停机坪的渲染图](docs/new-chitose.png) |

两幅预览均由项目渲染。建筑数据 © [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)，海岸线与城市点来自 [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/)。

## 打开图鉴

[下载 ZIP](https://github.com/Neno0212/aerium/archive/refs/heads/main.zip)，完整解压后，用现代浏览器打开 `index.html`。无需账号、安装依赖或构建。沙盘、地图、笔记和收录的照片可离线查看，访问外部原作需要联网。

| 想去哪里 | 操作 |
| --- | --- |
| 夜间地球 | 打开首页或 `#earth`，左右拖动，或用东亚、欧洲、北美快速定位。点机场牌进入沙盘。同城机场各有一个按钮。选择「暂停自转」可停下。系统开启「减少动态效果」时默认静止。 |
| 新千岁候机楼 | 拖动沙盘改变视角，切换「日光」与「夜航」。点击楼群或「翻开实景图册」进入图册。 |
| 新千岁图册 | 左右滑动、按方向键或点箭头翻页。扉页可选「看全图」。第 02 至 05 页提供原作链接。 |
| 国内线大厅与 Snow Miku | 在楼层笔记中打开 2F 中央广场和 4F Snow Miku Sky Town 的摄影原作。 |
| 返回与分享 | 在沙盘选择「返回地球」，或按 Esc 逐层返回。页面地址加 `#HAM` 可直达汉堡，加 `#CTS/album` 可直达新千岁图册。 |
| 另一座机场 | 在地球上点机场代码，或在「机场目录」里按同一比例对照航站楼。 |

图鉴收录 **CTS** 新千岁、**HAM** 汉堡、**ORD** 芝加哥奥黑尔、**HND** 东京羽田、**NRT** 东京成田、**IST** 伊斯坦布尔、**ICN** 首尔仁川、**PVG** 上海浦东与 **SHA** 上海虹桥。

## 导视与地图

机场三字代码使用 Barlow Semi Condensed，中文使用系统黑体。地球上的时钟按机场所在时区换算，遵循当地夏令时规则。连线代表馆藏机场之间的大圆弧，灯光为艺术示意，均不提供实时航班信息。

## 本地开发与测试

也可以从仓库根目录启动静态服务器。

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

浏览器打开 [近景地球](http://127.0.0.1:8000/) 或 [新千岁沙盘](http://127.0.0.1:8000/#CTS)。地球使用 WebGL，显卡加速不可用时使用 Canvas 2D。机场图纸用 SVG 绘制。沙盘视角、光照和图册进度可在当前标签页的 `sessionStorage` 中保存。直接打开首页总是从地球开始，禁用存储仍可浏览。

使用 Node.js 20 或更新版本执行测试，无需安装第三方包。

```sh
node --test tests/atlas.test.cjs
```

测试覆盖本地资源、九座机场的昼夜渲染与平面图、地球投影及自转、图册翻页和目录切换。交互测试使用模拟的浏览器对象。

| 目录 | 内容 |
| --- | --- |
| [data](data/) | 航站楼、跑道、海岸线和城市数据。旅行笔记与来源见 [catalog.js](data/catalog.js)。 |
| [src](src/) | 沙盘、SVG 图纸、地球投影与界面交互。 |
| [styles](styles/) | 图鉴与楼层笔记的版式。 |
| [assets](assets/) | 站点图标、导视字体与许可、竖屏地图和已收录的照片。 |

## GitHub Pages 发布

站点从 `gh-pages` 分支的根目录发布。开发分支为 `main`。更新 `main` 后，在本地确认版本并通过测试，再用 `git push origin main:gh-pages` 发布。可在 [Actions](https://github.com/Neno0212/aerium/actions) 查看部署结果。

## 作品与许可

本项目供非商业欣赏。唯一随仓库收录的实景照《落地札幌新千岁机场》© Yang Zhang，按作者站点的 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) 许可使用。其他摄影作品均只提供链接。请参阅 [素材与许可](CREDITS.md) 中的逐项署名、出处与使用条件。

场地数据按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 分发。建筑高度、屋面、停放的飞机和城市灯光为艺术示意，地图快照不用于导航。
