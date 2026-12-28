# Learning Design Framework

This guide gives contributors a consistent instructional framework for authoring **Modules**, **Lessons**, **Widgets**, and **Knowledge Checks** in Audio Academy. Every new concept should stay DAW-agnostic, hands-on, and anchored in our shared domain vocabulary from [`GLOSSARY.md`](../GLOSSARY.md).

> **Summary:** 5W's + H complete the content → depth extensions push into application → scaffolding makes it learnable → prior knowledge and metacognition make it stick → interactivity makes the Learner do the thinking → transfer and assessment prove it actually worked.

---

## 1. Content — 5W's + H

Cover every element that applies to the **Lesson** so **Learners** are never left with an unstated gap:

| Element | What it ensures | DAW-agnostic example (*Gain Staging*) |
| --- | --- | --- |
| **Who** | Who is affected or makes the decision | The mix engineer balancing levels across a signal chain |
| **What** | The core concept or action | Setting healthy signal levels between the noise floor and `0 dBFS` |
| **Where** | Context, environment, or signal position | Any digital mixer, plugin chain, or hardware bus — independent of DAW |
| **When** | Timing, sequence, or conditions | Before adding heavy EQ, compression, or saturation |
| **Why** | Purpose and reasoning | Avoids accidental clipping while preserving headroom and dynamic range |
| **How** | Process, mechanism, or method | Adjust input gain so peaks hover around nominal targets below the ceiling |

Skip an element only when it genuinely does not apply (for example, *Who* may be implicit for pure acoustics).

## 2. Depth Extensions

Once the applicable 5W's + H are clear, push from recall into real application:

- **What-if (edge cases & failure modes):** Show what breaks when assumptions fail.
  - *Example:* What happens if you boost a quiet signal by `+24 dB` into a hard-clipping ceiling?
- **So what / Now what (real-world application):** Explain why the concept matters during actual audio work and what the Learner should do next.
  - *Example:* Leaving clean headroom on every channel keeps master summing predictable without fighting a limiter.

## 3. Scaffolding — Progressive Complexity

Start with the simplest accurate model and add one layer at a time. Each jump should feel achievable with concepts already introduced in earlier **Lessons** or **Modules**.

- *Example:* Teach frequency and pitch with a pure sine wave first, then add harmonic overtones in *Waveforms & Timbre*, then layer amplitude and decibels later.

## 4. Prior Knowledge Activation

Before introducing new terminology, prompt the **Learner** to recall or predict based on everyday intuition. Surfacing an assumption early makes misconceptions easier to replace.

- *Example:* Before defining `dBFS`, ask the Learner to predict what halving a slider from `1.00` to `0.50` should look like in decibels.

## 5. Delivery — Interactive Loop

Structure interactive **Widgets** and **Knowledge Checks** around this four-beat loop:

**Prompt → Learner Decision → Specific Feedback → Adjustment**

Guidelines for strong interactivity:

- **Require decisions, not passive clicks:** Ask the Learner to choose, adjust, compare, or diagnose.
- **Name the misconception in feedback:** Bare "incorrect" teaches nothing — explain *why* the chosen option misses the mark.
- **Make errors safe and immediate:** Low-stakes retries paired with instant feedback accelerate understanding.
- **Chunk and space:** Aim for focused 5–10 minute **Lessons** with retrieval practice after each concept and periodic revisits across **Paths**.
- **Respect Learner control:** Let Learners browse all **Modules** freely through the **Library** and revisit **Lessons** at their own pace.
- **Tie every interaction to an objective:** If a **Widget** control does not support the **Lesson**'s learning goal, cut it.

## 6. Metacognition

Build short reflection pauses that help **Learners** monitor their own reasoning — turning recognition into durable judgment:

- *"How did you tell the clipped wave from the clean wave before looking at the label?"*
- *"Which meter clue would you check first next time a signal sounds distorted?"*

## 7. Transfer

Have the **Learner** apply the principle in a fresh context — different frequencies, numbers, waveforms, or scenarios. If someone can only repeat the exact example shown, they memorized a procedure rather than mastering the concept.

- *Example:* After showing octave doubling from `110 Hz → 220 Hz`, check transfer with `440 Hz → 880 Hz` or a bass-to-midrange range comparison.

## 8. Assessment (Formative vs. Summative)

Audio Academy separates two complementary kinds of assessment:

- **Formative (during each Lesson — shipped in v1):**
  - The interactive **Widget** loop itself (decision + immediate feedback).
  - Multiple-choice **Knowledge Checks** (per [`GLOSSARY.md`](../GLOSSARY.md)) confirming understanding of the **Lesson**'s core concept before awarding **XP** (and unlocking milestone **Badges** when applicable, such as completing a first **Lesson**, a **Module**, or a **Path**). Every option includes targeted corrective or affirming feedback.
- **Summative (after a Module or Path — planned beyond v1):**
  - A fresh applied challenge set in an unfamiliar context that requires combining the full chain of reasoning without relying on multiple-choice recall (for example, explaining a diagnosis or tuning an audio chain to meet a target).
  - **v1 note:** Audio Academy v1 implements interactive **Widgets** and multiple-choice **Knowledge Checks** only; it does not yet include free-response grading or summative applied-challenge UI. Treat summative challenges as a distinct **Module**- or **Path**-level design concept rather than redefining **Knowledge Checks**.

---

## Authoring Checklist

Before opening a pull request or proposal for a new **Module**, **Lesson**, or **Widget**:

- [ ] Applicable **5W's + H** are answered without leaving logical gaps.
- [ ] At least one **depth extension** (*what-if* or *so what / now what*) connects theory to practice.
- [ ] Complexity builds incrementally with one new layer at a time (**scaffolding**).
- [ ] Opening copy activates **prior knowledge** before introducing jargon.
- [ ] Interactive **Widgets** follow **Prompt → Learner Decision → Specific Feedback → Adjustment** and stay tied to a clear objective.
- [ ] Each **Lesson** keeps the canonical order from [`GLOSSARY.md`](../GLOSSARY.md): explainer → interactive **Widgets** → **Knowledge Checks**.
- [ ] Every **Knowledge Check** option provides specific misconception-aware feedback (no bare "wrong" text), and any summative applied challenge concept stays distinct from Lesson-level **Knowledge Checks**.
- [ ] Concepts generalize beyond one literal example (**transfer**) and invite brief self-monitoring (**metacognition**).
- [ ] Prose stays **DAW-agnostic** and matches [`GLOSSARY.md`](../GLOSSARY.md) vocabulary.
- [ ] Content complies with [`docs/adr/0001-web-audio-api-only.md`](adr/0001-web-audio-api-only.md) and [`docs/adr/0003-content-as-typed-typescript.md`](adr/0003-content-as-typed-typescript.md).
