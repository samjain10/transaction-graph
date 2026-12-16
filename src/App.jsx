import { useEffect, useMemo, useRef, useState } from 'react';
import Papa from 'papaparse';
import cytoscape from 'cytoscape';
import { DirectedGraph } from 'graphology';
import louvain from 'graphology-communities-louvain';

const COMMUNITY_COLORS = [
  '#2563eb', '#e56b45', '#159a82', '#9467bd', '#d39a17', '#d45087',
  '#477d9d', '#7b8f33', '#795548', '#596579', '#bc5f1e', '#5d64c8',
];

const FLOW_ANALYSIS_CONFIG = Object.freeze({
  sourceNetRatioMin: 0.8,
  sinkNetRatioMax: -0.8,
  passThroughNetRatioAbsMax: 0.15,
  minAccountVolume: 1,
  balancedFlowReviewRatio: 0.95,
});

function findColumn(headers, words) {
  const normalized = headers.map((header) => String(header).trim().toLowerCase().replace(/[^a-z]/g, ''));
  return normalized.findIndex((header) => words.some((word) => header.includes(word)));
}

function parseAmount(value) {
  const numeric = String(value ?? '').trim().replace(/,/g, '').replace(/[^\d.+-]/g, '');
  if (!numeric) return null;
  const amount = Number(numeric);
  return Number.isFinite(amount) ? Math.abs(amount) : null;
}

function compareTransactions(left, right) {
  if (!left || !right) return left ? -1 : right ? 1 : 0;
  const leftTime = Date.parse(left.data.time);
  const rightTime = Date.parse(right.data.time);
  const leftHasTime = Number.isFinite(leftTime);
  const rightHasTime = Number.isFinite(rightTime);
  if (leftHasTime && rightHasTime && leftTime !== rightTime) return leftTime - rightTime;
  if (leftHasTime !== rightHasTime) return leftHasTime ? -1 : 1;
  return left.data.rowIndex - right.data.rowIndex;
}

