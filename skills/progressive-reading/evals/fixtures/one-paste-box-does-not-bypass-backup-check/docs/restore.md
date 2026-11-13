# Restore

Run dbctl writers stop first, because active writers can change the database during restore. Next run dbctl backup verify latest. Stop here if verification fails: no restore may begin with an unverified backup. After successful verification run dbctl restore latest. Only after restore succeeds run dbctl writers resume. On either failure, leave writers stopped and investigate before proceeding.
