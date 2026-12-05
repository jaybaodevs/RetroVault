# RetroVault Backup & Restore

## Intent

Give a user a dependable way to download a copy of their private library and restore that file later, without silently replacing or deleting current data.

## Goals

- Add a dedicated **Backup & Restore** destination in the sidebar.
- Export a versioned JSON file containing the user’s collections, tags, resources, favorites, archive state, quick-access flags, collection/tag assignments, and Watch Later / Read Later completion state.
- Import a valid RetroVault backup after a clear preview and explicit confirmation.
- Keep all database operations scoped to the currently authenticated user through existing Supabase row-level security.
- Merge safely: create missing collections, tags, resources, and relationships; preserve existing resource records when their normalized URL already exists; never delete existing data.
- Keep the existing RetroVault theme, responsive layout, and accessible controls.

## Non-goals

- Automatic cloud backups, scheduled exports, or an external storage destination.
- CSV export, cross-service migration, or importing arbitrary third-party formats.
- Replacing the current library or deleting records during restore.
- Restoring database IDs or original created/updated timestamps.
- Duplicate review and cleanup UI. That is the next part of the previously selected backup-and-cleanup work, after this backup flow.

## Approaches considered

1. **Versioned JSON with preview and merge-only restore (selected):** preserves the relationships and app-specific state in a portable file. Import validates and previews before writing, adds missing data, and leaves existing matching resources untouched.
2. **CSV export only:** simple to inspect in a spreadsheet, but does not reliably preserve tags, collections, queue completion, or other relationships for restoration.
3. **Replace-all restore:** simpler conflict behavior, but risks deleting or overwriting the user’s current library. Rejected for a private vault.

## User flow and placement

- Add **Backup & Restore** near the bottom of the sidebar, above the existing account/footer area.
- The page has two clear sections: **Download a backup** and **Restore from a backup**.
- Export downloads a JSON file named `retrovault-backup-YYYY-MM-DD.json`.
- Restore accepts a `.json` file, validates its format and version locally, then displays counts for resources, collections, tags, and relationships before enabling confirmation.
- The confirmation explains that matching resource URLs keep their current fields, while missing links and relationships are added. Existing records are never deleted.
- Show a completion summary with created, already-existing, and skipped counts. Report a partial failure clearly and allow retry; make retries safe through normalized URL and case-insensitive collection/tag matching.

## Backup format and data mapping

- Include a format identifier, schema version, export timestamp, and data arrays. Do not include Supabase owner IDs, auth tokens, project URL, or API keys.
- Collections include name, purpose, and pinned state. Tags include name and pinned state.
- Resources include title, URL, notes, favorite, quick-access, archive timestamp, one optional main collection by stable exported reference, multiple tags by stable exported references, and independent Watch Later / Read Later membership plus completion timestamps.
- Do not include database-generated IDs as identifiers to be restored. Use backup-local references for relationships; restoration maps these to the current user’s generated rows.
- Validate required fields, supported version, URL protocol, name/title limits, array sizes, and relationship references before writing. Reject malformed or unsupported files without partial writes.
- Bound the accepted file size and item/relationship counts so a malformed local file cannot freeze the page or create an unbounded import.

## Restore behavior

- Restore always runs under the currently signed-in account. The UI displays the target account before confirmation.
- Match collections and tags by trimmed, case-insensitive name. Reuse matches; create missing custom collections and tags. Built-in purpose collections are matched by purpose and never duplicated.
- Match resources by the same normalized URL rule used by the app. For a URL that already exists, preserve its existing title, notes, favorite, archive, quick-access, main collection, tags, and completion state. Count it as already existing; do not overwrite it.
- For a new resource, create it with its exported fields, then add its main collection, tags, and independent queue memberships/completion state.
- Preserve category/tag pin state for newly created entries. Do not change pin state on existing entries.
- Process the file in bounded batches and surface per-record failures. Retrying the same file must not create duplicate rows.
- If required Supabase write permissions need to change, add an additive migration and document the SQL setup required before enabling restore. Do not weaken or bypass row-level security.

## Security and privacy

- Export is generated locally from the signed-in user’s rows already fetched under RLS.
- Import parses untrusted JSON and never trusts embedded owner IDs or database IDs.
- Import only uses the normal authenticated Supabase client and owner-scoped policies. No service-role key or server secret is used in the browser.
- No data is uploaded merely by selecting a file; writes begin only after preview and confirmation.

## Constraints

- Use the existing TypeScript, React, and Supabase architecture.
- Do not change existing browsing, saving, categories, tags, or queue behavior.
- Keep the first backup version explicitly versioned so later format changes can be validated or migrated intentionally.

## Verification notes

- Check export contents against each saved-item field and relationship in the current database model.
- Check malformed, unsupported, oversized, and duplicate-heavy files are rejected or handled with a clear summary.
- Check imports remain isolated to the signed-in account and retry safely.
- Check the page in light/dark themes and at narrow widths.
- Follow the repository instruction not to add or run tests unless the user requests verification; a production build may be run after implementation.

## Approval state

This is the proposed design for the next quality-of-life feature. Implementation planning starts after approval.
