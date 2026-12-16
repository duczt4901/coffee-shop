# World-Class Design

[中文](#中文介绍) · [English](#english)

## 效果展示 / Showcase

以下页面均由同一套 Skill 原则驱动，但在概念、构图、字体、色彩和产品语境上刻意保持差异。截图来自浏览器中的真实渲染结果，而非图像模型生成的界面概念图。

### 01 · Deep-space mission / 深空任务控制

> Test prompt: Design an immersive landing page for a deep-space observatory. Make scientific telemetry feel mysterious rather than technical.

![Deep-space observatory interface](assets/showcase-orbit.jpg)

### 02 · Object atelier / 产品工作室

> Test prompt: Design a collection page for a small atelier creating tactile household objects. It should feel editorial, physical, and quietly unconventional.

![Editorial object atelier interface](assets/showcase-atelier.jpg)

### 03 · Quiet weather / 安静天气工作台

> Test prompt: Design a weather dashboard that reduces anxiety. Make the forecast feel like a calm field report, not a data-heavy utility.

![Quiet weather dashboard interface](assets/showcase-field.jpg)

The reproducible test fixture is available at [`examples/showcase.html`](examples/showcase.html). Add `?demo=orbit`, `?demo=atelier`, or `?demo=field` to switch directions.

## 中文介绍

`world-class-design` 是一个面向 Codex 和兼容 Agent 的设计 Skill，用于创建或重构具有鲜明个性、产品逻辑与完成度的界面、落地页和互动体验。

它解决的不是“让页面更漂亮”，而是 AI 设计中更根本的问题：语言模型天然倾向于选择安全、熟悉、能够讨好所有人的平均方案，因此经常生成相似的布局、渐变、卡片与空泛文案。这个 Skill 会主动把模型推出默认审美，再通过明确的设计方向、真实渲染检查、独立视觉批评与严格的减法完成收敛。

### 核心方法

- **Discover — 发散：** 借助外部随机种子探索真正不同的概念、布局、字体、色彩与交互方向，而不是只更换主题色。
- **Define — 定义：** 将选中的方向凝练成设计论点，并把同一套视觉逻辑贯彻到层级、排版、图像、动效和控件中。
- **Critique — 批评：** 让独立批评者只查看真实截图，以顶级设计工作室为质量基准，指出优先级最高的差距。
- **Deliver — 交付：** 主动删除无价值的容器、装饰、文案与特效，清除常见的“AI 味”，同时验证响应式、可访问性和实际使用状态。

### 适用场景

- 产品界面与 Web 应用
- 品牌落地页与互动叙事页面
- 现有产品的视觉重构
- 需要建立独特设计语言的前端项目

它不适用于像素级复刻已有设计，也不建议用于只需调整一个颜色或间距的微小修改。

### 使用方式

将本仓库复制到 Codex skills 目录，或把 `SKILL.md` 提供给支持 Skills 的 Agent。调用示例：

```text
Use $world-class-design to create a distinctive skills hub for AI agents.
```

视觉评审时，Skill 会按需读取 [`references/visual-critique.md`](references/visual-critique.md) 中的独立批评协议与评分标准。

---

## English

`world-class-design` is a design skill for Codex and compatible agents. It helps create or redesign product interfaces, landing pages, and interactive experiences with a distinct identity, strong product logic, and studio-level polish.

The goal is not simply to “make it look better.” It addresses a deeper problem in AI-generated design: language models naturally converge on safe, familiar choices that appeal to the average preference, producing recurring layouts, gradients, cards, and generic copy. This skill deliberately moves the model beyond those defaults, then converges through explicit art direction, rendered-output inspection, independent visual critique, and disciplined subtraction.

### Core method

- **Discover:** Use an external seed to explore meaningfully different concepts, structures, typography, palettes, and interaction models—not cosmetic variations of one template.
- **Define:** Turn the strongest direction into a clear design thesis and apply its logic consistently across hierarchy, type, imagery, motion, and controls.
- **Critique:** Have an independent critic judge screenshots against a top-studio quality bar and identify the highest-impact gaps.
- **Deliver:** Remove unnecessary containers, decoration, copy, and effects; eliminate common AI tells; verify responsive behavior, accessibility, and real product states.

### Best for

- Product interfaces and web applications
- Brand landing pages and interactive narratives
- Visual redesigns of existing products
- Frontend projects that need a distinctive design language

It is not intended for pixel-perfect reproduction of an existing design or minor one-off styling adjustments.

### Usage

Copy this repository into your Codex skills directory, or provide `SKILL.md` to a skill-compatible agent. Example invocation:

```text
Use $world-class-design to create a distinctive skills hub for AI agents.
```

During visual evaluation, the skill loads the independent critique protocol and scoring anchors from [`references/visual-critique.md`](references/visual-critique.md) when needed.

## Repository structure

```text
world-class-design/
├── SKILL.md
├── agents/openai.yaml
└── references/visual-critique.md
```

Inspired by Anshu Chimala’s design process described in [How to turn your AI into a world-class designer](https://www.lennysnewsletter.com/p/how-to-turn-your-ai-into-a-world).
