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
| `swayosd/` `yazi/` `firefox/` `vscodium/` | whole themes | synced |
| `claude/` `plans/` | Claude Code, the Plan app | generated whole |
| `sddm/` `plymouth/` `grub/` | login and boot. Plymouth and GRUB need initramfs and grub steps: RaBbLE-OS Ansible | synced; pictures rebuilt by `plymouth/build-assets.sh` |

Generated means: edit `RaBbLE-Grimoire/registry/palette` or `spells/aether_native.py`, then `python3 spells/palette.py apply`. Synced means the same command rewrites the values in place. Never type a hex.

What stays in RaBbLE-OS: behaviour (keybinds, layouts, module lists, timeouts), and the few colour lines inside niri, Hyprland and hyprlock configs, which `palette.py` keeps in step.
