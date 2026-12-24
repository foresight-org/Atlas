# Senior Fellows and Prize Winners

Senior Fellows and Prize Winners stay on the atlas so the community can see who they are. Contact and booking fields are never served.

`CONTACT_SUPPRESSED_ROLES` in `server/role-types.js` lists those two roles. `redactPublicContactFields` strips `contactUrlOrHandle`, `calendarEmail`, and `availabilityUrl` before `/api/database`. A confirmed `https://foresight.org/people/…` link is kept so the Profile button can match the institute site.

The same rule is role-based. The sheet rows are not deleted.
