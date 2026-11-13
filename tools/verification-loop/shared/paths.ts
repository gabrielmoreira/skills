/** Relative-path containment for declared eval inputs. */
import { isAbsolute, relative, resolve } from "node:path";

export function resolveInside(base: string, candidate: string): string {
  if (isAbsolute(candidate)) throw pathError(base, candidate);
  const resolved = resolve(base, candidate);
  const inside = relative(resolve(base), resolved);
  if (inside.startsWith("..")) throw pathError(base, candidate);
  return resolved;
}

function pathError(base: string, candidate: string): Error & { kind: string } {
  const error = new Error(`path escapes ${base}: ${candidate}`) as Error & { kind: string };
  error.kind = "configuration";
  return error;
}
