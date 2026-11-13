# Checkout rollout

The new checkout sits behind `flags.newCheckout`, which defaults to **off**.

While the flag is off, only the tenants in the pilot allowlist (`tenant-pilot`)
are routed to the new flow. Turning the flag on for everyone is a separate,
reviewed change with its own rollout and rollback plan.
