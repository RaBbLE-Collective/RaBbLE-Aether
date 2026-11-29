# Aether on native programs

Aether is one theme: the web bundle (`assets/`) and everything here. No member keeps its own copy.

```bash
bash install.sh apply                 # this account, no sudo
sudo bash install.sh apply --system   # every account, and the login screen
bash install.sh status | diff | list
bash install.sh remove                # takes it off; files that were there before come back
```

On RaBbLE-OS, `RaBbLE-OS-dotctl.sh apply aether` and the Ansible roles (`theming`, `gnome`, `sddm`) run the same installer; `RaBbLE-OS/apply-aether.sh` does all of it. Nothing is reloaded by the installer. Mako and Fuzzel include their file by name, so remove those lines from their configs if you remove the theme.

`manifest` is the only list of what goes where. Add a surface: put the files here, add a line.

| Folder | What | Colours |
|---|---|---|
| `gtk3/` `gtk4/` | GTK and libadwaita | names from `palette.css` (generated) |
| `qt/` `kde/` | Qt palette, KDE scheme, the settings that select them | generated whole |
| `kvantum/` | Qt widget drawing; base Catppuccin (MIT, `LICENSE.upstream`), maintained here since S201 | synced |
| `waybar/` `kitty/` `mako/` `fuzzel/` `zsh/` | bar style, and files their configs include | names (generated) |
| `swayosd/` `yazi/` | whole themes | synced |
| `frame/` | the app frame (panels floating on the void, each in a flowing ring): `build.py` reads Aether's `assets/theme/rabble-frame.css` and writes `firefox/rabble-frame.css` and `vscodium/assets/custom.css` with each program's own selectors. `--check` fails if either is stale | generated from Aether |
| `vscodium/` | `assets/vscodium-parts.css` is what only VSCodium needs, `custom.css` is built (never edited); RaBbLE-OS's Ansible `vscode` tag puts it in the workbench stylesheet and repairs the integrity checksum (`RaBbLE-OS/apply-aether.sh`) | names (generated) |
| `firefox/` | `rabble-tokens.css` gives each of Firefox's own design tokens its Aether role; `userChrome.css` and `userContent.css` hold only what no token moves. `python3 firefox/check.py` runs it in a throwaway headless Firefox and checks it | names (generated) |
| `claude/` `plans/` | Claude Code, the Plan app | generated whole |
| `boot/` | the one source of every boot picture: `boot.json` (knobs), `bootlog.json` (the log), `build.mjs`. See below | from the palette and Aether |
| `plymouth/` `grub/` | written by `boot/build.mjs`; installed by RaBbLE-OS Ansible (initramfs, grub) | generated |
| `qml/` | the login and lock picture, drawn live by NeBuLA: `AuthScreen`, `RabbleEntity`, `AuthPanel` | `Aether.qml` generated |
| `sddm/` `lock/` | what login (SDDM) and lock (Quickshell) add to that picture: users, sessions, power, PAM | names |
| `fonts/` | Orbitron, Exo 2, Share Tech Mono (OFL) for the surfaces above | |

## Boot pictures

```bash
bash ../../RaBbLE-Grimoire/spells/boot-art.sh check    # is anything older than NeBuLA, Aether, the palette or boot.json?
bash ../../RaBbLE-Grimoire/spells/boot-art.sh build    # redraw what is (45 s for everything)
bash ../../RaBbLE-Grimoire/spells/boot-art.sh shots    # real GRUB, Plymouth, login and lock, in VMs and a headless compositor
```

The entity is NeBuLA's `src/ui/entity-face.js` everywhere: frames for Plymouth, live for login and lock. Its boot (rims, voids, eyes) is `FACE_BOOT` there.

Generated means: edit `RaBbLE-Grimoire/registry/palette` or `spells/aether_native.py`, then `python3 spells/palette.py apply`. Synced means the same command rewrites the values in place. Never type a hex.

What stays in RaBbLE-OS: behaviour (keybinds, layouts, module lists, timeouts), and the few colour lines inside niri, Hyprland and hyprlock configs, which `palette.py` keeps in step.
