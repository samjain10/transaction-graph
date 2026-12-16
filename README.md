# Transaction Graph

A local React app that turns a transaction CSV into a directed account graph. CSV processing runs in the browser; the app has no backend.

## Run locally

Install Node.js, then from this folder run:

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. Choose a `.csv` file to render it.

## CSV format

Include a header row with sender and receiver columns, plus amount and time/date columns. The sender and receiver headers are detected by common names such as `sender`, `from`, `source`, `receiver`, `recipient`, or `to`. If those headers are not recognized, the first two columns are used as sender and receiver. Amount and time/date are not displayed.

Each nonempty transaction row becomes a separate directed connection. Repeated account holder names are grouped into one vertex after trimming surrounding whitespace. Hover over a connection to see its amount and time/date, or click it to keep the details open.

The app also runs directed Louvain community detection. Each transaction contributes one unit of weight to its sender-to-receiver pair; repeated transactions therefore increase that pair's weight. The graph still shows every original transaction edge, while account nodes are colored by their detected community. A legend shows each community and its account count. Community detection groups connected accounts; it does not classify a community as suspicious.

For initial positioning, the app first spreads nodes with Cytoscape's built-in CoSE force layout, then packs each Louvain community into its own horizontal region. Node repulsion, spacing, label-aware dimensions, and graph padding are increased to reduce crowding.

The community summary totals money entering and leaving across each community boundary. Transfers between accounts in the same community are excluded. Its balance ratio is `min(money in, money out) / max(money in, money out)`; values at or above `0.95` receive a “Review” marker. This is only a simple flow-balance heuristic, not a money-laundering determination. Amounts must use a consistent currency/unit for totals to be meaningful.

The Source-to-Sink Flow Analysis uses only transactions between members of each community. It classifies accounts using `(sent - received) / (sent + received)`: Source at `>= 0.8`, Sink at `<= -0.8`, Pass-through at absolute ratio `<= 0.15`, and Mixed otherwise. Accounts with less than `1` amount unit of internal volume are ignored. The analysis shows net source outflow, net sink inflow, retention, turnover, role counts, a source-to-sink time interval when parseable timestamps are available, and whether the active internal transaction graph is acyclic. All these thresholds live in `FLOW_ANALYSIS_CONFIG` in `src/App.jsx`. This is pattern analysis for review, not a laundering determination.
