// AuthPanel.qml: the one window of login and lock. 10px outside, square inside; it has the focus, so it carries the flowing ring.
import QtQuick
import QtQuick.Shapes

Item {
    id: panel

    property string name: ""
    property bool   busy: false
    property bool   failed: false
    property bool   caps: false
    property string note: ""             // what to say under the field; the panel fills in the usual ones
    property string prompt: "Password"
    property real   time: 0              // the screen's beat
    readonly property alias text: field.text
    signal submitted(string text)
    signal edited()

    function focusInput() { field.forceActiveFocus() }
    function clear() { field.text = "" }

    implicitWidth: 460
    implicitHeight: col.implicitHeight + 56

    Rectangle { anchors.fill: parent; radius: Aether.windowRadius; color: Aether.surface; opacity: 0.94 }

    Shape {   // the flowing ring: one lap in 6 s
        anchors.fill: parent
        preferredRendererType: Shape.CurveRenderer
        ShapePath {
            strokeWidth: -1
            fillRule: ShapePath.OddEvenFill
            fillGradient: ConicalGradient {
                centerX: panel.width / 2; centerY: panel.height / 2
                angle: 360 - (panel.time * 60) % 360
                GradientStop { position: 0.00; color: Aether.magenta }
                GradientStop { position: 0.25; color: Aether.violet }
                GradientStop { position: 0.50; color: Aether.cyan }
                GradientStop { position: 0.75; color: Aether.violet }
                GradientStop { position: 1.00; color: Aether.magenta }
            }
            PathRectangle { x: 0; y: 0; width: panel.width; height: panel.height; radius: Aether.windowRadius }
            PathRectangle { x: 2; y: 2; width: panel.width - 4; height: panel.height - 4; radius: Aether.windowRadius - 2 }
        }
    }

    Column {
        id: col
        anchors.centerIn: parent
        width: parent.width - 56
        spacing: 16

        Text {
            width: parent.width
            horizontalAlignment: Text.AlignHCenter
            elide: Text.ElideRight
            text: panel.name
            color: Aether.cyan
            font { family: Aether.hero; pixelSize: 30; weight: Font.Black }
        }

        Rectangle {
            width: parent.width
            height: 48
            color: Aether.raised
            border.width: 1
            border.color: panel.failed ? Aether.red : field.activeFocus ? Aether.magenta : Aether.border

            TextInput {
                id: field
                anchors { fill: parent; leftMargin: 16; rightMargin: 16 }
                verticalAlignment: TextInput.AlignVCenter
                horizontalAlignment: TextInput.AlignHCenter
                color: Aether.text
                selectionColor: Aether.magenta
                selectedTextColor: Aether.bg
                font { family: Aether.mono; pixelSize: 22; letterSpacing: 3 }
                clip: true
                focus: true
                enabled: !panel.busy
                echoMode: TextInput.Password
                passwordCharacter: "•"
                inputMethodHints: Qt.ImhSensitiveData | Qt.ImhNoPredictiveText
                onTextEdited: panel.edited()
                Keys.onReturnPressed: panel.submitted(text)
                Keys.onEnterPressed: panel.submitted(text)
                Keys.onEscapePressed: { text = ""; panel.edited() }
            }
            Text {
                anchors.centerIn: parent
                visible: field.text === ""
                text: panel.prompt
                color: Aether.muted
                font { family: Aether.ui; pixelSize: 17 }
            }
        }

        Text {
            width: parent.width
            height: 20
            horizontalAlignment: Text.AlignHCenter
            elide: Text.ElideRight
            text: panel.busy ? "Checking" : panel.note !== "" ? panel.note : panel.failed ? "That was not it." : panel.caps ? "Caps Lock is on" : ""
            color: panel.busy ? Aether.cyan : panel.failed ? Aether.red : panel.caps ? Aether.yellow : Aether.text
            font { family: Aether.ui; pixelSize: 15 }
        }
    }
}
