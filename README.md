# 行李清单 PWA

## 本地运行

```bash
npm install
npm run dev
```

浏览器打开 http://localhost:5173

## 部署到 Vercel（5分钟）

### 方法一：GitHub + Vercel（推荐，支持后续更新）

1. 把这个文件夹上传到 GitHub（新建一个仓库，把所有文件拖进去）
2. 打开 [vercel.com](https://vercel.com)，用 GitHub 账号登录
3. 点 **Add New Project** → 选择刚才的仓库
4. 框架会自动识别为 Vite，直接点 **Deploy**
5. 等约 1 分钟，得到一个 `xxx.vercel.app` 链接

### 方法二：直接拖拽（最快，适合一次性部署）

1. 先在本地运行 `npm install && npm run build`，会生成 `dist/` 文件夹
2. 打开 [vercel.com/new](https://vercel.com/new)
3. 把 `dist/` 文件夹直接拖到页面上
4. 部署完成，得到链接

## 添加到手机主屏幕（PWA）

部署后，用手机浏览器打开链接：
- **iOS Safari**：点底部分享按钮 → "添加到主屏幕"
- **Android Chrome**：点右上角菜单 → "添加到主屏幕"

添加后图标会出现在桌面，体验和 App 一致，离线也可以使用。

## 文件结构

```
├── index.html          # 入口页面
├── vite.config.js      # 构建配置（含 PWA 插件）
├── vercel.json         # Vercel 路由配置
├── package.json        # 依赖
├── public/
│   └── icons/          # App 图标 (192px, 512px)
└── src/
    ├── main.jsx        # React 入口
    └── App.jsx         # 主应用（行李清单全部逻辑）
```
