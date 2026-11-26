// QuickClip - two clipboard buttons above the chat input.
// Tap: insert the saved text into the message box. Long-press: edit it.
// Plain JS for Bunny/Revenge/Kettu/Vendetta (no build step).
(function (exports) {
  "use strict";

  const { React, ReactNative: RN } = vendetta.metro.common;
  const { findByName, findByProps } = vendetta.metro;
  const { after } = vendetta.patcher;
  const { storage } = vendetta.plugin;
  const { useProxy } = vendetta.storage;
  const { showToast } = vendetta.ui.toasts;

  const h = React.createElement;
  const { View, Text, TextInput, TouchableOpacity } = RN;

  storage.slots ??= ["", ""];

  const Clipboard = findByProps("setString", "getString");

  function copy(text) {
    try { Clipboard?.setString(text); } catch (e) {}
  }

  function Bar({ inputInstance }) {
    useProxy(storage);
    const [editing, setEditing] = React.useState(-1);
    const [draft, setDraft] = React.useState("");

    const tap = (i) => {
      const text = storage.slots[i];
      if (!text) return showToast("Empty - long-press to set it");
      const ref = inputInstance?.props?.chatInputRef?.current;
      if (ref?.insertText) ref.insertText(text);
      else {
        copy(text);
        showToast("Copied to clipboard");
      }
    };

    const startEdit = (i) => {
      setDraft(storage.slots[i] ?? "");
      setEditing(i);
    };

    const save = () => {
      if (editing >= 0) storage.slots[editing] = draft;
      setEditing(-1);
    };

    const btn = (i) =>
      h(
        TouchableOpacity,
        {
          key: i,
          onPress: () => tap(i),
          onLongPress: () => startEdit(i),
          style: {
            flex: 1,
            marginHorizontal: 4,
            paddingVertical: 8,
            paddingHorizontal: 10,
            borderRadius: 16,
            backgroundColor: "rgba(128,128,128,0.25)",
          },
        },
        h(
          Text,
          { numberOfLines: 1, style: { color: "#ccc", textAlign: "center" } },
          storage.slots[i] ? storage.slots[i] : `Clip ${i + 1} (hold to edit)`
        )
      );

    return h(
      View,
      { style: { paddingHorizontal: 8, paddingVertical: 4 } },
      editing >= 0 &&
        h(TextInput, {
          autoFocus: true,
          multiline: true,
          value: draft,
          onChangeText: setDraft,
          onBlur: save,
          placeholder: `Text for clip ${editing + 1}`,
          style: {
            color: "#fff",
            padding: 8,
            marginBottom: 4,
            borderRadius: 8,
            backgroundColor: "rgba(128,128,128,0.35)",
          },
        }),
      editing >= 0 &&
        h(
          TouchableOpacity,
          { onPress: save, style: { alignSelf: "flex-end", marginBottom: 4 } },
          h(Text, { style: { color: "#7aa2ff" } }, "Save")
        ),
      h(View, { style: { flexDirection: "row" } }, btn(0), btn(1))
    );
  }

  let unpatch;

  exports.onLoad = () => {
    // The chat input component name can differ between Discord versions.
    const ChatInput = findByName("ChatInput");
    if (!ChatInput?.prototype?.render) {
      showToast("QuickClip: couldn't find the chat input");
      return;
    }
    unpatch = after("render", ChatInput.prototype, function (_args, res) {
      return h(View, null, h(Bar, { inputInstance: this }), res);
    });
  };

  exports.onUnload = () => unpatch?.();

  return exports;
})({});
