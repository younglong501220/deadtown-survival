import React, { useEffect, useRef } from 'react';
import { Terminal } from 'lucide-react';

interface EventLogProps {
  logs: string[];
}

export const EventLog: React.FC<EventLogProps> = ({ logs }) => {
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  return (
    <div className="dt-log absolute bottom-3 right-3 w-80 max-h-36 bg-zinc-950/80 border border-zinc-800/80 rounded-lg p-2.5 overflow-hidden flex flex-col shadow-xl backdrop-blur-md z-30 pointer-events-none select-none">
      <div className="flex items-center gap-1.5 text-[10px] text-zinc-500 font-mono border-b border-zinc-900 pb-1 mb-1">
        <Terminal className="w-3 h-3 text-amber-500" />
        <span>生存動態日誌 (SURVIVAL LOG)</span>
      </div>
      <div className="flex-1 overflow-y-auto space-y-1 font-mono text-[11px] pr-1">
        {logs.map((log, idx) => (
          <div
            key={idx}
            className={`leading-tight transition-opacity ${
              log.includes('🚨') || log.includes('咬傷')
                ? 'text-red-400 font-bold'
                : log.includes('✨')
                ? 'text-amber-300'
                : log.includes('💥')
                ? 'text-orange-400'
                : 'text-zinc-300'
            }`}
          >
            {log}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
    </div>
  );
};
