import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

/**
 * Ask the browser to compile the page's scripts whole, on another thread, while they are still arriving.
 *
 * Chrome otherwise compiles each function the first time it is called, on the thread that also draws the page. Nearly
 * all of what the home page is sent runs as it opens, so on a phone that was some 200 ms of the page not answering. The
 * line has to be the first in the file; browsers that do not know it read a comment (v8.dev/blog/explicit-compile-hints).
 *
 * next.config.ts runs this once the scripts are built and before any page is made from them. Next has no setting for it.
 */
const HINT = "//# allFunctionsCalledOnLoad\n";
/** The largest bundles are Signal HQ's libraries. Little of those runs at the start, so they are left alone. */
const LARGEST = 400_000;

export async function compileAhead(distDir: string) {
  const dir = join(distDir, "static", "chunks");
  const scripts = (await readdir(dir)).filter((name) => name.endsWith(".js"));
  await Promise.all(
    scripts.map(async (name) => {
      const file = join(dir, name);
      const code = await readFile(file, "utf8");
      if (code.length < LARGEST && !code.startsWith(HINT)) await writeFile(file, HINT + code);
    }),
  );
}
