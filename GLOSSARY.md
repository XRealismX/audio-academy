# Audio Academy

An interactive desktop app (Tauri v2) that teaches audio engineering fundamentals in a DAW-agnostic way, through independently authored **Modules** assembled into guided **Paths**.

## Language

### Learning content

**Learner**:
The person using the app; assumed beginner-to-intermediate — still learning, or refreshing existing knowledge.
_Avoid_: user, student, player

**Module**:
A self-contained unit that teaches exactly one topic through ordered **Lessons**. Authored independently of any **Path**.
_Avoid_: chapter, section, course

**Lesson**:
The smallest teaching unit inside a **Module**: free-flowing instructional prose, visuals, and interactive **Widgets**, ending with **Knowledge Checks** and an optional **Applied Challenge**.
_Avoid_: step, page, topic

**Widget**:
A playable interactive component driven by the **Web Audio API** (e.g. an oscillator with a frequency slider) that demonstrates a concept inside a **Lesson**.
_Avoid_: exercise, demo, activity

**Audio Source**:
A looping audio signal (either a bundled real-world recording or a synthesized fallback) fed into an interactive **Widget** so the **Learner** can hear an effect in context.
_Avoid_: track, sound, audio clip

**Knowledge Check**:
A short interactive verification prompt (multiple choice, ordering, matching, true/false with correction, scenario diagnosis, or exact/numeric fill-in-the-blank) with misconception-specific feedback confirming a **Lesson**'s concept was understood.
_Avoid_: quiz, test, question

**Applied Challenge**:
An end-of-**Lesson** practical task (such as dialing a **Widget** to a target outcome or diagnosing a fresh scenario) that gates **Lesson** completion by verifying the **Learner** can apply the concept in context.
_Avoid_: final exam, project, quiz

**Bonus Challenge**:
An optional, harder mastery task unlocked by completing a **Module** — either a stricter live **Widget** target or a multi-concept scenario — that awards one-time bonus **XP** without gating core **Progress**.
_Avoid_: extra credit, secret level, power-up

**Path**:
A named, data-defined ordered sequence of **Modules** forming one guided learning route. Data, not code — any Path can reference any Module.
_Avoid_: track, course, curriculum

**Library**:
The free-browse view of all **Modules**, ignoring **Path** unlock order; the Learner's escape from guided sequencing.
_Avoid_: catalogue, browser

### Progress & gamification

**XP**:
A running score the **Learner** earns for completing **Lessons**, **Modules**, **Bonus Challenges**, and **Badges**.
_Avoid_: points, score, credits

**Badge**:
A one-time award earned by reaching a defined milestone (e.g. completing a **Module**).
_Avoid_: achievement, trophy

**Progress**:
The record of what the **Learner** has completed: lessons done, **Bonus Challenges** mastered, **XP**, and **Badges** earned. Stored locally only (v1).
_Avoid_: save, profile state
