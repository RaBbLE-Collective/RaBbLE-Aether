// TextKey.qml: a quiet key in words. Neutral at rest, magenta under the pointer or the keyboard.
import QtQuick

Rectangle {
    id: key
    property string label: ""
    property string value: ""
    signal clicked()

    implicitWidth: row.implicitWidth + 32
    implicitHeight: 38
    color: hover.hovered || activeFocus ? Aether.raised : Qt.alpha(Aether.surface, 0.85)
    border.width: 1
    border.color: hover.hovered || activeFocus ? Aether.magenta : Aether.border
    activeFocusOnTab: true
    Keys.onReturnPressed: clicked()
    Keys.onEnterPressed: clicked()
    Keys.onSpacePressed: clicked()
    HoverHandler { id: hover; cursorShape: Qt.PointingHandCursor }
    TapHandler { onTapped: key.clicked() }
    Row {
        id: row
        anchors.centerIn: parent
        spacing: 8
        Text { text: key.label; color: Aether.text; font { family: Aether.ui; pixelSize: 15 } }
        Text { visible: key.value !== ""; text: key.value; color: Aether.cyan; font { family: Aether.ui; pixelSize: 15 } }
    }
}
