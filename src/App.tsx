import React, { useEffect, useMemo, useState } from 'react';
import { CraftingPanel } from './components/CraftingPanel';
import { DeathScreen } from './components/DeathScreen';
import { EventLog } from './components/EventLog';
import { GameCanvas } from './components/GameCanvas';
import { HealthPanel } from './components/HealthPanel';
import { InventoryPanel } from './components/InventoryPanel';
import { Moodles } from './components/Moodles';
import { TopBar } from './components/TopBar';
import { ControlsGuide } from './components/ControlsGuide';
import { createItem } from './data/items';
import { AudioEngine } from './engine/audioSynthesizer';
import { INITIAL_BODY_PARTS, VitalsSystem } from './engine/vitalsSystem';
import { WorldMap } from './engine/world';
import { ZombieManager } from './engine/zombieAI';
import { LootContainer, PlayerCharacter } from './types/game';

function createInitialPlayer(): PlayerCharacter {
  return {
    x: 12.0,
    y: 14.0,
    angle: Math.PI / 2, // Facing South toward door
    aiming: false,
    sneaking: false,
    running: false,
    equippedPrimary: createItem('baseball_bat'),
    equippedSecondary: null,
    inventory: [
      createItem('water_bottle'),
      createItem('fresh_apple'),
      createItem('ripped_sheets'),
      createItem('bandage_sterile'),
      createItem('kitchen_knife'),
    ],
    maxCarryWeight: 14.0, // kg
    vitals: {
      health: 100,
      hunger: 10,
      thirst: 12,
      fatigue: 0,
      stress: 15,
      panic: 0,
      pain: 0,
      bodyTemp: 36.6,
      zombieInfection: {
        isInfected: false,
        incubationTimer: 0,
        lethalTime: 180, // demo lethal countdown (3 minutes)
      },
    },
    bodyParts: JSON.parse(JSON.stringify(INITIAL_BODY_PARTS)),
    skills: {
      carpentry: 1,
      firstAid: 1,
      nimble: 2,
      aiming: 1,
    },
    kills: 0,
    survivedSeconds: 0,
    isDead: false,
    attackAnimationTimer: 0,
  };
}

export default function App() {
  const [player, setPlayer] = useState<PlayerCharacter>(createInitialPlayer);
  const world = useMemo(() => new WorldMap(), []);
  const zombieManager = useMemo(() => {
    const zm = new ZombieManager();
    zm.populateInitialHorde(world, 32);
    return zm;
  }, [world]);

  // UI Panels state
  const [showHealth, setShowHealth] = useState(false);
  const [showInventory, setShowInventory] = useState(false);
  const [showCrafting, setShowCrafting] = useState(false);
  const [activeContainer, setActiveContainer] = useState<LootContainer | null>(null);

  // Simulation settings
  const [showFovDebug, setShowFovDebug] = useState(false);
  const [showSoundRings, setShowSoundRings] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [timeOfDayHours, setTimeOfDayHours] = useState(10.5); // Starts at 10:30 AM

  // Logs
  const [logs, setLogs] = useState<string[]>([
    '醒來了... 這是末日爆發的第 1 天。',
    '你在諾克斯郡郊區的一座民宅中。外頭遊蕩著嗜血的喪屍。',
    '提示: 滑鼠右鍵瞄準，左鍵揮棒攻擊。按 H 檢查身體傷口與包紮。',
  ]);

  const addLog = (msg: string) => {
    setLogs((prev) => [...prev.slice(-18), msg]);
  };

  // Day / Night clock progression
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeOfDayHours((prev) => (prev + 0.05 > 24 ? 0 : prev + 0.05));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Global hotkeys (H, I, B, Esc)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'h' || e.key === 'H') {
        setShowHealth((prev) => !prev);
      }
      if (e.key === 'i' || e.key === 'I') {
        setShowInventory((prev) => !prev);
      }
      if (e.key === 'b' || e.key === 'B') {
        setShowCrafting((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setShowHealth(false);
        setShowInventory(false);
        setShowCrafting(false);
        setActiveContainer(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Trigger container UI when container clicked
  const handleSelectContainer = (container: LootContainer | null) => {
    setActiveContainer(container);
    if (container) {
      setShowInventory(true);
    }
  };

  // Spawn horde test
  const handleSpawnHorde = () => {
    zombieManager.spawnZombiesAround(player.x, player.y, 14, world);
    AudioEngine.playZombieGroan(true);
    addLog('🚨 街區警報器響起！大批喪屍受到驚動湧向此處！');
  };

  // Toggle audio
  const handleToggleMute = () => {
    const muted = AudioEngine.toggleMute();
    setIsMuted(muted);
  };

  // Restart after death
  const handleRestart = () => {
    const newWorld = new WorldMap();
    zombieManager.populateInitialHorde(newWorld, 32);
    setPlayer(createInitialPlayer());
    setTimeOfDayHours(10.5);
    setLogs([
      '新的倖存者誕生了...',
      '請保持安靜，避免發出噪音招惹屍潮。',
    ]);
  };

  // Moodles
  const moodles = useMemo(() => VitalsSystem.getMoodles(player), [player]);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-black select-none font-sans text-zinc-100">
      {/* 2.5D Isometric Game World */}
      <GameCanvas
        player={player}
        setPlayer={setPlayer}
        world={world}
        zombieManager={zombieManager}
        onSelectContainer={handleSelectContainer}
        onPlayerLog={addLog}
        showFovDebug={showFovDebug}
        showSoundRings={showSoundRings}
        timeOfDayHours={timeOfDayHours}
      />

      {/* Top HUD */}
      <TopBar
        player={player}
        timeOfDayHours={timeOfDayHours}
        onOpenHealth={() => setShowHealth(true)}
        onOpenInventory={() => setShowInventory(true)}
        onOpenCrafting={() => setShowCrafting(true)}
        showFovDebug={showFovDebug}
        setShowFovDebug={setShowFovDebug}
        showSoundRings={showSoundRings}
        setShowSoundRings={setShowSoundRings}
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
        onSpawnHorde={handleSpawnHorde}
      />

      {/* Signature Project Zomboid Moodles */}
      <Moodles moodles={moodles} />

      {/* Event Logs in bottom right */}
      <EventLog logs={logs} />

      {/* Quick Controls Reference */}
      <ControlsGuide />

      {/* Health & Wound Inspection Modal */}
      {showHealth && (
        <HealthPanel
          player={player}
          setPlayer={setPlayer}
          onClose={() => setShowHealth(false)}
          onLog={addLog}
        />
      )}

      {/* Inventory & Container Looting Modal */}
      {showInventory && (
        <InventoryPanel
          player={player}
          setPlayer={setPlayer}
          activeContainer={activeContainer}
          setActiveContainer={setActiveContainer}
          onClose={() => {
            setShowInventory(false);
            setActiveContainer(null);
          }}
          onLog={addLog}
        />
      )}

      {/* Crafting Modal */}
      {showCrafting && (
        <CraftingPanel
          player={player}
          setPlayer={setPlayer}
          onClose={() => setShowCrafting(false)}
          onLog={addLog}
        />
      )}

      {/* Death Screen */}
      {player.isDead && (
        <DeathScreen player={player} onRestart={handleRestart} />
      )}
    </div>
  );
}
