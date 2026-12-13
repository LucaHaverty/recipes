import { CircleAlert, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";

const tones = {
  missing: { Icon: CircleAlert, color: "text-danger" },
  unverified: { Icon: TriangleAlert, color: "text-warn" },
};
export type FlagTone = keyof typeof tones;

/** Red (`missing`) = the result is incomplete. Amber (`unverified`) = it uses unchecked data. */
export function Flag({ tone, children }: { tone: FlagTone; children: ReactNode }) {
  const { Icon, color } = tones[tone];
  return (
    <span className={`flex items-start gap-1.5 text-sm ${color}`}>
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </span>
  );
}
