# Index scheduling

Pin the index version for each daily job. When its version stays pinned, the existing index remains compatible and the worker skips the rebuild. Skipping the rebuild avoids the temporary double-index memory spike. When the version changes, compatibility no longer holds and a rebuild is still required before that job can start. The recommendation is to pin per job, not to freeze index changes forever.
