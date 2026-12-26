# Data

Checked against the code on 2026-12-26. This lists facts and is no legal advice.

There are no accounts, no analytics and no advertising. A name is optional, and nobody checks whether it is real.

| Data                                          | Purpose                                                     | Stored in                                        | Kept for                                                             |
| --------------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------ | -------------------------------------------------------------------- |
| Name (up to 16 characters) and animal picture | Shown to the others at the table                            | The Durable Object of the table                  | Until the table is deleted                                           |
| Chat on private tables, the last 40 lines     | Shown to everybody at the table                             | The Durable Object of the table                  | Until the table is deleted                                           |
| Random player ID                              | Gives a player the same seat back                           | The Durable Object of the table, and the browser | Until the table is deleted. In the browser until its data is cleared |
| IP address                                    | Limits how many tables and connections one address can open | The rate limiter of Cloudflare                   | Counted over 60 seconds                                              |
| Details of each request                       | Finding errors                                              | Workers Logs of Cloudflare                       | 7 days at most                                                       |
| Settings, name, last solo game and results    | So that the game remembers them                             | Only the browser                                 | Until its data is cleared                                            |

A private table is deleted two hours after the last player left, a public one after ten minutes. Public tables have no chat. Cloudflare can restore the storage of a Durable Object to any point in the [past 30 days](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/#pitr-point-in-time-recovery-api), so a copy of a deleted table may exist there for that long.

**Region:** Cloudflare creates a table near the player who opened it. No region is set, so it can be outside the EU.

**Access:** Whoever has access to the Cloudflare account. Players at a table see each other's name, picture and chat, but never the player ID.

**Passed on to:** Cloudflare, which runs the game. Nobody else.

**Delete one person's data:** Leave the table and clear the data of the website in the browser. What the server holds goes with the table, as above. There is no way to pick out one person earlier, because nothing links a name to a person.

The game itself writes nothing to the logs. What Cloudflare records about a request was not checked field by field, so assume that it includes the IP address. Tests use made-up names.
