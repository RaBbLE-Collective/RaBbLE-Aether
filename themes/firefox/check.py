#!/usr/bin/env python3
"""check: run the Firefox theme in a real, headless, throwaway Firefox, and look at it.

Usage:
  python3 themes/firefox/check.py [outdir]      screenshots + a list of selectors that match nothing + computed colours

It never touches a live profile or window: the profile is a temp folder, Firefox runs with --headless and its own
Marionette port, and both are gone at the end. Needs only `firefox` and the standard library.

Why selectors are counted: Firefox renames its interface parts a few times a year, and a rule for a part that no longer
exists fails silently. A dead selector is not always a bug (a part may appear only in a state this script does not reach),
so the list is a reading aid, not a gate. The gate is ASSERTS at the bottom: colours that must be what Aether says.
"""
import base64
import json
import os
import re
import shutil
import socket
import subprocess
import sys
import tempfile
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/rabble-firefox")
PORT = 28281


class Marionette:
    """The few lines of Firefox's remote protocol we need: each message is `<length>:<json>`, [type, id, command, params]."""

    def __init__(self, port):
        for _ in range(120):
            try:
                self.s = socket.create_connection(("127.0.0.1", port), timeout=60)
                break
            except OSError:
                time.sleep(0.25)
        else:
            sys.exit("Firefox never opened its Marionette port")
        self.id = 0
        self._read()   # the greeting

    def _read(self):
        n = b""
        while not n.endswith(b":"):
            n += self.s.recv(1)
        need, buf = int(n[:-1]), b""
        while len(buf) < need:
            buf += self.s.recv(need - len(buf))
        return json.loads(buf)

    def cmd(self, name, params=None):
        self.id += 1
        msg = json.dumps([0, self.id, name, params or {}])
        self.s.sendall(f"{len(msg)}:{msg}".encode())
        _, _, err, res = self._read()
        if err:
            raise RuntimeError(f"{name}: {err.get('message')}")
        return res

    def js(self, body, *args):
        return self.cmd("WebDriver:ExecuteScript", {"script": body, "args": list(args), "sandbox": "system"})["value"]

    def shot(self, name):
        png = self.cmd("WebDriver:TakeScreenshot", {"full": False, "hash": False})["value"]
        (OUT / f"{name}.png").write_bytes(base64.b64decode(png))


