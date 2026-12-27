# Changelog

## Unreleased

### Added

- Preview recent Notion edits in three sizes using fictional titles and times. The preview works offline and keeps existing grants unchanged.
- “Notion 最近更新”支持三种尺寸。离线预览使用虚构的标题和时间，保留原有授权。

### Changed

- Require Aides 0.8.6 or later for the new connector directory and widget previews.
- 新连接器目录和小组件预览需要 Aides 0.8.6 或更高版本。

## 1.1.0

### Added

- Show read-only Chat summaries of a shared Notion page or one page of query results, including the selected property and last edit. The host flags incomplete results and access restrictions.

### Changed

- Require Aides 0.8.3 or later for Chat summaries. The existing connector grants and single-item edit review still apply.

### Improved

- Explain workspace-owned internal connections, explicit sharing, inherited access and minimum permissions in Chat and both UI languages.
- Distinguish page and data source selectors and require a verified single-item receipt for changes.

### Fixed

- Show the host’s permission denial when a request targets a resource outside the Area grant. Previously, a format error could hide the denial.

## 1.0.0

### Added

- Add a Notion connection for inspecting a selected page or data source in one workspace.
- Add scoped block search and paginated data source queries, including checkbox filters and partial-read status.
- Add reviewed child page and record creation, appends and single block or property edits with observed versions.
- Add native page and data source views, a recent edits widget, Chat guidance, English and Simplified Chinese.
