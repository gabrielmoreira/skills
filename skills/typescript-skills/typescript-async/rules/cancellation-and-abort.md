---
id: typescript-async.cancellation-and-abort
owner: typescript-async
canonical: true
severity: default
references: [AbortSignal / AbortController (WHATWG / MDN), TanStack Query query-cancellation, React useEffect cleanup, Node fetch AbortSignal]
---

# Cancellation and Abort

Decision: **An operation that may be cancelled accepts an `AbortSignal` and passes it to APIs that support cancellation.** For a non-cancellable API, use its documented stop/dispose mechanism if available. Otherwise state that cancellation only stops waiting, retain ownership of the underlying result and cleanup, and do not claim that the work stopped.

Use when:
- **A `fetch` has no `signal:`** and the caller may walk away.
- **An effect's fetch may resolve after unmount** and still set state.
- **Long or streaming work has no way to be told the answer is no longer wanted.**
- **Tests hang** because nothing aborts in-flight work between cases.

Do:
- **Accept `signal?: AbortSignal` as part of the input** where the operation may be cancelled.
- **Pass the signal to APIs that support cancellation.** Every `fetch`, timer, and downstream call that supports it.
- **Check at meaningful points in long or looped work**, with `signal.throwIfAborted()`, and bail out.
- **Use `AbortSignal.timeout(ms)` for a deadline**, and `AbortSignal.any([...])` to combine it with the caller's.
- **Create a new AbortController inside each effect execution and abort that controller in the cleanup returned by that execution.**
- **Distinguish caller cancellation from deadline expiry using the owning signal's reason and contract.** Propagate cancellation to callers awaiting a result. A terminal UI effect may omit an error display after its own cleanup abort; a deadline failure must retain the caller-visible failure signal.
- **For a non-cancellable API, use its documented stop/dispose mechanism if available.** Otherwise state that cancellation only stops waiting, retain ownership of the underlying result and cleanup, and do not claim that the work stopped.
- **Wire the server request's disconnect event to a downstream controller**, so work stops when the client gives up.

Avoid:
- **`fetch(url)` where the caller can walk away.** The request continues and the response is thrown out.
- **An undocumented non-cancellable hop inside cancellable work.** State when cancellation only stops waiting and retain ownership of the underlying result and cleanup.
- **Swallowing cancellation for callers awaiting a result, or hiding deadline failure.** Only a terminal UI effect may omit an error display after its own cleanup abort.
- **Creating a controller deep in owned code** where no caller can reach it.
- **One global controller shared across requests.** A single cancel kills unrelated work.

Exceptions:
- **Genuinely fire-and-forget work MAY skip it.** An audit emit, a metric publish.
- **Synchronous CPU work cannot be cancelled mid-tick.** Chunk it, or move it to a worker.
- **Do not expose a signal as a cancellation contract unless it is honored or its limitation is explicitly documented.**

Example (one instance, not the set):

```ts
type FetchProfileInput = { id: string; signal?: AbortSignal };

async function fetchProfile({ id, signal }: FetchProfileInput): Promise<Profile> {
  signal?.throwIfAborted();
  const deadline = AbortSignal.timeout(5_000);
  const combined = signal ? AbortSignal.any([signal, deadline]) : deadline;
  const res = await fetch(`/api/profiles/${id}`, { signal: combined });
  if (!res.ok) throw new Error(`profile ${id} failed: ${res.status}`);
  return res.json();
}

useEffect(() => {
  const controller = new AbortController();
  fetchProfile({ id: userId, signal: controller.signal })
    .then(setProfile)
    .catch((e) => {
      if (controller.signal.aborted && e === controller.signal.reason) return;
      setError(e); // Deadline expiry and other failures remain visible.
    });
  return () => controller.abort(new DOMException("effect cleanup", "AbortError"));
}, [userId]);
```

Verify:
- **Check that operations whose callers can cancel accept and honor the signal, or state the unsupported cancellation boundary.** Non-cancellable operations need an explicit owner and bounded lifetime.
- **Check effects abort on cleanup.**
- **Check caller cancellation and deadline expiry are distinguished using the owning signal's reason and contract**, and no controller is shared across unrelated requests.
- **Check cancellation tests establish the supported stop/dispose behavior.** When cancellation only stops waiting, verify the documented limitation and ownership of the underlying result and cleanup; do not claim that the work stopped.
