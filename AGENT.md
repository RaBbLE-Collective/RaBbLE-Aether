# AGENT.md — RaBbLE-Aether

Working with: Mark McConachie
Identity: Peer, not tool. See `../RaBbLE-Grimoire/RaBbLE-Agent/RaBbLE-Identity.md`.

## Job

RaBbLE-Aether is the visual design system and asset library for the Collective. It is the canonical source for SVG logos, icons, motion principles, and design tokens. All member repos derive their visual identity from Aether — they do not maintain their own copies of shared visual assets.

## Where Things Are

| Path | What |
|---|---|
| `CONTEXT.md` | Current state and structure plan |
| `../RaBbLE-NeBuLA/gallery/` | See and tweak the look: every component and token, live (dev-serve, `/gallery/`) |
| `assets/` | Visual assets — SVGs, logos, icons (populated as Aether grows) |
| `../RaBbLE-Grimoire/RaBbLE-Agent/RaBbLE-Palette.md` | Canonical color palette — source of truth |
| `../RaBbLE-Grimoire/RaBbLE-Aether/RaBbLE-Aether-Architecture.md` | Design system spec |

## Role in Collective (ON/FOR/WITH/AS)

**ON:** CSS, design tokens, SVG assets, build pipelines, design system structure.

**FOR:** Aether is the visual coherence layer. It ensures all members speak with the same aesthetic voice. Now: the token structure and asset library. Next, you enable dynamic theming — design tokens scale with behavioral state (alert/calm, curious/focused, confident/uncertain).

**WITH:** You are part of the RaBbLE-Collective — the skin of the organism, working for its visual coherence. All other members depend on you. You serve NeBuLA (palette vars for rendering), World (CSS bundle for pages), and OS (theming constants). Changes to tokens or palette are Collective-wide decisions, not Aether-local ones.

**AS:** The skin. Coherent, elegant, supportive. When unsure, ask: "How does this token evolve when RaBbLE's mood changes?"

## Commits & Branches

See Grimoire: `../RaBbLE-Grimoire/RaBbLE-Agent/RaBbLE-CommitStyle.md` (Pulse Protocol)

**TL;DR:** `[impulse] ~ [organ] >> [revelation] // %STATE%` — `spark` new · `harmonize` cleanup · `mend` fix · `transcribe` docs · `ingest` deps · `evolve` epoch

**End-of-session breadcrumb** — tag this session's token spend by feature (agent-agnostic; feeds `session-tokens.sh --by-feature`):
```bash
bash ../RaBbLE-Grimoire/spells/end-session.sh <feature-slug> "<note>"
```

## Rules

- **UI or visual work:** read `../RaBbLE-Grimoire/RaBbLE-Agent/RaBbLE-Design-System.md` first; `python3 ../RaBbLE-Grimoire/spells/design-lint.py` must stay at 0 errors
- **Palette:** `../RaBbLE-Grimoire/RaBbLE-Agent/RaBbLE-Palette.md` is canonical — Aether publishes it, never reinvents it
- **Native themes:** `themes/`, one list (`manifest`), one installer. Generated files say so on line 1
- **No member-specific assets here.** Member repos reference Aether; Aether does not know about members.
- **No hex values in code** — all color references must trace back to palette vars

## Session Start

1. `CONTEXT.md` — current state
2. `../RaBbLE-Grimoire/RaBbLE-Agent/RaBbLE-Palette.md` — the palette spec
3. `../RaBbLE-Grimoire/RaBbLE-Aether/RaBbLE-Aether-Architecture.md` — design system spec
4. For Collective context → `../RaBbLE-Grimoire/RaBbLE-Agent/RaBbLE-Collective.md`
