// shell.qml: the RaBbLE lock screen (Quickshell). The picture is aether/AuthScreen.qml, the same one the login screen draws;
// this file is only what a lock knows: the session lock, PAM, and telling rabble-lock how it went.
// Started by RaBbLE-OS config/rabble-shell/bin/rabble-lock, which falls back to hyprlock if this does not lock.
// RABBLE_LOCK_STATE: a folder; `secure` is written there once the compositor has locked, `unlocked` after a right password.
import QtQuick
import Quickshell
import Quickshell.Io
import Quickshell.Wayland
import Quickshell.Services.Pam
import "aether"

ShellRoot {
    id: root

    // one state for every monitor
    property string typed: ""
    property bool   busy: false
    property bool   granted: false
    property int    fails: 0
    property string note: ""
    readonly property string stateDir: Quickshell.env("RABBLE_LOCK_STATE") || ""
    readonly property string user: Quickshell.env("USER") || ""

    function pretty(u) { return u.toLowerCase() === "rabble" ? "RaBbLE" : u.charAt(0).toUpperCase() + u.slice(1) }
    function submit(text) {
        if (busy || granted || text === "") return
        typed = text; busy = true; note = ""
        if (!pam.start()) { busy = false; note = "Authentication did not start" }
    }

    PamContext {
        id: pam
        config: "login"
        onPamMessage: { if (responseRequired) { respond(root.typed); root.typed = "" } else if (message !== "") root.note = message }
        onCompleted: (result) => {
            root.typed = ""; root.busy = false
            if (result === PamResult.Success) { root.granted = true; release.start() }
            else { root.fails++; root.note = result === PamResult.MaxTries ? "Too many tries. Wait a moment." : "" }
        }
        onError: (e) => { root.typed = ""; root.busy = false; root.note = "Authentication error" }
    }

    Timer { id: release; interval: 350; onTriggered: { lock.locked = false; root.mark(unlockedMark); Qt.quit() } }   // long enough to see the face change

    // two files, each with its own view: a view that has just been pointed elsewhere may still write to the old place
    FileView { id: secureMark;   path: root.stateDir === "" ? "" : root.stateDir + "/secure";   blockWrites: true; printErrors: false }
    FileView { id: unlockedMark; path: root.stateDir === "" ? "" : root.stateDir + "/unlocked"; blockWrites: true; printErrors: false; preload: false }
    function mark(view) { if (root.stateDir !== "") { view.setText("1\n"); view.waitForJob() } }

    WlSessionLock {
        id: lock
        locked: true
        onSecureChanged: if (secure) root.mark(secureMark)

        WlSessionLockSurface {
            color: Aether.bg
            AuthScreen {
                id: screen
                anchors.fill: parent
                name: root.pretty(root.user)
                busy: root.busy
                granted: root.granted
                note: root.note
                onSubmitted: (text) => root.submit(text)
                Component.onCompleted: focusInput()
                Connections { target: root; function onFailsChanged() { screen.fail() } }
            }
        }
    }
}
