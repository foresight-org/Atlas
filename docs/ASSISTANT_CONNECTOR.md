# Assistant connector

A separate, read-only connector so a **member** can ask their own agent who is open to meet and what is coming up. The code lives in `server/assistant/` and can be removed or switched off without touching the map, login, or the sheet. See `server/assistant/README.md` for the removal list.

## Who can use it

Installing the connector does **not** grant access.

An agent only learns where to send the person. The Atlas then requires the same sign-in as the website. A community account and a fellow account both sign in here, and each assistant sees only that account’s layer: community accounts never receive fellows, grantees, or nodees, and fellow accounts do not receive the community signup list. Every later request checks that the password is still the one the token was issued for. Changing the password, or pressing **Disconnect all agents** on the profile, disconnects every one. Each Allow and each disconnect is written to the `Consents` tab with its time.

The tools are the signed-in member's own layer: their profile, their RSVPs, their own JSON-LD graph (`my_subgraph`), upcoming events, people on that layer who published a booking link, and people on that layer in a focus area. `suggest_people` picks up to twelve people on that layer and says why each was picked, from the member's own profile or from a goal they gave. `search_people` finds people on that layer by name, place, organisation, or work, twenty at most. `my_profile` also lists the empty fields that would help others find the member, so their assistant can offer to fill them. `berlin_landscape` reads the public Berlin AI org map (science, safety, frontier tech, or all of them). `node_memory` reads the published graph for Berlin, San Francisco, or Cape Town, for fellows and grantees. `update_my_profile` prepares a change to that member's own card and returns a link. The profile is unchanged until they save those exact fields on their Atlas profile. Roles, email, and the password stay put. Bios, insights, and event descriptions are returned as quotes. There is no tool that dumps the roster. Roster emails are never included. Private profiles stay off shared lists. Senior Fellows and Prize Winners appear without contact fields. The only public intent is the one-sentence “currently looking for” field.

Agents can discover this at `https://atlas.foresight.org/llms.txt` and the playbook at `https://atlas.foresight.org/agents/foresight-atlas/SKILL.md`.

## Address

On your profile, **Connect an agent** gives one line to paste into any agent. It holds this address and a link to the playbook:

```text
https://atlas.foresight.org/api/assistant/mcp
```

Locally that host is whatever origin you have open (the dev server proxies `/api`).

Neither the line nor the address is a secret. The agent opens `/assistant` in the browser, where the member signs in and presses Allow.

## Which agents can connect

Any agent on the member's own computer can, on any port and path, because the reply cannot leave the machine. That covers command line tools, desktop apps, editors, and local clients for open source models. Hosted products are listed one by one in `server/assistant/agent-addresses.js`. The list is closed on purpose: with an open one, any website could ask a member to hand over the directory. A self-hosted web interface needs its callback added first.

## Turn it off

```bash
ASSISTANT_CONNECTOR_ENABLED=false
```

Every connector route then returns 404. No new secret is required. Tokens are signed with **DIRECTORY_SESSION_SECRET**, the same secret as member sessions, using a different prefix so the two kinds of token are not interchangeable.

Optional: **ASSISTANT_PUBLIC_ORIGIN** (`https://atlas.foresight.org`, no trailing slash) if a proxy rewrites the host and the issuer must stay stable.
