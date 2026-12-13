import React from 'react';
import { Heart, Backpack, Hammer, Volume2, VolumeX, Eye, ShieldAlert, Skull, Clock, Flame, Zap } from 'lucide-react';
import { VitalsSystem } from '../engine/vitalsSystem';
import { PlayerCharacter } from '../types/game';

interface TopBarProps {
  player: PlayerCharacter;
  timeOfDayHours: number;
  onOpenHealth: () => void;
  onOpenInventory: () => void;
  onOpenCrafting: () => void;
  showFovDebug: boolean;
  setShowFovDebug: React.Dispatch<React.SetStateAction<boolean>>;
  showSoundRings: boolean;
  setShowSoundRings: React.Dispatch<React.SetStateAction<boolean>>;
  isMuted: boolean;
  onToggleMute: () => void;
  onSpawnHorde: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  player,
  timeOfDayHours,
  onOpenHealth,
  onOpenInventory,
  onOpenCrafting,
  showFovDebug,
  setShowFovDebug,
  showSoundRings,
  setShowSoundRings,
  isMuted,
  onToggleMute,
  onSpawnHorde,
}) => {
  // Format game time
  const hour = Math.floor(timeOfDayHours);
  const min = Math.floor((timeOfDayHours % 1) * 60);
  const timeStr = `${hour.toString().padStart(2, '0')}:${min.toString().padStart(2, '0')}`;
  const days = Math.floor(player.survivedSeconds / 180) + 1;

  // Real-time metabolism and panic metrics
  const isMoving = player.running || player.sneaking;
  const metabolicInfo = VitalsSystem.getMetabolicInfo(player, isMoving);
  const fovDeg = Math.round((VitalsSystem.calculateFovAngle(player.vitals.panic) * 180) / Math.PI);
  const accuracyRes = VitalsSystem.calculateMeleeAccuracy(player);

  return (
    <header className="dt-top absolute top-2 left-2 right-2 flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-zinc-950/85 border border-zinc-800/80 rounded-lg shadow-xl backdrop-blur-md z-30 pointer-events-auto">
      {/* Left: Time & Survival Clock & Metabolism/Panic Quick Stats */}
      <div className="flex items-center gap-2.5 text-xs">
        <div className="flex items-center gap-1.5 font-mono text-amber-400 font-bold bg-zinc-900/90 px-2.5 py-1 rounded border border-zinc-800">
          <Clock className="w-3.5 h-3.5" />
          <span>DAY {days} · {timeStr}</span>
        </div>

        {/* Real-time Exertion & Metabolism badge */}
        <div
          className={`hidden sm:flex items-center gap-1 font-mono px-2 py-1 rounded border text-[11px] ${
            player.running
              ? 'bg-amber-950/80 border-amber-600 text-amber-300 animate-pulse'
              : player.sneaking
              ? 'bg-sky-950/70 border-sky-800 text-sky-300'
              : 'bg-zinc-900/90 border-zinc-800 text-zinc-400'
          }`}
          title={`熱量代謝率: ${metabolicInfo.rateMultiplier}x (${metabolicInfo.label})`}
        >
          <Flame className="w-3.5 h-3.5 text-amber-500" />
          <span>代謝: <strong>{metabolicInfo.rateMultiplier}x</strong></span>
        </div>

        {/* Panic Tunnel-Vision & Accuracy indicator */}
        {player.vitals.panic > 10 && (
          <div
            className={`flex items-center gap-1 font-mono px-2 py-1 rounded border text-[11px] ${
              player.vitals.panic > 60
                ? 'bg-rose-950/90 border-rose-600 text-rose-300 animate-pulse'
                : 'bg-purple-950/70 border-purple-800 text-purple-300'
            }`}
            title={`恐慌引發隧道視野 (${fovDeg}°) 與近戰揮擊命中率降至 ${accuracyRes.accuracy}%`}
          >
            <Zap className="w-3 h-3 text-rose-400" />
            <span>恐慌: <strong>{Math.round(player.vitals.panic)}%</strong> (視角 {fovDeg}° / 命中 {accuracyRes.accuracy}%)</span>
          </div>
        )}

        <div className="hidden md:flex items-center gap-1.5 text-zinc-400 bg-zinc-900/90 px-2 py-1 rounded border border-zinc-800 font-mono">
          <Heart className="w-3.5 h-3.5 text-red-500" />
          <span>生命: <strong className={player.vitals.health < 35 ? 'text-red-400 font-bold animate-pulse' : 'text-emerald-400'}>{Math.round(player.vitals.health)}%</strong></span>
        </div>
      </div>

      {/* Center: Quick Action Buttons */}
      <div className="flex items-center gap-1.5">
        <button
          onClick={onOpenHealth}
          className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold bg-rose-950/70 hover:bg-rose-900 border border-rose-800/80 text-rose-200 rounded transition"
          title="醫療與傷口檢視 (H)"
        >
          <Heart className="w-3.5 h-3.5 text-rose-400" />
          <span className="hidden sm:inline">生理與傷口</span> [H]
        </button>

        <button
          onClick={onOpenInventory}
          className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold bg-amber-950/70 hover:bg-amber-900 border border-amber-800/80 text-amber-200 rounded transition"
          title="背包與搜刮 (I)"
        >
          <Backpack className="w-3.5 h-3.5 text-amber-400" />
          <span className="hidden sm:inline">物品欄</span> [I]
        </button>

        <button
          onClick={onOpenCrafting}
          className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold bg-indigo-950/70 hover:bg-indigo-900 border border-indigo-800/80 text-indigo-200 rounded transition"
          title="配方合成 (B)"
        >
          <Hammer className="w-3.5 h-3.5 text-indigo-400" />
          <span className="hidden sm:inline">合成</span> [B]
        </button>
      </div>

      {/* Right: Simulation Controls & Debug Toggles */}
      <div className="flex items-center gap-1.5 text-xs">
        <button
          onClick={() => setShowSoundRings((prev) => !prev)}
          className={`px-2 py-1 rounded border transition ${
            showSoundRings ? 'bg-blue-900/60 border-blue-600 text-blue-200' : 'bg-zinc-900 border-zinc-800 text-zinc-500'
          }`}
          title="切換噪音聲波擴散環視覺化"
        >
          聲音波紋: {showSoundRings ? '開' : '關'}
        </button>

        <button
          onClick={() => setShowFovDebug((prev) => !prev)}
          className={`px-2 py-1 rounded border transition ${
            showFovDebug ? 'bg-purple-900/60 border-purple-600 text-purple-200' : 'bg-zinc-900 border-zinc-800 text-zinc-500'
          }`}
          title="切換迷霧除錯 (透視全圖)"
        >
          <Eye className="w-3.5 h-3.5 inline mr-1" />
          透視: {showFovDebug ? '開' : '關'}
        </button>

        <button
          onClick={onSpawnHorde}
          className="px-2 py-1 bg-red-950/80 hover:bg-red-900 border border-red-800 text-red-200 rounded font-semibold transition"
          title="召喚屍群測試尋路與壓迫感"
        >
          <ShieldAlert className="w-3.5 h-3.5 inline mr-1" />
          屍潮警報
        </button>

        <button
          onClick={onToggleMute}
          className="p-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 rounded transition"
          title="靜音/取消靜音"
        >
          {isMuted ? <VolumeX className="w-3.5 h-3.5 text-red-400" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400" />}
        </button>
      </div>
    </header>
  );
};