function formatElapsed(offsetMs) {
  if (offsetMs === 0) return '0m';
  const sign = offsetMs < 0 ? '−' : '+';
  const totalMinutes = Math.floor(Math.abs(offsetMs) / 60000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  const parts = [];
  if (days) parts.push(`${days}d`);
  if (hours) parts.push(`${hours}h`);
  if (minutes) parts.push(`${minutes}m`);
  if (parts.length === 0) parts.push(`${Math.floor(Math.abs(offsetMs) / 1000)}s`);
  return `${sign}${parts.join(' ')}`;
}

function makeGraph(rows, headers) {
  const senderIndex = findColumn(headers, ['sender', 'from', 'source', 'payer', 'origin']);
  const receiverIndex = findColumn(headers, ['receiver', 'recipient', 'reciever', 'to', 'destination', 'payee']);
  const amountIndex = findColumn(headers, ['amount', 'value', 'sum']);
  const timeIndex = findColumn(headers, ['time', 'date', 'timestamp', 'datetime']);
  const fromIndex = senderIndex >= 0 ? senderIndex : 0;
  const toIndex = receiverIndex >= 0 ? receiverIndex : 1;
  const accounts = new Map();
  const edges = [];

  rows.forEach((row, index) => {
    const values = Array.isArray(row) ? row : headers.map((header) => row[header]);
    const from = String(values[fromIndex] ?? '').trim();
    const to = String(values[toIndex] ?? '').trim();
    if (!from || !to) return;
    if (!accounts.has(from)) accounts.set(from, `account-${accounts.size}`);
    if (!accounts.has(to)) accounts.set(to, `account-${accounts.size}`);
    edges.push({
      data: {
        id: `transaction-${index}`,
        rowIndex: index,
        source: accounts.get(from),
        target: accounts.get(to),
        amount: amountIndex >= 0 ? String(values[amountIndex] ?? '').trim() : '',
        time: timeIndex >= 0 ? String(values[timeIndex] ?? '').trim() : '',
      },
    });
  });

  // Louvain uses a weighted, aggregated graph: each repeated directed
  // transaction adds one to that account pair's weight.
  const analysisGraph = new DirectedGraph();
  for (const id of accounts.values()) analysisGraph.addNode(id);
  const pairWeights = new Map();
  for (const { data } of edges) {
    const pairKey = `${data.source}\u0000${data.target}`;
    pairWeights.set(pairKey, (pairWeights.get(pairKey) ?? 0) + 1);
  }
  for (const [pairKey, weight] of pairWeights) {
    const [source, target] = pairKey.split('\u0000');
    analysisGraph.addDirectedEdge(source, target, { weight });
  }

  const partition = analysisGraph.order > 1 ? louvain(analysisGraph, { getEdgeWeight: 'weight' }) : {};
  const communityIds = [...new Set([...accounts.values()].map((id) => partition[id] ?? 0))]
    .sort((a, b) => Number(a) - Number(b));
  const colorByCommunity = new Map(communityIds.map((id, index) => [id, COMMUNITY_COLORS[index % COMMUNITY_COLORS.length]]));
  const communityStats = new Map(communityIds.map((id) => [id, { accountCount: 0, moneyIn: 0, moneyOut: 0 }]));
  const communityByAccount = new Map();
  const nodes = [...accounts.entries()].map(([name, id]) => {
    const community = partition[id] ?? 0;
    const stats = communityStats.get(community);
    stats.accountCount += 1;
    communityByAccount.set(id, community);
    return { data: { id, label: name, community, color: colorByCommunity.get(community) } };
  });

  let amountsWithoutValue = 0;
  for (const { data } of edges) {
    const amount = parseAmount(data.amount);
    if (amount === null) {
      amountsWithoutValue += 1;
      continue;
    }
    const senderCommunity = communityByAccount.get(data.source);
    const receiverCommunity = communityByAccount.get(data.target);
    if (senderCommunity === receiverCommunity) continue;
    communityStats.get(senderCommunity).moneyOut += amount;
    communityStats.get(receiverCommunity).moneyIn += amount;
  }

  const flowAnalysisByCommunity = analyzeCommunityFlow(edges, communityByAccount, communityIds, accounts);
  const nodeDataByAccount = new Map(nodes.map((node) => [node.data.id, node.data]));
  for (const flow of flowAnalysisByCommunity.values()) {
    for (const account of flow.accountRoles) {
      const nodeData = nodeDataByAccount.get(account.id);
      nodeData.insightLabel = account.flowId ? `${account.flowId} · ${account.name}` : account.name;
    }
  }
  const communities = communityIds.map((id, index) => ({
    id,
    label: `Community ${index + 1}`,
    color: colorByCommunity.get(id),
    ...communityStats.get(id),
    sourceSink: flowAnalysisByCommunity.get(id),
    ratio: Math.max(communityStats.get(id).moneyIn, communityStats.get(id).moneyOut) > 0
      ? Math.min(communityStats.get(id).moneyIn, communityStats.get(id).moneyOut)
        / Math.max(communityStats.get(id).moneyIn, communityStats.get(id).moneyOut)
      : null,
  }));
  return { elements: [...nodes, ...edges], transactionCount: edges.length, communities, amountsWithoutValue };
}

function analyzeCommunityFlow(edges, communityByAccount, communityIds, accounts) {
  const nameByAccount = new Map([...accounts].map(([name, id]) => [id, name]));
  const results = new Map();

  for (const communityId of communityIds) {
    const members = [...communityByAccount.entries()]
      .filter(([, assignedCommunity]) => assignedCommunity === communityId)
      .map(([accountId]) => accountId);
    const internalEdges = edges.flatMap(({ data }) => {
      if (communityByAccount.get(data.source) !== communityId || communityByAccount.get(data.target) !== communityId) return [];
      const amount = parseAmount(data.amount);
      return amount === null ? [] : [{ data, amount }];
    });

    let activeAccounts = new Set(members);
    let totals = new Map();
    let activeEdges = [];
    while (true) {
      totals = new Map([...activeAccounts].map((accountId) => [accountId, { sent: 0, received: 0 }]));
      activeEdges = internalEdges.filter(({ data }) => activeAccounts.has(data.source) && activeAccounts.has(data.target));
      for (const { data, amount } of activeEdges) {
        totals.get(data.source).sent += amount;
        totals.get(data.target).received += amount;
      }
      const tinyAccounts = [...activeAccounts].filter((accountId) => {
        const accountTotals = totals.get(accountId);
        return accountTotals.sent + accountTotals.received < FLOW_ANALYSIS_CONFIG.minAccountVolume;
      });
      if (tinyAccounts.length === 0) break;
      tinyAccounts.forEach((accountId) => activeAccounts.delete(accountId));
    }

    const accountRoles = members.map((accountId) => {
      const accountTotals = totals.get(accountId) ?? { sent: 0, received: 0 };
      const volume = accountTotals.sent + accountTotals.received;
      if (!activeAccounts.has(accountId)) {
        return { id: accountId, name: nameByAccount.get(accountId), role: 'Ignored', ratio: null, volume };
      }
      const netRatio = volume > 0 ? (accountTotals.sent - accountTotals.received) / volume : 0;
      let role = 'Mixed';
      if (netRatio >= FLOW_ANALYSIS_CONFIG.sourceNetRatioMin) role = 'Source';
      else if (netRatio <= FLOW_ANALYSIS_CONFIG.sinkNetRatioMax) role = 'Sink';
      else if (Math.abs(netRatio) <= FLOW_ANALYSIS_CONFIG.passThroughNetRatioAbsMax) role = 'Pass-through';
      return { id: accountId, name: nameByAccount.get(accountId), role, ratio: netRatio, volume };
    });
    const roleByAccount = new Map(members.map((accountId, index) => [accountId, accountRoles[index].role]));

    const firstEventForAccount = (accountId, role) => {
      const matchingEdges = activeEdges.filter(({ data }) => role === 'Source'
        ? data.source === accountId
        : data.target === accountId);
      return matchingEdges.sort(compareTransactions)[0];
    };
    const numberedAccounts = (role, prefix) => accountRoles
      .filter((account) => account.role === role)
      .map((account) => ({ account, firstEvent: firstEventForAccount(account.id, role) }))
      .sort((left, right) => compareTransactions(left.firstEvent, right.firstEvent)
        || left.account.name.localeCompare(right.account.name))
      .forEach(({ account }, index) => { account.flowId = `${prefix}${index + 1}`; });
    numberedAccounts('Source', 'S');
    numberedAccounts('Sink', 'K');

    const firstSourceTransaction = activeEdges
      .filter(({ data }) => roleByAccount.get(data.source) === 'Source')
      .sort(compareTransactions)
      .find(({ data }) => Number.isFinite(Date.parse(data.time)));
    const sourceStartMs = firstSourceTransaction ? Date.parse(firstSourceTransaction.data.time) : null;
    [...activeEdges].sort(compareTransactions).forEach(({ data }, index) => {
      const eventMs = Date.parse(data.time);
      const elapsed = sourceStartMs !== null && Number.isFinite(eventMs)
        ? formatElapsed(eventMs - sourceStartMs)
        : 'time unavailable';
      data.insightSequence = index + 1;
      data.insightLabel = `T${index + 1} · ${elapsed}`;
    });
    for (const account of accountRoles) {
      account.displayId = account.flowId ?? '';
    }

    const sourceVolume = accountRoles.reduce((sum, account) => {
      if (account.role !== 'Source') return sum;
      const accountTotals = totals.get(account.id);
      return sum + Math.max(0, accountTotals.sent - accountTotals.received);
    }, 0);
    const sinkVolume = accountRoles.reduce((sum, account) => {
      if (account.role !== 'Sink') return sum;
      const accountTotals = totals.get(account.id);
      return sum + Math.max(0, accountTotals.received - accountTotals.sent);
    }, 0);
    const internalTransactionVolume = activeEdges.reduce((sum, edge) => sum + edge.amount, 0);
    const sourceTimes = [];
    const sinkTimes = [];
    for (const { data } of activeEdges) {
      const parsed = Date.parse(data.time);
      if (!Number.isFinite(parsed)) continue;
      if (roleByAccount.get(data.source) === 'Source') sourceTimes.push({ timestamp: parsed, label: data.time });
      if (roleByAccount.get(data.target) === 'Sink') sinkTimes.push({ timestamp: parsed, label: data.time });
    }
    const firstSource = sourceTimes.sort((a, b) => a.timestamp - b.timestamp)[0];
    const lastSink = sinkTimes.sort((a, b) => b.timestamp - a.timestamp)[0];
    const timeSpan = firstSource && lastSink && lastSink.timestamp >= firstSource.timestamp
      ? { firstSource: firstSource.label, lastSink: lastSink.label, durationMs: lastSink.timestamp - firstSource.timestamp }
      : null;

    const positiveEdges = activeEdges.filter(({ amount }) => amount > 0);
    const oneDirectional = positiveEdges.length > 0 ? isAcyclic(activeAccounts, positiveEdges) : null;
    const count = (role) => accountRoles.filter((account) => account.role === role).length;
    results.set(communityId, {
      sourceVolume,
      sinkVolume,
      internalTransactionVolume,
      retention: sourceVolume > 0 ? sinkVolume / sourceVolume : null,
      turnover: sourceVolume > 0 ? internalTransactionVolume / sourceVolume : null,
      sourceCount: count('Source'),
      sinkCount: count('Sink'),
      passThroughCount: count('Pass-through'),
      mixedCount: count('Mixed'),
      ignoredCount: count('Ignored'),
      oneDirectional,
      timeSpan,
      accountRoles,
    });
  }
  return results;
}

function isAcyclic(accountIds, edges) {
  const inDegree = new Map([...accountIds].map((accountId) => [accountId, 0]));
  const adjacency = new Map([...accountIds].map((accountId) => [accountId, []]));
  for (const { data } of edges) {
    adjacency.get(data.source)?.push(data.target);
    inDegree.set(data.target, (inDegree.get(data.target) ?? 0) + 1);
  }
  const queue = [...inDegree.entries()].filter(([, degree]) => degree === 0).map(([accountId]) => accountId);
  let visited = 0;
  while (queue.length > 0) {
    const current = queue.shift();
    visited += 1;
    for (const target of adjacency.get(current) ?? []) {
      const nextDegree = inDegree.get(target) - 1;
      inDegree.set(target, nextDegree);
      if (nextDegree === 0) queue.push(target);
    }
  }
  return visited === accountIds.size;
}

export default function App() {
  const graphRef = useRef(null);
  const cyRef = useRef(null);
  const [elements, setElements] = useState([]);
  const [error, setError] = useState('');
  const [fileName, setFileName] = useState('');
  const [transactionCount, setTransactionCount] = useState(0);
  const [hoverInfo, setHoverInfo] = useState(null);
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [communities, setCommunities] = useState([]);
  const [amountsWithoutValue, setAmountsWithoutValue] = useState(0);
  const [insightsOpen, setInsightsOpen] = useState(false);

  const graphOptions = useMemo(() => ({
    elements,
    style: [
      {
        selector: 'node',
        style: {
          label: 'data(label)',
          'background-color': 'data(color)',
          color: '#172033',
          'font-size': 12,
          'font-weight': 600,
          'text-wrap': 'wrap',
          'text-max-width': 130,
          'text-valign': 'bottom',
          'text-margin-y': 10,
          width: 34,
          height: 34,
          'border-width': 2,
          'border-color': '#ffffff',
        },
      },
      {
        selector: 'edge',
        style: {
          label: '',
          width: 2,
          'line-color': '#9aa8bd',
          'target-arrow-color': '#64748b',
          'target-arrow-shape': 'triangle',
          'curve-style': 'bezier',
          'control-point-step-size': 36,
          'arrow-scale': 0.9,
          'font-size': 9,
          color: '#35445b',
          'text-background-color': '#ffffff',
          'text-background-opacity': 0.9,
          'text-background-padding': 2,
          'text-rotation': 'autorotate',
        },
      },
    ],
    layout: { name: 'preset' },
    minZoom: 0.15,
    maxZoom: 3,
  }), [elements]);

  useEffect(() => {
    if (!graphRef.current || elements.length === 0) return undefined;
    cyRef.current?.destroy();
    const cy = cytoscape({ container: graphRef.current, ...graphOptions });
    cyRef.current = cy;
    const showHover = (event) => {
      const position = event.renderedPosition ?? event.position;
      setHoverInfo({
        amount: event.target.data('amount'),
        time: event.target.data('time'),
        x: position?.x ?? 0,
        y: position?.y ?? 0,
      });
    };
    cy.on('mouseover', 'edge', showHover);
    cy.on('mousemove', 'edge', showHover);
    cy.on('mouseout', 'edge', () => setHoverInfo(null));
    cy.on('tap', 'edge', (event) => {
      setSelectedTransaction({ amount: event.target.data('amount'), time: event.target.data('time') });
    });
    cy.on('tap', (event) => {
      if (event.target === cy || event.target.isNode()) setSelectedTransaction(null);
    });
    const layout = cy.layout({
      name: 'cose',
      animate: false,
      fit: false,
      padding: 80,
      nodeDimensionsIncludeLabels: true,
      nodeRepulsion: 18000,
      nodeOverlap: 40,
      idealEdgeLength: 175,
      componentSpacing: 220,
    });
    layout.one('layoutstop', () => {
      packCommunities(cy);
      cy.fit(undefined, 90);
    });
    layout.run();
    return () => {
      cy.off('mouseover', 'edge', showHover);
      cyRef.current?.destroy();
      cyRef.current = null;
    };
  }, [elements, graphOptions]);

  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;
    cy.nodes().forEach((node) => node.style('label', insightsOpen ? node.data('insightLabel') : node.data('label')));
    cy.edges().forEach((edge) => edge.style('label', insightsOpen ? (edge.data('insightLabel') ?? '') : ''));
    requestAnimationFrame(() => {
      cy.resize();
      cy.fit(undefined, 72);
    });
  }, [insightsOpen, elements]);

  function handleFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError('');
    setElements([]);
    setFileName('');
    setTransactionCount(0);
    setHoverInfo(null);
    setSelectedTransaction(null);
    setCommunities([]);
    setAmountsWithoutValue(0);
    setInsightsOpen(false);
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setError('Please choose a CSV file.');
      event.target.value = '';
      return;
    }

    Papa.parse(file, {
      skipEmptyLines: 'greedy',
      complete: ({ data, errors: parseErrors }) => {
        if (parseErrors.length && data.length === 0) {
          setError('The file could not be read as a CSV.');
          return;
        }
        if (data.length < 2 || !Array.isArray(data[0])) {
          setError('The CSV needs a header row and at least one transaction.');
          return;
        }
        const headers = data[0];
        const graph = makeGraph(data.slice(1), headers);
        if (graph.transactionCount === 0) {
          setError('No transactions with both a sender and receiver were found.');
          return;
        }
        setElements(graph.elements);
        setTransactionCount(graph.transactionCount);
        setCommunities(graph.communities);
        setAmountsWithoutValue(graph.amountsWithoutValue);
        setFileName(file.name);
      },
      error: () => setError('The file could not be read as a CSV.'),
    });
    event.target.value = '';
  }

  function toggleInsights() {
    setHoverInfo(null);
    setSelectedTransaction(null);
    setInsightsOpen((open) => !open);
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand-mark" aria-hidden="true">↗</div>
        <div className="brand-copy">
          <h1>Transaction Graph</h1>
          <p>See how accounts connect</p>
        </div>
        <button
          className={`insights-button ${insightsOpen ? 'active' : ''}`}
          type="button"
          disabled={elements.length === 0}
          aria-expanded={insightsOpen}
          onClick={toggleInsights}
        >
          {insightsOpen ? 'Hide Insights' : 'Draw Insights'}
        </button>
        <label className="upload-button">
          <span>Choose CSV</span>
          <input type="file" accept=".csv,text/csv" onChange={handleFile} />
        </label>
      </header>

      {error && <div className="message error" role="alert">{error}</div>}

      <section className={`graph-panel ${insightsOpen ? 'insights-open' : ''}`} aria-label="Transaction graph">
        {elements.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon" aria-hidden="true">⌘</div>
            <h2>Your graph will appear here</h2>
            <p>Choose a CSV file with sender and receiver columns to get started.</p>
            <label className="empty-upload">
              Choose a CSV file
              <input type="file" accept=".csv,text/csv" onChange={handleFile} />
            </label>
          </div>
        ) : (
          <>
            <div className="graph-meta"><span className="status-dot" />{fileName} <span className="separator">·</span> {transactionCount} transactions</div>
            <div className="graph-canvas" ref={graphRef} />
            {!insightsOpen && <div className="community-legend" aria-label="Detected communities">
              <div className="legend-title">Community flow summary <span>{communities.length}</span></div>
              <p className="legend-note">Boundary transfers only; internal transfers are excluded. Ratio = smaller flow ÷ larger flow. Values ≥ 0.95 are marked for review, not as a finding of wrongdoing. Amounts use CSV units.</p>
              {communities.map((community) => (
                <CommunitySummary key={community.label} community={community} />
              ))}
              {amountsWithoutValue > 0 && <p className="amount-warning">{amountsWithoutValue} transaction{amountsWithoutValue === 1 ? '' : 's'} missing a numeric amount; excluded from totals.</p>}
            </div>}
            {hoverInfo && (
              <div className="edge-tooltip" style={{ left: hoverInfo.x + 14, top: hoverInfo.y + 14 }}>
                <TransactionDetails transaction={hoverInfo} />
              </div>
            )}
            {selectedTransaction && (
              <div className="transaction-card">
                <button className="close-card" aria-label="Close transaction details" onClick={() => setSelectedTransaction(null)}>×</button>
                <div className="card-heading">Transaction details</div>
                <TransactionDetails transaction={selectedTransaction} />
              </div>
            )}
            <div className="graph-controls">
              <button aria-label="Zoom in" onClick={() => cyRef.current?.zoom(cyRef.current.zoom() * 1.2)}>+</button>
              <button aria-label="Zoom out" onClick={() => cyRef.current?.zoom(cyRef.current.zoom() / 1.2)}>−</button>
              <button aria-label="Fit graph" onClick={() => cyRef.current?.fit(undefined, 48)}>Fit</button>
            </div>
            {insightsOpen && <InsightsPanel communities={communities} fileName={fileName} onClose={() => setInsightsOpen(false)} />}
          </>
        )}
      </section>
    </main>
  );
}

