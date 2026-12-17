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
  maxCycleLength: 6,
  maxCyclePatterns: 1000,
  maxCycleSearchSteps: 100000,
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
    const repeatedCycles = findRepeatedDirectedCycles(activeAccounts, activeEdges, nameByAccount);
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
      repeatedCycles,
      timeSpan,
      accountRoles,
    });
  }
  return results;
}

function findRepeatedDirectedCycles(accountIds, edges, nameByAccount) {
  const events = edges
    .filter(({ amount, data }) => amount > 0 && Number.isFinite(Date.parse(data.time)))
    .sort(compareTransactions);
  const eventPositionsByPair = new Map();
  events.forEach(({ data }, index) => {
    const key = `${data.source}\u0000${data.target}`;
    if (!eventPositionsByPair.has(key)) eventPositionsByPair.set(key, []);
    eventPositionsByPair.get(key).push(index);
  });

  const adjacency = new Map([...accountIds].map((id) => [id, new Set()]));
  for (const { data } of events) adjacency.get(data.source)?.add(data.target);
  const orderedAccounts = [...accountIds].sort((left, right) => Number(left.slice(8)) - Number(right.slice(8)));
  const orderByAccount = new Map(orderedAccounts.map((id, index) => [id, index]));
  const patterns = [];
  let candidateCount = 0;
  let searchSteps = 0;
  let searchTruncated = false;

  for (const start of orderedAccounts) {
    const path = [start];
    const visited = new Set(path);
    const walk = (current) => {
      if (searchTruncated) return;
      for (const next of adjacency.get(current) ?? []) {
        searchSteps += 1;
        if (searchSteps > FLOW_ANALYSIS_CONFIG.maxCycleSearchSteps) {
          searchTruncated = true;
          return;
        }
        if (next === start && path.length >= 2) {
          if (candidateCount >= FLOW_ANALYSIS_CONFIG.maxCyclePatterns) {
            searchTruncated = true;
            return;
          }
          candidateCount += 1;
          const cycle = [...path];
          let cursor = -1;
          let count = 0;
          while (true) {
            let finalPosition = cursor;
            let complete = true;
            for (let index = 0; index < cycle.length; index += 1) {
              const from = cycle[index];
              const to = cycle[(index + 1) % cycle.length];
              const positions = eventPositionsByPair.get(`${from}\u0000${to}`) ?? [];
              let low = 0;
              let high = positions.length;
              while (low < high) {
                const middle = (low + high) >> 1;
                if (positions[middle] <= finalPosition) low = middle + 1;
                else high = middle;
              }
              if (low >= positions.length) {
                complete = false;
                break;
              }
              finalPosition = positions[low];
            }
            if (!complete) break;
            count += 1;
            cursor = finalPosition;
          }
          if (count >= 2) patterns.push({
            accounts: [...cycle, start].map((id) => nameByAccount.get(id) ?? id),
            occurrences: count,
          });
          continue;
        }
        if (visited.has(next) || orderByAccount.get(next) <= orderByAccount.get(start)
          || path.length >= FLOW_ANALYSIS_CONFIG.maxCycleLength) continue;
        visited.add(next);
        path.push(next);
        walk(next);
        path.pop();
        visited.delete(next);
        if (searchTruncated) return;
      }
    };
    walk(start);
    if (searchTruncated) break;
  }

  return {
    patterns,
    patternCount: patterns.length,
    totalTraversals: patterns.reduce((sum, pattern) => sum + pattern.occurrences, 0),
    searchTruncated,
  };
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
    const extension = file.name.toLowerCase().split('.').pop();
    if (!['csv', 'xlsx', 'xls'].includes(extension)) {
      setError('Please choose a CSV or Excel file (.xlsx or .xls).');
      event.target.value = '';
      return;
    }

    const processRows = (data, readError = false) => {
      if (readError && data.length === 0) {
        setError(`The file could not be read as ${extension === 'csv' ? 'CSV' : 'an Excel workbook'}.`);
        return;
      }
      if (data.length < 2 || !Array.isArray(data[0])) {
        setError('The file needs a header row and at least one transaction in its first sheet.');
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
    };

    if (extension === 'csv') {
      Papa.parse(file, {
        skipEmptyLines: 'greedy',
        complete: ({ data, errors: parseErrors }) => processRows(data, parseErrors.length > 0 && data.length === 0),
        error: () => processRows([], true),
      });
    } else {
      file.arrayBuffer()
        .then((buffer) => import('xlsx').then((XLSX) => {
          const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
          const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
          if (!firstSheet) {
            processRows([]);
            return;
          }
          const rows = XLSX.utils.sheet_to_json(firstSheet, { header: 1, raw: false, defval: '', blankrows: false });
          processRows(rows);
        }))
        .catch(() => processRows([], true));
    }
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
          <span>Choose File</span>
          <input type="file" accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel" onChange={handleFile} />
        </label>
      </header>

      {error && <div className="message error" role="alert">{error}</div>}

      <section className={`graph-panel ${insightsOpen ? 'insights-open' : ''}`} aria-label="Transaction graph">
        {elements.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon" aria-hidden="true">⌘</div>
            <h2>Your graph will appear here</h2>
            <p>Choose a CSV or Excel file with sender and receiver columns to get started.</p>
            <label className="empty-upload">
              Choose CSV or Excel file
              <input type="file" accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel" onChange={handleFile} />
            </label>
          </div>
        ) : (
          <>
            <div className="graph-meta"><span className="status-dot" />{fileName} <span className="separator">·</span> {transactionCount} transactions</div>
            <div className="graph-canvas" ref={graphRef} />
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
            {insightsOpen && <InsightsPanel communities={communities} fileName={fileName} amountsWithoutValue={amountsWithoutValue} onClose={() => setInsightsOpen(false)} />}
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

function InsightsPanel({ communities, fileName, amountsWithoutValue, onClose }) {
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
        {amountsWithoutValue > 0 && <p className="amount-warning">{amountsWithoutValue} transaction{amountsWithoutValue === 1 ? '' : 's'} missing a numeric amount; excluded from flow totals.</p>}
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
        <h4>Repeated directed cycles</h4>
        <div className="insight-metric-grid">
          <InsightMetric label="Repeated cycle patterns" value={flow.repeatedCycles.patternCount} />
          <InsightMetric label="Total completed traversals" value={flow.repeatedCycles.totalTraversals} />
        </div>
        {flow.repeatedCycles.patterns.length > 0 && (
          <details className="insight-cycle-details">
            <summary>View repeated cycles</summary>
            <ul>
              {flow.repeatedCycles.patterns.map((cycle, index) => (
                <li key={`${cycle.accounts.join('→')}-${index}`}>
                  <span>{cycle.accounts.join(' → ')}</span><strong>× {cycle.occurrences}</strong>
                </li>
              ))}
            </ul>
          </details>
        )}
        <p className="insight-cycle-note">
          Counts complete cycles using dated, positive-value internal transactions in time order. Maximum cycle length: {FLOW_ANALYSIS_CONFIG.maxCycleLength}.
          {flow.repeatedCycles.searchTruncated && ' Search reached its safety limit; results may be partial.'}
        </p>
      </section>
      <section className="insight-section">
        <details className="insight-account-details">
          <summary>Show account IDs and roles ({orderedRoles.length})</summary>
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
        </details>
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
