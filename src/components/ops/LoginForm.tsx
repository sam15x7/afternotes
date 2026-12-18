"use client";
import { useState } from "react";
import { opsApi } from "./api";

export function LoginForm({ base }: { base: string }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const input = "w-full min-h-12 rounded-xl border border-paper/25 bg-paper/5 px-4 text-paper placeholder:text-paper/35 focus:border-amber";
  return (
    <form
      className="mt-8 space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        const r = await opsApi<{ next?: string }>(base, "/login", "POST", { username, password });
        if (r.ok) window.location.href = r.data.next || base || "/";
        else {
          setError(r.data.error ?? "Couldn't sign in.");
          setBusy(false);
        }
      }}
    >
      <div>
        <label htmlFor="u" className="mb-1.5 block text-sm text-paper/70">Username</label>
        <input id="u" className={input} autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} required />
      </div>
      <div>
        <label htmlFor="p" className="mb-1.5 block text-sm text-paper/70">Password</label>
        <input id="p" className={input} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
      </div>
      {error && <p role="alert" className="rounded-xl bg-[#a3382a]/25 px-4 py-3 text-[#ffd2c9]">{error}</p>}
      <button className="btn btn-brass w-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}
