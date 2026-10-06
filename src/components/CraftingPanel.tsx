import React, { useState } from 'react';
import { createItem } from '../data/items';
import { RECIPES } from '../data/recipes';
import { AudioEngine } from '../engine/audioSynthesizer';
import { SoundSystem } from '../engine/soundSystem';
import { CraftingRecipe, Item, PlayerCharacter } from '../types/game';
import { Hammer, Wrench, Volume2, CheckCircle2, XCircle, AlertCircle, Sparkles } from 'lucide-react';

interface CraftingPanelProps {
  player: PlayerCharacter;
  setPlayer: React.Dispatch<React.SetStateAction<PlayerCharacter>>;
  onClose: () => void;
  onLog: (msg: string) => void;
}

export const CraftingPanel: React.FC<CraftingPanelProps> = ({
  player,
  setPlayer,
  onClose,
  onLog,
}) => {
  const [selectedRecipe, setSelectedRecipe] = useState<CraftingRecipe>(RECIPES[0]);
  const [isCrafting, setIsCrafting] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);

  // Check if player has tools
  const hasRequiredTools = (recipe: CraftingRecipe): boolean => {
    if (recipe.requiredTools.length === 0) return true;
    return recipe.requiredTools.some((toolId) =>
      player.inventory.some((i) => i.id === toolId)
    );
  };

  // Check if player has ingredients
  const hasRequiredIngredients = (recipe: CraftingRecipe): boolean => {
    for (const ing of recipe.ingredients) {
      const count = player.inventory.filter((i) => i.id === ing.itemId).length;
      if (count < ing.amount) return false;
    }
    return true;
  };

  const canCraft = hasRequiredTools(selectedRecipe) && hasRequiredIngredients(selectedRecipe) && !isCrafting;

  const handleStartCraft = () => {
    if (!canCraft) return;

    setIsCrafting(true);
    setProgress(0);

    const craftTimeMs = selectedRecipe.baseCraftTimeSec * 1000;
    const intervalMs = 50;
    const steps = craftTimeMs / intervalMs;
    let currentStep = 0;

    AudioEngine.playMeleeSwing();

    const timer = setInterval(() => {
      currentStep++;
      const currentPct = Math.min(100, (currentStep / steps) * 100);
      setProgress(currentPct);

      if (currentStep >= steps) {
        clearInterval(timer);
        finishCraft();
      }
    }, intervalMs);
  };

  const finishCraft = () => {
    // 1. Emit sound noise signal to world!
    SoundSystem.emit({
      x: player.x,
      y: player.y,
      loudness: selectedRecipe.noiseGenerated,
      type: 'CRAFT',
      durationMs: 1500,
    });

    AudioEngine.playMeleeHit(false);

    // 2. Consume ingredients and give result
    setPlayer((prev) => {
      const newInv = [...prev.inventory];

      for (const ing of selectedRecipe.ingredients) {
        if (ing.consume) {
          let consumed = 0;
          for (let i = newInv.length - 1; i >= 0; i--) {
            if (newInv[i].id === ing.itemId && consumed < ing.amount) {
              newInv.splice(i, 1);
              consumed++;
            }
          }
        }
      }

      // Add crafted item
      for (let i = 0; i < selectedRecipe.resultAmount; i++) {
        newInv.push(createItem(selectedRecipe.resultItemId));
      }

      return {
        ...prev,
        inventory: newInv,
      };
    });

    onLog(`✨ 製作完成: 【${selectedRecipe.name}】！發出的敲打噪音擴散了 ${selectedRecipe.noiseGenerated} 格！`);
    setIsCrafting(false);
    setProgress(0);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 pointer-events-auto">
      <div className="w-full max-w-4xl bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-zinc-950 border-b border-zinc-800">
          <div className="flex items-center gap-2.5">
            <Hammer className="w-5 h-5 text-amber-500" />
            <h2 className="text-base font-bold text-zinc-100 tracking-wide font-mono">
              生存工作台與配方合成 (CRAFTING RECIPES)
            </h2>
          </div>
          <button
            onClick={onClose}
            className="px-2.5 py-1 text-sm bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded transition"
          >
            關閉 (ESC / B)
          </button>
        </div>

        {/* Content Body */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 p-5 overflow-y-auto">
          {/* Column 1: Recipe List (5 cols) */}
          <div className="md:col-span-5 flex flex-col gap-2 bg-zinc-950/60 p-3 rounded-lg border border-zinc-800 max-h-96 overflow-y-auto">
            <span className="text-xs text-zinc-400 font-mono font-semibold px-1">可用生存配方目錄</span>
            {RECIPES.map((recipe) => {
              const ready = hasRequiredTools(recipe) && hasRequiredIngredients(recipe);
              const isSelected = selectedRecipe.id === recipe.id;

              return (
                <div
                  key={recipe.id}
                  onClick={() => !isCrafting && setSelectedRecipe(recipe)}
                  className={`flex items-center justify-between p-2.5 rounded cursor-pointer border text-xs transition ${
                    isSelected
                      ? 'bg-zinc-800 border-amber-500 text-amber-300'
                      : 'bg-zinc-900/90 border-zinc-800 hover:bg-zinc-800/60 text-zinc-300'
                  }`}
                >
                  <div className="flex flex-col">
                    <span className="font-semibold">{recipe.name}</span>
                    <span className="text-[10px] text-zinc-500">耗時 {recipe.baseCraftTimeSec} 秒</span>
                  </div>
                  {ready ? (
                    <span className="px-1.5 py-0.5 text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-800 rounded">
                      可製作
                    </span>
                  ) : (
                    <span className="px-1.5 py-0.5 text-[10px] bg-zinc-800 text-zinc-500 rounded">
                      材料不足
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Column 2: Selected Recipe Details & Craft Button (7 cols) */}
          <div className="md:col-span-7 flex flex-col justify-between bg-zinc-950/60 p-5 rounded-lg border border-zinc-800">
            <div className="space-y-4">
              {/* Title & Description */}
              <div className="border-b border-zinc-800 pb-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-amber-400">{selectedRecipe.name}</h3>
                  <div className="flex items-center gap-1.5 text-xs text-orange-400 bg-orange-950/50 px-2 py-0.5 rounded border border-orange-900/60">
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>噪音半徑: {selectedRecipe.noiseGenerated} 格</span>
                  </div>
                </div>
                <p className="text-xs text-zinc-400 mt-1 leading-relaxed">{selectedRecipe.description}</p>
              </div>

              {/* Tools Requirement */}
              <div>
                <span className="text-xs text-zinc-400 font-semibold block mb-1.5 font-mono">必備工具 (REQUIRED TOOLS):</span>
                {selectedRecipe.requiredTools.length === 0 ? (
                  <span className="text-xs text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> 徒手即可製作 (無需特定工具)
                  </span>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {selectedRecipe.requiredTools.map((toolId) => {
                      const hasTool = player.inventory.some((i) => i.id === toolId);
                      return (
                        <div
                          key={toolId}
                          className={`text-xs px-2.5 py-1 rounded flex items-center gap-1.5 border ${
                            hasTool
                              ? 'bg-emerald-950/70 border-emerald-800 text-emerald-200'
                              : 'bg-red-950/50 border-red-900 text-red-300'
                          }`}
                        >
                          {hasTool ? <CheckCircle2 className="w-3 h-3 text-emerald-400" /> : <XCircle className="w-3 h-3 text-red-400" />}
                          <span>{toolId === 'hammer' ? '鐵鎚' : toolId.includes('knife') ? '小刀 / 菜刀' : toolId}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Ingredients Requirement */}
              <div>
                <span className="text-xs text-zinc-400 font-semibold block mb-1.5 font-mono">所需材料 (INGREDIENTS):</span>
                <div className="space-y-1.5">
                  {selectedRecipe.ingredients.map((ing) => {
                    const have = player.inventory.filter((i) => i.id === ing.itemId).length;
                    const satisfied = have >= ing.amount;

                    return (
                      <div
                        key={ing.itemId}
                        className="flex items-center justify-between text-xs p-2 bg-zinc-900/80 rounded border border-zinc-800"
                      >
                        <span className="text-zinc-200 font-mono">
                          {ing.itemId === 'tree_branch' && '堅韌樹枝'}
                          {ing.itemId === 'baseball_bat' && '棒球棍'}
                          {ing.itemId === 'nails_box' && '盒裝鐵釘'}
                          {ing.itemId === 'dirty_rag' && '沾血布條'}
                          {ing.itemId === 'ripped_sheets' && '撕裂布條'}
                          {ing.itemId === 'whiskey_bottle' && '波旁威士忌酒'}
                        </span>
                        <span className={`font-mono font-bold ${satisfied ? 'text-emerald-400' : 'text-red-400'}`}>
                          {have} / {ing.amount} {satisfied ? '✓' : '✗'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Bottom: Progress Bar & Craft Button */}
            <div className="pt-4 border-t border-zinc-800/80 mt-4 space-y-3">
              {isCrafting && (
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-mono text-amber-400">
                    <span>製作中... 請保持警惕！</span>
                    <span>{Math.round(progress)}%</span>
                  </div>
                  <div className="w-full h-2.5 bg-zinc-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-amber-500 transition-all duration-75"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              )}

              <button
                onClick={handleStartCraft}
                disabled={!canCraft}
                className={`w-full py-2.5 px-4 rounded-lg font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition ${
                  canCraft
                    ? 'bg-amber-600 hover:bg-amber-500 text-zinc-950 shadow-lg cursor-pointer'
                    : 'bg-zinc-800 text-zinc-500 cursor-not-allowed border border-zinc-700/50'
                }`}
              >
                <Sparkles className="w-4 h-4" />
                {isCrafting ? '製作中...' : canCraft ? `開始製作 (${selectedRecipe.name})` : '材料或工具不足'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
