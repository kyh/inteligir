# Architecture decision records

Why the code is the way it is. One file per decision: Context, Decision, Consequences.
Add one in the same commit as the code it explains. Supersede, don't edit history.

- [0001. Record decisions as ADRs](0001-record-decisions-as-adrs.md): Accepted
- [0002. A single-player workspace with familiar behaviour](0002-a-single-player-workspace-with-familiar-behaviour.md): Accepted
- [0003. Cut what isn't used, and delete it outright](0003-cut-what-isn-t-used-and-delete-it-outright.md): Accepted
- [0004. Every surface stays, and web, Mac and iPhone stay in sync](0004-every-surface-stays-and-web-mac-and-iphone-stay-in-sync.md): Accepted
- [0005. Files and folders, where kind works like an extension](0005-files-and-folders-where-kind-works-like-an-extension.md): Accepted
- [0006. A folder can have a body](0006-a-folder-can-have-a-body.md): Accepted
- [0007. A file can own attachments](0007-a-file-can-own-attachments.md): Accepted
- [0008. No database concept: properties are typed metadata on files](0008-no-database-concept-properties-are-typed-metadata-on-files.md): Accepted
- [0009. Views and smart folders](0009-views-and-smart-folders.md): Accepted
- [0010. Relations, formulas and rollups](0010-relations-formulas-and-rollups.md): Accepted
- [0011. Clipping saves a url file that owns its copies](0011-clipping-saves-a-url-file-that-owns-its-copies.md): Accepted
- [0012. Imports read through one seam](0012-imports-read-through-one-seam.md): Accepted
- [0013. Offline uses libraries, not our own sync](0013-offline-uses-libraries-not-our-own-sync.md): Accepted
- [0014. Live updates by Realtime change notices](0014-live-updates-by-realtime-change-notices.md): Accepted
- [0015. The iPhone draws rich UI with Expo DOM](0015-the-iphone-draws-rich-ui-with-expo-dom.md): Accepted
- [0016. One contract, and tools are tagged procedures](0016-one-contract-and-tools-are-tagged-procedures.md): Accepted
- [0017. A built-in agent on our bill](0017-a-built-in-agent-on-our-bill.md): Accepted
- [0018. Three kinds of automation](0018-three-kinds-of-automation.md): Accepted
- [0019. Postgres is the only server store](0019-postgres-is-the-only-server-store.md): Accepted
- [0020. Schema by push, with row-level security on](0020-schema-by-push-with-row-level-security-on.md): Accepted
- [0021. Background work is one job table](0021-background-work-is-one-job-table.md): Accepted
- [0022. File bytes live in Vercel Blob, addressed by hash](0022-file-bytes-live-in-vercel-blob-addressed-by-hash.md): Accepted
- [0023. Sign-in by mailed code, one session for every device](0023-sign-in-by-mailed-code-one-session-for-every-device.md): Accepted
- [0024. The connector is OAuth plus MCP over the contract](0024-the-connector-is-oauth-plus-mcp-over-the-contract.md): Accepted
- [0025. A client build floor gates the wire](0025-a-client-build-floor-gates-the-wire.md): Accepted
- [0026. Notes are stock markdown with directives](0026-notes-are-stock-markdown-with-directives.md): Accepted
- [0027. Search is Postgres full text plus embeddings](0027-search-is-postgres-full-text-plus-embeddings.md): Accepted
- [0028. Stock before custom](0028-stock-before-custom.md): Accepted
- [0029. Lint is strict, and why-comments are allowed](0029-lint-is-strict-and-why-comments-are-allowed.md): Accepted
- [0030. Tests run on Node over logic](0030-tests-run-on-node-over-logic.md): Accepted
- [0031. Plain vocabulary in code and docs](0031-plain-vocabulary-in-code-and-docs.md): Accepted
- [0032. The rebuild ships as one pull request](0032-the-rebuild-ships-as-one-pull-request.md): Superseded, the rebuild merged
- [0033. The Mac app is a shell over the site](0033-the-mac-app-is-a-shell-over-the-site.md): Accepted
- [0034. The extension captures with the browser's own sign-in](0034-the-extension-captures-with-the-browser-s-own-sign-in.md): Accepted
- [0035. Templates are copies](0035-templates-are-copies.md): Accepted
- [0036. Version history keeps block snapshots](0036-version-history-keeps-block-snapshots.md): Accepted
- [0037. Automations run inside the write](0037-automations-run-inside-the-write.md): Accepted
- [0038. Properties fill themselves from a job](0038-properties-fill-themselves-from-a-job.md): Accepted
- [0039. Publishing is a secret link to a live file](0039-publishing-is-a-secret-link-to-a-live-file.md): Accepted
- [0040. Presenting draws the note as slides](0040-presenting-draws-the-note-as-slides.md): Accepted
- [0041. A UI change gets an end-to-end test, run by hand](0041-a-ui-change-gets-an-end-to-end-test-run-by-hand.md): Accepted
- [0042. Deleting a folder deletes what's in it](0042-deleting-a-folder-deletes-what-s-in-it.md): Accepted
- [0043. AI reading has its own switch](0043-ai-reading-has-its-own-switch.md): Accepted
- [0044. A server of our own keeps an Obsidian vault for Claude](0044-a-server-of-our-own-keeps-an-obsidian-vault-for-claude.md): Accepted
