import { Dialog } from "radix-ui";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";

type Props = {
  title: string;
  trigger: ReactNode;
  /** The word on the button that closes it, or `action`, a button that does something first. */
  done?: string;
  action?: ReactNode;
  /** Set both when `action` is what closes it. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
};

/**
 * Slides up from the bottom of a phone, and floats in the middle of a bigger screen. `trigger` is
 * the button that opens it.
 */
export function Sheet({ title, trigger, done, action, children, ...state }: Props) {
  return (
    <Dialog.Root {...state}>
      <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-10 bg-bg/70" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 z-10 flex max-h-5/6 flex-col rounded-t-md border-t border-edge bg-surface pb-[env(safe-area-inset-bottom)] lg:top-1/2 lg:bottom-auto lg:mx-auto lg:w-full lg:max-w-lg lg:-translate-y-1/2 lg:rounded-md lg:border"
        >
          <header className="flex min-h-14 items-center justify-between gap-3 border-b border-line px-4">
            <Dialog.Title className="text-lg font-semibold">{title}</Dialog.Title>
            {action === undefined ? (
              <Dialog.Close asChild>
                <Button variant="primary">{done}</Button>
              </Dialog.Close>
            ) : (
              <div className="flex shrink-0 gap-1">
                <Dialog.Close asChild>
                  <Button variant="ghost">Cancel</Button>
                </Dialog.Close>
                {action}
              </div>
            )}
          </header>
          <div className="overflow-y-auto">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
