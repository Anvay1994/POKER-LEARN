import React, { useState } from 'react';

interface CheatSheetModalProps {
  isOpen: boolean;
  onClose: () => void;
  rules: string[];
}

const CheatSheetModal: React.FC<CheatSheetModalProps> = ({ isOpen, onClose, rules }) => {
  const [activeTab, setActiveTab] = useState<'cheatSheet' | 'ruleBook'>('cheatSheet');

  if (!isOpen) return null;

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div 
      onClick={handleBackdropClick}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in"
    >
      <div 
        onClick={(e) => e.stopPropagation()}
        className="bg-gray-800 border border-gray-700 rounded-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden shadow-2xl relative flex flex-col"
      >
        
        {/* Header / Tabs */}
        <div className="flex border-b border-gray-700 bg-gray-900/50 flex-none relative pr-12 md:pr-0">
          <button
            onClick={() => setActiveTab('cheatSheet')}
            className={`flex-1 py-4 text-xs sm:text-sm md:text-base font-bold uppercase tracking-wider transition-colors ${
              activeTab === 'cheatSheet' 
                ? 'bg-gray-800 text-emerald-400 border-b-2 border-emerald-400' 
                : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            📜 Ultimate Cheat Sheet
          </button>
          <button
            onClick={() => setActiveTab('ruleBook')}
            className={`flex-1 py-4 text-xs sm:text-sm md:text-base font-bold uppercase tracking-wider transition-colors ${
              activeTab === 'ruleBook' 
                ? 'bg-gray-800 text-blue-400 border-b-2 border-blue-400' 
                : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            📘 My Rule Book
          </button>
          <button 
            onClick={onClose}
            className="absolute top-2 right-2 p-2 text-gray-400 hover:text-white transition-colors z-10"
            aria-label="Close"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8 custom-scrollbar bg-[#131518]">
          
          {/* TAB 1: CHEAT SHEET */}
          {activeTab === 'cheatSheet' && (
            <div className="animate-fade-in space-y-8">
              
              {/* SECTION 1: THE BASICS (Hands & Streets) */}
              <div className="grid lg:grid-cols-2 gap-6">
                 {/* Hand Rankings */}
                 <div className="bg-gray-800/40 p-5 rounded-xl border border-gray-700/50">
                    <h3 className="text-lg font-bold text-white mb-4 border-b border-gray-700 pb-2 flex items-center gap-2">
                        <span>🏆</span> Hand Rankings (Best to Worst)
                    </h3>
                    <ul className="space-y-1.5 text-sm text-gray-300">
                        <li className="flex justify-between items-center bg-gray-700/30 p-2 rounded border-l-4 border-yellow-500">
                          <span className="text-yellow-400 font-bold">Royal Flush</span> 
                          <span className="text-xs text-gray-400">A♠ K♠ Q♠ J♠ 10♠</span>
                        </li>
                        <li className="flex justify-between items-center p-1 hover:bg-white/5 rounded"><span className="text-emerald-400 font-semibold">Straight Flush</span> <span className="text-xs">8♥ 7♥ 6♥ 5♥ 4♥</span></li>
                        <li className="flex justify-between items-center p-1 hover:bg-white/5 rounded"><span className="text-blue-400 font-semibold">Four of a Kind</span> <span className="text-xs">J♦ J♣ J♠ J♥ 3♦</span></li>
                        <li className="flex justify-between items-center p-1 hover:bg-white/5 rounded"><span className="text-blue-300 font-semibold">Full House</span> <span className="text-xs">10♣ 10♦ 10♠ 4♥ 4♠</span></li>
                        <li className="flex justify-between items-center p-1 hover:bg-white/5 rounded"><span className="text-purple-400 font-semibold">Flush</span> <span className="text-xs">K♠ J♠ 9♠ 4♠ 2♠</span></li>
                        <li className="flex justify-between items-center p-1 hover:bg-white/5 rounded"><span className="text-purple-300 font-semibold">Straight</span> <span className="text-xs">9♣ 8♦ 7♠ 6♦ 5♥</span></li>
                        <li className="flex justify-between items-center p-1 hover:bg-white/5 rounded"><span className="text-gray-200 font-semibold">Three of a Kind</span> <span className="text-xs">Q♣ Q♥ Q♦ 7♠ 2♦</span></li>
                        <li className="flex justify-between items-center p-1 hover:bg-white/5 rounded"><span className="text-gray-300 font-semibold">Two Pair</span> <span className="text-xs">K♦ K♣ 8♠ 8♥ A♣</span></li>
                        <li className="flex justify-between items-center p-1 hover:bg-white/5 rounded"><span className="text-gray-400 font-semibold">One Pair</span> <span className="text-xs">A♠ A♦ 9♣ 4♥ 2♠</span></li>
                        <li className="flex justify-between items-center p-1 hover:bg-white/5 rounded"><span className="text-gray-500 font-semibold">High Card</span> <span className="text-xs">A♠ Q♦ 9♣ 4♥ 2♠</span></li>
                    </ul>
                </div>

                {/* Game Flow */}
                <div className="bg-gray-800/40 p-5 rounded-xl border border-gray-700/50">
                    <h3 className="text-lg font-bold text-cyan-400 mb-4 border-b border-gray-700 pb-2 flex items-center gap-2">
                        <span>🔄</span> Game Flow (The Streets)
                    </h3>
                    <ul className="relative border-l-2 border-gray-700 ml-3 space-y-8 pb-2 mt-4">
                        <li className="pl-6 relative">
                            <span className="absolute -left-[9px] top-1 w-4 h-4 rounded-full bg-gray-600 border-2 border-gray-800"></span>
                            <strong className="text-white block text-base">1. Pre-Flop</strong>
                            <span className="text-gray-400 text-sm block mt-1">Everyone is dealt 2 hidden cards. The first round of betting happens here.</span>
                        </li>
                        <li className="pl-6 relative">
                            <span className="absolute -left-[9px] top-1 w-4 h-4 rounded-full bg-cyan-600 border-2 border-gray-800"></span>
                            <strong className="text-white block text-base">2. The Flop</strong>
                            <span className="text-gray-400 text-sm block mt-1">3 community cards are placed face up. Second round of betting. <span className="text-emerald-400 font-bold">Use Rule of 4 here.</span></span>
                        </li>
                        <li className="pl-6 relative">
                            <span className="absolute -left-[9px] top-1 w-4 h-4 rounded-full bg-cyan-500 border-2 border-gray-800"></span>
                            <strong className="text-white block text-base">3. The Turn</strong>
                            <span className="text-gray-400 text-sm block mt-1">A 4th community card is added. Third round of betting. <span className="text-emerald-400 font-bold">Use Rule of 2 here.</span></span>
                        </li>
                        <li className="pl-6 relative">
                            <span className="absolute -left-[9px] top-1 w-4 h-4 rounded-full bg-cyan-400 border-2 border-gray-800"></span>
                            <strong className="text-white block text-base">4. The River</strong>
                            <span className="text-gray-400 text-sm block mt-1">The 5th and final card is added. Final betting round. No more math for future cards.</span>
                        </li>
                    </ul>
                </div>
              </div>

              {/* SECTION 2: MASTERING POKER MATH (Expanded) */}
              <div className="bg-gradient-to-br from-gray-800 to-gray-900 border border-emerald-500/30 rounded-2xl p-6 md:p-8 shadow-xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
                
                <h3 className="text-2xl font-bold text-emerald-400 mb-6 flex items-center gap-3 border-b border-gray-700 pb-4 relative z-10">
                    <span className="text-3xl">🧮</span> Mastering Poker Math
                </h3>

                <div className="grid lg:grid-cols-2 gap-8 relative z-10">
                    
                    {/* LEFT SIDE: Pot Odds (The Price) */}
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 mb-2">
                            <span className="bg-emerald-500/20 text-emerald-300 font-bold px-3 py-1 rounded text-sm">CONCEPT 1</span>
                            <h4 className="text-xl font-bold text-white">Pot Odds (The Price)</h4>
                        </div>
                        <p className="text-gray-400 text-sm">
                            Pot Odds is just a fancy way of asking: <span className="text-white italic">"Is the reward worth the cost?"</span>
                        </p>
                        
                        <div className="bg-black/30 p-4 rounded-xl border border-gray-600/50">
                            <p className="font-mono text-sm text-center mb-3 text-gray-300">The Calculation</p>
                            <div className="flex flex-col sm:flex-row justify-center items-center gap-2 text-xs sm:text-sm md:text-base font-bold font-mono text-center">
                                <div className="text-red-400 bg-red-500/10 px-2.5 py-1 rounded">Amount to Call</div>
                                <div className="text-gray-500 rotate-90 sm:rotate-0">÷</div>
                                <div className="text-white bg-slate-800 px-2.5 py-1 rounded">(Total Pot + Your Call)</div>
                                <div className="text-gray-500 rotate-90 sm:rotate-0">=</div>
                                <div className="text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded">% Equity Needed</div>
                            </div>
                        </div>

                         <div className="bg-yellow-900/20 border border-yellow-700/30 p-4 rounded-lg text-sm text-yellow-100 leading-relaxed">
                            <strong className="block text-yellow-400 mb-2">💡 The "Pizza Slice" Logic:</strong>
                            Imagine a pizza costs <strong className="text-white">$200</strong> (Total Pot after you call).
                            <br/>
                            You are asked to pay <strong className="text-red-400">$50</strong> to get the whole pizza if you win.
                            <br/><br/>
                            $50 is exactly <strong>25%</strong> of $200.
                            <br/>
                            So, you need to win at least <strong>25% of the time</strong> to break even on this investment.
                        </div>
                    </div>

                    {/* RIGHT SIDE: Equity (The Chance) */}
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 mb-2">
                            <span className="bg-blue-500/20 text-blue-300 font-bold px-3 py-1 rounded text-sm">CONCEPT 2</span>
                            <h4 className="text-xl font-bold text-white">Rule of 4 & 2 (Equity)</h4>
                        </div>
                        <p className="text-gray-400 text-sm">
                            Do you have that 25% chance? Count your "Outs" (winning cards) and multiply.
                        </p>

                        {/* How to Count Outs Block */}
                        <div className="bg-gray-800 p-4 rounded-xl border border-gray-600 mb-6 shadow-inner">
                            <div className="flex justify-between items-center mb-3 border-b border-gray-700 pb-2">
                                <div className="flex items-center gap-2">
                                    <span className="text-2xl">🧠</span>
                                    <div>
                                        <strong className="text-emerald-300 text-sm block">How to Count "Outs"</strong>
                                        <span className="text-[10px] text-gray-400">Winning Cards Calculation</span>
                                    </div>
                                </div>
                                <span className="text-[10px] text-gray-500 bg-black/40 px-2 py-1 rounded border border-gray-700">deck has 52 cards</span>
                            </div>
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                                {/* 1. Flush Draw */}
                                <div className="bg-black/20 p-2.5 rounded border border-gray-700 hover:border-emerald-500/30 transition-colors">
                                    <div className="flex justify-between mb-1">
                                        <span className="text-white font-bold">1. Flush Draw</span>
                                        <span className="text-emerald-400 font-bold">9 Outs</span>
                                    </div>
                                    <div className="text-gray-500 text-[10px] mb-1 italic">You have 4 hearts. Need 1 more.</div>
                                    <div className="space-y-0.5 text-gray-400 font-mono bg-black/30 p-1.5 rounded">
                                        <div className="flex justify-between"><span>Total Hearts in Deck:</span> <span>13</span></div>
                                        <div className="flex justify-between text-red-400"><span>- Cards you see (4):</span> <span>-4</span></div>
                                        <div className="flex justify-between border-t border-gray-600 pt-0.5 mt-0.5 text-emerald-300 font-bold"><span>Remaining Hearts:</span> <span>9</span></div>
                                    </div>
                                </div>

                                {/* 2. Open Ended Straight */}
                                <div className="bg-black/20 p-2.5 rounded border border-gray-700 hover:border-emerald-500/30 transition-colors">
                                    <div className="flex justify-between mb-1">
                                        <span className="text-white font-bold">2. Open Straight</span>
                                        <span className="text-emerald-400 font-bold">8 Outs</span>
                                    </div>
                                    <div className="text-gray-500 text-[10px] mb-1 italic">Hand: 5-6-7-8. Need 4 or 9.</div>
                                    <div className="space-y-0.5 text-gray-400 font-mono bg-black/30 p-1.5 rounded">
                                        <div className="flex justify-between"><span>Total Fours in Deck:</span> <span>4</span></div>
                                        <div className="flex justify-between"><span>Total Nines in Deck:</span> <span>+4</span></div>
                                        <div className="flex justify-between border-t border-gray-600 pt-0.5 mt-0.5 text-emerald-300 font-bold"><span>Total Winners:</span> <span>8</span></div>
                                    </div>
                                </div>

                                {/* 3. Gutshot Straight */}
                                <div className="bg-black/20 p-2.5 rounded border border-gray-700 hover:border-emerald-500/30 transition-colors">
                                    <div className="flex justify-between mb-1">
                                        <span className="text-white font-bold">3. Gutshot</span>
                                        <span className="text-yellow-400 font-bold">4 Outs</span>
                                    </div>
                                    <div className="text-gray-500 text-[10px] mb-1 italic">Hand: 5-6-8-9. Need exactly 7.</div>
                                    <div className="space-y-0.5 text-gray-400 font-mono bg-black/30 p-1.5 rounded">
                                        <div className="flex justify-between"><span>Total Sevens in Deck:</span> <span>4</span></div>
                                        <div className="flex justify-between text-red-400"><span>- Sevens you have:</span> <span>0</span></div>
                                        <div className="flex justify-between border-t border-gray-600 pt-0.5 mt-0.5 text-emerald-300 font-bold"><span>Remaining Sevens:</span> <span>4</span></div>
                                    </div>
                                </div>

                                {/* 4. Overcards */}
                                <div className="bg-black/20 p-2.5 rounded border border-gray-700 hover:border-emerald-500/30 transition-colors">
                                    <div className="flex justify-between mb-1">
                                        <span className="text-white font-bold">4. Overcards</span>
                                        <span className="text-yellow-400 font-bold">6 Outs</span>
                                    </div>
                                    <div className="text-gray-500 text-[10px] mb-1 italic">Hand: A-K. Board: J-8-2.</div>
                                    <div className="space-y-0.5 text-gray-400 font-mono bg-black/30 p-1.5 rounded">
                                        <div className="flex justify-between"><span>Remaining Aces:</span> <span>3</span></div>
                                        <div className="flex justify-between"><span>Remaining Kings:</span> <span>+3</span></div>
                                        <div className="flex justify-between border-t border-gray-600 pt-0.5 mt-0.5 text-emerald-300 font-bold"><span>Total Winners:</span> <span>6</span></div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="bg-blue-900/20 p-3 rounded-xl border border-blue-500/30 text-center">
                                <div className="text-blue-300 font-bold text-xs uppercase mb-1">On The Flop</div>
                                <div className="text-2xl font-bold text-white mb-1">Outs x 4</div>
                                <div className="text-gray-400 text-[10px]">To see River</div>
                            </div>
                            <div className="bg-purple-900/20 p-3 rounded-xl border border-purple-500/30 text-center">
                                <div className="text-purple-300 font-bold text-xs uppercase mb-1">On The Turn</div>
                                <div className="text-2xl font-bold text-white mb-1">Outs x 2</div>
                                <div className="text-gray-400 text-[10px]">To see Showdown</div>
                            </div>
                        </div>

                        <div className="mt-4">
                            <h5 className="font-bold text-white text-sm mb-2">Common Draws Cheat Sheet:</h5>
                            <table className="w-full text-sm text-left">
                                <thead className="text-xs text-gray-500 uppercase bg-gray-900/50">
                                    <tr>
                                        <th className="px-3 py-2 rounded-tl-lg">Draw Type</th>
                                        <th className="px-3 py-2 text-center">Outs</th>
                                        <th className="px-3 py-2 text-right rounded-tr-lg">Flop Equity (x4)</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-700">
                                    <tr className="hover:bg-white/5">
                                        <td className="px-3 py-2">
                                            <span className="font-medium text-white block">Flush Draw</span>
                                            <span className="text-[10px] text-gray-400">4 cards of same suit. Need 1 more.</span>
                                        </td>
                                        <td className="px-3 py-2 text-gray-300 text-center">9</td>
                                        <td className="px-3 py-2 text-right text-emerald-400 font-bold">~36%</td>
                                    </tr>
                                    <tr className="hover:bg-white/5">
                                        <td className="px-3 py-2">
                                            <span className="font-medium text-white block">Open Ended Straight</span>
                                            <span className="text-[10px] text-gray-400">4 consecutive (e.g. 5-6-7-8). Can hit top or bottom.</span>
                                        </td>
                                        <td className="px-3 py-2 text-gray-300 text-center">8</td>
                                        <td className="px-3 py-2 text-right text-emerald-400 font-bold">~32%</td>
                                    </tr>
                                    <tr className="hover:bg-white/5">
                                        <td className="px-3 py-2">
                                            <span className="font-medium text-white block">Gutshot</span>
                                            <span className="text-[10px] text-gray-400">Missing middle card (e.g. 5-6-x-8-9). Need exactly a 7.</span>
                                        </td>
                                        <td className="px-3 py-2 text-gray-300 text-center">4</td>
                                        <td className="px-3 py-2 text-right text-emerald-400 font-bold">~16%</td>
                                    </tr>
                                    <tr className="hover:bg-white/5">
                                        <td className="px-3 py-2">
                                            <span className="font-medium text-white block">Overcards</span>
                                            <span className="text-[10px] text-gray-400">You hold cards higher than the board (AK vs J-4-2).</span>
                                        </td>
                                        <td className="px-3 py-2 text-gray-300 text-center">6</td>
                                        <td className="px-3 py-2 text-right text-emerald-400 font-bold">~24%</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                {/* THE GOLDEN RULE FOOTER */}
                <div className="mt-6 bg-gray-900 rounded-xl p-4 border border-emerald-500/50 flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left relative z-10">
                    <div>
                        <h4 className="text-emerald-400 font-bold uppercase tracking-wider text-sm">The Profit Formula</h4>
                        <p className="text-gray-300 text-sm">Compare your Equity to the Pot Odds.</p>
                    </div>
                    <div className="flex items-center gap-4 bg-black/40 px-6 py-2 rounded-lg border border-gray-700">
                        <div className="text-center">
                            <div className="text-xs text-gray-500">If Equity is</div>
                            <div className="text-emerald-400 font-bold text-xl">HIGHER</div>
                        </div>
                        <div className="text-2xl text-gray-600">→</div>
                        <div className="text-white font-bold text-lg bg-emerald-600 px-4 py-1 rounded shadow-lg uppercase">CALL</div>
                    </div>
                     <div className="flex items-center gap-4 bg-black/40 px-6 py-2 rounded-lg border border-gray-700 opacity-75">
                        <div className="text-center">
                            <div className="text-xs text-gray-500">If Equity is</div>
                            <div className="text-red-400 font-bold text-xl">LOWER</div>
                        </div>
                        <div className="text-2xl text-gray-600">→</div>
                        <div className="text-white font-bold text-lg bg-red-600 px-4 py-1 rounded shadow-lg uppercase">FOLD</div>
                    </div>
                </div>
              </div>

              {/* SECTION 3: STARTING HANDS & EXTRAS */}
              <div className="grid lg:grid-cols-2 gap-6">
                
                {/* Starting Hands Chart */}
                <div className="bg-gray-800/40 p-5 rounded-xl border border-gray-700/50">
                    <h3 className="text-lg font-bold text-purple-400 mb-4 border-b border-gray-700 pb-2 flex items-center gap-2">
                        <span>🚀</span> Starting Hands Guide (Pre-Flop)
                    </h3>
                    <div className="space-y-3 text-sm">
                        <div className="p-3 bg-purple-900/20 rounded-lg border border-purple-500/20">
                            <div className="flex justify-between items-center mb-1">
                                <span className="font-bold text-purple-200">Tier 1: Monsters</span>
                                <span className="text-xs bg-purple-500/20 text-purple-300 px-2 py-0.5 rounded">Raise / Re-Raise</span>
                            </div>
                            <span className="text-gray-400 tracking-wider">AA, KK, QQ, AKs, AKo</span>
                        </div>
                        <div className="p-3 bg-blue-900/20 rounded-lg border border-blue-500/20">
                            <div className="flex justify-between items-center mb-1">
                                <span className="font-bold text-blue-200">Tier 2: Strong</span>
                                <span className="text-xs bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded">Raise / Call</span>
                            </div>
                            <span className="text-gray-400 tracking-wider">JJ, TT, 99, AQs, AQo, KQs</span>
                        </div>
                        <div className="p-3 bg-green-900/20 rounded-lg border border-green-500/20">
                            <div className="flex justify-between items-center mb-1">
                                <span className="font-bold text-green-200">Tier 3: Speculative</span>
                                <span className="text-xs bg-green-500/20 text-green-300 px-2 py-0.5 rounded">Call (Cheaply) / Fold</span>
                            </div>
                            <span className="text-gray-400">Small Pairs (22-88), Suited Connectors (89s, JTs), Suited Aces (A2s-A5s).</span>
                        </div>
                        
                        {/* Notation Key */}
                        <div className="mt-4 pt-3 border-t border-gray-700/50 text-xs text-gray-500 space-y-2 bg-black/20 p-2 rounded">
                            <p className="uppercase font-bold text-gray-400 text-[10px] tracking-widest">Notation Key</p>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-1">
                                <div className="flex gap-2"><span className="text-white font-mono font-bold">"s" = Suited</span> <span className="text-gray-500">(e.g. A♥ 5♥)</span></div>
                                <div className="flex gap-2"><span className="text-white font-mono font-bold">"o" = Offsuit</span> <span className="text-gray-500">(e.g. A♥ K♣)</span></div>
                                <div className="col-span-1 md:col-span-2 flex gap-2"><span className="text-white font-mono font-bold">"A2s-A5s"</span> <span className="text-gray-500">= Ace w/ 2,3,4,5 (Suited)</span></div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Column: Position & Glossary */}
                <div className="space-y-6">
                    {/* Position Guide */}
                    <div className="bg-gray-800/40 p-5 rounded-xl border border-gray-700/50">
                        <h3 className="text-lg font-bold text-blue-400 mb-4 border-b border-gray-700 pb-2 flex items-center gap-2">
                            <span>📍</span> Position Guide
                        </h3>
                        <ul className="space-y-3 text-sm text-gray-300">
                            <li className="grid grid-cols-[3rem_1fr] gap-2 items-center">
                                <span className="font-bold text-red-400 bg-red-400/10 text-center py-1 rounded">EP</span> 
                                <span><strong className="text-white">Early Position:</strong> Act first. Play only top hands (Tier 1).</span>
                            </li>
                            <li className="grid grid-cols-[3rem_1fr] gap-2 items-center">
                                <span className="font-bold text-yellow-400 bg-yellow-400/10 text-center py-1 rounded">MP</span> 
                                <span><strong className="text-white">Middle Position:</strong> Can play Tier 1 & 2.</span>
                            </li>
                            <li className="grid grid-cols-[3rem_1fr] gap-2 items-center">
                                <span className="font-bold text-emerald-400 bg-emerald-400/10 text-center py-1 rounded">LP</span> 
                                <span><strong className="text-white">Late Position (Button):</strong> Act last. Best spot to bluff.</span>
                            </li>
                        </ul>
                    </div>

                    {/* Glossary */}
                    <div className="bg-gray-800/40 p-5 rounded-xl border border-gray-700/50 flex flex-col">
                        <h3 className="text-lg font-bold text-orange-400 mb-4 border-b border-gray-700 pb-2 flex items-center gap-2">
                            <span>📖</span> Key Terms
                        </h3>
                        <div className="overflow-y-auto pr-2 custom-scrollbar space-y-3 text-sm max-h-[200px]">
                            <div><span className="font-bold text-white">Nuts:</span> <span className="text-gray-400">Best possible hand.</span></div>
                            <div><span className="font-bold text-white">Tilt:</span> <span className="text-gray-400">Playing bad due to emotion.</span></div>
                            <div><span className="font-bold text-white">Donk Bet:</span> <span className="text-gray-400">Betting into aggressor out of position.</span></div>
                            <div><span className="font-bold text-white">C-Bet:</span> <span className="text-gray-400">Pre-flop raiser bets the flop.</span></div>
                            <div><span className="font-bold text-white">Implied Odds:</span> <span className="text-gray-400">Future winnings if you hit.</span></div>
                        </div>
                    </div>
                </div>
              </div>

            </div>
          )}

          {/* TAB 2: MY RULE BOOK */}
          {activeTab === 'ruleBook' && (
            <div className="animate-fade-in h-full flex flex-col items-center">
              <div className="text-center mb-8 max-w-lg">
                 <h3 className="text-2xl font-bold text-blue-300 mb-2">Coach's Notebook</h3>
                 <p className="text-gray-400 text-sm">
                   This is your personalized strategy guide. During the game or chat, 
                   if the Coach gives you a golden rule, it will appear here. 
                   You can also tell the coach <span className="text-white italic">"Save this rule"</span>.
                 </p>
              </div>

              {rules.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-12 border-2 border-dashed border-gray-700 rounded-2xl bg-gray-800/30 text-gray-500 w-full max-w-lg">
                  <span className="text-6xl mb-4 grayscale opacity-50">📓</span>
                  <p className="text-lg font-medium">Your notebook is empty.</p>
                  <p className="text-sm mt-2">Start playing to fill it up!</p>
                </div>
              ) : (
                <div className="space-y-4 w-full max-w-3xl">
                  {rules.map((rule, idx) => (
                    <div key={idx} className="flex items-start gap-5 p-5 bg-gradient-to-r from-blue-900/20 to-gray-900/40 border border-blue-800/30 rounded-xl shadow-lg hover:border-blue-500/30 transition-all">
                      <div className="flex-shrink-0 w-10 h-10 flex items-center justify-center bg-blue-500/20 rounded-full text-blue-300 font-bold border border-blue-500/30">
                        {idx + 1}
                      </div>
                      <p className="text-gray-100 text-base leading-relaxed pt-2 font-medium">{rule}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default CheatSheetModal;