// RabbleEntity.qml: RaBbLE's face, drawn live by NeBuLA (face.mjs is NeBuLA's ui/entity-face, bundled). Used by login and lock.
//   pose    calm joy sad angry listening speaking
//   shake() lookAt(x, y) blink() nudge(e)
// The face is drawn crisp on a Canvas; the light is the GPU's: a blurred copy behind it, plus the still motes.
import QtQuick
import QtQuick.Effects
import "face.mjs" as Face

Item {
    id: root

    property string pose: "calm"
    property bool   running: true
    property bool   awake: true        // someone is here: smooth. Left alone it beats slower and costs little
    property real   time: 0            // seconds; everything that moves on the screen follows this one beat
    property var    face: null

    onPoseChanged: if (face) face.setPose(pose)
    function shake()        { if (face) face.shake() }
    function lookAt(x, y)   { if (face) face.look(x, y) }
    function blink()        { if (face) face.blink(false) }
    function nudge(e)       { if (face) face.nudge(e) }
    function turn()         { return face ? face.turn() : false }

    Timer {
        interval: root.awake ? 33 : 83
        running: root.running && root.visible
        repeat: true
        property real last: 0
        onTriggered: {
            const now = Date.now(), dt = last > 0 ? Math.min(0.25, (now - last) / 1000) : 0.033
            last = now
            root.time += dt
            if (!root.face) return
            for (let left = dt; left > 0; left -= 0.04) root.face.step(Math.min(0.04, left))
            canvas.requestPaint()
        }
    }

    Image { id: motes; anchors.fill: parent; source: "assets/motes.png"; smooth: true; asynchronous: true; opacity: 0.8 + 0.2 * Math.sin(root.time) }

    MultiEffect {
        anchors.fill: parent
        source: canvas
        blurEnabled: true
        blur: 1
        blurMax: 56
        blurMultiplier: 0.6
        brightness: 0.08
        saturation: 0.5
        opacity: 0.95
    }

    Canvas {
        id: canvas
        anchors.fill: parent
        renderStrategy: Canvas.Cooperative
        onPaint: {
            const ctx = getContext("2d")
            if (!root.face) { root.face = Face.createEntityFace({ poles: [String(Aether.cyan), String(Aether.magenta)], glow: false, motes: 0 }); root.face.setPose(root.pose); root.face.step(0.01) }
            ctx.reset()
            root.face.draw(Face.adaptQmlContext(ctx), { width: width, height: height })
        }
    }
}
