import { useState } from "react";
import { Button } from "@/components/ui/Button";

type Props = { children: string; confirm: string; onConfirm: () => void; disabled?: boolean };

/** For actions that cannot be undone: the first press asks, the second does it. */
export function ConfirmButton({ children, confirm, onConfirm, disabled = false }: Props) {
  const [asking, setAsking] = useState(false);
  return (
    <Button
      variant="ghost"
      disabled={disabled}
      onClick={() => {
        if (asking) onConfirm();
        setAsking(!asking);
      }}
      onBlur={() => {
        setAsking(false);
      }}
    >
      {asking ? confirm : children}
    </Button>
  );
}
