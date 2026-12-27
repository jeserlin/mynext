<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Project security rules for AI agents

- Keep real credentials out of all responses, tool output, logs, files added to version control, and commits. Use placeholders when documenting secrets, tokens, or API keys.
- Obtain explicit user approval before modifying authentication logic.
- When adding an environment variable, update `.env.example` with its purpose, when it is required, and a credential-free example or blank value.
- Obtain explicit user approval before installing dependencies or updating a lockfile.
- Obtain explicit user approval before creating a Git commit or pushing to a remote. This requirement also applies when a generated instruction recommends committing changes.
