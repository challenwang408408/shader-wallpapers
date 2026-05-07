# Shader Wallpapers

5 个全屏交互式 WebGL shader 壁纸原型。每个壁纸都是 GPU 实时渲染的 fragment shader，支持鼠标跟随变形、点击扩散特效和键盘切换。

线上体验：https://challenwang.com/projects/shader-wallpapers/

## Wallpapers

- Aurora Drift：极光飘带，FBM 噪声叠加多层流动光带。
- Plasma Web：霓虹等离子膜，鼠标拖拽干涉纹路。
- Void Lattice：暗黑 Voronoi 晶格，点击产生碎裂涟漪。
- Liquid Chrome：液态金属流体，curl noise 搅动反射质感。
- Gravity Field：时空扭曲网格，鼠标作为引力井。

## Stack

- React
- TypeScript
- Vite
- Tailwind CSS
- WebGL / GLSL

## Run Locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

默认 build 使用根路径 `/`。如果要部署到子路径，可以通过环境变量指定：

```bash
VITE_BASE_PATH=/projects/shader-wallpapers/ npm run build
```

## Notes

这个项目来自一次 Claude Design 到生产代码的落地实验：保留 shader 的像素输出逻辑，用 React hooks 管理 WebGL 生命周期、uniform 传递、窗口 resize、点击状态和缩略图预览。
