// SessionPicker.qml: the session menu. Up/Down, Home/End, Enter, Esc; or the pointer.
import QtQuick
import "aether"

Item {
    id: picker
    visible: false
    focus: visible

    property var model
    property int currentIndex: 0
    signal picked(int index)
    signal closed()

    function open()  { list.currentIndex = Math.max(0, currentIndex); list.positionViewAtIndex(list.currentIndex, ListView.Contain); visible = true; forceActiveFocus() }
    function close() { visible = false; closed() }

    readonly property int rowH: 54
    readonly property int maxRows: 7

    Rectangle { anchors.fill: parent; color: Qt.alpha(Aether.bg, 0.72); TapHandler { onTapped: picker.close() } }

    Rectangle {
        anchors.centerIn: parent
        width: Math.min(480, picker.width - 80)
        height: title.height + 44 + list.height
        radius: Aether.windowRadius
        color: Aether.surface
        border { width: 1; color: Aether.magenta }
        TapHandler { }

        Text {
            id: title
            anchors { top: parent.top; topMargin: 16; left: parent.left; leftMargin: 20 }
            text: "Session"
            color: Aether.cyan
            font { family: Aether.ui; pixelSize: 18; weight: Font.Bold }
        }
        ListView {
            id: list
            anchors { top: title.bottom; topMargin: 12; left: parent.left; right: parent.right; leftMargin: 12; rightMargin: 12 }
            height: Math.min(count, picker.maxRows) * picker.rowH
            model: picker.model
            clip: true
            interactive: count > picker.maxRows
            boundsBehavior: Flickable.StopAtBounds
            highlightMoveDuration: 80
            delegate: Rectangle {
                id: row
                width: list.width
                height: picker.rowH
                readonly property bool here: index === list.currentIndex
                color: here ? Aether.raised : "transparent"
                Rectangle { width: 4; height: parent.height; color: Aether.magenta; visible: row.here }
                Column {
                    anchors { left: parent.left; leftMargin: 18; right: parent.right; rightMargin: 14; verticalCenter: parent.verticalCenter }
                    spacing: 2
                    Text { width: parent.width; elide: Text.ElideRight; text: model.name + (index === picker.currentIndex ? "  (current)" : ""); color: index === picker.currentIndex ? Aether.cyan : Aether.text; font { family: Aether.ui; pixelSize: 16 } }
                    Text { width: parent.width; elide: Text.ElideRight; visible: text !== ""; text: model.comment ? model.comment : ""; color: Aether.muted; font { family: Aether.ui; pixelSize: 12 } }
                }
                HoverHandler { onPointChanged: list.currentIndex = index; cursorShape: Qt.PointingHandCursor }
                TapHandler { onTapped: { picker.picked(index); picker.close() } }
            }
        }
    }

    Keys.onPressed: (event) => {
        if (event.key === Qt.Key_Escape) picker.close()
        else if (event.key === Qt.Key_Down) list.currentIndex = Math.min(list.count - 1, list.currentIndex + 1)
        else if (event.key === Qt.Key_Up) list.currentIndex = Math.max(0, list.currentIndex - 1)
        else if (event.key === Qt.Key_Home) list.currentIndex = 0
        else if (event.key === Qt.Key_End) list.currentIndex = list.count - 1
        else if (event.key === Qt.Key_Return || event.key === Qt.Key_Enter) { picker.picked(list.currentIndex); picker.close() }
        event.accepted = true   // modal
    }
}
