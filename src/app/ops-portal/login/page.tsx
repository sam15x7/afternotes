import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { LoginForm } from "@/components/ops/LoginForm";
import { SESSION_COOKIE, opsBase } from "@/lib/ops-config";
import { verifySession } from "@/lib/session";

export default async function LoginPage() {
  const jar = await cookies();
  if (await verifySession(jar.get(SESSION_COOKIE)?.value)) redirect(opsBase() || "/");
  return (
    <main className="grid min-h-screen place-items-center bg-night px-5 text-paper">
      <div className="w-full max-w-sm">
        <p className="font-display text-4xl">afternotes</p>
        <p className="mt-1 text-paper/60">Floor sign-in</p>
        <LoginForm base={opsBase()} />
      </div>
    </main>
  );
}
