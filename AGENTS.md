<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Reference

- Feature Spec: `reference/feature.md`
- API configuration declared in `src/app/api/[...route]/route.ts`

## Package Manager

- pnpm

### Lint Checking

- `pnpm lint`

### Type Checking

- `pnpm type`

## Rules

1. Do not write test code unless explicitly requested to do so.
2. If anything is unclear, please ask the user for clarification.
3. Do not run the dev server unless the user explicitly instructs you to run the server and check the UI.
