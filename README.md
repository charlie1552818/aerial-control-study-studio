# Aerial Control Study Studio

多旋翼无人机非马尔可夫在线适应与双臂空中操作证明及全文献交互题库。

## 题库与原件结构

- 四篇初稿主论文与专题报告：P01 为 T-RO 合并论文，P02 为方向 A 非马尔可夫潜记忆可微仿真论文，P03 为方向 B 双臂耦合学习与无源 WB-INDI 及 NMPC 论文，P04 为灰盒系统辨识报告。
- 七份作者与高校官方公开的经典教材与讲义：T01 至 T07 涵盖 Rawlings-Mayne-Diehl MPC、Sontag 数学控制与 ISS、Murray-Li-Sastry 机器人操作数学导论、Tsukamoto-Chung-Slotine 收缩理论教程、Diehl-Gros 数值最优控制以及 Pillonetto-Ljung 深度系统辨识综述，同时附带广工图书馆纸质馆藏索书号与电子教材平台对照信息。
- 二十七篇本地已下载并核验的参考文献：R01 至 R27 全部转写为带原文页码与区域高亮溯源的题目。
- 全部 38 份 PDF 文档均以 AES-256-GCM 加密后存放于 `public/docs-enc/papers/`，访问时在浏览器内存解密渲染，仓库中不包含明文 PDF 与访问密码。

## 本地开发与校验

```powershell
npm install
npm run verify:katex
npm run build
npm run preview
```
