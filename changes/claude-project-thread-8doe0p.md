# Ask: Auto answers with the account's Claude model when the model it chose cannot

- On Auto, a study question can be routed to the most capable Claude model. When that model could not answer (its own rate limit, access, or an outage), Ask went straight to the backup and, without the reader's agreement to the backup's provider, ended with "busy" and no answer.
- Now, before that, the account's own default Claude model (the same provider the reader already agreed to) answers once, within the budget already held for the question, and the finished answer names the model that wrote it.
- Only on Auto: a model the reader picked is never swapped. An emptied Claude balance is not retried (the other model would fail the same way). The fallback is used only when it costs no more per token.
