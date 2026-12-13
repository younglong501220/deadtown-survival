import React from 'react';
import { Skull, RotateCcw, AlertTriangle, ShieldX } from 'lucide-react';
import { PlayerCharacter } from '../types/game';

interface DeathScreenProps {
  player: PlayerCharacter;
  onRestart: () => void;
}

export const DeathScreen: React.FC<DeathScreenProps> = ({ player, onRestart }) => {
  const survivedMins = Math.floor(player.survivedSeconds / 60);
  const survivedSecs = Math.floor(player.survivedSeconds % 60);

  // Determine cause of death
  let cause = '失血過多休克死亡 (Hemorrhagic Shock)';
  if (player.vitals.zombieInfection.isInfected) {
    cause = '感染灰燼病毒屍變為喪屍 (Ashen Virus Zombification)';
  } else if (player.vitals.hunger >= 95) {
    cause = '極度飢餓衰竭死亡 (Starvation)';
  } else if (player.vitals.thirst >= 95) {
    cause = '嚴重脫水衰竭死亡 (Severe Dehydration)';
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-md p-6 pointer-events-auto select-none animate-in fade-in duration-1000">
      <div className="max-w-lg w-full flex flex-col items-center text-center">
        {/* Iconic PZ Intro/Outro Quote */}
        <h1 className="text-3xl md:text-4xl font-extrabold tracking-widest text-red-600 mb-2 font-mono uppercase drop-shadow-[0_0_20px_rgba(220,38,38,0.7)]">
          這是你死去的年代
        </h1>
        <p className="text-xs text-zinc-500 font-mono tracking-widest uppercase mb-8">
          THIS IS HOW YOU DIED
        </p>

        <div className="w-full bg-zinc-950/80 border border-zinc-800 rounded-xl p-6 mb-8 text-left space-y-3 font-mono text-sm shadow-2xl">
          <div className="flex justify-between border-b border-zinc-800/80 pb-2">
            <span className="text-zinc-500">生存時間:</span>
            <span className="text-amber-400 font-bold">
              {survivedMins} 分 {survivedSecs} 秒
            </span>
          </div>

          <div className="flex justify-between border-b border-zinc-800/80 pb-2">
            <span className="text-zinc-500">擊斃喪屍:</span>
            <span className="text-red-400 font-bold">{player.kills} 隻</span>
          </div>

          <div className="flex justify-between border-b border-zinc-800/80 pb-2">
            <span className="text-zinc-500">死亡原因:</span>
            <span className="text-rose-400 font-bold">{cause}</span>
          </div>

          <div className="flex justify-between pt-1">
            <span className="text-zinc-500">病毒感染狀態:</span>
            <span className={player.vitals.zombieInfection.isInfected ? 'text-red-500 font-bold' : 'text-emerald-400'}>
              {player.vitals.zombieInfection.isInfected ? '陽性 (屍變完成)' : '陰性'}
            </span>
          </div>
        </div>

        <button
          onClick={onRestart}
          className="flex items-center gap-2.5 px-6 py-3 bg-red-700 hover:bg-red-600 text-white font-bold text-sm tracking-wider uppercase rounded-lg shadow-xl hover:shadow-red-900/50 transition-all cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          建立新倖存者重返末日
        </button>
      </div>
    </div>
  );
};
