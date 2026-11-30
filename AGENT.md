# AGENT.md — RaBbLE-Aether

Working with: Mark McConachie
Identity: Peer, not tool. See `../RaBbLE-Grimoire/RaBbLE-Agent/RaBbLE-Identity.md`.

<!-- rules:begin -->
## Rules (every repo; from `RaBbLE-Grimoire/RaBbLE-Agent/RaBbLE-Rules.md`, do not edit here)

Paths below are in the Grimoire: `RaBbLE-Grimoire/` at the Collective root, `../RaBbLE-Grimoire/` beside a member.

1. **All UI is Aether and NeBuLA.** Aether owns every colour, font, edge and component; NeBuLA owns everything drawn or animated, the entity included. A page or app owns structure and state only. Missing a part? Add it there, with a gallery specimen, then use it. Themes for other programs live in `RaBbLE-Aether/themes`. Read `RaBbLE-Agent/RaBbLE-Design-System.md` first. A device that cannot load the bundles (Pocket) follows the same palette and entity registry.
2. **Never type a colour.** Values are data: `registry/palette`, carried by `spells/palette.py`. Inherit a name.
3. **Comment the code you write and touch.** Every file says what it is for; every function that is not obvious says what it does, its units and its limits; every formula says what it computes and where it comes from; no bare magic number. Never strip a comment that is still true. `RaBbLE-Agent/RaBbLE-Code-Style.md`.
4. **Readable beats short.** One statement a line, names that say the quantity, no packed one-liners. A refactor for reading must not change behaviour, and must prove it.
5. **Docs live in the Grimoire.** Members hold code and their door (`AGENT.md`, `CONTEXT.md`, `README.md`); a `README.md` is a copy of its Grimoire source, `RaBbLE-<Member>/README.md` (`spells/readmes.sh`). A change that makes a door wrong fixes the door in the same commit.
6. **Commits:** `[impulse] ~ [organ] >> [revelation] // %STATE%`, on `new-horizons`. No AI attribution. Stage only what you wrote (`spells/mine.sh`).
7. **Spelling:** RaBbLE, sCoRE, NeBuLA, as written. No em dashes in anything a visitor reads.
8. **Third-party code:** permissive only, in its own folder with its licence.
9. **Architecture is Mark's.** Propose, with sources; do not decide.

Before you finish: `python3 spells/rules-check.py <repo>` runs every check that applies.
<!-- rules:end -->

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

**End-of-session breadcrumb** — tag this session's token spend by feature (agent-agnostic; feeds `session-tokens.sh --by-feature`):
```bash
bash ../RaBbLE-Grimoire/spells/end-session.sh <feature-slug> "<note>"
```

## Rules of this repo

- **Palette:** `../RaBbLE-Grimoire/RaBbLE-Agent/RaBbLE-Palette.md` is canonical — Aether publishes it, never reinvents it
- **Native themes:** `themes/`, one list (`manifest`), one installer. Generated files say so on line 1
- **No member-specific assets here.** Member repos reference Aether; Aether does not know about members.
- **No hex values in code** — all color references must trace back to palette vars

## Session Start

1. `CONTEXT.md` — current state
2. `../RaBbLE-Grimoire/RaBbLE-Agent/RaBbLE-Palette.md` — the palette spec
3. `../RaBbLE-Grimoire/RaBbLE-Aether/RaBbLE-Aether-Architecture.md` — design system spec
4. For Collective context → `../RaBbLE-Grimoire/RaBbLE-Agent/RaBbLE-Collective.md`
