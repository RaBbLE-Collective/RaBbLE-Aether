// Main.qml: the RaBbLE login screen (SDDM, Qt 6). The picture is aether/AuthScreen.qml, the same one the lock draws;
// this file is only what SDDM knows: users, sessions, power.
// Tab moves from the field to the keys. F2 opens the session menu.
import QtQuick
import "aether"

Item {
    id: root

    property string user: userModel.lastUser
    property int    session: sessionModel.lastIndex
    property var    users: []
    property var    sessions: []

    function pretty(u) { return u === "" ? "" : u.toLowerCase() === "rabble" ? "RaBbLE" : u.charAt(0).toUpperCase() + u.slice(1) }
    function nextUser() { const i = users.indexOf(user); user = users[(i + 1) % users.length]; screen.clear(); screen.focusInput() }

    // SDDM's models are C++ lists: names are read through a Repeater. With no last user (a fresh install) the first one is taken.
    Repeater {
        model: userModel
        delegate: Item {
            visible: false
            Component.onCompleted: { const l = root.users.slice(); l[index] = model.name; root.users = l; if (root.user === "" && index === 0) root.user = model.name }
        }
    }
    Repeater {
        model: sessionModel
        delegate: Item {
            visible: false
            Component.onCompleted: { const l = root.sessions.slice(); l[index] = model.name; root.sessions = l; if (userModel.lastUser === "" && model.name === "Hyprland") root.session = index }
        }
    }

    Connections {
        target: sddm
        function onLoginFailed() { screen.busy = false; screen.fail() }
        function onLoginSucceeded() { screen.busy = false; screen.granted = true }
    }

    AuthScreen {
        id: screen
        anchors.fill: parent
        name: root.pretty(root.user)
        caps: keyboard.capsLock
        note: root.user === "" ? "No user account was found" : ""
        onSubmitted: (text) => { if (busy || granted || root.user === "") return; busy = true; sddm.login(root.user, text, root.session) }
    }

    Row {
        anchors { horizontalCenter: parent.horizontalCenter; bottom: parent.bottom; bottomMargin: 32 * screen.k }
        scale: screen.k
        transformOrigin: Item.Bottom
        spacing: 12
        TextKey { label: "Session"; value: root.sessions[root.session] || ""; visible: root.sessions.length > 0; onClicked: menu.open() }
        TextKey { label: "Switch user"; visible: root.users.length > 1; onClicked: root.nextUser() }
        TextKey { label: "Sleep"; visible: sddm.canSuspend; onClicked: sddm.suspend() }
        TextKey { label: "Restart"; visible: sddm.canReboot; onClicked: sddm.reboot() }
        TextKey { label: "Power off"; visible: sddm.canPowerOff; onClicked: sddm.powerOff() }
    }

    SessionPicker {
        id: menu
        anchors.fill: parent
        model: sessionModel
        currentIndex: root.session
        onPicked: (index) => root.session = index
        onClosed: screen.focusInput()
    }

    Keys.onPressed: (event) => { if (event.key === Qt.Key_F2) { menu.open(); event.accepted = true } }
    Component.onCompleted: screen.focusInput()
}
