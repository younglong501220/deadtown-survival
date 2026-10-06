import React, { useState } from 'react';
import { VitalsSystem } from '../engine/vitalsSystem';
import { Item, LootContainer, PlayerCharacter } from '../types/game';
import { Backpack, Package, Crosshair, ArrowRightLeft, Trash2, Utensils, HeartPulse, Wrench } from 'lucide-react';

interface InventoryPanelProps {
  player: PlayerCharacter;
  setPlayer: React.Dispatch<React.SetStateAction<PlayerCharacter>>;
  activeContainer: LootContainer | null;
  setActiveContainer: (c: LootContainer | null) => void;
  onClose: () => void;
  onLog: (msg: string) => void;
}

export const InventoryPanel: React.FC<InventoryPanelProps> = ({
  player,
  setPlayer,
  activeContainer,
  setActiveContainer,
  onClose,
  onLog,
}) => {
  const [selectedItem, setSelectedItem] = useState<Item | null>(null);

  const totalWeight = VitalsSystem.calculateTotalWeight(player);
  const maxWeight = player.maxCarryWeight;
  const isOverweight = totalWeight > maxWeight;

  // Equip item
  const handleEquipPrimary = (item: Item) => {
    setPlayer((prev) => {
      const newInv = prev.inventory.filter((i) => i.uniqueId !== item.uniqueId);
      if (prev.equippedPrimary) {
        newInv.push(prev.equippedPrimary);
      }
      onLog(`裝備了主武器: ${item.name}`);
      return {
        ...prev,
        inventory: newInv,
        equippedPrimary: item,
      };
    });
  };

  // Unequip item
  const handleUnequipPrimary = () => {
    if (!player.equippedPrimary) return;
    setPlayer((prev) => {
      if (!prev.equippedPrimary) return prev;
      onLog(`卸下了武器: ${prev.equippedPrimary.name}`);
      return {
        ...prev,
        inventory: [...prev.inventory, prev.equippedPrimary],
        equippedPrimary: null,
      };
    });
  };

  // Consume food / drink
  const handleConsume = (item: Item) => {
    setPlayer((prev) => {
      const copy = { ...prev, inventory: [...prev.inventory] };
      VitalsSystem.consumeItem(copy, item);
      onLog(`食用了【${item.name}】！`);
      return copy;
    });
    setSelectedItem(null);
  };

  // Transfer item from inventory to active container
  const handleTransferToContainer = (item: Item) => {
    if (!activeContainer) return;
    setPlayer((prev) => ({
      ...prev,
      inventory: prev.inventory.filter((i) => i.uniqueId !== item.uniqueId),
    }));
    activeContainer.items.push(item);
    onLog(`將【${item.name}】放入【${activeContainer.name}】`);
    setSelectedItem(null);
  };

  // Transfer item from container to player
  const handleTransferToPlayer = (item: Item) => {
    if (!activeContainer) return;
    const idx = activeContainer.items.findIndex((i) => i.uniqueId === item.uniqueId);
    if (idx !== -1) {
      activeContainer.items.splice(idx, 1);
      setPlayer((prev) => ({
        ...prev,
        inventory: [...prev.inventory, item],
      }));
      onLog(`搜刮了【${item.name}】！`);
    }
  };

  // Loot All from container
  const handleLootAll = () => {
    if (!activeContainer || activeContainer.items.length === 0) return;
    const items = [...activeContainer.items];
    activeContainer.items = [];
    setPlayer((prev) => ({
      ...prev,
      inventory: [...prev.inventory, ...items],
    }));
    onLog(`全部搜刮了【${activeContainer.name}】中的 ${items.length} 件物品！`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 pointer-events-auto">
      <div className="w-full max-w-5xl bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-zinc-950 border-b border-zinc-800">
          <div className="flex items-center gap-2.5">
            <Backpack className="w-5 h-5 text-amber-500" />
            <h2 className="text-base font-bold text-zinc-100 tracking-wide font-mono">
              物品欄與環境搜刮 (INVENTORY & LOOTING)
            </h2>
          </div>
          <button
            onClick={onClose}
            className="px-2.5 py-1 text-sm bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded transition"
          >
            關閉 (ESC / I)
          </button>
        </div>

        {/* Content Body: Two columns (Left: Player / Right: Container or Ground) */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 p-5 overflow-y-auto">
          {/* Column 1: Player Inventory (7 cols) */}
          <div className="md:col-span-7 flex flex-col gap-3.5 bg-zinc-950/60 p-4 rounded-lg border border-zinc-800">
            {/* Top Bar: Weight and Equipped */}
            <div className="flex flex-col gap-2 pb-3 border-b border-zinc-800">
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-400 font-mono flex items-center gap-1.5">
                  <Backpack className="w-4 h-4 text-zinc-400" /> 背包總負重:
                </span>
                <span
                  className={`font-mono font-bold ${
                    isOverweight ? 'text-red-400 animate-pulse' : 'text-zinc-200'
                  }`}
                >
                  {totalWeight.toFixed(1)} / {maxWeight.toFixed(1)} kg {isOverweight ? '(移動減速懲罰!)' : ''}
                </span>
              </div>
              <div className="w-full h-2 bg-zinc-800 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    isOverweight ? 'bg-red-600' : 'bg-amber-600'
                  }`}
                  style={{ width: `${Math.min(100, (totalWeight / maxWeight) * 100)}%` }}
                />
              </div>

              {/* Equipped Slot */}
              <div className="mt-2 flex items-center justify-between p-2.5 bg-zinc-900 rounded border border-zinc-700/80">
                <div className="flex items-center gap-2.5">
                  <span className="text-2xl">{player.equippedPrimary?.icon || '✊'}</span>
                  <div>
                    <span className="text-xs text-zinc-400 block font-mono">主要裝備武器:</span>
                    <span className="text-sm font-bold text-zinc-100">
                      {player.equippedPrimary?.name || '徒手 (赤手空拳)'}
                    </span>
                  </div>
                </div>
                {player.equippedPrimary ? (
                  <div className="flex items-center gap-2">
                    {player.equippedPrimary.isRanged && (
                      <span className="text-xs font-mono bg-zinc-800 px-2 py-0.5 rounded text-amber-400">
                        彈藥: {player.equippedPrimary.currentAmmo}/{player.equippedPrimary.maxAmmo}
                      </span>
                    )}
                    <button
                      onClick={handleUnequipPrimary}
                      className="px-2 py-1 text-xs bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded"
                    >
                      卸下
                    </button>
                  </div>
                ) : (
                  <span className="text-xs text-zinc-500 italic">點擊下方武器進行裝備</span>
                )}
              </div>
            </div>

            {/* Item List */}
            <div className="flex-1 overflow-y-auto max-h-72 space-y-1.5 pr-1">
              {player.inventory.length === 0 ? (
                <div className="text-center py-8 text-zinc-600 text-xs italic">
                  背包目前空空如也，請搜刮周圍的家具或容器。
                </div>
              ) : (
                player.inventory.map((item) => (
                  <div
                    key={item.uniqueId}
                    onClick={() => setSelectedItem(item)}
                    className={`flex items-center justify-between p-2 rounded cursor-pointer border transition text-xs ${
                      selectedItem?.uniqueId === item.uniqueId
                        ? 'bg-zinc-800 border-amber-500/80 text-amber-300'
                        : 'bg-zinc-900/80 border-zinc-800/80 hover:bg-zinc-800/50 text-zinc-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-xl">{item.icon}</span>
                      <div>
                        <div className="font-semibold text-zinc-100">{item.name}</div>
                        <div className="text-[10px] text-zinc-500">
                          {item.weight} kg · 耐久 {item.condition}%
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {item.isWeapon && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEquipPrimary(item);
                          }}
                          className="px-2 py-1 bg-amber-950/70 hover:bg-amber-900 border border-amber-800 text-amber-200 rounded text-[11px]"
                        >
                          裝備
                        </button>
                      )}
                      {(item.hungerReduction || item.thirstReduction) && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleConsume(item);
                          }}
                          className="px-2 py-1 bg-emerald-950/70 hover:bg-emerald-900 border border-emerald-800 text-emerald-200 rounded text-[11px]"
                        >
                          食用/飲用
                        </button>
                      )}
                      {activeContainer && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleTransferToContainer(item);
                          }}
                          className="p-1 hover:bg-zinc-700 text-zinc-400 hover:text-zinc-200 rounded"
                          title="放入容器"
                        >
                          <ArrowRightLeft className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Column 2: Container Looting or Item Inspection (5 cols) */}
          <div className="md:col-span-5 flex flex-col gap-3.5 bg-zinc-950/60 p-4 rounded-lg border border-zinc-800">
            {activeContainer ? (
              <>
                <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
                  <div className="flex items-center gap-2">
                    <Package className="w-4 h-4 text-emerald-400" />
                    <div>
                      <h3 className="text-sm font-bold text-zinc-100">{activeContainer.name}</h3>
                      <span className="text-[10px] text-zinc-400">{activeContainer.items.length} 件物品</span>
                    </div>
                  </div>
                  {activeContainer.items.length > 0 && (
                    <button
                      onClick={handleLootAll}
                      className="px-2 py-1 text-xs bg-emerald-700 hover:bg-emerald-600 text-white rounded font-medium transition"
                    >
                      全部搜刮
                    </button>
                  )}
                </div>

                <div className="flex-1 overflow-y-auto max-h-72 space-y-1.5 pr-1">
                  {activeContainer.items.length === 0 ? (
                    <div className="text-center py-10 text-zinc-600 text-xs italic">
                      容器內已經被搜刮一空。
                    </div>
                  ) : (
                    activeContainer.items.map((item) => (
                      <div
                        key={item.uniqueId}
                        className="flex items-center justify-between p-2 bg-zinc-900/90 rounded border border-zinc-800 text-xs hover:border-zinc-700"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="text-xl">{item.icon}</span>
                          <div>
                            <div className="font-semibold text-zinc-100">{item.name}</div>
                            <div className="text-[10px] text-zinc-500">{item.weight} kg</div>
                          </div>
                        </div>
                        <button
                          onClick={() => handleTransferToPlayer(item)}
                          className="px-2.5 py-1 bg-emerald-950 hover:bg-emerald-800 border border-emerald-700 text-emerald-200 rounded text-[11px]"
                        >
                          搜刮
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center p-6 text-zinc-500">
                <Package className="w-10 h-10 mb-2 opacity-30" />
                <p className="text-xs">當前周圍沒有開啟的容器。</p>
                <p className="text-[11px] text-zinc-600 mt-1">
                  靠近流理台、冰箱、五金箱或藥櫃並點擊或按 E 鍵即可搜刮。
                </p>
              </div>
            )}

            {/* Selected Item Description Box */}
            {selectedItem && (
              <div className="mt-auto p-3 bg-zinc-900 rounded border border-zinc-800 text-xs space-y-1">
                <div className="font-bold text-amber-400 flex items-center gap-1.5">
                  <span>{selectedItem.icon}</span>
                  <span>{selectedItem.name}</span>
                </div>
                <div className="text-zinc-300 leading-relaxed text-[11px]">
                  {selectedItem.description}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
