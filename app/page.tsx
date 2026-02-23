'use client';

import { useEffect, useState } from 'react';

const API = 'https://rpc-router.onrender.com';

interface Provider {
  name: string;
  healthy: boolean;
  latency: number;
  score: number;
  weight: number;
  errors: number;
  cooloff: boolean;
}

interface RPCResponse {
  data: unknown;
  latency: number;
  routedVia?: string;
  error?: string;
}

const METHODS = [
  { value: 'getHealth', label: 'getHealth', params: '[]', strategy: 'smart', needsAddress: false },
  { value: 'getSlot', label: 'getSlot', params: '[]', strategy: 'smart', needsAddress: false },
  { value: 'getLatestBlockhash', label: 'getLatestBlockhash', params: '[]', strategy: 'broadcast', needsAddress: false },
  { value: 'getBalance', label: 'getBalance', params: '["Fbr3vtcBP8DVim4fGyAs8uLug8V8iErVQQQxqkghCQ52"]', strategy: 'smart', needsAddress: true },
  { value: 'getAccountInfo', label: 'getAccountInfo', params: '["Fbr3vtcBP8DVim4fGyAs8uLug8V8iErVQQQxqkghCQ52"]', strategy: 'smart', needsAddress: true },
  { value: 'getSignaturesForAddress', label: 'getSignaturesForAddress', params: '["Fbr3vtcBP8DVim4fGyAs8uLug8V8iErVQQQxqkghCQ52", {"limit": 5}]', strategy: 'smart', needsAddress: true },
  { value: 'getTokenAccountsByOwner', label: 'getTokenAccountsByOwner', params: '["Fbr3vtcBP8DVim4fGyAs8uLug8V8iErVQQQxqkghCQ52", {"programId": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"}]', strategy: 'smart', needsAddress: true },
];

const GithubIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z"/>
  </svg>
);

const BoxIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
    <polyline points="3.27 6.96 12 12.01 20.73 6.96"/>
    <line x1="12" y1="22.08" x2="12" y2="12"/>
  </svg>
);

const DocsIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
    <polyline points="14 2 14 8 20 8"/>
    <line x1="16" y1="13" x2="8" y2="13"/>
    <line x1="16" y1="17" x2="8" y2="17"/>
  </svg>
);

const TerminalIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polyline points="4 17 10 11 4 5"/>
    <line x1="12" y1="19" x2="20" y2="19"/>
  </svg>
);

