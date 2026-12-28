# Learning Design Framework

This guide helps contributors write clear, hands-on **Modules**, **Lessons**, **Widgets**, **Knowledge Checks**, and **Applied Challenges** for Audio Academy. Keep every concept DAW-agnostic, grounded in [`GLOSSARY.md`](../GLOSSARY.md), and written for a human **Learner** rather than filled out like a worksheet.

All eight instructional qualities below should be present in cohesive **Lessons**, woven naturally into the prose and interactions instead of announced with template headings such as "Think first", "What-if", "So what / Now what", or "Pause & reflect".

---

## 1. Complete Coverage (5W's + H)

Make sure **Learners** never hit an unstated gap. Where relevant, let the prose naturally clarify:

| Element | What it clarifies | DAW-agnostic example (*Gain Staging*) |
| --- | --- | --- |
| **Who** | Who makes the decision or is affected | The mix engineer balancing levels across a signal chain |
| **What** | The core concept or action | Setting healthy signal levels between the noise floor and `0 dBFS` |
| **Where** | Context, environment, or signal position | Any digital mixer, plugin chain, or hardware bus |
| **When** | Timing, sequence, or conditions | Before adding heavy EQ, compression, or saturation |
| **Why** | Purpose and reasoning | Avoids accidental clipping while preserving headroom and dynamic range |
| **How** | Process, mechanism, or method | Adjust input gain so peaks hover around nominal targets below the ceiling |

Skip an element only when it genuinely does not apply.

## 2. Depth and Real-World Consequences

Once the core concept is clear, show what happens when assumptions break and explain why the decision matters in real mixing work. Blend failure modes and practical next steps directly into the paragraph instead of breaking flow with formulaic subheadings.

For example, boosting a quiet track by `+24 dB` into a hard-clipping ceiling flattens transients immediately, while leaving clean headroom on every channel keeps master summing predictable without fighting a limiter.

## 3. Scaffolding

Start with the simplest accurate model and add one layer at a time. Each step should feel reachable from earlier **Lessons** or **Modules**, such as introducing frequency and pitch with a pure sine wave before adding harmonic overtones, decibels, and dynamics processing.

## 4. Activating Prior Knowledge

Before introducing unfamiliar terminology, invite the **Learner** to draw on everyday intuition or predict an outcome. Surfacing an assumption early makes misconceptions easier to replace once the **Learner** hears the real result.

## 5. Free-Flowing Interactivity and Feedback

Arrange instructional prose, visuals, inline audio examples, and interactive **Widgets** in whatever sequence best teaches the concept. A **Widget** can open a **Lesson** before any prose, sit between two short paragraphs, or close out an explanation. One exception applies: **Knowledge Checks** (and any gating **Applied Challenge**) stay pinned at the bottom of the **Lesson** so they serve as the final check before moving on.

Design **Widgets** around **Prompt, Learner Decision, Specific Feedback, and Adjustment**:

- Ask the **Learner** to choose, adjust, compare, or diagnose rather than passively click.
- Name the misconception in feedback; bare "incorrect" teaches nothing.
- Make experimentation safe and retryable with instant feedback and easy reset controls.
- Keep controls tied directly to the **Lesson**'s learning objective.
- Respect **Learner** control through free browsing in the **Library** and self-paced review.

## 6. Reflection

Encourage **Learners** to notice how they heard or spotted a difference, using natural follow-up prompts near the **Widget** or audio comparison ("Which clue told you the signal had clipped before you checked the meter?").

## 7. Transfer

Ask the **Learner** to apply the principle in a fresh context with different frequencies, instruments, numbers, or mix problems. Someone who can only repeat one literal example has memorized a procedure instead of mastering the idea.

## 8. Assessment

Audio Academy uses two complementary assessment layers, both kept at the bottom of a **Lesson**:

- **Knowledge Checks (formative):** Short interactive checks across multiple formats (multiple choice, ordering, matching, true/false with correction, scenario diagnosis, and exact/numeric fill-in-the-blank). Every incorrect answer provides targeted misconception-aware feedback.
- **Applied Challenges (practical gating):** End-of-**Lesson** tasks where the **Learner** applies the full concept in context, such as dialing a **Widget** to a target outcome or diagnosing an unfamiliar mix problem.

---

## Authoring Style

Write in plain, conversational sentences. Prefer commas, colons, periods, or shorter sentence breaks over chains of em dashes. Keep DAW names generic so principles carry over to any workspace.

## Authoring Checklist

- [ ] Applicable 5W's + H details are covered naturally without logical gaps.
- [ ] Edge cases, failure modes, and practical implications are woven into the prose rather than labeled with template headings.
- [ ] Complexity builds one layer at a time (**scaffolding**).
- [ ] Everyday intuition or predictions appear before new jargon is defined.
- [ ] Prose, visuals, inline examples, and **Widgets** follow the clearest order for the concept, with **Knowledge Checks** (and any **Applied Challenge**) pinned at the bottom.
- [ ] Interactive **Widgets** invite real decisions with specific misconception-aware feedback and stay tied to the objective.
- [ ] Every **Knowledge Check** and **Applied Challenge** provides specific misconception-aware feedback (no bare "wrong" text).
- [ ] Fresh scenarios test **transfer** and prompt brief self-monitoring (**reflection**).
- [ ] Prose stays DAW-agnostic, avoids heavy em-dash chains, and matches [`GLOSSARY.md`](../GLOSSARY.md) vocabulary.
- [ ] Content complies with [`docs/adr/0001-web-audio-api-only.md`](adr/0001-web-audio-api-only.md), [`docs/adr/0003-content-as-typed-typescript.md`](adr/0003-content-as-typed-typescript.md), and [`docs/adr/0005-hybrid-cc0-samples-and-synthesis.md`](adr/0005-hybrid-cc0-samples-and-synthesis.md).
