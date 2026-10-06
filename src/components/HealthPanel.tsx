import React, { useState } from 'react';
import { VitalsSystem } from '../engine/vitalsSystem';
import { BodyPartId, Item, PlayerCharacter } from '../types/game';
import { Heart, Activity, AlertTriangle, ShieldCheck, Thermometer, Droplet, Flame } from 'lucide-react';

interface HealthPanelProps {
  player: PlayerCharacter;
  setPlayer: React.Dispatch<React.SetStateAction<PlayerCharacter>>;
  onClose: () => void;
  onLog: (msg: string) => void;
}

export const HealthPanel: React.FC<HealthPanelProps> = ({
  player,
  setPlayer,
  onClose,
  onLog,
}) => {
  const [selectedPartId, setSelectedPartId] = useState<BodyPartId>('left_forearm');

  const selectedPart = player.bodyParts[selectedPartId];
  const v = player.vitals;

  // Available medical items in player's inventory
  const bandages = player.inventory.filter((i) => i.isBandage);
  const disinfectants = player.inventory.filter((i) => i.isDisinfectant);
  const needles = player.inventory.filter((i) => i.isNeedle);
  const painkillers = player.inventory.filter((i) => i.isPainkiller);

  const handleApplyBandage = (bandageItem: Item) => {
    setPlayer((prev) => {
      const copy = { ...prev, inventory: [...prev.inventory], bodyParts: { ...prev.bodyParts } };
      const success = VitalsSystem.applyBandage(copy, selectedPartId, bandageItem);
      if (success) {
        onLog(`為【${selectedPart.name}】包紮了【${bandageItem.name}】！止血成功。`);
      }
      return copy;
    });
  };

  const handleRemoveBandage = () => {
    setPlayer((prev) => {
      const copy = { ...prev, bodyParts: { ...prev.bodyParts } };
      const success = VitalsSystem.removeBandage(copy, selectedPartId);
      if (success) {
        onLog(`拆除了【${selectedPart.name}】的髒污繃帶。`);
      }
      return copy;
    });
  };

  const handleDisinfect = (disinfectItem: Item) => {
    setPlayer((prev) => {
      const copy = { ...prev, inventory: [...prev.inventory], bodyParts: { ...prev.bodyParts } };
      const success = VitalsSystem.disinfectWound(copy, selectedPartId, disinfectItem);
      if (success) {
        onLog(`使用【${disinfectItem.name}】消毒了【${selectedPart.name}】的傷口！強烈劇痛但阻止了感染。`);
      }
      return copy;
    });
  };

  const handleSuture = () => {
    setPlayer((prev) => {
      const copy = { ...prev, inventory: [...prev.inventory], bodyParts: { ...prev.bodyParts } };
      const success = VitalsSystem.sutureWound(copy, selectedPartId);
      if (success) {
        onLog(`使用外科針線縫合了【${selectedPart.name}】的深層撕裂傷！`);
      }
      return copy;
    });
  };

  const handleTakePainkillers = (painkillerItem: Item) => {
    setPlayer((prev) => {
      const copy = { ...prev, inventory: [...prev.inventory] };
      VitalsSystem.consumeItem(copy, painkillerItem);
      onLog('服用了止痛藥，疼痛感迅速緩解。');
      return copy;
    });
  };

  // Get color for body part on paper doll
  const getPartColor = (partId: BodyPartId): string => {
    const part = player.bodyParts[partId];
    if (part.woundType === 'NONE') return 'fill-emerald-800/40 hover:fill-emerald-600/60 stroke-emerald-500/60';
    if (part.woundType === 'BITE') return 'fill-rose-700 hover:fill-rose-600 stroke-red-400 animate-pulse';
    if (part.woundType === 'DEEP_WOUND') return 'fill-amber-700 hover:fill-amber-600 stroke-amber-400';
    if (part.woundType === 'SCRATCH') return 'fill-yellow-600 hover:fill-yellow-500 stroke-yellow-400';
    return 'fill-zinc-700 stroke-zinc-500';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 pointer-events-auto">
      <div className="w-full max-w-4xl bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-zinc-950 border-b border-zinc-800">
          <div className="flex items-center gap-2.5">
            <Heart className="w-5 h-5 text-red-500 animate-pulse" />
            <h2 className="text-base font-bold text-zinc-100 tracking-wide font-mono">
              生理狀態與傷口檢視 (HEALTH & WOUND INSPECTION)
            </h2>
          </div>
          <button
            onClick={onClose}
            className="px-2.5 py-1 text-sm bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded transition"
          >
            關閉 (ESC / H)
          </button>
        </div>

        {/* Content Body */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 p-5 overflow-y-auto">
          {/* Column 1: Overall Vitals summary */}
          <div className="md:col-span-4 flex flex-col gap-4 bg-zinc-950/60 p-4 rounded-lg border border-zinc-800/70">
            <h3 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-emerald-400" /> 生存指標儀表板
            </h3>

            {/* Health Bar */}
            <div>
              <div className="flex justify-between text-xs font-mono mb-1">
                <span className="text-zinc-300">整體生命值</span>
                <span className={`font-bold ${v.health < 30 ? 'text-red-500' : 'text-emerald-400'}`}>
                  {Math.round(v.health)} / 100
                </span>
              </div>
              <div className="w-full h-2.5 bg-zinc-800 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    v.health < 30 ? 'bg-red-600' : v.health < 60 ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${v.health}%` }}
                />
              </div>
            </div>

            {/* Body Temperature */}
            <div className="flex items-center justify-between text-xs p-2 bg-zinc-900 rounded border border-zinc-800">
              <span className="flex items-center gap-1.5 text-zinc-400">
                <Thermometer className="w-4 h-4 text-amber-400" /> 核心體溫
              </span>
              <span className="font-mono font-bold text-zinc-200">
                {v.bodyTemp.toFixed(1)}°C {v.bodyTemp > 38 ? ' (嚴重高燒 🔥)' : ' (正常)'}
              </span>
            </div>

            {/* Infection Status */}
            <div className="flex items-center justify-between text-xs p-2 bg-zinc-900 rounded border border-zinc-800">
              <span className="flex items-center gap-1.5 text-zinc-400">
                <Flame className="w-4 h-4 text-rose-500" /> 諾克斯病毒感染
              </span>
              <span className={`font-mono font-bold ${v.zombieInfection.isInfected ? 'text-red-500' : 'text-emerald-400'}`}>
                {v.zombieInfection.isInfected ? '已感染 (高燒潛伏中)' : '陰性 (未感染)'}
              </span>
            </div>

            {/* Hunger & Thirst */}
            <div className="space-y-2 pt-2 border-t border-zinc-800/80">
              <div>
                <div className="flex justify-between text-xs font-mono mb-0.5">
                  <span className="text-zinc-400">飢餓度</span>
                  <span className="text-amber-400">{Math.round(v.hunger)}%</span>
                </div>
                <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                  <div className="h-full bg-amber-600" style={{ width: `${v.hunger}%` }} />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-mono mb-0.5">
                  <span className="text-zinc-400">口渴度 (2x 代謝速率)</span>
                  <span className="text-sky-400">{Math.round(v.thirst)}%</span>
                </div>
                <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                  <div className="h-full bg-sky-600" style={{ width: `${v.thirst}%` }} />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-mono mb-0.5">
                  <span className="text-zinc-400">疲勞度 (影響揮擊與視野)</span>
                  <span className="text-indigo-400">{Math.round(v.fatigue)}%</span>
                </div>
                <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                  <div className="h-full bg-indigo-600" style={{ width: `${v.fatigue}%` }} />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-mono mb-0.5">
                  <span className="text-zinc-400">恐慌度 (恐慌引發隧道視野與手抖)</span>
                  <span className="text-purple-400 font-bold">{Math.round(v.panic)}%</span>
                </div>
                <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                  <div className="h-full bg-purple-600 transition-all" style={{ width: `${v.panic}%` }} />
                </div>
              </div>
            </div>

            {/* Metabolism and Panic Diagnostics */}
            {(() => {
              const metabolicInfo = VitalsSystem.getMetabolicInfo(player, player.running || player.sneaking);
              const fovDeg = Math.round((VitalsSystem.calculateFovAngle(v.panic) * 180) / Math.PI);
              const accuracyRes = VitalsSystem.calculateMeleeAccuracy(player);

              return (
                <div className="space-y-1.5 pt-2 border-t border-zinc-800/80 text-[11px] font-mono">
                  <div className="flex justify-between p-1.5 bg-zinc-900 rounded border border-zinc-800">
                    <span className="text-zinc-400">代謝燃脂倍率:</span>
                    <span className={`font-bold ${player.running ? 'text-amber-400 animate-pulse' : 'text-zinc-200'}`}>
                      {metabolicInfo.rateMultiplier}x ({player.running ? '狂奔劇烈燃脂' : player.sneaking ? '潛行慢行' : '常態代謝'})
                    </span>
                  </div>

                  <div className="flex justify-between p-1.5 bg-zinc-900 rounded border border-zinc-800">
                    <span className="text-zinc-400">視野視錐角度:</span>
                    <span className={`font-bold ${v.panic > 50 ? 'text-rose-400' : 'text-zinc-200'}`}>
                      {fovDeg}° {v.panic > 60 ? '(極度狹窄隧道視野)' : v.panic > 25 ? '(受限)' : '(正常廣角 99°)'}
                    </span>
                  </div>

                  <div className="flex justify-between p-1.5 bg-zinc-900 rounded border border-zinc-800">
                    <span className="text-zinc-400">近戰命中率:</span>
                    <span className={`font-bold ${accuracyRes.accuracy < 60 ? 'text-rose-400 animate-pulse' : 'text-emerald-400'}`}>
                      {accuracyRes.accuracy}% (恐慌傷害倍率: {accuracyRes.damageMultiplier.toFixed(2)}x)
                    </span>
                  </div>
                </div>
              );
            })()}

            {/* Painkillers action */}
            {painkillers.length > 0 && (
              <button
                onClick={() => handleTakePainkillers(painkillers[0])}
                className="mt-auto py-2 px-3 text-xs font-semibold bg-rose-950/70 hover:bg-rose-900 border border-rose-800/80 text-rose-200 rounded flex items-center justify-center gap-1.5 transition"
              >
                💊 服用止痛藥 ({painkillers.length} 枚可用)
              </button>
            )}
          </div>

          {/* Column 2: Interactive SVG Paper Doll Anatomy */}
          <div className="md:col-span-4 flex flex-col items-center justify-center bg-zinc-950/70 p-4 rounded-lg border border-zinc-800/70 relative">
            <span className="text-xs text-zinc-500 mb-2 font-mono">點擊身體部位以檢視與治療</span>
            <svg viewBox="0 0 200 340" className="w-48 h-80 drop-shadow-md">
              {/* Head */}
              <circle
                cx="100"
                cy="35"
                r="22"
                onClick={() => setSelectedPartId('head')}
                className={`cursor-pointer stroke-2 transition ${getPartColor('head')} ${
                  selectedPartId === 'head' ? 'stroke-white stroke-[3]' : ''
                }`}
              />
              {/* Neck */}
              <rect
                x="92"
                y="57"
                width="16"
                height="14"
                rx="3"
                onClick={() => setSelectedPartId('neck')}
                className={`cursor-pointer stroke-2 transition ${getPartColor('neck')} ${
                  selectedPartId === 'neck' ? 'stroke-white stroke-[3]' : ''
                }`}
              />
              {/* Torso */}
              <path
                d="M 75 72 L 125 72 L 118 150 L 82 150 Z"
                onClick={() => setSelectedPartId('torso')}
                className={`cursor-pointer stroke-2 transition ${getPartColor('torso')} ${
                  selectedPartId === 'torso' ? 'stroke-white stroke-[3]' : ''
                }`}
              />
              {/* Groin */}
              <polygon
                points="82,150 118,150 100,175"
                onClick={() => setSelectedPartId('groin')}
                className={`cursor-pointer stroke-2 transition ${getPartColor('groin')} ${
                  selectedPartId === 'groin' ? 'stroke-white stroke-[3]' : ''
                }`}
              />

              {/* Left Upper Arm */}
              <rect
                x="50"
                y="76"
                width="20"
                height="38"
                rx="6"
                onClick={() => setSelectedPartId('left_upper_arm')}
                className={`cursor-pointer stroke-2 transition ${getPartColor('left_upper_arm')} ${
                  selectedPartId === 'left_upper_arm' ? 'stroke-white stroke-[3]' : ''
                }`}
              />
              {/* Left Forearm */}
              <rect
                x="45"
                y="118"
                width="18"
                height="45"
                rx="5"
                onClick={() => setSelectedPartId('left_forearm')}
                className={`cursor-pointer stroke-2 transition ${getPartColor('left_forearm')} ${
                  selectedPartId === 'left_forearm' ? 'stroke-white stroke-[3]' : ''
                }`}
              />

              {/* Right Upper Arm */}
              <rect
                x="130"
                y="76"
                width="20"
                height="38"
                rx="6"
                onClick={() => setSelectedPartId('right_upper_arm')}
                className={`cursor-pointer stroke-2 transition ${getPartColor('right_upper_arm')} ${
                  selectedPartId === 'right_upper_arm' ? 'stroke-white stroke-[3]' : ''
                }`}
              />
              {/* Right Forearm */}
              <rect
                x="137"
                y="118"
                width="18"
                height="45"
                rx="5"
                onClick={() => setSelectedPartId('right_forearm')}
                className={`cursor-pointer stroke-2 transition ${getPartColor('right_forearm')} ${
                  selectedPartId === 'right_forearm' ? 'stroke-white stroke-[3]' : ''
                }`}
              />

              {/* Left Thigh */}
              <rect
                x="76"
                y="176"
                width="21"
                height="56"
                rx="6"
                onClick={() => setSelectedPartId('left_thigh')}
                className={`cursor-pointer stroke-2 transition ${getPartColor('left_thigh')} ${
                  selectedPartId === 'left_thigh' ? 'stroke-white stroke-[3]' : ''
                }`}
              />
              {/* Left Shin */}
              <rect
                x="78"
                y="236"
                width="18"
                height="58"
                rx="5"
                onClick={() => setSelectedPartId('left_shin')}
                className={`cursor-pointer stroke-2 transition ${getPartColor('left_shin')} ${
                  selectedPartId === 'left_shin' ? 'stroke-white stroke-[3]' : ''
                }`}
              />
              {/* Left Foot */}
              <ellipse
                cx="86"
                cy="305"
                rx="14"
                ry="8"
                onClick={() => setSelectedPartId('left_foot')}
                className={`cursor-pointer stroke-2 transition ${getPartColor('left_foot')} ${
                  selectedPartId === 'left_foot' ? 'stroke-white stroke-[3]' : ''
                }`}
              />

              {/* Right Thigh */}
              <rect
                x="103"
                y="176"
                width="21"
                height="56"
                rx="6"
                onClick={() => setSelectedPartId('right_thigh')}
                className={`cursor-pointer stroke-2 transition ${getPartColor('right_thigh')} ${
                  selectedPartId === 'right_thigh' ? 'stroke-white stroke-[3]' : ''
                }`}
              />
              {/* Right Shin */}
              <rect
                x="104"
                y="236"
                width="18"
                height="58"
                rx="5"
                onClick={() => setSelectedPartId('right_shin')}
                className={`cursor-pointer stroke-2 transition ${getPartColor('right_shin')} ${
                  selectedPartId === 'right_shin' ? 'stroke-white stroke-[3]' : ''
                }`}
              />
              {/* Right Foot */}
              <ellipse
                cx="114"
                cy="305"
                rx="14"
                ry="8"
                onClick={() => setSelectedPartId('right_foot')}
                className={`cursor-pointer stroke-2 transition ${getPartColor('right_foot')} ${
                  selectedPartId === 'right_foot' ? 'stroke-white stroke-[3]' : ''
                }`}
              />
            </svg>
          </div>

          {/* Column 3: Medical Treatment & Selected Part Details */}
          <div className="md:col-span-4 flex flex-col gap-3.5 bg-zinc-950/60 p-4 rounded-lg border border-zinc-800/70">
            <div className="border-b border-zinc-800 pb-2">
              <span className="text-xs text-zinc-500 uppercase font-mono">選定部位</span>
              <h4 className="text-base font-bold text-amber-400">{selectedPart.name}</h4>
            </div>

            {/* Wound Status Details */}
            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-zinc-800/60">
                <span className="text-zinc-400">傷勢類型:</span>
                <span className="font-bold text-zinc-100">
                  {selectedPart.woundType === 'NONE' && <span className="text-emerald-400">健康無傷</span>}
                  {selectedPart.woundType === 'SCRATCH' && <span className="text-yellow-400">抓傷 (SCRATCH - 25% 感染率)</span>}
                  {selectedPart.woundType === 'DEEP_WOUND' && <span className="text-amber-500">深層撕裂傷 (需縫合)</span>}
                  {selectedPart.woundType === 'BITE' && <span className="text-rose-500 font-extrabold animate-pulse">咬傷 (BITE - 96% 感染率！)</span>}
                </span>
              </div>

              <div className="flex justify-between py-1 border-b border-zinc-800/60">
                <span className="text-zinc-400">流血速度:</span>
                <span className={selectedPart.bleedingRate > 0 && !selectedPart.isBandaged ? 'text-red-400 font-bold' : 'text-zinc-300'}>
                  {selectedPart.isBandaged ? '0.0 (已包紮止血)' : `${selectedPart.bleedingRate.toFixed(1)} 點/秒`}
                </span>
              </div>

              <div className="flex justify-between py-1 border-b border-zinc-800/60">
                <span className="text-zinc-400">包紮狀況:</span>
                <span className="text-zinc-200">
                  {selectedPart.isBandaged ? (
                    selectedPart.bandageDirtiness >= 0.8 ? (
                      <span className="text-red-400 font-bold">極度髒污 (需更換!)</span>
                    ) : selectedPart.bandageDirtiness >= 0.4 ? (
                      <span className="text-amber-400">輕度滲血</span>
                    ) : (
                      <span className="text-emerald-400">潔淨無菌</span>
                    )
                  ) : (
                    '未包紮 (暴露中)'
                  )}
                </span>
              </div>

              <div className="flex justify-between py-1 border-b border-zinc-800/60">
                <span className="text-zinc-400">細菌感染度:</span>
                <span className={selectedPart.bacterialInfection > 0.3 ? 'text-red-400 font-bold' : 'text-zinc-400'}>
                  {Math.round(selectedPart.bacterialInfection * 100)}%
                </span>
              </div>
            </div>

            {/* Medical Actions */}
            <div className="mt-auto space-y-2 pt-2">
              <span className="text-xs text-zinc-400 font-semibold block">可用醫療操作:</span>

              {/* Bandage Action */}
              {selectedPart.woundType !== 'NONE' && !selectedPart.isBandaged && (
                <div className="space-y-1">
                  {bandages.length === 0 ? (
                    <div className="text-xs text-red-400/90 italic bg-red-950/30 p-2 rounded border border-red-900/40">
                      ⚠️ 背包中沒有繃帶或乾淨布條！
                    </div>
                  ) : (
                    bandages.map((b) => (
                      <button
                        key={b.uniqueId}
                        onClick={() => handleApplyBandage(b)}
                        className="w-full py-1.5 px-2.5 text-xs bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-800 text-emerald-200 rounded flex items-center justify-between transition"
                      >
                        <span>包紮: {b.name}</span>
                        <span>{b.isSterile ? '✨ 無菌' : '應急'}</span>
                      </button>
                    ))
                  )}
                </div>
              )}

              {/* Remove dirty bandage */}
              {selectedPart.isBandaged && (
                <button
                  onClick={handleRemoveBandage}
                  className="w-full py-1.5 px-2.5 text-xs bg-amber-950/80 hover:bg-amber-900 border border-amber-800 text-amber-200 rounded flex items-center justify-between transition"
                >
                  <span>拆除更換當前繃帶</span>
                  <span>拆卸</span>
                </button>
              )}

              {/* Disinfect Action */}
              {selectedPart.woundType !== 'NONE' && disinfectants.length > 0 && (
                <button
                  onClick={() => handleDisinfect(disinfectants[0])}
                  className="w-full py-1.5 px-2.5 text-xs bg-sky-950/80 hover:bg-sky-900 border border-sky-800 text-sky-200 rounded flex items-center justify-between transition"
                >
                  <span>使用 {disinfectants[0].name} 消毒傷口</span>
                  <span>消毒</span>
                </button>
              )}

              {/* Suture Action */}
              {selectedPart.hasDeepWoundNeedStitch && needles.length > 0 && (
                <button
                  onClick={handleSuture}
                  className="w-full py-1.5 px-2.5 text-xs bg-purple-950/80 hover:bg-purple-900 border border-purple-800 text-purple-200 rounded flex items-center justify-between transition"
                >
                  <span>使用外科針線縫合傷口</span>
                  <span>縫合</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