def selectors(css):
    """Every selector in the sheet, split on commas, at-rules and comments removed."""
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    css = re.sub(r"@import[^;]*;", "", css)
    css = re.sub(r"@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}|@property[^{]*\{[^}]*\}", "", css)
    out = []
    for head in re.findall(r"([^{}]+)\{", css):
        head = head.strip()
        if head and not head.startswith("@"):
            out += [s.strip() for s in re.split(r",(?![^(]*\))", head)]
    return out


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    prof = Path(tempfile.mkdtemp(prefix="rabble-ff-"))
    (prof / "chrome").mkdir()
    for f in HERE.glob("*.css"):
        shutil.copy(f, prof / "chrome" / f.name)
    prefs = {"toolkit.legacyUserProfileCustomizations.stylesheets": True, "marionette.port": PORT, "browser.shell.checkDefaultBrowser": False,
             "browser.aboutwelcome.enabled": False, "datareporting.policy.dataSubmissionEnabled": False, "browser.startup.homepage_override.mstone": "ignore",
             "browser.theme.content-theme": 0, "browser.display.background_color.dark": palette()["bg"], "ui.systemUsesDarkTheme": 1, "browser.toolbars.bookmarks.visibility": "always",
             "layout.css.devPixelsPerPx": "1.2"}   # the live pref is display scale x 1.2; headless has scale 1 (user.js in RaBbLE-OS/config/firefox)
    (prof / "user.js").write_text("".join(f"user_pref({json.dumps(k)}, {json.dumps(v)});\n" for k, v in prefs.items()))
    ff = subprocess.Popen(["firefox", "--headless", "--no-remote", "--profile", str(prof), "--marionette", "--width", "1280", "--height", "800", "about:blank"],
                          env={**os.environ, "MOZ_REMOTE_ALLOW_SYSTEM_ACCESS": "1"},   # lets this script see the interface itself, not only pages
                          stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        m = Marionette(PORT)
        m.cmd("WebDriver:NewSession", {})
        m.cmd("Marionette:SetContext", {"value": "chrome"})
        m.js("""for (const u of ['about:config', 'about:preferences', 'about:addons'])
                  gBrowser.addTab(u, {triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal()});""")
        m.js("document.documentElement.removeAttribute('remotecontrol');")   # the striped address bar marks a driven Firefox, not the theme
        time.sleep(3)
        m.shot("1-rest")
        m.js("gURLBar.focus(); gURLBar.select();")
        time.sleep(1)
        m.shot("2-urlbar-focus")
        m.js("gURLBar.search('about:'); ")
        time.sleep(1.5)
        m.shot("3-urlbar-results")
        m.js("gURLBar.view.close(); gURLBar.blur(); gFindBar ? gFindBar.open() : gBrowser.getFindBar().then(b => { b.open(); b._findField.value='zzz'; });")
        m.js("SidebarController.show('viewHistorySidebar');")
        time.sleep(2)
        m.shot("4-sidebar-findbar")
        for i, name in ((1, "5-config"), (2, "6-preferences"), (3, "7-addons")):
            m.js("gBrowser.selectTabAtIndex(arguments[0]);", i)
            time.sleep(2)
            m.shot(name)
        sel = selectors((HERE / "userChrome.css").read_text())
        dead = m.js("""const bad = [];
          for (const s of arguments[0]) { const base = s.replace(/::[a-z-]+(\\([^)]*\\))?/g, '').replace(/:(hover|active|focus|focus-within|focus-visible)\\b/g, '');
            try { if (base && !document.querySelector(base)) bad.push(s); } catch (e) { bad.push(s + '   (invalid)'); } }
          return bad;""", sel)
        print(f"{len(sel)} selectors, {len(dead)} match nothing in this state:")
        for s in dead:
            print("  ", s)
        failed = 0
        for label, s, prop, want in ASSERTS:
            got = m.js("""const [sel, pseudo] = arguments[0].split('::');   // 'x::before' reads the pseudo-element
              const e = document.querySelector(sel); return e ? getComputedStyle(e, pseudo ? '::' + pseudo : null).getPropertyValue(arguments[1]) : 'no such part';""", s, prop)
            ok = got.strip() in want
            failed += not ok
            print(("ok   " if ok else "FAIL ") + f"{label}: {prop} = {got}" + ("" if ok else f", wanted {' or '.join(want)}"))
        print(f"screenshots: {OUT}")
        return 1 if failed else 0
    finally:
        ff.terminate()
        try:
            ff.wait(10)
        except subprocess.TimeoutExpired:
            ff.kill()
        shutil.rmtree(prof, ignore_errors=True)


def palette():
    return {k: v["hex"] for k, v in json.loads((HERE.parents[2] / "RaBbLE-Grimoire/registry/palette/rabble.palette.json").read_text())["colors"].items()}


def css_rgb(h):
    return "rgb(%d, %d, %d)" % tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def aether(token):
    """A value as Aether's own stylesheets state it (the palette, then the frame), so a copy here cannot part from it unseen."""
    for sheet in ("assets/palette/rabble-palette.css", "assets/theme/rabble-frame.css"):
        found = re.search(rf"--rabble-{token}:\s*([^;]+);", (HERE.parents[1] / sheet).read_text())
        if found:
            return found.group(1).strip()
    raise KeyError(token)


def srgb_alpha(h, alpha):
    """A colour at an alpha as Firefox prints a colour-mix result: color(srgb r g b / a), channels to six places."""
    r, g, b = (round(int(h[i:i + 2], 16) / 255, 6) for i in (1, 3, 5))
    return f"color(srgb {r:g} {g:g} {b:g} / {alpha:g})"


C = palette()
ASSERTS = [   # what, selector, property, the values that are right
    ("tab strip is the void", "#TabsToolbar", "background-color", [css_rgb(C["bg"])]),
    ("toolbar is the void too", "#nav-bar", "background-color", [css_rgb(C["bg"])]),
    ("a tab has the frame's top corner", ".tab-background", "border-top-left-radius", [aether("frame-tab-radius")]),
    ("selected tab wears the ring", ".tabbrowser-tab[selected] .tab-background::after", "animation-name", ["harmony-spin"]),
    ("the page is in a ring", "#tabbrowser-tabpanels::before", "animation-name", ["harmony-spin"]),
    ("the page has the frame's corner", "#tabbrowser-tabpanels", "border-top-left-radius", [aether("frame-radius")]),
    ("address edge is magenta 25% in use, neutral when not", "#urlbar:not([focused]) > .urlbar-background", "border-top-color", [srgb_alpha(C["magenta"], 0.25), css_rgb(C["border"])]),
    ("a sidebar is the void, not a surface", ":root", "--sidebar-background-color", [css_rgb(C["bg"]), C["bg"]]),
    ("the pane role is the void", ":root", "--rabble-pane", [C["bg"]]),
    ("the field role is raised", ":root", "--rabble-field", [C["raised"]]),
    ("a card is the void", ":root", "--card-background-color", [css_rgb(C["bg"]), C["bg"]]),
    ("address has the field corner", "#urlbar > .urlbar-background", "border-top-left-radius", [aether("field-radius")]),
    ("interface text is the shared size", "#nav-bar", "font-size", [aether("ui-font-size")]),
    ("popups are the lg rung", "menupopup", "--panel-border-radius", [aether("radius-lg")]),
    ("a search box is the same rung as an input", ":root", "--input-search-border-radius", [aether("radius-sm")]),
    ("an input is the sm rung", ":root", "--input-border-radius", [aether("radius-sm")]),
    ("a button is the sm rung", ":root", "--button-border-radius", [aether("radius-sm")]),
    ("a toolbar button is the sm rung", ":root", "--toolbarbutton-border-radius", [aether("radius-sm")]),
] + [(f"same {t} as Aether", ":root", f"--rabble-{t}", [aether(t)]) for t in ("rung-hover", "rung-selected", "rung-focus", "radius-xs", "radius-sm", "radius-md", "radius-lg", "radius-xl", "radius-max", "radius-edge", "radius-window", "font-mono", "font-ui",
                                                                              "ring-w", "frame-radius", "frame-tab-radius", "frame-gap", "flow-w", "field-radius", "field-height", "ring-period", "ui-font-size")]

if __name__ == "__main__":
    sys.exit(main())
