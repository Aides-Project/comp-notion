# Notion for Aides

## Overview

Use Notion in Aides to check a shared page or find records in one data source. Ask in Chat or inspect the results in an Area. Review one change at a time against the content you last read.

## Features

- **Chat summaries** show the selected page title and last edit, or a table of matching record titles, selected property names, values and last edits. A partial result can mean more pages are available. Restricted access does not mean the source is empty. These read-only cards expire on the originating device. Open the corresponding View with the same grant to check the exact page and property before reviewing an edit.
- **Notion page** shows nested blocks. Expand a row to see its full ID and timestamp. Edit the text of a paragraph or to-do when the row contains a single editable text span. Choose **Append one block** or **New child page** to review an addition.
- **Notion data source** shows available properties. Choose the property, enter its exact name and select the matching type. Search for `false` on a completion checkbox to list unfinished items. Expand a matching record to review a change to that one property. Re-query from the same device after 15 minutes, an account change or a server restart.
- **Recent Notion edits** requests up to 20 records from a single bound source. Widget size determines how many recent edits fit. Refresh manually. Open the data source to continue.
- **Work with Notion** lets you use these operations in Chat. A row reference is a snapshot of selected fields. Review it before sharing. Access to a snapshot gives no permission to fetch or edit the live item.

English is the default. Simplified Chinese is included.

### Preview recent edits

In **Edit widgets**, preview **Recent Notion edits** with fictional record titles and edit times. The preview works offline and never queries Notion. Choose small (1 × 1), medium (2 × 1, default) or large (2 × 2) to see up to 1, 3 or 6 rows. Open the data source for more records. Existing widget sizes stay in place.

### 预览最近更新

在“编辑小组件”中查看“Notion 最近更新”。预览使用虚构的记录标题和编辑时间，离线可用，不会查询 Notion。小号（1 × 1）、中号（2 × 1，默认）和大号（2 × 2）分别最多显示 1、3、6 条记录。打开数据源可查看更多记录。已添加的小组件会保留原尺寸。

## Getting started

