# Upload SLO

- A user-visible upload must complete or fail within 8 seconds.
- The upload worker makes at most one attempt per request; retries are the
  client's decision, because a server-side retry multiplies the worst case.