function TransactionDetails({ transaction }) {
  return (
    <div className="transaction-fields">
      <div><span>Amount</span><strong>{transaction.amount || 'Not provided'}</strong></div>
      <div><span>Time</span><strong>{transaction.time || 'Not provided'}</strong></div>
    </div>
  );
}

function CommunitySummary({ community }) {
  const flagged = community.ratio !== null && community.ratio >= FLOW_ANALYSIS_CONFIG.balancedFlowReviewRatio;
  const flow = community.sourceSink;
  return (
    <div className="community-summary">
      <div className="community-name">
        <span className="legend-swatch" style={{ backgroundColor: community.color }} />
        <strong>{community.label}</strong>
        <span className="legend-count">{community.accountCount} accounts</span>
      </div>
      <div className="flow-values">
        <div><span>Money in</span><strong>{formatAmount(community.moneyIn)}</strong></div>
        <div><span>Money out</span><strong>{formatAmount(community.moneyOut)}</strong></div>
      </div>
      <div className="flow-ratio">
        <span>In/out balance</span>
        <strong>{community.ratio === null ? 'N/A' : community.ratio.toFixed(3)}</strong>
        {flagged && <span className="review-badge">Review</span>}
      </div>
      <div className="source-sink-analysis">
        <div className="analysis-heading">Source-to-Sink Flow Analysis</div>
        <div className="analysis-grid">
          <div><span>Source volume</span><strong>{formatAmount(flow.sourceVolume)}</strong></div>
          <div><span>Sink volume</span><strong>{formatAmount(flow.sinkVolume)}</strong></div>
          <div><span>End-to-end retention</span><strong>{formatRatio(flow.retention)}</strong></div>
          <div><span>Turnover</span><strong>{formatMultiplier(flow.turnover)}</strong></div>
        </div>
        <div className="analysis-counts">
          <span>Sources <b>{flow.sourceCount}</b></span>
          <span>Sinks <b>{flow.sinkCount}</b></span>
          <span>Pass-through <b>{flow.passThroughCount}</b></span>
          <span>Mixed <b>{flow.mixedCount}</b></span>
          <span>Ignored <b>{flow.ignoredCount}</b></span>
        </div>
        <div className="analysis-line"><span>Internal transaction volume</span><strong>{formatAmount(flow.internalTransactionVolume)}</strong></div>
        <div className="analysis-line"><span>Flow direction</span><strong>{flow.oneDirectional === null ? 'N/A' : flow.oneDirectional ? 'One-directional (acyclic)' : 'Cycle detected'}</strong></div>
        <div className="analysis-line time-span-line">
          <span>First source → last sink</span>
          <strong>{flow.timeSpan ? `${flow.timeSpan.firstSource} → ${flow.timeSpan.lastSink} (${formatDuration(flow.timeSpan.durationMs)})` : 'N/A'}</strong>
        </div>
        <details className="account-roles">
          <summary>Account classifications ({flow.accountRoles.length})</summary>
          <div className="account-role-list">
            {flow.accountRoles.map((account) => (
              <div className="account-role-row" key={account.id}>
                <span className="account-role-name">{account.name}</span>
                <span className={`role-chip role-${account.role.toLowerCase().replace(/[^a-z]+/g, '-')}`}>{account.role}</span>
                <span className="account-role-ratio">{account.ratio === null ? '—' : account.ratio.toFixed(2)}</span>
              </div>
            ))}
          </div>
        </details>
      </div>
    </div>
  );
}

