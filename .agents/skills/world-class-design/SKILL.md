---
name: world-class-design
description: Create or redesign distinctive product interfaces, landing pages, and interactive experiences that escape generic AI aesthetics through divergent exploration, art direction, independent visual critique, and disciplined polish. Use for ambitious visual design and frontend work; not for minor styling fixes or strict reproduction of an existing design.
---

# World-Class Design

Create a memorable, coherent experience—not merely a competent screen. Treat visual design as the shaping of a feeling in service of a product goal. Models naturally converge on familiar layouts and broadly acceptable choices; deliberately move beyond those defaults, then use evidence and judgment to converge.

Preserve the user's product requirements, platform constraints, brand assets, accessibility needs, and authorization boundaries. Boldness applies to the design, not to changing scope or removing essential function.

## Establish the design target

Before designing, identify or infer:

- The user's goal, audience, primary action, and essential content.
- The intended feeling and the one idea the experience should make memorable.
- Platform, responsive states, implementation constraints, and existing brand language.
- Any references the user supplied. Treat them as a quality bar and vocabulary, not as compositions to copy.

Ask only when a missing answer would materially change the result. Otherwise state concise assumptions and proceed.

## Discover: go broad before deep

Generate several genuinely different creative directions before committing. Vary the underlying concept, information structure, spatial rhythm, typography, palette, interaction model, and material treatment—not just surface colors.

To resist default patterns, create an external seed such as a long random alphanumeric string. Privately interpret its rhythms, repetitions, breaks, or numerical associations as creative constraints. Never display the seed in the product. A seed is a provocation, not a substitute for judgment.

For each promising direction, write a compact design thesis containing:

- The emotional promise and central visual metaphor.
- Two or three signature choices that make it recognizable.
- The familiar conventions it will deliberately avoid or bend.
- How the concept improves the product's actual use rather than merely decorating it.

Prefer ambitious, specific directions over adjective piles. If all directions could share the same wireframe, diverge again. Let the user steer when they are present; their reactions—especially dislikes—are high-value taste data.

## Define: turn a direction into an identity

Choose the direction with the strongest combination of product fit, emotional impact, distinctiveness, and feasibility. Make its design logic explicit, then apply it consistently to hierarchy, type, color, spacing, imagery, motion, controls, and states.

Anchor abstract language with strong visual references when possible. Use screenshots, moodboards, concept art, or comparable products to establish a quality bar. Extract principles such as density, geometry, contrast, rhythm, and materiality; do not imitate identifiable layouts or proprietary assets.

Use generated imagery when a bespoke visual can carry meaning that CSS, icons, or stock imagery cannot. Use generated video or motion only when time, transformation, or atmosphere is central to the concept. Media must support hierarchy and remain usable under loading, reduced-motion, and small-screen conditions.

## Build and inspect the rendered result

Implement the strongest direction as a coherent experience. Reuse the project's framework and design system when present. Inspect the actual rendered output at representative viewport sizes; never judge visual quality from source code alone.

When independent agents are explicitly available and authorized, separate the roles:

1. The implementer captures the current design as screenshots.
2. A critic receives a fresh context containing the screenshots, product goal, and reference baseline—but not the source code, implementation effort, previous rationale, or earlier critique.
3. The critic identifies the largest gap between the intended aesthetic and top-studio execution, then gives concise, prioritized changes and a score out of 10.
4. The implementer fixes the highest-impact issues and re-renders.

Keep the critic prompt stable across iterations. Never reveal a target score to the critic. Limit the first pass to two critique cycles; continue only when scores and observable quality are converging. If no independent agent is available, perform a fresh screenshot-only critique after deliberately setting aside implementation context.

For the full rubric and critic prompt, read [references/visual-critique.md](references/visual-critique.md).

## Deliver: subtract, normalize, verify

Once the identity is clear, improve quality mainly by removal and refinement:

- Remove decoration, containers, labels, copy, effects, and repeated explanations that do not aid comprehension, action, trust, or the central feeling.
- Replace gratuitous custom controls with strong platform-native or system components when they work better.
- Eliminate common AI tells: purple-blue gradients by default, indiscriminate glass cards, excessive rounded containers, glow everywhere, decorative pills, random highlight colors, fake metrics, filler testimonials, repetitive headings, verbose microcopy, and motion without purpose.
- Tighten type scale, alignment, spacing rhythm, optical balance, image crops, interaction states, and transitions.
- Preserve intentional asymmetry or rule-breaking when it strengthens the concept; polish should not average the design back into blandness.

Verify responsive behavior, keyboard navigation, contrast, reduced motion, loading and error states, and content realism. Make the primary action unmistakable. Report the chosen thesis, the most consequential refinements, and any remaining tradeoffs.

## Completion bar

Complete the work when the rendered experience:

- Has a distinct identity that can be described without generic adjectives.
- Serves the user's goal and keeps essential interactions clear.
- Holds together from composition down to small details.
- Contains no element that exists only because AI tends to add it.
- Has been visually inspected, not merely compiled.

Do not chase a score indefinitely. A critic score is a diagnostic signal; the user's goals, observable quality, and proportional iteration cost are the final authority.
