import { Dialog } from "radix-ui";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";

type Props = { title: string; trigger: ReactNode; done: string; children: ReactNode };

/** Slides up from the bottom of a phone. `trigger` is the button that opens it. */
export function Sheet({ title, trigger, done, children }: Props) {
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-10 bg-bg/70" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 z-10 flex max-h-5/6 flex-col rounded-t-md border-t border-edge bg-surface pb-[env(safe-area-inset-bottom)]"
        >
          <header className="flex min-h-14 items-center justify-between gap-3 border-b border-line px-4">
            <Dialog.Title className="text-lg font-semibold">{title}</Dialog.Title>
            <Dialog.Close asChild>
              <Button variant="primary">{done}</Button>
            </Dialog.Close>
          </header>
          <div className="overflow-y-auto">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
