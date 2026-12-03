<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Questionnaire state
- Share the active questionnaire session through a root-mounted React provider; initialize and persist it only after hydration so IDs and answers survive navigation without SSR browser access.
- Keep participant question definitions and Zod validation in a browser-safe module; persist numeric input text to preserve editable drafts and validate it before advancing or marking completion.
- Store study drafts locally for this frontend-only workflow; submission is a separate session flag and must lock participant ID regeneration when submission is implemented.
- Keep mental health definitions and answer validation in a browser-safe module, with fixed-length nullable response arrays; null distinguishes unanswered items from numeric zero.
- Persist mental health responses by participant ID and the assessment cursor in the root session; migrate the response key on ID regeneration so existing drafts stay attached to the participant.
- Keep digital literacy definitions and draft validation browser-safe; persist its 13 selections, conditional text, and cursor in the root session and migrate keyed responses on ID regeneration to retain participant drafts.
- Derive all menu and section progress through the browser-safe study-progress utility from the root session, reusing field validators; this keeps saved drafts, percentages, remaining counts, and completion badges consistent without additional persisted counters.

## Backend API & researcher portal
- All FastAPI calls go through src/lib/api-client.ts (VITE_API_BASE_URL); it falls back to mock data when VITE_USE_MOCK_API is "true" or the backend is unreachable, so the preview works without the local server.
- Participant submission marks the session submitted only after POST /api/v1/submissions succeeds (or mock); answers stay locally saved on failure.
- Researcher JWT lives in localStorage ("healthy-minds-researcher-token"); /researcher/dashboard guards client-side after hydration since the token is browser-only. Clinical scores are computed in src/lib/scoring.ts (GDS-15 reverse-coded items 1,5,7,11,13).