export default function Home() {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState('');
  const [selectedMethod, setSelectedMethod] = useState(METHODS[0]);
  const [params, setParams] = useState(METHODS[0].params);
  const [response, setResponse] = useState<RPCResponse | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  async function fetchStats() {
    try {
      const res = await fetch(`${API}/stats`);
      if (!res.ok) throw new Error('failed');
      const data = await res.json();
      setProviders(data.providers);
      setError('');
      setLastUpdated(new Date().toLocaleTimeString());
    } catch {
      setError('cannot reach backend');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 5000);
    return () => clearInterval(interval);
  }, []);

  async function sendRequest() {
    setSending(true);
    setResponse(null);
    const start = performance.now();
    try {
      const parsedParams = JSON.parse(params);
      const res = await fetch(API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', method: selectedMethod.value, params: parsedParams, id: 1 }),
      });
      const latency = Math.round(performance.now() - start);
      const routedVia = res.headers.get('X-Routed-Via') || undefined;
      const data = await res.json();
      setResponse({ data, latency, routedVia });
    } catch (e) {
      setResponse({ data: null, latency: 0, error: String(e) });
    } finally {
      setSending(false);
    }
  }

  const bestProvider = providers.length > 0
    ? providers.filter(p => p.healthy && !p.cooloff).sort((a, b) => a.score - b.score)[0]
    : null;

  const maxScore = providers.length > 0 ? Math.max(...providers.map(p => p.score || 1)) : 1;

  return (
    <main className="min-h-screen bg-[#0d0d0d] text-[#c8c8c8] font-mono">

      {/* NAV */}
      <nav className="border-b border-[#222] px-6 py-3 flex items-center gap-4">
        <span className="text-[#00d2c8] text-L font-bold tracking-widest uppercase">solana-rpc-router</span>
        <div className="ml-auto flex gap-5 text-xs text-[#b6b4b4]">
          <a href="https://github.com/mishop-15/rpc-router" target="_blank" className="hover:text-[#00d2c8] transition-colors flex items-center gap-1.5">
            <GithubIcon /> github
          </a>
          <a href="https://crates.io/crates/solana-rpc-router" target="_blank" className="hover:text-[#00d2c8] transition-colors flex items-center gap-1.5">
            <BoxIcon /> crates.io
          </a>
          <a href="https://docs.rs/solana-rpc-router" target="_blank" className="hover:text-[#00d2c8] transition-colors flex items-center gap-1.5">
            <DocsIcon /> docs.rs
          </a>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto px-6 py-10 space-y-12">

        {/* HERO */}
        <section className="space-y-3">
          <h1 className="text-2xl text-white tracking-tight">Smart Solana RPC Load Balancer</h1>
          <p className="text-sm text-[#c7bfbf] max-w-5xl leading-relaxed">
          A Rust-based RPC load balancer that sits between your Solana app and multiple RPC providers.
          Automatically picks the fastest provider using real latency and trust weights, broadcasts
          critical methods like getLatestBlockhash and sendTransaction to all providers simultaneously,
          and retries on failure so your app never goes down because one provider did. Inspired by SmartRPC by Tensor.
        </p>
          <div className="flex gap-3 pt-1">
            <span className="text-xs border border-[#2a2a2a] px-3 py-1 rounded text-[#00d2c8]">self-hostable proxy</span>
            <span className="text-xs border border-[#2a2a2a] px-3 py-1 rounded text-[#00d2c8]">rust crate</span>
            <span className="text-xs border border-[#2a2a2a] px-3 py-1 rounded text-[#00d2c8]">health monitoring</span>
          </div>
        </section>

        {/* LIVE PROVIDER HEALTH */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs text-[#797878] uppercase tracking-widest">Live Provider Health</span>
            <span className="text-xs text-[#444]">
              {error ? <span className="text-red-400">{error}</span> : `updated ${lastUpdated}`}
            </span>
          </div>

          {loading ? (
            <div className="text-xs text-[#555]">connecting to backend...</div>
          ) : error ? (
            <div className="text-xs text-red-400 border border-red-900/50 bg-red-950/20 px-4 py-3 rounded">
              backend unreachable — {API}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {providers.map(p => {
                const pct = Math.max(5, 100 - (p.score / maxScore) * 85);
                const isBest = bestProvider?.name === p.name;
                return (
                  <div key={p.name} className={`border rounded-lg p-4 space-y-3 transition-colors ${
                    p.cooloff ? 'border-yellow-900/50 bg-yellow-950/10' :
                    p.healthy ? 'border-[#1e3030] bg-[#0f1a1a]' :
                    'border-red-900/50 bg-red-950/10'
                  }`}>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-white">{p.name}</span>
                      <div className="flex items-center gap-2">
                        {isBest && <span className="text-[10px] text-[#00d2c8] border border-[#00d2c8]/30 px-2 py-0.5 rounded">best</span>}
                        <div className={`w-1.5 h-1.5 rounded-full ${
                          p.cooloff ? 'bg-yellow-400' : p.healthy ? 'bg-[#00d2c8]' : 'bg-red-400'
                        }`} />
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div>
                        <div className="text-[10px] text-[#555] mb-1">latency</div>
                        <div className={`text-sm ${p.latency > 300 ? 'text-yellow-400' : 'text-[#00d2c8]'}`}>{p.latency}ms</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-[#555] mb-1">score</div>
                        <div className="text-sm text-[#bbb]">{p.score}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-[#555] mb-1">weight</div>
                        <div className="text-sm text-[#bbb]">{p.weight}</div>
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#444] mb-1 flex justify-between">
                        <span>routing preference</span>
                        <span className="text-[#666]">{Math.round(pct)}%</span>
                      </div>
                      <div className="h-0.5 bg-[#1a1a1a] rounded overflow-hidden">
                        <div className="h-full bg-[#00d2c8] rounded transition-all duration-700" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                    {p.errors > 0 && (
                      <div className="text-[10px] text-red-400">{p.errors} errors{p.cooloff ? ' — in cooloff' : ''}</div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* PLAYGROUND */}
        <section>
          <div className="mb-4">
            <span className="text-l text-[#969494] uppercase tracking-widest">Playground</span>
            <p className="text-xs text-[#969494] mt-1">send real RPC requests through the deployed proxy</p>
          </div>

          <div className="border border-[#222] rounded-lg overflow-hidden">
            <div className="border-b border-[#222] p-4 flex flex-wrap gap-3 items-center bg-[#111]">
              <select
                value={selectedMethod.value}
                onChange={e => {
                  const m = METHODS.find(x => x.value === e.target.value)!;
                  setSelectedMethod(m);
                  setParams(m.params);
                  setResponse(null);
                }}
                className="bg-[#0d0d0d] border border-[#2a2a2a] text-[#c8c8c8] text-xs px-3 py-2 rounded outline-none focus:border-[#00d2c8] font-mono"
              >
                {METHODS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>

              <span className={`text-[10px] px-2 py-1 rounded border ${
                selectedMethod.strategy === 'broadcast'
                  ? 'text-[#00d2c8] border-[#00d2c8]/30 bg-[#00d2c8]/5'
                  : 'text-[#777] border-[#2a2a2a]'
              }`}>
                {selectedMethod.strategy === 'broadcast' ? '⊕ broadcast' : '→ smart routing'}
              </span>

              <button
                onClick={sendRequest}
                disabled={sending || !!error}
                className="ml-auto text-xs bg-[#00d2c8] text-black px-4 py-2 rounded font-bold hover:bg-[#00bdb3] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {sending ? 'sending...' : 'send request'}
              </button>
            </div>

            <div className="p-4 bg-[#0d0d0d]">
            <div className="text-[10px] text-[#555] mb-2">params</div>
            <textarea
              value={params}
              onChange={e => setParams(e.target.value)}
              rows={2}
              className="w-full bg-[#0a0a0a] border border-[#222] text-[#c8c8c8] text-xs px-3 py-2 rounded outline-none focus:border-[#00d2c8] font-mono resize-none"
            />
            {selectedMethod.needsAddress && (
              <p className="text-[10px] text-[#999] mt-2 border-l-2 border-[#00d2c8]/30 pl-2">
                replace the address with your devnet wallet public key to query your own account
              </p>
            )}
          </div>

            {response && (
              <div className="border-t border-[#222] p-4 bg-[#090909]">
                <div className="flex items-center gap-5 mb-3 text-[10px] text-[#555]">
                  <span>latency: <span className="text-[#00d2c8]">{response.latency}ms</span></span>
                  <span>status: <span className={response.error ? 'text-red-400' : 'text-[#00d2c8]'}>
                    {response.error ? 'error' : 'success'}
                  </span></span>
                  {response.routedVia && (
                    <span>routed via: <span className="text-[#00d2c8]">{response.routedVia}</span></span>
                  )}
                </div>
                <pre className="text-xs text-[#999] overflow-auto max-h-48 leading-relaxed">
                  {response.error || JSON.stringify(response.data, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </section>

        {/* CLI */}
        <section>
          <div className="mb-4">
            <span className="text-xs text-[#666] uppercase tracking-widest">CLI Commands</span>
            <p className="text-xs text-[#555] mt-1">run locally after cloning and setting up config.toml</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="border border-[#222] rounded-lg p-4 bg-[#0f0f0f]">
              <div className="flex items-center gap-2 mb-2">
                <TerminalIcon />
                <span className="text-xs text-[#00d2c8]">cargo run -- start</span>
              </div>
              <p className="text-xs text-[#666] leading-relaxed">
                starts the HTTP proxy on localhost:8899. health checker pings all providers every 5s.
                point any Solana app here instead of your RPC URL.
              </p>
              <div className="mt-3 text-[10px] text-[#444] leading-relaxed">
                proxy on http://0.0.0.0:8899<br />
                helius-devnet is healthy | latency: 51ms<br />
                solana-devnet is healthy | latency: 20ms
              </div>
            </div>
            <div className="border border-[#222] rounded-lg p-4 bg-[#0f0f0f]">
              <div className="flex items-center gap-2 mb-2">
                <TerminalIcon />
                <span className="text-xs text-[#00d2c8]">cargo run -- benchmark</span>
              </div>
              <p className="text-xs text-[#666] leading-relaxed">
                sends real getHealth requests to all configured providers. measures actual latency
                and shows which provider is performing best right now.
              </p>
              <div className="mt-3 text-[10px] text-[#444] leading-relaxed">
                Provider&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; Latency&nbsp; Status<br />
                helius-devnet&nbsp; 51ms&nbsp;&nbsp;&nbsp;&nbsp; healthy<br />
                solana-devnet&nbsp; 20ms&nbsp;&nbsp;&nbsp;&nbsp; healthy ★
              </div>
            </div>
          </div>
        </section>

        {/* ROUTING STRATEGIES */}
        <section>
          <div className="mb-4">
            <span className="text-xs text-[#666] uppercase tracking-widest">Routing Strategies</span>
          </div>
          <div className="border border-[#222] rounded-lg overflow-hidden">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#222] bg-[#111]">
                  <th className="text-left px-4 py-3 text-[#999] font-normal uppercase tracking-wider text-[10px]">strategy</th>
                  <th className="text-left px-4 py-3 text-[#999] font-normal uppercase tracking-wider text-[10px]">methods</th>
                  <th className="text-left px-4 py-3 text-[#999] font-normal uppercase tracking-wider text-[10px]">behaviour</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-[#1a1a1a]">
                  <td className="px-4 py-3 text-[#00d2c8]">smart routing</td>
                  <td className="px-4 py-3 text-[#999]">getBalance, getSlot, getHealth, ...</td>
                  <td className="px-4 py-3 text-[#999]">picks best provider by score = latency / weight</td>
                </tr>
                <tr className="border-b border-[#1a1a1a]">
                  <td className="px-4 py-3 text-[#00d2c8]">broadcast</td>
                  <td className="px-4 py-3 text-[#999]">getLatestBlockhash, sendTransaction</td>
                  <td className="px-4 py-3 text-[#999]">sends to all providers, returns highest slot. safe — solana deduplicates by signature</td>
                </tr>
                <tr className="border-b border-[#1a1a1a]">
                  <td className="px-4 py-3 text-[#00d2c8]">retry</td>
                  <td className="px-4 py-3 text-[#999]">all methods</td>
                  <td className="px-4 py-3 text-[#999]">tries best provider first, moves to next on failure automatically</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 text-[#00d2c8]">failover</td>
                  <td className="px-4 py-3 text-[#999]">crate api only</td>
                  <td className="px-4 py-3 text-[#999]">sorts all healthy providers by score, tries in order. guaranteed delivery</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* CRATE USAGE */}
        <section>
          <div className="mb-4">
            <span className="text-xs text-[#666] uppercase tracking-widest">Rust Crate</span>
          </div>
          <div className="border border-[#222] rounded-lg overflow-hidden bg-[#0a0a0a]">
            <div className="border-b border-[#222] px-4 py-2 bg-[#111]">
              <span className="text-[10px] text-[#555]">Cargo.toml</span>
            </div>
            <pre className="px-4 py-3 text-xs text-[#777] leading-relaxed">{`[dependencies]
solana-rpc-router = "0.1"`}</pre>
            <div className="border-t border-[#222] px-4 py-2 bg-[#111]">
              <span className="text-[10px] text-[#555]">usage</span>
            </div>
            <pre className="px-4 py-4 text-xs leading-loose text-[#777]">{
`let router = RpcRouter::new().await?;

`}<span className="text-[#555]">{`// smart routing — picks best by score`}</span>{`
router.`}<span className="text-[#00d2c8]">request</span>{`("getBalance", json!(["ADDRESS"])).await?;

`}<span className="text-[#555]">{`// broadcast — all providers, returns highest slot`}</span>{`
router.`}<span className="text-[#00d2c8]">broadcast</span>{`("getLatestBlockhash", json!([])).await?;

`}<span className="text-[#555]">{`// failover — best first, retry on failure`}</span>{`
router.`}<span className="text-[#00d2c8]">failover</span>{`("getAccountInfo", json!(["ADDRESS"])).await?;

`}<span className="text-[#555]">{`// live provider health`}</span>{`
router.`}<span className="text-[#00d2c8]">health</span>{`();`}
</pre>
          </div>
        </section>

        {/* MOTIVATION */}
        <section className="border-t border-[#1a1a1a] pt-8 pb-8">
          <div className="mb-3">
            <span className="text-xs text-[#666] uppercase tracking-widest">Motivation</span>
          </div>
          <p className="text-sm text-[#666] leading-relaxed max-w-2xl">
            Inspired by{' '}
            <a href="https://github.com/tensor-hq/smart-rpc" target="_blank" className="text-[#00d2c8] hover:underline">
              SmartRPC by Tensor
            </a>
            {' '}— a great load balancer built for TypeScript on top of @solana/web3.js.
            There was no Rust equivalent. This is that — a self-hostable HTTP proxy and native Rust crate
            with dynamic score-based routing, proactive health monitoring, and broadcast support.
          </p>
        </section>

      </div>
    </main>
  );
}