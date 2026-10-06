import React, { useState } from 'react';
import { MoodleInfo } from '../types/game';

interface MoodlesProps {
  moodles: MoodleInfo[];
}

export const Moodles: React.FC<MoodlesProps> = ({ moodles }) => {
  const [hoveredMoodle, setHoveredMoodle] = useState<MoodleInfo | null>(null);

  if (moodles.length === 0) return null;

  return (
    <div className="absolute top-16 right-3 flex flex-col gap-2 z-40 pointer-events-auto">
      {moodles.map((m) => (
        <div
          key={m.id}
          onMouseEnter={() => setHoveredMoodle(m)}
          onMouseLeave={() => setHoveredMoodle(null)}
          className={`relative group flex items-center justify-center w-11 h-11 rounded-lg border border-black/60 shadow-lg cursor-pointer transition-transform hover:scale-110 active:scale-95 ${m.color}`}
        >
          <span className="text-2xl drop-shadow">{m.iconName}</span>
          {/* Level dots indicator */}
          <div className="absolute bottom-1 right-1 flex gap-0.5">
            {Array.from({ length: m.level }).map((_, i) => (
              <span key={i} className="w-1 h-1 bg-white rounded-full shadow" />
            ))}
          </div>
        </div>
      ))}

      {/* Detail Tooltip */}
      {hoveredMoodle && (
        <div className="absolute right-14 top-0 w-64 bg-zinc-900/95 border border-zinc-700/80 rounded-lg p-3 text-xs text-zinc-100 shadow-2xl backdrop-blur-md z-50">
          <div className="flex items-center gap-2 font-bold text-sm mb-1 text-amber-400">
            <span>{hoveredMoodle.iconName}</span>
            <span>{hoveredMoodle.title}</span>
          </div>
          <div className="text-zinc-300 leading-relaxed">
            {hoveredMoodle.levelDescription}
          </div>
        </div>
      )}
    </div>
  );
};
