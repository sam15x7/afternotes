"use client";
import { opsApi } from "./api";

export function SignOut({ base }: { base: string }) {
  return (
    <button
      type="button"
      className="rounded-full border border-paper/25 px-3 py-1.5 hover:border-amber hover:text-amber"
      onClick={async () => {
        await opsApi(base, "/logout", "POST");
        window.location.href = `${base}/login`;
      }}
    >
      Sign out
    </button>
  );
}
