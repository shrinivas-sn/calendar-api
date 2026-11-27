import React, { useState, useEffect } from 'react';
import { Terminal, Code, Clipboard, Check, Calendar as CalendarIcon, Play, AlertCircle, ChevronDown, Zap, Globe } from 'lucide-react';
import RegionSelector from '../components/RegionSelector';
import CodeSnippet from '../components/CodeSnippet';
import JsonViewer from '../components/JsonViewer';
import CalendarGrid from '../components/CalendarGrid';
import StatusBadge from '../components/StatusBadge';

export default function PlaygroundPage() {
  const [baseUrl, setBaseUrl] = useState(import.meta.env.VITE_API_URL || 'https://calendar-api-d7a8.onrender.com');
  const [endpoint, setEndpoint] = useState('holidays');
  
  const [year, setYear] = useState('2026');
  const [region, setRegion] = useState('central');
  const [scope, setScope] = useState('all');
  const [restricted, setRestricted] = useState('holiday');
  const [date, setDate] = useState('2026-01-26');
  const [startDate, setStartDate] = useState('2026-01-01');
  const [endDate, setEndDate] = useState('2026-01-31');
  
  const [apiUrl, setApiUrl] = useState('');
  const [response, setResponse] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [responseTab, setResponseTab] = useState('json');
  const [responseTime, setResponseTime] = useState(null);
  const [httpStatus, setHttpStatus] = useState(null);
  const [longLoad, setLongLoad] = useState(false);

  useEffect(() => {
    let path = '/v1/holidays';
    const params = new URLSearchParams();
    params.append('country', 'IN');
    if (scope === 'state') params.append('scope', scope);

    if (endpoint === 'holidays') {
      path = '/v1/holidays';
      params.append('year', year);
      if (region && region !== 'central') params.append('region', region);
    } else if (endpoint === 'is-holiday') {
      path = '/v1/date/is-holiday';
      params.append('date', date);
      if (region && region !== 'central') params.append('region', region);
    } else if (endpoint === 'next-holiday') {
      path = '/v1/date/next-holiday';
      params.append('date', date);
      if (region && region !== 'central') params.append('region', region);
    } else if (endpoint === 'range') {
      path = '/v1/holidays/range';
      params.append('start', startDate);
      params.append('end', endDate);
      if (region && region !== 'central') params.append('region', region);
    } else if (endpoint === 'calendar') {
      path = '/v1/calendar';
      params.append('year', year);
      if (region && region !== 'central') params.append('region', region);
      if (restricted === 'working') params.append('restricted', restricted);
    }

    setApiUrl(`${baseUrl}${path}?${params.toString()}`);
  }, [baseUrl, endpoint, year, region, scope, restricted, date, startDate, endDate]);

  const handleFetch = async () => {
    setLoading(true);
    setLongLoad(false);
    setError(null);
    setResponse(null);
    setResponseTime(null);
    setHttpStatus(null);
    
    const longLoadTimeout = setTimeout(() => {
      setLongLoad(true);
    }, 3000);

    const startTime = performance.now();
    try {
      const res = await fetch(apiUrl);
      const elapsed = Math.round(performance.now() - startTime);
      setResponseTime(elapsed);
      setHttpStatus(res.status);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || `HTTP error ${res.status}`);
      }
      setResponse(data);
    } catch (err) {
      setError(err.message || 'Failed to fetch from API. Ensure your backend is running.');
    } finally {
      clearTimeout(longLoadTimeout);
      setLoading(false);
      setLongLoad(false);
    }
  };

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(apiUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const canShowCalendar = endpoint === 'holidays' || endpoint === 'calendar';

  useEffect(() => {
    if (!canShowCalendar && responseTab === 'calendar') {
      setResponseTab('json');
    }
  }, [endpoint, canShowCalendar, responseTab]);

  const endpointOptions = [
    { value: 'holidays', label: '/v1/holidays', desc: 'Holiday List' },
    { value: 'is-holiday', label: '/v1/date/is-holiday', desc: 'Holiday Checker' },
    { value: 'next-holiday', label: '/v1/date/next-holiday', desc: 'Next Holiday' },
    { value: 'range', label: '/v1/holidays/range', desc: 'Date Range' },
    { value: 'calendar', label: '/v1/calendar', desc: 'Full Grid' },
  ];

  const currentEndpoint = endpointOptions.find(e => e.value === endpoint);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      {/* Page Header */}
      <div className="max-w-2xl mb-6">
        <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-white mb-3">
          Playground
        </h1>
        <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
          Build a request, run it against the live API, and copy the code.
        </p>
      </div>

      {/* ───── Unified Console Card ───── */}
      <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 shadow-xl shadow-black/30 overflow-hidden backdrop-blur-sm">

        {/* Console Header Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 px-5 py-3.5 bg-slate-950/80 border-b border-slate-800/60">
          <div className="flex items-center gap-2">
            <Terminal size={16} className="text-saffron-500" />
            <span className="font-display font-bold text-sm text-slate-200 tracking-wide">API Console</span>
          </div>

          {/* Status Badges */}
          <div className="flex items-center gap-3 flex-wrap">
            <StatusBadge baseUrl={baseUrl} />
            {httpStatus && (
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider border ${
                httpStatus >= 200 && httpStatus < 300
                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                  : 'bg-red-500/10 border-red-500/20 text-red-400'
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full ${
                  httpStatus >= 200 && httpStatus < 300 ? 'bg-emerald-400' : 'bg-red-400'
                }`} />
                {httpStatus}
              </span>
            )}
            {responseTime !== null && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-900 border border-slate-800 text-slate-300 text-[11px] font-bold uppercase tracking-wider font-mono">
                <Zap size={10} className="text-amber-400" />
                {responseTime}ms
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-900 border border-slate-800 text-slate-400 text-[11px] font-bold uppercase tracking-wider">
              <span className="font-mono">GET</span>
            </span>
          </div>
        </div>

        {/* URL Bar */}
        <div className="flex items-center gap-2 px-5 py-2.5 bg-black/40 border-b border-slate-800/40">
          <Globe size={14} className="text-slate-500 flex-shrink-0" />
          <span className="font-mono text-sm text-slate-200 overflow-x-auto whitespace-nowrap flex-1 scrollbar-none select-all">
            {apiUrl}
          </span>
          <button
            onClick={handleCopyUrl}
            className="flex-shrink-0 flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/5 border border-white/5 text-slate-400 hover:text-slate-200 hover:bg-white/10 transition-colors text-[11px] font-semibold"
            title="Copy URL"
          >
            {copiedUrl ? <Check size={12} className="text-emerald-400" /> : <Clipboard size={12} />}
            <span className="hidden sm:inline">{copiedUrl ? 'Copied!' : 'Copy'}</span>
          </button>
        </div>

        {/* ───── Main Console Body: Split Layout ───── */}
        <div className="grid grid-cols-1 lg:grid-cols-12">

          {/* ─── Left Panel: Request Builder ─── */}
          <div className="lg:col-span-5 flex flex-col border-b lg:border-b-0 lg:border-r border-slate-800/40">
            <div className="flex-1 flex flex-col gap-4 p-4 sm:p-5">
              <h3 className="font-display font-bold text-xs text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <span className="w-5 h-5 rounded bg-saffron-500/10 flex items-center justify-center">
                  <ChevronDown size={12} className="text-saffron-500" />
                </span>
                Request Builder
              </h3>

              {/* API Server */}
              <div className="group">
                <label htmlFor="playground-server" className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5 group-focus-within:text-saffron-400 transition-colors">API Server URL</label>
                <input 
                  id="playground-server"
                  type="text" 
                  autoComplete="url"
                  value={baseUrl} 
                  onChange={(e) => setBaseUrl(e.target.value)} 
                  className="w-full bg-black/40 border border-slate-800 focus:border-saffron-500 rounded-lg px-3 py-2.5 text-base sm:text-sm text-slate-200 font-mono focus:outline-none focus:ring-1 focus:ring-saffron-500/40 transition-[border-color,box-shadow]"
                />
              </div>

              {/* Endpoint Selector */}
              <div className="group">
                <label htmlFor="playground-endpoint" className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5 group-focus-within:text-saffron-400 transition-colors">Endpoint Route</label>
                <select 
                  id="playground-endpoint"
                  autoComplete="off"
                  value={endpoint} 
                  onChange={(e) => setEndpoint(e.target.value)} 
                  className="w-full bg-black/40 border border-slate-800 focus:border-saffron-500 rounded-lg px-3 py-2.5 text-base sm:text-sm text-slate-200 focus:outline-none focus:ring-1 focus:ring-saffron-500/40 transition-[border-color,box-shadow] appearance-none cursor-pointer"
                >
                  {endpointOptions.map(opt => (
                    <option key={opt.value} value={opt.value}>GET {opt.label} — {opt.desc}</option>
                  ))}
                </select>
              </div>

              {/* Region selector */}
              <RegionSelector value={region} onChange={setRegion} />

              <div className="group">
                <label htmlFor="playground-scope" className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Holiday scope</label>
                <select
                  id="playground-scope"
                  autoComplete="off"
                  value={scope}
                  onChange={(e) => setScope(e.target.value)}
                  className="w-full bg-black/40 border border-slate-800 focus:border-saffron-500 rounded-lg px-3 py-2.5 text-base sm:text-sm text-slate-200 focus:outline-none focus:ring-1 focus:ring-saffron-500/40"
                >
                  <option value="all">All applicable holidays</option>
                  <option value="state">Selected region only</option>
                </select>
              </div>

              {endpoint === 'calendar' && (
                <div className="group">
                  <label htmlFor="playground-restricted" className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Restricted holidays</label>
                  <select
                    id="playground-restricted"
                    autoComplete="off"
                    value={restricted}
                    onChange={(e) => setRestricted(e.target.value)}
                    className="w-full bg-black/40 border border-slate-800 focus:border-saffron-500 rounded-lg px-3 py-2.5 text-base sm:text-sm text-slate-200 focus:outline-none focus:ring-1 focus:ring-saffron-500/40"
                  >
                    <option value="holiday">Count as days off</option>
                    <option value="working">Count as working days</option>
                  </select>
                </div>
              )}

              {/* Conditional Parameters */}
              {(endpoint === 'holidays' || endpoint === 'calendar') && (
                <div className="group">
                  <label htmlFor="playground-year" className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5 group-focus-within:text-saffron-400 transition-colors">Calendar Year</label>
                  <select 
                    id="playground-year"
                    autoComplete="off"
                    value={year} 
                    onChange={(e) => setYear(e.target.value)} 
                    className="w-full bg-black/40 border border-slate-800 focus:border-saffron-500 rounded-lg px-3 py-2.5 text-base sm:text-sm text-slate-200 focus:outline-none focus:ring-1 focus:ring-saffron-500/40 transition-[border-color,box-shadow] appearance-none cursor-pointer"
                  >
                    <option value="2026">2026</option>
                  </select>
                </div>
              )}

              {(endpoint === 'is-holiday' || endpoint === 'next-holiday') && (
                <div className="group">
                  <label htmlFor="playground-date" className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5 group-focus-within:text-saffron-400 transition-colors">Date Check</label>
                  <input 
                    id="playground-date"
                    type="date" 
                    autoComplete="off"
                    value={date} 
                    onChange={(e) => setDate(e.target.value)} 
                    className="w-full bg-black/40 border border-slate-800 focus:border-saffron-500 rounded-lg px-3 py-2.5 text-base sm:text-sm text-slate-200 focus:outline-none focus:ring-1 focus:ring-saffron-500/40 transition-[border-color,box-shadow]"
                  />
                </div>
              )}

              {endpoint === 'range' && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="group">
                    <label htmlFor="playground-start" className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5 group-focus-within:text-saffron-400 transition-colors">Start Date</label>
                    <input 
                      id="playground-start"
                      type="date" 
                      autoComplete="off"
                      value={startDate} 
                      onChange={(e) => setStartDate(e.target.value)} 
                      className="w-full bg-black/40 border border-slate-800 focus:border-saffron-500 rounded-lg px-3 py-2.5 text-base sm:text-sm text-slate-200 focus:outline-none focus:ring-1 focus:ring-saffron-500/40 transition-[border-color,box-shadow]"
                    />
                  </div>
                  <div className="group">
                    <label htmlFor="playground-end" className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5 group-focus-within:text-saffron-400 transition-colors">End Date</label>
                    <input 
                      id="playground-end"
                      type="date" 
                      autoComplete="off"
                      value={endDate} 
                      onChange={(e) => setEndDate(e.target.value)} 
                      className="w-full bg-black/40 border border-slate-800 focus:border-saffron-500 rounded-lg px-3 py-2.5 text-base sm:text-sm text-slate-200 focus:outline-none focus:ring-1 focus:ring-saffron-500/40 transition-[border-color,box-shadow]"
                    />
                  </div>
                </div>
              )}

              {/* Send Request Button */}
              <button
                onClick={handleFetch}
                disabled={loading}
                className="w-full flex items-center justify-center gap-2.5 mt-auto py-3 rounded-xl text-sm font-bold uppercase tracking-wider text-white bg-saffron-600 hover:bg-saffron-500 active:bg-saffron-700 disabled:opacity-50 shadow-sm hover:shadow active:scale-[0.99] transition-[transform,box-shadow,background-color] duration-150"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <Play size={14} fill="white" />
                )}
                <span>{loading ? 'Sending...' : 'Send Request'}</span>
              </button>
            </div>

            {/* Code Snippet — inside left panel, below the form */}
            <div className="border-t border-slate-800/40 p-4 sm:p-5">
              <CodeSnippet url={apiUrl} />
            </div>
          </div>

          {/* ─── Right Panel: Response Viewer ─── */}
          <div className="lg:col-span-7 flex flex-col">
            {/* Response Tab Bar */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-800/40 bg-slate-950/40">
              <h3 className="font-display font-bold text-xs text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <span className="w-5 h-5 rounded bg-slate-800 flex items-center justify-center">
                  <Code size={12} className="text-slate-300" />
                </span>
                Response
              </h3>

              <div className="flex gap-1 p-1 rounded-lg bg-black/40 border border-white/5">
                <button
                  onClick={() => setResponseTab('json')}
                  className={`text-[11px] font-bold px-3 py-1.5 rounded-md transition-[background-color,border-color,color] duration-150 ${
                    responseTab === 'json'
                      ? 'bg-saffron-500/15 text-saffron-400 shadow-sm'
                      : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  Pretty JSON
                </button>
                <button
                  onClick={() => setResponseTab('calendar')}
                  disabled={!canShowCalendar}
                  className={`text-[11px] font-bold px-3 py-1.5 rounded-md transition-[background-color,border-color,color] duration-150 flex items-center gap-1.5 disabled:opacity-30 disabled:cursor-not-allowed ${
                    responseTab === 'calendar'
                      ? 'bg-saffron-500/15 text-saffron-400 shadow-sm'
                      : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  <CalendarIcon size={11} />
                  <span>Calendar</span>
                </button>
              </div>
            </div>

            {/* Response Body */}
            <div className="flex-1 flex flex-col p-4 sm:p-5 relative min-h-[240px] lg:min-h-[320px]">
              {/* Loading Overlay */}
              {loading && (
                <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center z-10 gap-3 text-center px-4">
                  <div className="w-10 h-10 border-3 border-saffron-500/20 border-t-saffron-500 rounded-full animate-spin" />
                  <span className="text-xs font-semibold text-slate-300">
                    {longLoad ? 'Waking up backend server (this first load takes 30-40s)...' : 'Fetching response...'}
                  </span>
                </div>
              )}

              {/* Error State */}
              {error && (
                <div className="bg-red-500/5 border border-red-500/20 p-5 rounded-xl flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-red-500/10 flex items-center justify-center flex-shrink-0">
                    <AlertCircle size={16} className="text-red-400" />
                  </div>
                  <div>
                    <h4 className="font-bold text-red-400 text-sm mb-1">Request Failed</h4>
                    <p className="text-red-400/80 text-sm leading-relaxed">{error}</p>
                    <p className="mt-2 text-slate-400 text-sm">
                      Check that the server address matches your running local or cloud port.
                    </p>
                  </div>
                </div>
              )}

              {/* Empty State */}
              {!loading && !error && !response && (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
                  <div className="w-14 h-14 rounded-xl bg-slate-800/40 border border-slate-700/30 flex items-center justify-center mb-4">
                    <Terminal size={26} className="text-slate-500" />
                  </div>
                  <h4 className="font-display font-bold text-slate-300 text-sm mb-1.5">Ready to Query</h4>
                  <p className="text-sm text-slate-400 max-w-xs leading-relaxed">
                    Configure your request parameters on the left and click <strong className="text-saffron-400">Send Request</strong> to see results here.
                  </p>
                </div>
              )}

              {/* Response Data */}
              {!loading && !error && response && (
                <div className="flex-1 flex flex-col animate-fadeIn">
                  {/* Quick response stats */}
                  {response.meta && (
                    <div className="flex items-center gap-4 mb-4 pb-3 border-b border-white/5">
                      <span className="text-[11px] font-semibold text-slate-500">
                        <span className="text-slate-300 font-bold">{response.meta.totalResults || '—'}</span> results
                      </span>
                      {response.region && (
                        <span className="text-[11px] font-semibold text-slate-500">
                          Region: <span className="text-slate-300 font-bold font-mono">{response.region}</span>
                        </span>
                      )}
                      {response.year && (
                        <span className="text-[11px] font-semibold text-slate-500">
                          Year: <span className="text-slate-300 font-bold font-mono">{response.year}</span>
                        </span>
                      )}
                    </div>
                  )}
                  {responseTab === 'json' ? (
                    <JsonViewer data={response} />
                  ) : (
                    <div className="flex-1 flex flex-col items-stretch">
                      <CalendarGrid responseData={response} year={parseInt(year, 10)} />
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
