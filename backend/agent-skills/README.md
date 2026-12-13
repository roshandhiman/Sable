# Sable agent skills

Sable adapts six open-source skill workflows into short server-side prompt instructions. The planner, builder, and reviewer receive guidance for their stage. Model-driven edits and resumptions use the same guidance. Motion guidance activates when the request calls for animation. The compact Ollama prompts use fewer overlapping rules.

| Skill | What it does in Sable | Upstream |
| --- | --- | --- |
| Ponytail | Reuses existing code and favors small, complete implementations | [DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail) |
| UI UX Pro Max | Shapes layout, typography, hierarchy, and responsive behavior | [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) |
| Superpowers Brainstorming | Turns a brief into required views and a user workflow | [obra/superpowers](https://github.com/obra/superpowers/tree/main/skills/brainstorming) |
| Motion | Guides useful, accessible transitions using the browser APIs available to Sable | [Motion for AI](https://motion.dev/docs/ai) |
| Vercel Web Design Guidelines | Adds an accessibility and interaction checklist | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills/tree/main/skills/web-design-guidelines) |
| Superpowers Verification Before Completion | Checks proposed interactions against the generated code and ties claims to checks actually performed | [obra/superpowers](https://github.com/obra/superpowers/tree/main/skills/verification-before-completion) |

The instructions are Sable-specific adaptations. They run as part of existing model requests and require zero additional model calls or dependencies. Reusable websites served directly from the starter library use the existing document checks. Sable validates document structure, internal links, and inline script syntax in code, while the layout reviewer can propose focused CSS changes.
