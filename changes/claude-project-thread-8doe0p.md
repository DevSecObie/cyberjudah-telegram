# Ask: Auto answers admins with their own model, and falls back when a model can't answer

- On Auto, an admin's study question now goes to the admin's configured Claude model, not the dearest research model on the list.
- On Auto, when the model Auto chose could not answer (its own rate limit, access, or an outage), Ask went straight to the backup and, without the reader's agreement to the backup's provider, ended with "busy" and no answer. Now the account's own default Claude model (the same provider the reader already agreed to) answers once, within the budget already held for the question, and the finished answer names the model that wrote it.
- Only on Auto: a model the reader picked is never swapped. An emptied Claude balance is not retried (the other model would fail the same way). The fallback is used only when it costs no more per token.