function InsightsPanel({ communities, fileName, onClose }) {
  return (
    <aside className="insights-panel" aria-label="Network insights">
      <div className="insights-panel-header">
        <div>
          <h2>Network insights</h2>
          <p>{fileName} · {communities.length} communities</p>
        </div>
        <button type="button" className="close-card" aria-label="Close insights" onClick={onClose}>×</button>
      </div>
      <div className="insights-content">
        <p className="insight-explainer">Edge labels show transaction order within each community and elapsed time since its first source transaction (time zero). Source and sink IDs follow their first transaction times.</p>
        {communities.map((community) => <CommunityInsight key={community.label} community={community} />)}
      </div>
    </aside>
  );
}

function CommunityInsight({ community }) {
  const flow = community.sourceSink;
  const orderedRoles = [...flow.accountRoles].sort((left, right) => {
    const roleOrder = { Source: 0, 'Pass-through': 1, Mixed: 2, Sink: 3, Ignored: 4 };
    return roleOrder[left.role] - roleOrder[right.role]
      || (left.flowId ?? '').localeCompare(right.flowId ?? '', undefined, { numeric: true })
      || left.name.localeCompare(right.name);
  });

  return (
    <article className="insight-community-card">
      <div className="insight-community-title">
        <span className="legend-swatch" style={{ backgroundColor: community.color }} />
        <h3>{community.label}</h3>
        <span>{community.accountCount} accounts</span>
      </div>
      <section className="insight-section">
        <h4>Boundary flow</h4>
        <div className="insight-metric-grid">
          <InsightMetric label="Money in" value={formatAmount(community.moneyIn)} />
          <InsightMetric label="Money out" value={formatAmount(community.moneyOut)} />
          <InsightMetric label="In/out balance" value={community.ratio === null ? 'N/A' : community.ratio.toFixed(3)} />
          <InsightMetric label="Accounts" value={community.accountCount} />
        </div>
      </section>
      <section className="insight-section">
        <h4>Source-to-sink flow</h4>
        <div className="insight-metric-grid">
          <InsightMetric label="Source volume" value={formatAmount(flow.sourceVolume)} />
          <InsightMetric label="Sink volume" value={formatAmount(flow.sinkVolume)} />
          <InsightMetric label="End-to-end retention" value={formatRatio(flow.retention)} />
          <InsightMetric label="Turnover" value={formatMultiplier(flow.turnover)} />
          <InsightMetric label="Internal transaction volume" value={formatAmount(flow.internalTransactionVolume)} />
          <InsightMetric label="Direction" value={flow.oneDirectional === null ? 'N/A' : flow.oneDirectional ? 'Acyclic' : 'Cycle detected'} />
        </div>
        <div className="insight-detail-line"><span>Account roles</span><strong>{flow.sourceCount} sources · {flow.sinkCount} sinks · {flow.passThroughCount} pass-through · {flow.mixedCount} mixed · {flow.ignoredCount} ignored</strong></div>
        <div className="insight-detail-line"><span>Source to last sink</span><strong>{flow.timeSpan ? `${flow.timeSpan.firstSource} → ${flow.timeSpan.lastSink} (${formatDuration(flow.timeSpan.durationMs)})` : 'N/A'}</strong></div>
      </section>
      <section className="insight-section">
        <h4>Account IDs and roles</h4>
        <div className="insight-account-list">
          {orderedRoles.map((account) => (
            <div className="insight-account-row" key={account.id}>
              <span className="insight-account-id">{account.flowId || '—'}</span>
              <span className="insight-account-name">{account.name}</span>
              <span className={`role-chip role-${account.role.toLowerCase().replace(/[^a-z]+/g, '-')}`}>{account.role}</span>
              <span className="insight-account-ratio">{account.ratio === null ? '—' : account.ratio.toFixed(2)}</span>
            </div>
          ))}
        </div>
      </section>
    </article>
  );
}

