import React, { useState } from 'react';
import { HelpCircle, X, Crosshair, Footprints, Shield, Volume2 } from 'lucide-react';

export const ControlsGuide: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      {/* Floating help button */}
      <button
        onClick={() => setIsOpen(true)}
        className="dt-guide absolute bottom-3 left-3 flex items-center gap-1.5 px-3 py-1.5 bg-zinc-950/80 hover:bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white rounded-lg text-xs font-mono shadow-lg backdrop-blur-md z-30 transition cursor-pointer"
      >
        <HelpCircle className="w-3.5 h-3.5 text-amber-400" />
        <span>操作指南 [F1]</span>
      </button>

      {/* Guide Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 pointer-events-auto">
          <div className="w-full max-w-xl bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl p-6 relative font-mono text-xs">
            <button
              onClick={() => setIsOpen(false)}
              className="absolute top-4 right-4 p-1 text-zinc-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-base font-bold text-amber-400 mb-1 flex items-center gap-2">
              <Shield className="w-4 h-4 text-amber-400" />
              生存操作與戰鬥手冊 (SURVIVAL CONTROLS)
            </h3>
            <p className="text-zinc-400 mb-4 text-[11px]">
              深入末日：謹記聲音與視線是生與死的分界線。
            </p>

            <div className="grid grid-cols-2 gap-3 text-zinc-300">
              <div className="p-2.5 bg-zinc-950 rounded border border-zinc-800">
                <span className="font-bold text-amber-300 block mb-1">【移動與潛行】</span>
                <ul className="space-y-1 text-[11px] text-zinc-400">
                  <li><kbd className="px-1 bg-zinc-800 text-zinc-200 rounded">W A S D</kbd> 等角八方向移動</li>
                  <li><kbd className="px-1 bg-zinc-800 text-zinc-200 rounded">Shift</kbd> 衝刺狂奔（產生大腳步聲）</li>
                  <li><kbd className="px-1 bg-zinc-800 text-zinc-200 rounded">C</kbd> 蹲伏潛行（降低腳步噪音）</li>
                </ul>
              </div>

              <div className="p-2.5 bg-zinc-950 rounded border border-zinc-800">
                <span className="font-bold text-amber-300 block mb-1">【戰鬥與武器】</span>
                <ul className="space-y-1 text-[11px] text-zinc-400">
                  <li><kbd className="px-1 bg-zinc-800 text-zinc-200 rounded">滑鼠右鍵</kbd> 進入瞄準戰鬥姿態</li>
                  <li><kbd className="px-1 bg-zinc-800 text-zinc-200 rounded">滑鼠左鍵</kbd> 揮砍攻擊 / 槍械射擊</li>
                  <li><kbd className="px-1 bg-zinc-800 text-zinc-200 rounded">Space 空白鍵</kbd> 推開喪屍 / 踩碎頭顱</li>
                  <li><kbd className="px-1 bg-zinc-800 text-zinc-200 rounded">R</kbd> 裝填槍械子彈</li>
                </ul>
              </div>

              <div className="p-2.5 bg-zinc-950 rounded border border-zinc-800">
                <span className="font-bold text-amber-300 block mb-1">【互動與環境】</span>
                <ul className="space-y-1 text-[11px] text-zinc-400">
                  <li><kbd className="px-1 bg-zinc-800 text-zinc-200 rounded">E</kbd> / 點擊 開關門、搜刮容器、釘窗戶</li>
                  <li><kbd className="px-1 bg-zinc-800 text-zinc-200 rounded">Q</kbd> 大聲呼喊（吸引引開屍潮）</li>
                </ul>
              </div>

              <div className="p-2.5 bg-zinc-950 rounded border border-zinc-800">
                <span className="font-bold text-amber-300 block mb-1">【面板與醫學】</span>
                <ul className="space-y-1 text-[11px] text-zinc-400">
                  <li><kbd className="px-1 bg-zinc-800 text-zinc-200 rounded">H</kbd> 身體部位傷口檢視與包紮</li>
                  <li><kbd className="px-1 bg-zinc-800 text-zinc-200 rounded">I</kbd> 背包物品欄與負重檢視</li>
                  <li><kbd className="px-1 bg-zinc-800 text-zinc-200 rounded">B</kbd> 工作台配方合成製作</li>
                </ul>
              </div>
            </div>

            <div className="mt-4 p-3 bg-red-950/30 rounded border border-red-900/40 text-[11px] text-red-300 leading-relaxed">
              ⚠️ <strong>PZ 硬核提示：</strong> 槍械雖然強大，但槍聲會穿透整座街區吸引大量喪屍！若遭受喪屍啃咬（BITE），灰燼病毒感染率高達 96%！隨時注意更換髒污繃帶以防細菌感染。
            </div>
          </div>
        </div>
      )}
    </>
  );
};
