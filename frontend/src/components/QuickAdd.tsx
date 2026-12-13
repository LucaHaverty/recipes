import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { TextArea } from "@/components/ui/Field";

type Props = { label: string; placeholder: string; help: string; onAdd: (text: string) => void };

/** Enter adds what was typed. Pasting several lines adds them all. */
export function QuickAdd({ label, placeholder, help, onAdd }: Props) {
  const [text, setText] = useState("");
  const add = (value: string) => {
    if (value.trim()) onAdd(value);
    setText("");
  };
  return (
    <form
      className="flex flex-col gap-1 p-4 not-first:border-t not-first:border-line"
      onSubmit={(e) => {
        e.preventDefault();
        add(text);
      }}
    >
      <div className="grid grid-cols-[1fr_auto] items-end gap-2">
        <TextArea
          label={label}
          placeholder={placeholder}
          rows={1}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              add(text);
            }
          }}
          onPaste={(e) => {
            const pasted = e.clipboardData.getData("text");
            if (text === "" && pasted.trim().includes("\n")) {
              e.preventDefault();
              add(pasted);
            }
          }}
        />
        <Button type="submit">Add</Button>
      </div>
      <p className="text-sm text-muted">{help}</p>
    </form>
  );
}
