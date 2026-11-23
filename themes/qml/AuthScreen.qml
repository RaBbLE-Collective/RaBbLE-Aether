// AuthScreen.qml: the whole picture of login and lock: backdrop, clock, RaBbLE, the panel. The host brings the authentication.
// It opens where the boot splash ended (layout.mjs is written from boot/boot.json).
import QtQuick
import "layout.mjs" as Layout

Item {
    id: screen

    property string name: ""
    property bool   busy: false
    property bool   failed: false
    property bool   caps: false
    property bool   granted: false
    property string note: ""
    property bool   showPanel: true
    readonly property alias text: panel.text
    property alias  entity: face
    signal submitted(string text)
    signal edited()

    function focusInput() { panel.focusInput() }
    function clear() { panel.clear() }
    function fail() { failed = true; face.shake(); panel.clear(); panel.focusInput(); calm.restart() }

    // everything is drawn for a 1200-line screen and grows with it
    readonly property real k: Math.max(0.6, Math.min(width / 1920, height / 1200))

    Timer { id: here; interval: 15000; running: true }    // slower after 15 s without a key or the pointer
    Timer { id: nobody; interval: 120000; running: true } // still after 2 min: a locked machine left alone does no work
    function someone() { here.restart(); nobody.restart() }
    Timer { id: calm; interval: 4000; onTriggered: screen.failed = false }

    FontLoader { source: "fonts/Orbitron-Variable.ttf" }
    FontLoader { source: "fonts/Exo2-Variable.ttf" }
    FontLoader { source: "fonts/ShareTechMono-Regular.ttf" }

    Rectangle { anchors.fill: parent; color: Aether.bg }
    Image { anchors.fill: parent; source: "assets/bg.png"; fillMode: Image.PreserveAspectCrop; smooth: true }

    Column {
        id: clock
        anchors { horizontalCenter: parent.horizontalCenter; top: parent.top; topMargin: 56 * screen.k }
        property date now: new Date()
        Timer { interval: 1000; running: screen.visible; repeat: true; triggeredOnStart: true; onTriggered: clock.now = new Date() }
        Text {
            anchors.horizontalCenter: parent.horizontalCenter
            text: Qt.formatTime(clock.now, "h:mm ap")
            color: Aether.text
            font { family: Aether.hero; pixelSize: 60 * screen.k; weight: Font.Black }
        }
        Text {
            anchors.horizontalCenter: parent.horizontalCenter
            text: Qt.formatDate(clock.now, "dddd, d MMMM")
            color: Aether.text
            opacity: 0.8
            font { family: Aether.ui; pixelSize: 20 * screen.k }
        }
    }

    RabbleEntity {
        id: face
        width: Layout.ENTITY.width * screen.k
        height: Layout.ENTITY.height * screen.k
        x: screen.width * Layout.ENTITY.x - width / 2
        y: screen.height * Layout.ENTITY.y - height / 2
        running: nobody.running || screen.busy || screen.granted || screen.failed
        awake: here.running || screen.busy || screen.granted || screen.failed
        pose: screen.granted ? "joy" : screen.failed ? "angry" : screen.busy ? "speaking" : panel.text !== "" ? "listening" : "calm"
    }

    AuthPanel {
        id: panel
        visible: screen.showPanel
        anchors.horizontalCenter: parent.horizontalCenter
        y: screen.height * 0.655
        scale: screen.k
        transformOrigin: Item.Top
        name: screen.name
        busy: screen.busy || screen.granted
        failed: screen.failed
        caps: screen.caps
        note: screen.note
        time: face.time
        onSubmitted: (t) => screen.submitted(t)
        onEdited: { screen.failed = false; face.lookAt(((panel.text.length % 7) - 3) / 3, 0.9); face.nudge(0.2); rest.restart(); screen.someone(); screen.edited() }
        Timer { id: rest; interval: 1200; onTriggered: face.lookAt(0, 0) }
    }

    HoverHandler {
        onPointChanged: { screen.someone(); if (!rest.running) face.lookAt((point.position.x - screen.width / 2) / (screen.width / 2), (point.position.y - screen.height * Layout.ENTITY.y) / (screen.height / 2)) }
    }
}