function InsightMetric({ label, value }) {
  return <div className="insight-metric"><span>{label}</span><strong>{value}</strong></div>;
}

function formatAmount(value) {
  return value.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

function formatRatio(value) {
  return value === null ? 'N/A' : `${(value * 100).toFixed(1)}%`;
}

function formatMultiplier(value) {
  return value === null ? 'N/A' : `${value.toFixed(2)}×`;
}

function formatDuration(durationMs) {
  const minutes = Math.floor(durationMs / 60000);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const remainingMinutes = minutes % 60;
  const parts = [];
  if (days) parts.push(`${days}d`);
  if (hours) parts.push(`${hours}h`);
  if (remainingMinutes || parts.length === 0) parts.push(`${remainingMinutes}m`);
  return parts.join(' ');
}

function packCommunities(cy) {
  const groups = new Map();
  cy.nodes().forEach((node) => {
    const community = node.data('community') ?? 0;
    if (!groups.has(community)) groups.set(community, []);
    groups.get(community).push(node);
  });

  const packed = [...groups.entries()]
    .sort(([left], [right]) => Number(left) - Number(right))
    .map(([community, nodes]) => {
      const collection = cy.collection(nodes);
      const bounds = collection.boundingBox({ includeLabels: true });
      return {
        community,
        nodes: collection,
        width: Math.max(bounds.w, 160),
        centerX: (bounds.x1 + bounds.x2) / 2,
        centerY: (bounds.y1 + bounds.y2) / 2,
      };
    });

  const gap = 180;
  const totalWidth = packed.reduce((sum, group) => sum + group.width, 0) + gap * Math.max(0, packed.length - 1);
  let cursor = -totalWidth / 2;

  cy.batch(() => {
    packed.forEach((group) => {
      const targetCenterX = cursor + group.width / 2;
      const shiftX = targetCenterX - group.centerX;
      const shiftY = -group.centerY;
      group.nodes.forEach((node) => {
        const position = node.position();
        node.position({ x: position.x + shiftX, y: position.y + shiftY });
      });
      cursor += group.width + gap;
    });
  });
}
