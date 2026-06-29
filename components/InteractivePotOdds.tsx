import React, { useState, useEffect } from 'react';
import { CardData, GameStage } from '../types';
import { calculateOuts } from '../utils/outsCalculator';

interface InteractivePotOddsProps {
  playerHand: CardData[];
  communityCards: CardData[];
  stage: GameStage;
  currentPot: number;
  actualCallAmount: number;
  userProgress: number;
  onClose: () => void;
}

const InteractivePotOdds: React.FC<InteractivePotOddsProps> = ({ 
  playerHand, 
  communityCards, 
  stage, 
  currentPot, 
  actualCallAmount, 
  userProgress,
  onClose 
}) => {
  const [activeTab, setActiveTab] = useState<'odds' | 'outs'>('odds');
  const [hypotheticalCall, setHypotheticalCall] = useState<number>(actualCallAmount);

  // Update when actual call amount changes
  useEffect(() => {
    setHypotheticalCall(actualCallAmount);
  }, [actualCallAmount]);

  const getOdds = (callAmt: number) => {
    if (callAmt === 0) {
      return { percent: 0, ratio: "0:1" };
    }
    const totalPotAfterCall = currentPot + callAmt;
    const percent = Math.round((callAmt / totalPotAfterCall) * 100);
    const ratioVal = currentPot / callAmt;
    const ratio = `${ratioVal.toFixed(1)}:1`;
    return { percent, ratio };
  };

  const currentOdds = getOdds(actualCallAmount);
  const hypoOdds = getOdds(hypotheticalCall);

  // Calculate poker outs
  const outsAnalysis = calculateOuts(playerHand, communityCards, stage);

  return (
    <div 
      className="fixed inset-x-4 bottom-24 sm:inset-auto sm:top-1/2 sm:left-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 sm:w-[380px] max-w-md mx-auto bg-slate-950/95 border border-slate-800 backdrop-blur-md text-slate-200 p-4 rounded-xl shadow-2xl z-[9999] text-left text-xs leading-relaxed max-h-[85vh] overflow-y-auto custom-scrollbar transition-all duration-200" 
      onClick={e => e.stopPropagation()}
    >
      {/* Header */}
      <div className="flex justify-between items-center border-b border-slate-800 pb-2 mb-3">
        <h4 className="font-bold text-white text-sm">Poker Math Coach</h4>
        
        <div className="flex items-center gap-1.5">
          {userProgress < 40 ? (
            <span className="text-emerald-400 text-[9px] bg-emerald-500/10 px-1.5 py-0.5 rounded uppercase font-sans font-black tracking-wider animate-pulse">
              🎯 Auto-Assist
            </span>
          ) : (
            <span className="text-gray-400 text-[9px] bg-gray-500/10 px-1.5 py-0.5 rounded uppercase font-sans font-semibold">
              ✓ Standard Help
            </span>
          )}
          
          <button 
            type="button" 
            onClick={onClose}
            className="text-gray-400 hover:text-white p-1 rounded-md hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close Tooltip"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-3.5 h-3.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex bg-slate-900 rounded-lg p-1 mb-3.5 border border-slate-800">
        <button
          type="button"
          onClick={() => setActiveTab('odds')}
          className={`flex-1 py-1.5 rounded-md font-bold text-center transition-all ${
            activeTab === 'odds' 
              ? 'bg-indigo-600 text-white shadow-md' 
              : 'text-slate-400 hover:text-white'
          }`}
        >
          🧮 Pot Odds
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('outs')}
          className={`flex-1 py-1.5 rounded-md font-bold text-center transition-all flex items-center justify-center gap-1.5 ${
            activeTab === 'outs' 
              ? 'bg-indigo-600 text-white shadow-md' 
              : 'text-slate-400 hover:text-white'
          }`}
        >
          🃏 Outs & Draws
          {outsAnalysis.totalOutsCount > 0 && (
            <span className="bg-rose-500 text-white text-[9px] w-4 h-4 rounded-full flex items-center justify-center font-black">
              {outsAnalysis.totalOutsCount}
            </span>
          )}
        </button>
      </div>
      
      {/* Tab Content */}
      <div className="space-y-3 font-sans">
        {activeTab === 'odds' ? (
          <>
            {/* Actual Situation */}
            <div className="bg-slate-900/50 p-2.5 rounded-lg border border-slate-800">
              <div className="text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Current Situation</div>
              <div className="flex justify-between items-center text-gray-400 mb-1">
                <span>Pot Size:</span>
                <span className="text-white font-semibold">${currentPot}</span>
              </div>
              <div className="flex justify-between items-center text-gray-400 mb-1">
                <span>To Call:</span>
                <span className={actualCallAmount > 0 ? "text-rose-400 font-bold" : "text-emerald-400 font-bold"}>
                  ${actualCallAmount} {actualCallAmount === 0 && "(Free)"}
                </span>
              </div>
              {actualCallAmount > 0 && (
                <div className="flex justify-between items-center text-gray-400">
                  <span>Required Equity:</span>
                  <span className="text-indigo-400 font-black text-sm">{currentOdds.percent}%</span>
                </div>
              )}
            </div>

            {/* Interactive Slider */}
            <div className="bg-indigo-950/20 p-2.5 rounded-lg border border-indigo-900/30">
              <div className="text-[10px] text-indigo-400 uppercase tracking-wider mb-2 font-bold flex justify-between">
                <span>What if Jax bets...</span>
                <span className="text-white font-mono">${hypotheticalCall}</span>
              </div>
              <input 
                type="range" 
                min="0" 
                max={Math.max(currentPot * 2, 100)} 
                step="5"
                value={hypotheticalCall}
                onChange={(e) => setHypotheticalCall(Number(e.target.value))}
                className="w-full accent-indigo-500 h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer mb-3"
              />
              
              <div className="grid grid-cols-2 gap-2 text-center">
                 <div className="bg-slate-900/80 p-2 rounded-md border border-slate-800">
                   <div className="text-[9px] text-gray-500 uppercase mb-0.5">Pot Odds Ratio</div>
                   <div className="font-mono text-white text-xs">{hypoOdds.ratio}</div>
                 </div>
                 <div className="bg-slate-900/80 p-2 rounded-md border border-slate-800">
                   <div className="text-[9px] text-gray-500 uppercase mb-0.5">Need to Win %</div>
                   <div className="font-black text-indigo-400 text-xs">{hypoOdds.percent}%</div>
                 </div>
              </div>
            </div>

            <p className="text-gray-400 text-[10px] leading-relaxed pt-1 border-t border-slate-900">
              <strong className="text-gray-300">How to master:</strong> Slider changes the hypothetical bet. Bigger bets make your required equity higher. If your actual hand has *more* equity than required, it is a mathematically profitable call!
            </p>
          </>
        ) : (
          /* Outs Tab Content */
          <>
            {/* Total Outs Summary */}
            <div className="bg-slate-900/50 p-2.5 rounded-lg border border-slate-800">
              <div className="flex justify-between items-center mb-1.5">
                <span className="text-[10px] text-gray-500 uppercase tracking-wider font-bold">Draw Hand Strength</span>
                <span className="text-rose-400 font-black text-sm">
                  {outsAnalysis.totalOutsCount} Direct Outs
                </span>
              </div>

              {outsAnalysis.totalOutsCount > 0 ? (
                <div className="space-y-1.5 text-gray-400 border-t border-slate-800/50 pt-2">
                  <div className="flex justify-between">
                    <span>Chance on next card (Turn/River):</span>
                    <span className="text-white font-bold">
                      {outsAnalysis.probabilities.nextCardExact}% 
                      <span className="text-gray-500 text-[10px] font-normal pl-1">
                        (Rule of 2: {outsAnalysis.probabilities.nextCardRule}%)
                      </span>
                    </span>
                  </div>

                  {stage === GameStage.FLOP && (
                    <div className="flex justify-between border-t border-slate-900 pt-1">
                      <span>Chance by the River (2 cards):</span>
                      <span className="text-indigo-300 font-bold">
                        {outsAnalysis.probabilities.byRiverExact}%
                        <span className="text-gray-500 text-[10px] font-normal pl-1">
                          (Rule of 4: {outsAnalysis.probabilities.byRiverRule}%)
                        </span>
                      </span>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-gray-500 text-[11px] pt-1 border-t border-slate-800/50">
                  {stage === GameStage.PRE_FLOP 
                    ? "Outs are only calculated on the Flop or Turn!" 
                    : "No direct draws found. You might hold a made hand (like pairs/trips) or need to fold if pressured."
                  }
                </p>
              )}
            </div>

            {/* Visual Mini Card Outs Grid */}
            {outsAnalysis.totalOutsCount > 0 && (
              <div className="bg-slate-900/40 p-2.5 rounded-lg border border-slate-800">
                <div className="text-[10px] text-gray-500 uppercase tracking-wider mb-2 font-bold">
                  Remaining Deck Cards That Help You
                </div>
                
                {/* Scrollable grid of tiny cards */}
                <div className="flex flex-wrap gap-1.5 max-h-[110px] overflow-y-auto p-1 custom-scrollbar">
                  {outsAnalysis.outs.map((out, idx) => {
                    const isRed = out.suit === '♥' || out.suit === '♦';
                    return (
                      <div 
                        key={idx}
                        title={out.reason}
                        className="w-7 h-10 bg-white rounded border border-slate-300 shadow flex flex-col items-center justify-between p-0.5 select-none shrink-0 relative hover:scale-105 transition-transform"
                      >
                        <span className={`text-[9px] font-black leading-none self-start ${isRed ? 'text-rose-600' : 'text-slate-800'}`}>
                          {out.rank}
                        </span>
                        <span className={`text-[11px] leading-none ${isRed ? 'text-rose-600' : 'text-slate-800'}`}>
                          {out.suit}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Draw Categories Details */}
            {outsAnalysis.byCategory.length > 0 && (
              <div className="space-y-1.5">
                {outsAnalysis.byCategory.map((cat, idx) => (
                  <div key={idx} className="bg-slate-900/30 p-2 rounded border border-slate-800/50 flex justify-between items-start">
                    <div className="flex flex-col max-w-[80%]">
                      <span className="font-bold text-white text-[11px]">{cat.category}</span>
                      <span className="text-gray-400 text-[10px]">{cat.description}</span>
                    </div>
                    <span className="bg-indigo-950 text-indigo-400 border border-indigo-900 px-1.5 py-0.5 rounded text-[10px] font-bold">
                      {cat.outsCount} outs
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Educational Coach Tip Box */}
            <div className="bg-indigo-950/25 border border-indigo-900/40 p-2.5 rounded-lg text-indigo-200">
              <span className="font-black text-indigo-300 block mb-1 text-[10px] uppercase tracking-wider">
                💡 Poker Math Mastery Tip
              </span>
              <p className="text-[10px] leading-normal font-medium">{outsAnalysis.educationalTip}</p>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default InteractivePotOdds;
