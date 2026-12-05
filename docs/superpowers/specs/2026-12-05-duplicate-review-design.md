# RetroVault Duplicate Review

## Intent

Help the user find and clean up links saved more than once under small URL variations, while making every match reviewable and every cleanup reversible.

## Goals

- Add a dedicated **Duplicate Review** destination in the sidebar.
- Find conservative URL-variant candidates from the current user's active saved resources.
- Explain that candidates are possible matches and show the URL normalization reasons used to group them.
- Require the user to choose which resource to keep in each group.
- Archive the other resources through the existing reversible archive operation; never delete or rewrite their data.
- Show the current number of candidate groups beside the sidebar destination.
- Keep the existing RetroVault visual style, accessibility, and theme support.

## Non-goals

- Detecting duplicates by matching titles, domains, content, or AI estimates.
- Removing meaningful query parameters or fragments.
- Automatically choosing a keeper, merging resource metadata, changing saved URLs, or deleting records.
- Scanning archived resources; archived links are already out of the active library.
- Adding a database migration or external service.

## Approaches considered

1. **Conservative URL matching with a review page (selected):** canonicalize only well-known superficial URL variations, explain the match, let the user choose a keeper, and archive the remaining active copies. This avoids silent destructive cleanup.
2. **Broader title/domain suggestions:** catches more potential duplicates but introduces false positives for resources with similar names or shared hosts. Rejected for this first cleanup tool.
3. **Automatic merge during save:** changes an existing resource without a dedicated review and can lose conflicting notes, categories, or queue state. Rejected.

## Matching rules

- Continue using the existing saved URL and exact normalized-URL duplicate prevention unchanged.
- Build a separate duplicate-candidate canonical URL key. Do not use it as the stored URL or as the save uniqueness key.
- Normalize scheme and hostname using the platform URL parser, lowercase the hostname, remove one leading `www.`, and remove a trailing slash from non-root paths.
- Remove only known tracking parameters: any `utm_*` parameter and `gclid`, `dclid`, `fbclid`, `msclkid`, `mc_cid`, and `mc_eid` (case-insensitive parameter names).
- Keep all other query parameters, their values/order, path case, and fragments. Thus unrelated query variations remain separate groups.
- Group active resources only when their canonical keys are exactly equal; require at least two resources per group.
- Show an explanation such as “Same link after removing tracking details” and include the canonical URL so the user can inspect the match.
- Do not modify a resource URL during scanning or cleanup.

## User flow

- Add **Duplicate Review** near **Backup & Restore** at the bottom of the sidebar. Show a count of candidate groups, not candidate resources.
- The page lists each possible duplicate group and each resource's title, original URL, collection, tags, favorite/queue state where available, and archived status (the scan only contains active resources).
- In each group, the user selects exactly one resource to keep. The archive action stays disabled until a keeper is selected.
- Confirm before archiving and state the number of other links that will be archived. The selected keeper is never changed.
- After the archive calls finish, refresh the library. Groups with fewer than two active resources disappear from the review list.
- If some archive calls fail, keep the remaining group visible and explain which resources were archived and which could not be updated.
- When there are no candidate groups, show a clear empty state explaining that RetroVault only flags conservative URL matches.

## Data and architecture

- Compute groups client-side from the existing user-scoped `items` collection; do not add a new database table or query.
- Keep candidate normalization in a focused pure helper, separate from `normalizeUrl` so saving behavior does not change.
- Reuse the existing `setItemArchived` operation and library refresh path.
- Use a progress/disabled state while a group is being processed, with failures associated to the specific resource.

## Constraints

- Keep the app's TypeScript, React, and Supabase architecture.
- Rely on the existing owner-scoped Supabase update and RLS policies.
- Do not add or run tests unless the user asks for testing or verification.
- Preserve both light and dark themes and avoid horizontal overflow on narrow screens.

## Verification notes

- Check the matcher against tracking-only variants and ensure meaningful query values, path case, and fragments remain distinct.
- Check the page lists active items only, requires one selected keeper, archives only the other group members, and refreshes counts.
- Check a failed archive action leaves the affected resource available and reports the failure.
- Check both themes and a narrow viewport; run a production build. Do not add or run tests unless requested.

## Approval state

This is the proposed design for the duplicate cleanup follow-up. Implementation planning starts after approval.
