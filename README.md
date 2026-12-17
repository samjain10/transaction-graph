# Transaction Graph

A local React app that turns a transaction CSV or Excel workbook into a directed account graph. File processing runs in the browser; the app has no backend.

## Run locally

Use Node.js 22.12 or newer. From this folder run:

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Choose a `.csv`, `.xlsx`, or `.xls` file to render it.

## Deploy to GitHub Pages

The repository includes a GitHub Actions workflow that builds the static app and deploys it to Pages whenever code is pushed to `main`. It also supports manual runs from the Actions tab.

1. Push the project to the `main` branch of the `transaction-graph` repository.
2. In GitHub, open **Settings → Pages** and choose **GitHub Actions** as the build and deployment source.
3. Open the **Actions** tab and wait for **Deploy to GitHub Pages** to finish.

The current repository URL is expected to be `https://samjain10.github.io/transaction-graph/`. If the repository is renamed, update the GitHub Pages base path in `vite.config.js` to `/<new-repository-name>/`.

To make and preview a production build locally:

```sh
npm ci
npm run build
npm run preview
```

The GitHub Pages workflow builds with the `github-pages` mode so static asset paths include the repository path. CSV and Excel files are parsed in the browser and are not uploaded to a server by this app.

## CSV and Excel format

Include a header row with sender and receiver columns, plus amount and time/date columns. Excel files use the first worksheet. The sender and receiver headers are detected by common names such as `sender`, `from`, `source`, `receiver`, `recipient`, or `to`. If those headers are not recognized, the first two columns are used as sender and receiver. Amount and time/date are not displayed.

Each nonempty transaction row becomes a separate directed connection. Repeated account holder names are grouped into one vertex after trimming surrounding whitespace. Hover over a connection to see its amount and time/date, or click it to keep the details open.

The app also runs directed Louvain community detection. Each transaction contributes one unit of weight to its sender-to-receiver pair; repeated transactions therefore increase that pair's weight. The graph still shows every original transaction edge, while account nodes are colored by their detected community. A legend shows each community and its account count. Community detection groups connected accounts; it does not classify a community as suspicious.

For initial positioning, the app first spreads nodes with Cytoscape's built-in CoSE force layout, then packs each Louvain community into its own horizontal region. Node repulsion, spacing, label-aware dimensions, and graph padding are increased to reduce crowding.

The community summary totals money entering and leaving across each community boundary. Transfers between accounts in the same community are excluded. Its balance ratio is `min(money in, money out) / max(money in, money out)`; values at or above `0.95` receive a “Review” marker. This is only a simple flow-balance heuristic, not a money-laundering determination. Amounts must use a consistent currency/unit for totals to be meaningful.

The Source-to-Sink Flow Analysis uses only transactions between members of each community. It classifies accounts using `(sent - received) / (sent + received)`: Source at `>= 0.8`, Sink at `<= -0.8`, Pass-through at absolute ratio `<= 0.15`, and Mixed otherwise. Accounts with less than `1` amount unit of internal volume are ignored. The analysis shows net source outflow, net sink inflow, retention, turnover, role counts, a source-to-sink time interval when parseable timestamps are available, and whether the active internal transaction graph is acyclic. All thresholds and cycle-search limits live in `FLOW_ANALYSIS_CONFIG` in `src/App.jsx`. This is pattern analysis for review, not a laundering determination.

Repeated directed cycle analysis counts repeated traversals of the same simple directed account cycle when each leg has a positive amount and a parseable timestamp, and the transactions occur in order. The reverse direction is a distinct cycle. Cycles are limited to length 6 and at most 1,000 candidate cycle patterns per community; a capped search is marked as partial in the Insights panel. Account IDs and roles are collapsed by default and can be opened when needed.

Click **Draw Insights** to open a half-width structured community panel; it is closed by default. While it is open, source and sink accounts are labelled with IDs such as `S1` and `K1`, ordered by their first qualifying transaction. Each eligible internal transaction edge shows its chronological `T#` and elapsed time from that community's first source transaction (`0m`). The insights panel shows summary metrics and repeated cycle patterns; it does not show a chronological transaction list. Transactions with unreadable timestamps are numbered after transactions with parseable times and show `time unavailable` on the edge.
