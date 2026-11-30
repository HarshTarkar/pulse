# Pulse — e-commerce analytics dashboard

An admin dashboard for a fictional online store: sales charts, a 100,000-row orders table,
customer search, shareable filters and CSV export.

<!-- Add after deploying: **Live demo:** https://… -->

![Overview page in light theme](docs/overview-light.png)

| Orders (light)                                | Overview (dark)                                |
| --------------------------------------------- | ---------------------------------------------- |
| ![Orders table, light](docs/orders-light.png) | ![Overview page, dark](docs/overview-dark.png) |

## Features

- **Overview** — revenue, orders, average order value and new customers, each compared with the
  previous period; revenue, status and category charts
- **Orders** — 100,000 rows with virtualized infinite scrolling, server-side search, filtering and
  sorting, and a details drawer
- **Customers** — search by name, email or ID; order history in a drawer with its own link
- **Shareable views** — filters, sort and date range live in the URL
- **CSV export** of exactly the filtered rows, streamed from the server
- **Loading, error and empty states** on every data view
- **Dark mode**, a collapsible sidebar and a `Ctrl/⌘ + K` command menu
- **Keyboard accessible**, with automated axe checks in both themes

## Tech stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · shadcn/ui · TanStack Query,
Table and Virtual · nuqs · Recharts · Vitest · Playwright

## Run it

Requires Node.js 22 or newer.

```bash
npm install
npm run dev
```

| Command              | What it does                                                     |
| -------------------- | ---------------------------------------------------------------- |
| `npm test`           | Unit tests (filtering, sorting, paging, metrics, CSV, URL state) |
| `npm run build`      | Production build                                                 |
| `npm run e2e`        | Browser and accessibility tests (build first)                    |
| `npm run lint`       | ESLint                                                           |
| `npm run typecheck`  | Route type generation and `tsc`                                  |
| `npm run lighthouse` | Lighthouse on every page (with `npm start` running)              |

The browser tests use the installed Microsoft Edge on Windows. On macOS or Linux, run
`npx playwright install chromium` once.

**Demo the error states:** add `?__fail=1` to any URL, or choose "Toggle simulated API errors" in
the command menu.

## How it fits together

```
app/                  Pages and API route handlers
components/           UI, grouped by page (overview, orders, customers, layout)
hooks/                URL state, data fetching, debouncing
lib/                  Code shared by browser and server: types, URL params, dates, CSV
server/               Mock database and pure query/metric functions
tests/                unit (Vitest) and e2e (Playwright + axe)
```

## Engineering decisions

### 1. The server filters, sorts and pages

Sending 100,000 orders to the browser would mean a download of many megabytes before the first row
appears, and every filter would block the main thread. Instead the API returns 200 rows at a time
and `useInfiniteQuery` asks for the next page when you are 50 rows from the end.

The server keeps a small LRU cache of filtered and sorted results, so page 2 onwards of the same
view is an array slice rather than another pass over every order
([`server/query.ts`](server/query.ts)).

_Trade-off:_ paging uses offsets. That is simple and correct here because the data never changes.
With live inserts I would switch to cursor (keyset) pagination to avoid skipped or repeated rows.

### 2. Virtualization keeps the DOM small

However many rows are loaded, only the visible ones plus a few extra are in the DOM. A tall spacer
sizes the scrollbar and each row is positioned with `transform`
([`components/orders/orders-grid.tsx`](components/orders/orders-grid.tsx)). TanStack Table owns
the column model; TanStack Virtual decides which rows to render.

### 3. The URL is the state

Filters are read from and written to the query string with `nuqs`. One parser definition
([`lib/order-params.ts`](lib/order-params.ts)) is used by the address bar, the request builder and
the API, so they cannot drift apart. The serialised query string is also the TanStack Query cache
key: the same link always means the same data. Invalid values are ignored rather than crashing the
page. Text inputs are debounced, and updates replace the history entry so the back button stays
useful.

### 4. Keyboard support in a virtualized grid

The table follows the ARIA grid pattern with a **roving tabindex**: Tab enters the grid once, then
arrow keys, Page Up/Down, Home and End move between rows, and Enter opens one. Virtualization
makes this tricky, because the focused row could be removed from the DOM when scrolled away. A
custom `rangeExtractor` always renders the active row. `aria-rowcount` and `aria-rowindex` tell
screen readers the true size of the table.

Home and End move within the rows loaded so far; reaching the end loads the next page.

### 5. CSV export is streamed

The export endpoint writes the file in chunks through a `ReadableStream`, and the browser saves it
as it arrives. Neither side builds one huge string. It reuses the table's filtering code, so the
file matches the screen. Cells that a spreadsheet would run as formulas are neutralised.

### 6. Performance

- Pages have a prerendered shell (Next.js Cache Components).
- The Overview numbers are computed on the server and handed to TanStack Query, so they are in the
  HTML. This took the page's mobile Lighthouse performance score from 81 into the 90s, together
  with the next point.
- Recharts loads only when a chart scrolls into view, and the calendar only when the date picker
  opens.
- Skeletons match the final layout, so content does not jump.

![Lighthouse scores](docs/lighthouse.png)

### 7. Colour and accessibility

Light and dark themes are two chosen sets of colours, not an inversion. Chart colours were checked
for colour-blind separation, and status is always written as text, never shown by colour alone.
Charts have text equivalents, drawers trap and restore focus, there is a skip link, and animations
respect "reduce motion". Automated checks catch only some accessibility problems, so they
complement keyboard testing rather than replace it.

## About the data

All data is fictional and generated in memory from a fixed seed
([`server/db.ts`](server/db.ts)): about 5,000 customers and 100,000 orders over two years, with
growth, busier weekends and a Black Friday spike. Dates are relative to today. The API adds
150–500 ms of latency so loading states are visible.

## What I'd do next

- Replace the in-memory data with a database and keyset pagination
- Add authentication and roles
- Allow editing an order's status, with optimistic updates
- Test with screen readers (NVDA and VoiceOver) in addition to axe
- Run lint, tests and Lighthouse in CI
