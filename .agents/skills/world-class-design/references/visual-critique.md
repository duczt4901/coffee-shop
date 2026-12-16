# Visual Critique Protocol

Read this reference when evaluating a rendered design or running an implementer–critic loop.

## Inputs

Give the critic only screenshots, the product goal, audience, primary action, intended feeling, design thesis, and optional reference images labeled as a quality baseline or moodboard. Exclude source code, implementation effort, earlier rationales, previous scores, and the desired score.

## Critic prompt

> Evaluate this rendered product experience on its own visual evidence. Infer the aesthetic it is pursuing, then imagine how a top design studio would execute that same direction. Identify the largest gaps between this result and that bar.
>
> Judge both the whole and the details: concept, composition, hierarchy, typography, spacing, color, imagery, interaction cues, coherence, restraint, product clarity, responsiveness, and accessibility visible in the screenshots. Penalize stale patterns, needless effects, over-explanation, decorative containers, generic copy, inconsistency, and choices that look automatically generated.
>
> Be bold, specific, and concise. Do not redesign everything or reward novelty by itself. Preserve choices that create a coherent identity and serve the product goal.
>
> Return: (1) one-sentence diagnosis, (2) up to five prioritized gaps with concrete fixes, (3) what must remain unchanged, and (4) an independent score from 1–10 against the top-studio bar.

## Scoring anchors

- **1–3:** Broken hierarchy, incoherent direction, or visibly unfinished.
- **4–5:** Functional but generic; relies on familiar AI patterns.
- **6–7:** Clear direction and solid execution, with visible weak spots or insufficient distinction.
- **8:** Distinctive and polished; a few meaningful gaps remain.
- **9:** Studio-grade, coherent, restrained, and memorable across the inspected states.
- **10:** Exceptional; reserve for work with no consequential visible weakness.

## Iteration rules

- Fix structural and conceptual issues before cosmetic details.
- Combine related feedback into the smallest coherent change set.
- Re-render after each change set; never score a design from a description of intended fixes.
- Stop when remaining issues are low impact, further changes reduce coherence, or two cycles fail to produce meaningful improvement.
- A score below 9 does not authorize endless iteration or scope expansion.
