# Notion for Aides

Inspect a shared page or data source from the selected workspace. Requires Aides 0.8.0 or later with the Notion service handler and host `service` version 1 on both ends.

## Connect one resource

1. Ask a Notion workspace owner to create an [internal connection](https://developers.notion.com/guides/connections-and-tokens/internal-connections) in the [developer portal](https://app.notion.com/developers/connections). Start with **Read content** only. This workflow uses a workspace-owned bot. Personal access tokens inherit a person's access and are unsupported. There is no OAuth exchange.
2. In **Content access**, explicitly share one page or database with this connection. Check its children first. Notion gives the connection access to descendants too. Prefer an isolated page over a broadly shared parent. Aides separately limits what each Area can use.
3. In **Settings → Accounts**, enter the Notion workspace ID and use the secure internal connection token field. Never put credentials in Chat, a page or package settings. The host uses `https://api.notion.com` and Notion-Version `2025-09-03`. Use **Test connection** on a host that verifies workspace ownership via [the bot identity](https://developers.notion.com/reference/user). A successful identity check does not prove page access or permission to write.
4. In the intended Area, select the connection and enter the same workspace ID. Choose a single page ID or a database ID and [data source ID](https://developers.notion.com/guides/get-started/upgrade-guide-2025-09-03). Use lowercase UUIDs with hyphens. Check the resulting selector, `W/page/P` or `W/source/D/S`. Each additional target, account or Area needs its own binding. A title alone cannot identify the target.
5. Enable only the required operations. Start with `page` or `schema` and verify the returned path and IDs. For `restricted`, check the exact target, sharing, credential and read permission before continuing. Do not grant access to a parent to fix a missing share. In Chat select a target explicitly when several are available.

Revoke the Area grant and disconnect the account in Aides. Separately remove sharing in Notion, including access inherited from parents. Rotate or revoke the token in Notion to invalidate it there. Review every Area binding before resuming with a replacement. No component dataset or migration is required. Disabling, removing or reverting the package leaves Notion content intact. Previously shared Chat messages and host receipts follow the workspace retention rules.

## Development

Use Node.js 24.12 or later and the reviewed components CLI. Check the full reusable workflow pin before publishing and use the matching tools checkout. Use only synthetic connections and a disposable debug workspace for development.

~~~sh
export AIDES_COMPONENT_CLI="$PWD/../components/cli/index.mts"
for check in inspect validate locales test
do
  node "$AIDES_COMPONENT_CLI" "$check" component || exit 1
done
node "$AIDES_COMPONENT_CLI" test component test/fixtures/contracts.json
node --test test/*.test.mjs
node "$AIDES_COMPONENT_CLI" package component dist
node "$AIDES_COMPONENT_CLI" verify dist/notion-1.0.0.zip dist/notion-1.0.0.zip.sha256
~~~

Test the verified archive with a compatible isolated host. Keep a working installation on upgrade failure. Production installations require the signed official catalog. Publishing needs separate approval.

## Find content

- Use `blocks` to read nested blocks in page order. Supply optional search text to match plain text within the selected page. Child pages, databases and synced content are excluded. Unknown blocks stay read-only. An incomplete traversal can miss matches.
- Use `query` to read up to 20 [recent records](https://developers.notion.com/reference/query-a-data-source) per request. Start with titles. To inspect a specific field, copy the property ID, name and type together from `schema`. Filter text by a substring or checkboxes by the strings `true` and `false`. To continue, keep the same criteria and pass the returned next cursor. Clear it after a filter change or expiration.
- Only `empty` indicates no matching rows. For `partial`, report gaps. For `restricted`, check access. For `unavailable`, check connectivity. For `rateLimited`, wait at least the reported [retry interval](https://developers.notion.com/reference/request-limits). Treat results as a snapshot at the reported time.

## Make a change

Match the [Notion capabilities](https://developers.notion.com/reference/capabilities) to the Aides account permissions and Area operations. Keep `content.read` for verification. Grant `content.insert` to create a child page, create a source record or [append a block](https://developers.notion.com/reference/patch-block-children). Grant `content.update` for an individual block or property edit. Appending changes a page, but requires Insert content. Only a `verified` receipt confirms a single change. A successful read never confirms a write.

- For a new child page or record, supply a title and the version from `page` or `schema`. Opening a newly created child needs a separate grant.
- For an append use the current page version and one paragraph or unchecked to-do. For an edit select an editable row and preserve the observed ID, type, version and old value. Preserve the property ID and name as well for a record. Use plain text of 1–2000 UTF-16 units. No clearing, bulk rewrite or deletion is supported.
- Check the path, IDs, timestamp and proposed change in the review. The host checks before submitting and reads back afterward. This is not atomic. Another edit can land between requests. Reload on conflict, including a renamed field. If a response is lost, check the receipt and Notion directly before any new decision. Never automatically repeat an uncertain write.

## Native pages and Chat

Enable the page, Skill or widget in the intended Area. Link each to its corresponding connector binding. Give the page binding `page` and `blocks`, and the data source binding `schema` and `query`. The recent edits widget only needs `query`. Each surface reads from one bound resource and never schedules polling.

- **Notion page** shows nested blocks. Expand a row to see its full ID and timestamp. Editable single-run paragraphs and to-dos have a text editor. Use **Append one block** or **New child page** to review a creation.
- **Notion data source** shows available properties. Choose the property, enter its exact name and select the matching type. Search for `false` on a completion checkbox to list unfinished items. Expand a matching record to review a change to that one property. Re-query from the same device after 15 minutes, an account change or a server restart.
- **Recent Notion edits** shows the latest 20 records, binding scope, source, status and query time. Refresh manually. Open the data source to continue.
- **Chat** can answer “Which items are still open in my selected Notion source?” or “Add an unchecked to-do for the design review to this page.” A row reference is a snapshot of selected fields. Review it before sharing. Never treat a snapshot as permission to fetch or edit the live item.

English is the default. Simplified Chinese is included. Additional languages can supply partial translations under `component/locales/` with the same keys. Try isolated offline previews with `AIDES_DESKTOP` set to an absolute debug executable path.

~~~sh
node "$AIDES_COMPONENT_CLI" preview component views/pages.json normal test/fixtures/preview.json en
node "$AIDES_COMPONENT_CLI" preview component views/records.json normal test/fixtures/preview.json zh-Hans
node "$AIDES_COMPONENT_CLI" preview component widgets/recent.json denied - en
~~~

Repeat for empty, error and denied states. Verify isolated account and Area separation, repeated titles, nested pagination, read-only blocks, property renames, revoked access, conflicts, rate limiting and lost write responses before any release.
