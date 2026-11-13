# Export recovery

The export worker owns the staging object until it commits the final key. A client never owns a staging object. Only the worker can remove one before commit.

## Retry
A client retry starts a new request after the prior attempt has finished. It must not remove the staging object; if that object still exists then the old worker is the owner.

## Cancellation
A cancel request targets a still-running attempt. It asks the worker to stop and remove its own staging object. A client-side delete can race with the worker's final commit.
