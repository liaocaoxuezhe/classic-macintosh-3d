# 复古机房 · Retro Computer Lab

用 Three.js 搭建的经典苹果电脑展台。两台主角是半透明蓝色的 iMac G3 和米色的 Macintosh Color Classic。可以转动视角、给电脑开机，再用模型上的键盘和鼠标操作屏幕里的便笺。

[在线体验](https://macintosh.liaocaoxuezhe.com/)

![iMac G3 与 Macintosh Color Classic](macintosh-share-v1.jpg)

## 本地运行

在仓库根目录执行：

```sh
python3 -m http.server 4186 --bind 127.0.0.1
```

在支持 WebGL 2 的浏览器打开 http://127.0.0.1:4186/ 。Three.js 和材质均随项目提供。

## 许可

项目原创代码采用 [MIT 许可证](LICENSE)。Three.js 及其附属模块的许可见 [vendor/LICENSE](vendor/LICENSE)。照片材质、封面及画面中的品牌标识保留各自权利人的权利。
