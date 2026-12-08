<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# 750 作战台 · 四川新高考物化生提分工作台

面向四川新高考二卷（语数英全国二卷 + 物理教科版 + 化生人教版）的全科知识链、教材映射、真题特训、错题回炉与分数规划本地工作台（兼容旧仓库目录名 `gk600`）。

## Run Locally

**Prerequisites:** Node.js

1. Install dependencies:
   `npm install`
2. Run the app:
   `npm run dev`
3. Build for production:
   `npm run build && npm run start`

## 提交前自检

每次修改后运行完整检查链路（含代码规范、严格类型校验、单元测试与交互测试、真题库完整性校验、生产构建）：

```bash
npm run ci
```

等效分步命令：`npm run lint && npx tsc --noEmit && npm run test && npm run verify:bank && npm run build`。
