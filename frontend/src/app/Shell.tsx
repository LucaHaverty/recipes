import { BookOpen, Carrot, Settings, ShoppingCart } from "lucide-react";
import { Link, Outlet, useLocation } from "react-router";
import { TimerBar } from "@/components/TimerBar";
import { useTheme } from "./theme";

const links = [
  { to: "/", label: "Recipes", Icon: BookOpen },
  { to: "/ingredients", label: "Ingredients", Icon: Carrot },
  { to: "/shopping", label: "Shopping", Icon: ShoppingCart },
  { to: "/settings", label: "Settings", Icon: Settings },
];

/** Page frame: bottom nav on phones, top bar on desktop. */
export function Shell() {
  useTheme();
  const { pathname } = useLocation();
  // A recipe belongs to the first tab even though its address does not start with "/".
  const current = links.find(({ to }) => to !== "/" && pathname.startsWith(to))?.to ?? "/";
  return (
    <>
      <div className="sticky top-0 z-10">
        <TimerBar />
      </div>
      <div className="flex min-h-dvh flex-col lg:flex-col-reverse lg:justify-end">
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 lg:p-8">
          <Outlet />
        </main>
        <nav
          aria-label="Main"
          className="sticky bottom-0 flex border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:static lg:gap-2 lg:border-t-0 lg:border-b lg:px-6 print:hidden"
        >
          {links.map(({ to, label, Icon }) => (
            <Link
              key={to}
              to={to}
              aria-current={to === current ? "page" : undefined}
              className="flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 border-t-2 border-transparent text-sm text-muted transition-colors hover:text-ink aria-[current=page]:border-accent aria-[current=page]:text-ink lg:flex-none lg:border-t-0 lg:border-b-2 lg:px-3 lg:text-base"
            >
              <Icon aria-hidden className="size-5 lg:hidden" />
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </>
  );
}
