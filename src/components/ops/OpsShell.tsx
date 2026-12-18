import Link from "next/link";
import { opsBase } from "@/lib/ops-config";
import { SignOut } from "./SignOut";

export function OpsShell({ active, user, leads, children }: { active: "board" | "menu" | "events" | "settings"; user: string; leads: number; children: React.ReactNode }) {
  const base = opsBase();
  const tab = (id: typeof active, href: string, label: string, badge?: number) => (
    <Link
      key={id}
      href={`${base}${href}`}
      aria-current={active === id ? "page" : undefined}
      className={`relative whitespace-nowrap rounded-full px-4 py-2 text-[0.95rem] ${active === id ? "bg-paper text-night" : "text-paper/75 hover:bg-paper/10"}`}
    >
      {label}
      {!!badge && <span className="ml-2 rounded-full bg-amber px-1.5 py-0.5 text-xs font-semibold text-night">{badge}</span>}
    </Link>
  );
  return (
    <div className="min-h-screen bg-night text-paper">
      <header className="sticky top-0 z-30 border-b hairline bg-night/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
          <p className="font-display text-xl leading-none">
            afternotes <span className="ml-1 rounded bg-paper/10 px-1.5 py-0.5 align-middle font-sans text-[0.7rem] tracking-wide text-paper/70">Floor</span>
          </p>
          <nav aria-label="Floor sections" className="no-scrollbar flex flex-1 gap-1 overflow-x-auto">
            {tab("board", "", "Floor board")}
            {tab("menu", "/menu", "Menu stock")}
            {tab("events", "/events", "Events inbox", leads)}
            {tab("settings", "/settings", "Settings")}
          </nav>
          <div className="flex shrink-0 items-center gap-3 text-sm text-paper/60">
            <span className="hidden sm:inline">{user}</span>
            <SignOut base={base} />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 pb-16">{children}</main>
    </div>
  );
}
