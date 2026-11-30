import React, { useRef, useEffect, useState, useMemo } from 'react';
import { Search, Copy, Check, Download, ArrowDownToLine, Terminal, WifiOff } from 'lucide-react';

const DeploymentLogs = ({
  logs = [],
  loading = false,
  isLive = false,
  disconnected = false,
  title = 'Build & Runtime Logs',
}) => {
  const logContainerRef = useRef(null);
  const [autoScroll, setAutoScroll] = useState(true);
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState('ALL');
  const [copied, setCopied] = useState(false);

  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      const lvl = (log.log_level || 'INFO').toUpperCase();
      if (levelFilter !== 'ALL' && lvl !== levelFilter) return false;
      if (search && !log.message?.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [logs, levelFilter, search]);

  useEffect(() => {
    if (autoScroll && logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [filteredLogs, autoScroll]);

  const formatLine = (log) => {
    const time = log.timestamp ? new Date(log.timestamp).toLocaleTimeString('en-GB', { hour12: false }) : '--:--:--';
    const lvl = (log.log_level || 'INFO').toUpperCase();
    return `${time} [${lvl}] ${log.message}`;
  };

  const handleCopy = async () => {
    const text = filteredLogs.map(formatLine).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleDownload = () => {
    const text = filteredLogs.map(formatLine).join('\n');
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexdeploy-logs-${Date.now()}.log`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getLevelColor = (level) => {
    switch ((level || 'INFO').toUpperCase()) {
      case 'ERROR':
        return '#FF6B6B';
      case 'WARNING':
      case 'WARN':
        return '#F5B942';
      case 'OK':
      case 'SUCCESS':
        return '#A3F7D5';
      case 'BUILD':
        return '#78C8FF';
      default:
        return '#21D4C2';
    }
  };

  return (
    <div
      style={{
        backgroundColor: '#0B0F14',
        border: '1px solid #2A3643',
        borderRadius: '12px',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Terminal Toolbar */}
      <div
        style={{
          backgroundColor: '#141B23',
          borderBottom: '1px solid #202B36',
          padding: '12px 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Terminal size={16} color="#21D4C2" />
          <span style={{ fontSize: '13px', fontWeight: '600', color: '#E8EEF5' }}>{title}</span>
          {disconnected ? (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                fontSize: '11px',
                fontWeight: '600',
                padding: '2px 8px',
                borderRadius: '9999px',
                backgroundColor: 'rgba(255, 107, 107, 0.12)',
                color: '#FF6B6B',
                border: '1px solid rgba(255, 107, 107, 0.35)',
              }}
            >
              <WifiOff size={11} /> Disconnected
            </span>
          ) : isLive ? (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                fontSize: '11px',
                fontWeight: '600',
                padding: '2px 8px',
                borderRadius: '9999px',
                backgroundColor: 'rgba(163, 247, 213, 0.12)',
                color: '#A3F7D5',
                border: '1px solid rgba(163, 247, 213, 0.35)',
              }}
            >
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#A3F7D5' }} />
              Live
            </span>
          ) : null}
        </div>

        {/* Search, Filter & Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative' }}>
            <Search size={13} color="#647588" style={{ position: 'absolute', left: '9px', top: '9px' }} />
            <input
              type="text"
              placeholder="Filter logs..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                height: '30px',
                padding: '0 10px 0 28px',
                backgroundColor: '#0B0F14',
                border: '1px solid #2A3643',
                borderRadius: '6px',
                color: '#E8EEF5',
                fontSize: '12px',
                width: '160px',
              }}
            />
          </div>

          <div style={{ display: 'flex', border: '1px solid #2A3643', borderRadius: '6px', overflow: 'hidden' }}>
            {['ALL', 'INFO', 'WARNING', 'ERROR'].map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevelFilter(lvl)}
                style={{
                  height: '30px',
                  padding: '0 8px',
                  fontSize: '11px',
                  fontWeight: '600',
                  border: 'none',
                  cursor: 'pointer',
                  backgroundColor: levelFilter === lvl ? '#153B3A' : '#0B0F14',
                  color: levelFilter === lvl ? '#21D4C2' : '#93A4B7',
                }}
              >
                {lvl}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setAutoScroll((prev) => !prev)}
            title="Toggle auto-scroll"
            style={{
              height: '30px',
              padding: '0 10px',
              borderRadius: '6px',
              border: '1px solid #2A3643',
              backgroundColor: autoScroll ? '#153B3A' : '#0B0F14',
              color: autoScroll ? '#21D4C2' : '#93A4B7',
              fontSize: '11px',
              fontWeight: '600',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              cursor: 'pointer',
            }}
          >
            <ArrowDownToLine size={12} /> Auto-scroll
          </button>

          <button
            type="button"
            onClick={handleCopy}
            disabled={filteredLogs.length === 0}
            style={{
              height: '30px',
              padding: '0 10px',
              borderRadius: '6px',
              border: '1px solid #2A3643',
              backgroundColor: '#0B0F14',
              color: copied ? '#A3F7D5' : '#93A4B7',
              fontSize: '11px',
              fontWeight: '600',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              cursor: 'pointer',
            }}
          >
            {copied ? <Check size={12} /> : <Copy size={12} />} {copied ? 'Copied' : 'Copy'}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            disabled={filteredLogs.length === 0}
            style={{
              height: '30px',
              padding: '0 10px',
              borderRadius: '6px',
              border: '1px solid #2A3643',
              backgroundColor: '#0B0F14',
              color: '#93A4B7',
              fontSize: '11px',
              fontWeight: '600',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              cursor: 'pointer',
            }}
          >
            <Download size={12} /> .log
          </button>
        </div>
      </div>

      {/* Log Output Body */}
      <div
        ref={logContainerRef}
        style={{
          padding: '16px',
          height: '380px',
          overflowY: 'auto',
          overflowX: 'auto',
          fontFamily: 'var(--font-mono)',
          fontSize: '12.5px',
          lineHeight: '1.7',
          color: '#E8EEF5',
        }}
      >
        {loading ? (
          <div style={{ color: '#93A4B7', textAlign: 'center', paddingTop: '60px' }}>
            Connecting to log stream...
          </div>
        ) : filteredLogs.length === 0 ? (
          <div style={{ color: '#647588', textAlign: 'center', paddingTop: '60px' }}>
            {logs.length === 0
              ? 'No logs recorded yet. Logs will stream here as soon as the agent picks up the job.'
              : 'No log lines match your current search or level filter.'}
          </div>
        ) : (
          filteredLogs.map((log, index) => {
            const time = log.timestamp
              ? new Date(log.timestamp).toLocaleTimeString('en-GB', { hour12: false })
              : '--:--:--';
            const lvl = (log.log_level || 'INFO').toUpperCase();
            return (
              <div key={log.id || index} style={{ marginBottom: '2px', display: 'flex', gap: '10px' }}>
                <span style={{ color: '#647588', flexShrink: 0 }}>{time}</span>
                <span style={{ color: getLevelColor(lvl), fontWeight: '600', flexShrink: 0, minWidth: '64px' }}>
                  [{lvl}]
                </span>
                <span style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', color: '#E8EEF5' }}>
                  {log.message}
                </span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default DeploymentLogs;
