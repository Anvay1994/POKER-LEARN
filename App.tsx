
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createDeck, shuffleDeck, drawCards } from './utils/pokerLogic';
import { GameStage, GameState, CardData, ChatMessage } from './types';
import Card from './components/Card';
import GameControls from './components/GameControls';
import CoachChat from './components/CoachChat';
import CheatSheetModal from './components/CheatSheetModal';
import { getCoachAdvice, sendChat, getHandAnalysis } from './services/geminiService';
import InteractivePotOdds from './components/InteractivePotOdds';

const INITIAL_CHIPS = 1000;
const SMALL_BLIND = 10;
const BIG_BLIND = 20;

const INITIAL_STATE: GameState = {
  deck: [],
  playerHand: [],
  aiHand: [],
  communityCards: [],
  pot: 0,
  stage: GameStage.PRE_FLOP,
  progress: 0,
  bluffMeter: 50,
  feedback: "Waiting for action...",
  chatHistory: [],
  thumbRules: [
    "Position is power: Play tighter when acting early.",
    "Don't bluff calling stations."
  ],
  isProcessing: false,
  jaxReaction: "Jax is waiting.",
  playerChips: INITIAL_CHIPS,
  aiChips: INITIAL_CHIPS,
  playerBet: 0,
  aiBet: 0,
  winner: null,
  handLog: [],
  isHandEvaluated: false
};

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(INITIAL_STATE);
  const [isCheatSheetOpen, setIsCheatSheetOpen] = useState(false);
  const [isCoachChatOpen, setIsCoachChatOpen] = useState(false);
  const [showOddsTooltip, setShowOddsTooltip] = useState(false);
  const chatScrollRef = useRef<HTMLDivElement>(null);

  const addChatMessage = useCallback((role: 'user' | 'model', text: string) => {
    const newMessage: ChatMessage = {
      id: Date.now().toString() + Math.random().toString(),
      role,
      text,
      timestamp: Date.now()
    };
    setGameState(prev => ({
      ...prev,
      chatHistory: [...prev.chatHistory, newMessage]
    }));
  }, []);

  const addThumbRule = useCallback((rule?: string | null) => {
    if (rule) {
      setGameState(prev => {
        if (prev.thumbRules.includes(rule)) return prev;
        return { ...prev, thumbRules: [...prev.thumbRules, rule] };
      });
    }
  }, []);

  const startNewHand = useCallback(() => {
    const newDeck = shuffleDeck(createDeck());
    const { drawn: playerHand, remaining: deckAfterPlayer } = drawCards(newDeck, 2);
    const { drawn: aiHand, remaining: deckAfterAI } = drawCards(deckAfterPlayer, 2);

    const sb = SMALL_BLIND;
    const bb = BIG_BLIND;

    setGameState(prev => ({
      ...prev,
      deck: deckAfterAI,
      playerHand,
      aiHand,
      communityCards: [],
      stage: GameStage.PRE_FLOP,
      feedback: "New hand dealt.",
      jaxReaction: "Jax posts Big Blind ($20).",
      isProcessing: false,
      winner: null,
      playerChips: prev.playerChips - sb,
      aiChips: prev.aiChips - bb,
      playerBet: sb,
      aiBet: bb,
      pot: sb + bb,
      isHandEvaluated: false,
      handLog: [
          `New Hand Started.`,
          `Player posts Small Blind $${sb}`,
          `Jax posts Big Blind $${bb}`
      ]
    }));
  }, []);

  useEffect(() => {
    startNewHand();
    addChatMessage('model', "I'm your coach. You are Small Blind ($10). Jax is Big Blind ($20). Good luck!");
    if (window.innerWidth >= 768) {
      setIsCoachChatOpen(true);
    }
  }, [startNewHand, addChatMessage]);

  useEffect(() => {
    const evaluateHand = async () => {
      if ((gameState.stage === GameStage.SHOWDOWN || gameState.stage === GameStage.GAME_OVER) && !gameState.isHandEvaluated) {
        setGameState(prev => ({ ...prev, isHandEvaluated: true, isProcessing: true }));
        const analysis = await getHandAnalysis(
          gameState.playerHand,
          gameState.aiHand,
          gameState.communityCards,
          gameState.pot,
          gameState.stage,
          gameState.handLog
        );
        addChatMessage('model', analysis.feedback);
        if (analysis.newRule) {
          addThumbRule(analysis.newRule);
        }
        setGameState(prev => ({ ...prev, isProcessing: false }));
      }
    };
    evaluateHand();
  }, [gameState.stage, gameState.isHandEvaluated, gameState.playerHand, gameState.aiHand, gameState.communityCards, gameState.pot, gameState.handLog, addChatMessage, addThumbRule]);

  // Close pot odds tooltip when hand ends
  useEffect(() => {
    const isActionActive = gameState.stage !== GameStage.SHOWDOWN && gameState.stage !== GameStage.GAME_OVER;
    if (!isActionActive) {
      setShowOddsTooltip(false);
    }
  }, [gameState.stage]);

  const advanceGameStage = useCallback(() => {
    setGameState(prev => {
      if (prev.stage === GameStage.SHOWDOWN || prev.stage === GameStage.GAME_OVER) {
        return prev;
      }

      let cardsToDraw = 0;
      let nextStage = prev.stage;
      
      switch (prev.stage) {
        case GameStage.PRE_FLOP: cardsToDraw = 3; nextStage = GameStage.FLOP; break;
        case GameStage.FLOP: cardsToDraw = 1; nextStage = GameStage.TURN; break;
        case GameStage.TURN: cardsToDraw = 1; nextStage = GameStage.RIVER; break;
        case GameStage.RIVER: nextStage = GameStage.SHOWDOWN; break;
      }

      let newCommunity = [...prev.communityCards];
      let remainingDeck = [...prev.deck];
      if (cardsToDraw > 0) {
        const result = drawCards(remainingDeck, cardsToDraw);
        newCommunity = [...newCommunity, ...result.drawn];
        remainingDeck = result.remaining;
      }

      // De-duplicate community cards by suit + rank to prevent duplicate cards
      const uniqueCommunity: CardData[] = [];
      const seen = new Set<string>();
      for (const card of newCommunity) {
        const key = `${card.rank}${card.suit}`;
        if (!seen.has(key)) {
          seen.add(key);
          uniqueCommunity.push(card);
        }
      }

      // Strictly limit community cards length to what's expected for nextStage
      let expectedCount = 0;
      if (nextStage === GameStage.FLOP) expectedCount = 3;
      else if (nextStage === GameStage.TURN) expectedCount = 4;
      else if (nextStage === GameStage.RIVER || nextStage === GameStage.SHOWDOWN) expectedCount = 5;

      if (uniqueCommunity.length > expectedCount) {
        uniqueCommunity.splice(expectedCount);
      }

      return {
        ...prev,
        communityCards: uniqueCommunity,
        deck: remainingDeck,
        stage: nextStage,
        playerBet: 0,
        aiBet: 0,
        handLog: [...prev.handLog, `--- ${nextStage} ---`]
      };
    });
  }, []);

  const handleAIInteraction = async (action: string) => {
    setGameState(prev => ({ ...prev, isProcessing: true }));
    const currentLog = [...gameState.handLog, `Player Action: ${action}`];

    try {
      const response = await getCoachAdvice(
        gameState.playerHand,
        gameState.aiHand,
        gameState.communityCards,
        action,
        gameState.pot,
        gameState.stage,
        gameState.bluffMeter,
        gameState.chatHistory,
        gameState.playerChips,
        gameState.aiChips,
        gameState.playerBet,
        gameState.aiBet,
        currentLog
      );

      if (response.feedback && response.feedback.trim() !== "") {
        addChatMessage('model', response.feedback);
      }
      addThumbRule(response.newRule);

      const jaxActionLower = response.jaxAction.toLowerCase();
      const finalLog = [...currentLog, `Jax Reaction: ${response.jaxAction}`];
      let shouldAdvanceStage = false;

      setGameState(prev => {
        let newAiChips = prev.aiChips;
        let newAiBet = prev.aiBet;
        let newPot = prev.pot;
        let nextStateStage = prev.stage;
        let winner = response.winner || null;

        if (jaxActionLower.includes("fold")) {
          nextStateStage = GameStage.GAME_OVER;
          winner = 'player';
        } else if (jaxActionLower.includes("call") || jaxActionLower.includes("check")) {
          const callAmount = prev.playerBet - prev.aiBet;
          if (callAmount > 0) {
            newAiChips -= callAmount;
            newAiBet += callAmount;
            newPot += callAmount;
          }
          shouldAdvanceStage = true;
        } else if (jaxActionLower.includes("raise")) {
          const callAmount = prev.playerBet - prev.aiBet;
          const raiseAmount = 50; 
          const totalInput = Math.max(0, callAmount) + raiseAmount;
          newAiChips -= totalInput;
          newAiBet += totalInput;
          newPot += totalInput;
          // Street doesn't advance, player must respond
        }

        return {
          ...prev,
          feedback: response.feedback,
          jaxReaction: response.jaxAction,
          bluffMeter: Math.min(100, Math.max(0, prev.bluffMeter + response.bluffChange)),
          progress: Math.min(100, prev.progress + response.progressChange),
          pot: newPot,
          aiChips: newAiChips,
          aiBet: newAiBet,
          winner: winner,
          handLog: finalLog
        };
      });

      // Advance stage outside setGameState to avoid React Strict Mode duplicate side effects
      if (shouldAdvanceStage) {
        setTimeout(() => advanceGameStage(), 1000);
      }

      if (response.winner) {
        handleWinDistribution(response.winner, gameState.pot);
      }
    } catch (error) {
      console.error("Game Loop Error:", error);
      addChatMessage('model', "I'm having trouble reading the table right now. Let's just check/call and see the next card.");
      // Fallback state update to unblock UI
      setGameState(prev => ({ ...prev, isProcessing: false }));
    } finally {
      setGameState(prev => ({ ...prev, isProcessing: false }));
    }
  };

  const handleWinDistribution = (winner: 'player' | 'jax' | 'split', potAmount: number) => {
    setGameState(prev => {
        let pChips = prev.playerChips;
        let aChips = prev.aiChips;
        if (winner === 'player') pChips += potAmount;
        else if (winner === 'jax') aChips += potAmount;
        else { pChips += potAmount / 2; aChips += potAmount / 2; }
        return {
            ...prev,
            playerChips: pChips,
            aiChips: aChips,
            playerBet: 0,
            aiBet: 0,
            stage: GameStage.GAME_OVER
        };
    });
  };

  const handleFold = () => {
    handleWinDistribution('jax', gameState.pot);
    setGameState(prev => ({ 
      ...prev, 
      stage: GameStage.GAME_OVER, 
      winner: 'jax',
      jaxReaction: "Jax scoops the pot."
    }));
  };

  const handleCheckCall = () => {
    const callCost = Math.max(0, gameState.aiBet - gameState.playerBet);
    setGameState(prev => ({
      ...prev,
      playerChips: prev.playerChips - callCost,
      playerBet: prev.playerBet + callCost,
      pot: prev.pot + callCost
    }));
    handleAIInteraction(callCost === 0 ? "Check" : `Call $${callCost}`);
  };

  const handleRaise = () => {
    const raiseAmount = 50;
    const callCost = Math.max(0, gameState.aiBet - gameState.playerBet);
    const totalInput = callCost + raiseAmount;
    
    setGameState(prev => ({
      ...prev,
      playerChips: prev.playerChips - totalInput,
      playerBet: prev.playerBet + totalInput,
      pot: prev.pot + totalInput
    }));
    handleAIInteraction(`Raise to $${gameState.playerBet + totalInput}`);
  };

  const handleSendMessage = async (text: string) => {
    addChatMessage('user', text);
    setGameState(prev => ({ ...prev, isProcessing: true }));
    
    try {
      const context = `Hand: ${gameState.playerHand.map(c => c.rank+c.suit).join(',')}, Board: ${gameState.communityCards.map(c => c.rank+c.suit).join(',')}, Stage: ${gameState.stage}, Pot: $${gameState.pot}`;
      const response = await sendChat(gameState.chatHistory, text, context);
      
      addChatMessage('model', response.text);
      if (response.newRule) addThumbRule(response.newRule);
    } catch (error) {
      addChatMessage('model', "I missed that. Focus on the cards.");
    } finally {
      setGameState(prev => ({ ...prev, isProcessing: false }));
    }
  };

  // Pot Odds calculation
  const callAmount = Math.max(0, gameState.aiBet - gameState.playerBet);
  const pot = gameState.pot;
  const isActionActive = gameState.stage !== GameStage.SHOWDOWN && gameState.stage !== GameStage.GAME_OVER;

  const getPotOdds = () => {
    if (callAmount === 0) {
      return {
        percent: 0,
        ratio: "0:1",
        label: "Free to Check",
        description: "You don't need to put in any chips to stay in the hand right now. You can check or match for free!",
        advice: "Checking is 100% free. If you have a drawing hand, check to see the next card!"
      };
    }
    const totalPotAfterCall = pot + callAmount;
    const percent = Math.round((callAmount / totalPotAfterCall) * 100);
    const ratioVal = callAmount > 0 ? pot / callAmount : 0;
    const ratio = `${ratioVal.toFixed(1)}:1`;
    return {
      percent,
      ratio,
      label: `${percent}% (${ratio})`,
      description: `To call Jax's bet, you must risk $${callAmount} to win a total pot of $${totalPotAfterCall}.`,
      advice: `To make this call profitable, your hand needs at least ${percent}% equity (chance of winning). If your chance of winning is higher than ${percent}%, you should call!`
    };
  };

  const potOdds = getPotOdds();

  return (
    <div className="flex flex-col h-full w-full bg-[#0f1115] text-white overflow-hidden font-sans">
      {/* Navigation Header */}
      <header className="h-14 bg-gray-900 border-b border-gray-800 flex items-center justify-between px-3 sm:px-4 z-40 shrink-0">
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="w-8 h-8 bg-indigo-600 rounded flex items-center justify-center font-black text-white italic">S</div>
          <div className="flex flex-col">
            <h1 className="font-extrabold text-xs sm:text-sm tracking-tighter uppercase leading-none">The Poker Sensei</h1>
            <a href="https://bodhiark.com" target="_blank" rel="noopener noreferrer" className="text-[9px] text-gray-500 hover:text-indigo-400 transition-colors mt-0.5">by Bodhiark</a>
          </div>
        </div>
        
        <div className="flex items-center gap-2 sm:gap-4">
          <div className="flex flex-col items-end">
             <span className="text-[9px] sm:text-[10px] text-gray-500 uppercase font-bold leading-none">Your Chips</span>
             <span className="text-emerald-400 font-black text-sm sm:text-lg leading-none">${gameState.playerChips}</span>
          </div>
          <div className="h-8 w-px bg-gray-800"></div>
          <button 
            onClick={() => setIsCheatSheetOpen(true)}
            className="bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-400 px-2 sm:px-3 py-1.5 rounded-lg text-[10px] sm:text-xs font-bold uppercase tracking-wider sm:tracking-widest transition-all cursor-pointer"
          >
            Cheat Sheet
          </button>
          <button 
            onClick={() => setIsCoachChatOpen(!isCoachChatOpen)}
            className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-[10px] sm:text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
              isCoachChatOpen 
                ? 'bg-blue-600 text-white shadow-lg ring-2 ring-blue-400/20' 
                : 'bg-blue-600/20 hover:bg-blue-600/40 text-blue-400'
            }`}
          >
            Coach
          </button>
        </div>
      </header>

      <main className="flex-1 flex w-full overflow-hidden relative">
        {/* Game Area */}
        <div className="flex-1 flex flex-col items-center justify-start lg:justify-center p-2 sm:p-4 md:p-8 bg-[radial-gradient(circle_at_center,_#1a1d24_0%,_#0f1115_100%)] overflow-y-auto overflow-x-hidden custom-scrollbar">
          
          <div className="w-full max-w-2xl flex flex-col items-center my-4 lg:my-auto gap-y-4 sm:gap-y-6 md:gap-y-8 py-2">
            {/* AI Area (Jax) */}
            <div className="flex flex-col items-center relative w-full max-w-lg mt-12 sm:mt-16 mb-8 sm:mb-10 md:mb-12">
              {/* Reaction Bubble */}
              <div className={`absolute -top-14 sm:-top-16 md:-top-20 left-1/2 -translate-x-1/2 bg-white text-gray-900 px-3.5 py-2 sm:px-4 sm:py-2 rounded-2xl text-xs sm:text-sm font-extrabold shadow-2xl transition-all duration-500 z-10 text-center max-w-[280px] sm:max-w-xs md:max-w-md break-words border-2 border-indigo-400/30 ${gameState.isProcessing ? 'opacity-50 scale-95' : 'opacity-100 scale-100'}`}>
                {gameState.jaxReaction}
                <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 border-l-8 border-l-transparent border-r-8 border-r-transparent border-t-8 border-t-white"></div>
              </div>

              <div className="flex items-center gap-3 sm:gap-6 mt-2">
                 <div className="relative">
                   <div className="w-12 h-12 md:w-16 md:h-16 rounded-full bg-indigo-900 border-2 border-indigo-400 shadow-[0_0_15px_rgba(129,140,248,0.3)] flex items-center justify-center text-2xl md:text-3xl overflow-hidden">
                     👤
                   </div>
                   <div className="absolute -bottom-1 -right-1 bg-gray-900 border border-gray-700 rounded px-1.5 text-[8px] sm:text-[10px] font-bold text-gray-400">JAX</div>
                 </div>
                 
                 <div className="flex gap-1.5 sm:gap-2">
                   <Card hidden={gameState.stage !== GameStage.SHOWDOWN && gameState.stage !== GameStage.GAME_OVER} card={gameState.aiHand[0]} className="rotate-[-5deg]" />
                   <Card hidden={gameState.stage !== GameStage.SHOWDOWN && gameState.stage !== GameStage.GAME_OVER} card={gameState.aiHand[1]} className="rotate-[5deg]" />
                 </div>

                 <div className="flex flex-col min-w-[60px]">
                    <span className="text-gray-500 text-[8px] sm:text-[10px] uppercase font-bold">Stack</span>
                    <span className="text-white font-black text-base sm:text-xl leading-none">${gameState.aiChips}</span>
                    {gameState.aiBet > 0 && <span className="text-rose-400 text-[10px] sm:text-xs font-bold mt-1">Bet: ${gameState.aiBet}</span>}
                 </div>
              </div>

              {/* Trust Meter */}
              <div className="w-40 sm:w-48 h-1.5 bg-gray-800 rounded-full mt-3 sm:mt-4 overflow-hidden relative">
                 <div 
                   className="h-full bg-gradient-to-r from-red-500 via-yellow-500 to-green-500 transition-all duration-1000"
                   style={{ width: `${gameState.bluffMeter}%` }}
                 />
                 <span className="absolute inset-0 flex items-center justify-center text-[7px] sm:text-[8px] font-bold uppercase tracking-tighter text-white mix-blend-difference">
                   Jax Trust Level: {gameState.bluffMeter}%
                 </span>
              </div>
            </div>

            {/* Table Center */}
            <div className="w-full max-w-xl h-36 sm:h-44 md:h-48 bg-emerald-950/20 rounded-[32px] sm:rounded-[48px] md:rounded-[100px] border-2 md:border-4 border-emerald-900/20 flex flex-col items-center justify-center relative shadow-inner p-2 sm:p-4">
               <div className="absolute -top-5 sm:-top-6 flex flex-col sm:flex-row items-center gap-1.5 sm:gap-2 z-30">
                 <div className="bg-emerald-500 text-emerald-950 px-4 py-0.5 sm:px-6 sm:py-1 rounded-full font-black text-sm sm:text-lg shadow-xl ring-4 ring-emerald-500/20 whitespace-nowrap">
                   POT: ${gameState.pot}
                 </div>

                 {isActionActive && (
                   <div className="relative">
                     <button
                       type="button"
                       onClick={() => setShowOddsTooltip(!showOddsTooltip)}
                       className="bg-slate-900 border border-slate-700 hover:border-indigo-500 text-indigo-400 hover:text-white px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full text-[10px] sm:text-xs font-bold shadow-lg transition-all flex items-center gap-1 sm:gap-1.5 cursor-pointer ring-4 ring-indigo-500/10 whitespace-nowrap"
                     >
                       <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse"></span>
                       <span>Pot Odds: {potOdds.label}</span>
                       <span className="w-3.5 h-3.5 rounded-full bg-slate-800 text-[8px] sm:text-[10px] flex items-center justify-center text-slate-400 font-extrabold font-mono">i</span>
                     </button>

                     {showOddsTooltip && (
                       <>
                         <div 
                           className="fixed inset-0 bg-black/40 backdrop-blur-[1px] z-[9998]"
                           onClick={(e) => { e.stopPropagation(); setShowOddsTooltip(false); }}
                         />
                         <InteractivePotOdds 
                           playerHand={gameState.playerHand}
                           communityCards={gameState.communityCards}
                           stage={gameState.stage}
                           userProgress={gameState.progress}
                           currentPot={pot}
                           actualCallAmount={callAmount}
                           onClose={() => setShowOddsTooltip(false)}
                         />
                       </>
                     )}
                   </div>
                 )}
               </div>
               
               <div className="flex gap-1.5 sm:gap-2.5 md:gap-3.5 scale-90 sm:scale-100 flex-row flex-nowrap justify-center items-center min-h-[64px] md:min-h-[88px] transition-all duration-300">
                 {[...Array(5)].map((_, i) => {
                   const card = gameState.communityCards[i];
                   return (
                     <Card 
                       key={i} 
                       card={card} 
                       className={card ? "" : "opacity-30 hover:opacity-30 hover:translate-y-0"}
                     />
                   );
                 })}
               </div>

               {/* Live Game Status Ticker */}
               <div className="mt-2.5 sm:mt-3 text-[10px] sm:text-xs text-emerald-400 font-bold uppercase tracking-wider bg-black/40 px-3.5 py-1 sm:py-1.5 rounded-full border border-emerald-500/10 max-w-[90%] text-center truncate shadow-inner">
                 📢 {gameState.feedback}
               </div>
            </div>

            {/* Player Area */}
            <div className="flex flex-col items-center w-full max-w-lg">
               <div className="flex items-center gap-3 sm:gap-6 mb-2 sm:mb-4">
                  {/* Player Avatar (Austin) */}
                  <div className="relative">
                    <div className="w-12 h-12 md:w-16 md:h-16 rounded-full bg-emerald-900 border-2 border-emerald-400 shadow-[0_0_15px_rgba(52,211,153,0.3)] flex items-center justify-center text-2xl md:text-3xl overflow-hidden">
                      😎
                    </div>
                    <div className="absolute -bottom-1 -right-1 bg-gray-900 border border-gray-700 rounded px-1.5 text-[8px] sm:text-[10px] font-bold text-gray-400">AUSTIN</div>
                  </div>

                  <div className="flex gap-1.5 sm:gap-2">
                    <Card card={gameState.playerHand[0]} className="rotate-[-3deg] hover:scale-110" />
                    <Card card={gameState.playerHand[1]} className="rotate-[3deg] hover:scale-110" />
                  </div>

                  <div className="flex flex-col min-w-[70px]">
                     <span className="text-gray-500 text-[8px] sm:text-[10px] uppercase font-bold">Stack</span>
                     <span className="text-white font-black text-base sm:text-xl leading-none">${gameState.playerChips}</span>
                     {gameState.playerBet > 0 && <span className="text-blue-400 text-[10px] sm:text-xs font-bold mt-1">Bet: ${gameState.playerBet}</span>}
                  </div>
               </div>

               <GameControls 
                 onFold={handleFold}
                 onCheckCall={handleCheckCall}
                 onRaise={handleRaise}
                 onNextHand={startNewHand}
                 stage={gameState.stage}
                 disabled={gameState.isProcessing}
                 playerBet={gameState.playerBet}
                 aiBet={gameState.aiBet}
               />
            </div>
          </div>
        </div>

        {/* Coach Chat Backdrop (Mobile/Tablet) */}
        {isCoachChatOpen && (
          <button 
            type="button"
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[9990] lg:hidden transition-opacity duration-300 cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              setIsCoachChatOpen(false);
            }}
            aria-label="Close Coach"
          />
        )}

        {/* Coach Chat Sidebar / Slideout */}
        <div className={`
          absolute lg:relative inset-y-0 right-0 z-[9991] lg:z-10
          w-full max-w-[340px] sm:max-w-sm lg:max-w-none lg:w-80 xl:w-96
          bg-gray-950/95 lg:bg-gray-900/80 backdrop-blur-xl shrink-0
          transition-all duration-300 ease-in-out flex flex-col shadow-2xl lg:shadow-none
          ${isCoachChatOpen 
            ? 'translate-x-0 opacity-100 border-l border-gray-800' 
            : 'translate-x-full lg:translate-x-0 lg:w-0 lg:max-w-0 lg:overflow-hidden lg:border-l-0 opacity-0 pointer-events-none'
          }
        `}>
          <div className="flex-1 flex flex-col h-full overflow-hidden w-full">
            <CoachChat 
              messages={gameState.chatHistory} 
              onSendMessage={handleSendMessage} 
              isProcessing={gameState.isProcessing} 
              onClose={() => setIsCoachChatOpen(false)}
            />
          </div>
        </div>
      </main>

      <CheatSheetModal 
        isOpen={isCheatSheetOpen} 
        onClose={() => setIsCheatSheetOpen(false)} 
        rules={gameState.thumbRules} 
      />
    </div>
  );
};

export default App;