1. Install Notion from the signed Aides component catalog and add it to the Area where you want to use it.
2. Ask a Notion workspace owner to create an [internal connection](https://developers.notion.com/guides/connections-and-tokens/internal-connections) in the [developer portal](https://app.notion.com/developers/connections). Start with **Read content** only.
3. In **Content access**, explicitly share one page or database with this connection. Check its children first. Notion gives the connection access to descendants too. Prefer an isolated page over a broadly shared parent. Aides separately limits what each Area can use.
4. In **Settings → Accounts**, enter the Notion workspace ID and use the secure internal connection token field. Never put credentials in Chat, a page or package settings. Use **Test connection** on a host that verifies workspace ownership via [the bot identity](https://developers.notion.com/reference/user). A successful identity check does not prove page access or permission to write.
5. In the intended Area, select the connection and enter the same workspace ID. Choose a single page ID or a database ID and [data source ID](https://developers.notion.com/guides/get-started/upgrade-guide-2025-09-03). Use lowercase UUIDs with hyphens. Check the resulting selector. Use `W/page/P` for workspace W and page P, or `W/source/D/S` for workspace W, database D and data source S. Each additional target, account or Area needs its own binding. A title alone cannot identify the target.
6. Enable only the required operations. Start with `page` or `schema` and verify the returned path and IDs. For `restricted`, check the exact target, sharing, credential and read permission before continuing. Do not grant access to a parent to fix a missing share. In Chat select a target explicitly when several are available.

Enable the page, Skill or widget in the intended Area. Link each to its corresponding connector binding. Give the page binding `page` and `blocks`, and the data source binding `schema` and `query`. The recent edits widget only needs `query`. Each surface reads from one bound resource and never schedules polling.

## Examples

### Find unfinished work

Ask “Which items are still open in my selected Notion source?” Specify the checkbox that marks an item complete. If two rows share a title, use their IDs to distinguish them.

- Use `blocks` to read nested blocks in page order. Supply optional search text to match plain text within the selected page. Child pages, databases and synced content are excluded. Unknown blocks stay read-only. An incomplete traversal can miss matches.
- Use `query` to read up to 20 [recent records](https://developers.notion.com/reference/query-a-data-source) per request. Start with titles. To inspect a specific field, copy the property ID, name and type together from `schema`. Filter text by a substring or checkboxes by the strings `true` and `false`. To continue, keep the same criteria and pass the returned next cursor. Clear it after a filter change or expiration.
- Only `empty` indicates no matching rows. For `partial`, report gaps. For `restricted`, check access. For `unavailable`, check connectivity. For `rateLimited`, wait at least the reported [retry interval](https://developers.notion.com/reference/request-limits). Treat results as a snapshot at the reported time.

### Add a to-do

Ask “Add an unchecked to-do for the design review to this page.” Check the page and proposed text before approving. In **Notion page**, you can also choose **Append one block**, select **Unchecked to-do** and enter the text.

- For a new child page or record, supply a title and the version from `page` or `schema`. Opening a newly created child needs a separate grant.
- For an append use the current page version and one paragraph or unchecked to-do. For an edit select an editable row and preserve the observed ID, type, version and old value. Preserve the property ID and name as well for a record. Use plain text of 1–2000 UTF-16 units. No clearing, bulk rewrite or deletion is supported.
- Check the path, IDs, timestamp and proposed change in the review. The host checks before submitting and reads back afterward. Another edit can land between the check and the write. Reload on conflict, including a renamed field. If a response is lost, check the receipt and Notion directly before any new decision. Never automatically repeat an uncertain write.

## Requirements

This development snapshot requires Aides 0.8.6 or later with the Notion service handler and `service:1`, `chatSummary:1` and `widgetPresentation:1` on the client and server. The host connects to `https://api.notion.com` with Notion-Version `2025-09-03`. This component uses a workspace-owned bot. Personal access tokens and OAuth sign-in are unsupported.

## Permissions

Match the [Notion capabilities](https://developers.notion.com/reference/capabilities) to the Aides account permissions and Area operations. Keep `content.read` for verification. Grant `content.insert` to create a child page, create a source record or [append a block](https://developers.notion.com/reference/patch-block-children). Grant `content.update` for an individual block or property edit. Appending changes a page, but requires Insert content. Only a `verified` receipt confirms a single change. A successful read never confirms a write.

To end access, revoke the Area grant and disconnect the account in Aides. Separately remove sharing in Notion, including access inherited from parents. Rotate or revoke the token in Notion to invalidate it there. Review every Area binding before resuming with a replacement. No component dataset or migration is required. Disabling, removing or reverting the package leaves Notion content intact. Previously shared Chat messages and host receipts follow the workspace retention rules.

## Development

Use Node.js 24.12 or later and a component tools checkout that supports `connectors/`, `chatSummary` v1 and `widgetPresentation` v1. The [workflow pin](.github/workflows/check.yml) needs an approved update before release. Set `AIDES_COMPONENT_CLI` to the absolute path of `cli/index.mts` in that checkout. Use synthetic connections and a disposable debug workspace.

~~~sh
export AIDES_COMPONENT_CLI="${AIDES_COMPONENT_CLI:-$PWD/.aides-tools/cli/index.mts}"
for check in inspect validate locales test
do
  node "$AIDES_COMPONENT_CLI" "$check" component || exit 1
done
node "$AIDES_COMPONENT_CLI" test component test/fixtures/contracts.json
node "$AIDES_COMPONENT_CLI" test component test/fixtures/contracts-chat.json
node --test test/*.test.mjs
node "$AIDES_COMPONENT_CLI" package component dist
node "$AIDES_COMPONENT_CLI" verify dist/notion-1.1.0.zip dist/notion-1.1.0.zip.sha256
~~~

Test the verified archive with a compatible isolated host. Keep a working installation on upgrade failure. Only files in `component/` belong in the archive. Publishing needs separate approval. Official GitHub Releases document changes only. Aides installs official packages through its signed catalog.

Additional languages can supply partial translations under `component/locales/` with the same keys. Try isolated offline previews with `AIDES_DESKTOP` set to an absolute debug executable path.

~~~sh
node "$AIDES_COMPONENT_CLI" preview component views/pages.json normal test/fixtures/preview.json en
node "$AIDES_COMPONENT_CLI" preview component views/records.json normal test/fixtures/preview.json zh-Hans
node "$AIDES_COMPONENT_CLI" preview component widgets/recent.json denied - en
~~~

Repeat for empty, error and denied states. Verify isolated account and Area separation, repeated titles, nested pagination, read-only blocks, property renames, revoked access, conflicts, rate limiting and lost write responses before any release.

## Contributing

Follow the [contribution guide](CONTRIBUTING.md) and [development checklist](AGENTS.md). Include a synthetic regression case, describe any permission or compatibility changes and update the [changelog](CHANGELOG.md). Keep generated archives out of Git.

## License

[MIT](LICENSE). Retain the copyright and permission notice in copies.
