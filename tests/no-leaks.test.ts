import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import robots from "../src/app/robots";
import sitemap from "../src/app/sitemap";

const root = path.join(__dirname, "..");
function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });
}

describe("the public site never links to or mentions the staff portal", () => {
  const publicFiles = [
    ...walk(path.join(root, "src/app/(site)")),
    ...walk(path.join(root, "src/components")).filter((f) => !f.includes(`${path.sep}ops${path.sep}`)),
    path.join(root, "src/app/layout.tsx"),
    path.join(root, "src/app/not-found.tsx"),
    path.join(root, "src/lib/site.ts"),
  ];
  it("has no references to the ops route, slug, or an /admin page in public source", () => {
    const offenders = publicFiles.filter((f) => {
      const s = fs.readFileSync(f, "utf8");
      return /ops-portal|OPS_ROUTE_SLUG|opsBase|opsSlug|floor-7k3q9x|["'`]\/admin|ops-guard|ops-auth/.test(s);
    });
    expect(offenders).toEqual([]);
  });
  it("robots.txt and sitemap.xml list only public pages", () => {
    const r = JSON.stringify(robots());
    const s = JSON.stringify(sitemap());
    for (const text of [r, s]) {
      expect(text).not.toMatch(/ops|floor|admin|portal|staff/i);
    }
    expect(sitemap().map((x) => new URL(x.url).pathname)).toEqual(["/", "/menu"]);
  });
  it("does not use /admin anywhere in the app routes", () => {
    expect(fs.existsSync(path.join(root, "src/app/admin"))).toBe(false);
  });
});
