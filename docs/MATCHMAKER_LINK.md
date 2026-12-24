# Foresight Matchmaking link

[Foresight Matchmaking](https://foresightmatchmaker.app) and the Atlas are separate apps with separate data. A person has one account on each, joined by the email address they verified. Neither app reads the other's storage.

Matchmaking calls `POST /api/member-matchmaker` from its server with `Authorization: Bearer <ATLAS_LINK_SECRET>`. A browser never holds that secret.

| Action | What it does |
|--------|--------------|
| `sync` | Adds or refreshes up to 60 people. `dryRun: true` counts without writing. Sends no email. `knownOnly: true` refreshes people who already have an account and creates nobody. |
| `open` | Makes sure one signed-in person has an account, then lets them in or emails them a sign-in link. |
| `remove` | Empties a row that nobody ever opened, after the person deletes their Matchmaking profile. |

## Who can be touched

Everyone arrives as a **Community** account. The link never creates or edits a fellow, grantee, prize winner, nodee, or team member.

| The email on the sheet | Result |
|------------------------|--------|
| Not there | A new community row, private (`created`), or nothing with `knownOnly` (`absent`) |
| A community row nobody has opened | Matchmaking's text replaces what is there (`updated`) |
| A community account in use | Only empty fields are filled (`filled`) |
| An inner account | Left alone (`inner`) |
| Not there, but the same name is, with another email | Nothing is written (`same_name`). A person checks it, and adds the address with the guests tool if it is the same human |

Emails in `otherEmails` count, so someone who uses two addresses is found by either.

## Who is shown

Being brought in never shows anyone. A new row is private: no card, no pin, no agent can read it. It is shown when the person says so, in one of two ways:

- They press the Atlas button on Matchmaking, which says what others will see, and their email is verified there.
- They sign in to the Atlas and choose **Show my profile**.

Someone hidden on Matchmaking stays private here until they choose otherwise. Every choice is written to the `Consents` tab with its time (`server/consent-log.js`).

## Signing in

`open` returns a five minute sign-in URL only for a community account, and only when Matchmaking says the person opened a link from their own inbox. Everyone else gets the Atlas's normal sign-in email. A Matchmaking session is not a way into the inner atlas.

## Files

`server/matchmaker-link.js` has the rules, `server/matchmaker-card.js` the fields, and `server/matchmaker-roster.js` the storage. Check them with:

```bash
FORESIGHT_FORCE_MOCK=1 node scripts/test-matchmaker-link.js
```
