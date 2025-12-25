
import React, { useState, useEffect, useCallback } from 'react';
import { createDeck, shuffleDeck, drawCards } from './utils/pokerLogic';
import { GameStage, GameState, CardData, ChatMessage } from './types';
import Card from './components/Card';
import GameControls from './components/GameControls';
import CoachChat from './components/CoachChat';
import CheatSheetModal from './components/CheatSheetModal';
import { getCoachAdvice, sendChat } from './services/geminiService';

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
  handLog: []
};

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(INITIAL_STATE);
  const [isCheatSheetOpen, setIsCheatSheetOpen] = useState(false);

  const addChatMessage = (role: 'user' | 'model', text: string) => {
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
  };

  const addThumbRule = (rule?: string | null) => {
    if (rule) {
      setGameState(prev => {
        if (prev.thumbRules.includes(rule)) return prev;
        return { ...prev, thumbRules: [...prev.thumbRules, rule] };
      });
    }
  };

  const startNewHand = useCallback(() => {
    // Check for reload if busted
    if (gameState.playerChips <= 0 || gameState.aiChips <= 0) {
      setGameState(prev => ({
        ...prev,
        playerChips: INITIAL_CHIPS,
        aiChips: INITIAL_CHIPS
      }));
    }

    const newDeck = shuffleDeck(createDeck());
    const { drawn: playerHand, remaining: deckAfterPlayer } = drawCards(newDeck, 2);
    const { drawn: aiHand, remaining: deckAfterAI } = drawCards(deckAfterPlayer, 2);

    // Blinds Logic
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
      
      // Chips Logic
      playerChips: prev.playerChips - sb,
      aiChips: prev.aiChips - bb,
      playerBet: sb,
      aiBet: bb,
      pot: sb + bb,
      
      // Log Reset
      handLog: [
          `New Hand Started.`,
          `Player posts Small Blind $${sb}`,
          `Jax posts Big Blind $${bb}`
      ]
    }));
  }, [gameState.playerChips, gameState.aiChips]);

  // Initial load
  useEffect(() => {
    startNewHand();
    addChatMessage('model', "I'm your coach. You are Small Blind ($10). Jax is Big Blind ($20). Good luck!");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAIInteraction = async (action: string, nextStage: GameStage) => {
    setGameState(prev => ({ ...prev, isProcessing: true }));

    // Capture the state BEFORE processing response for the API call
    // We append the latest player action to the log for the AI context
    const currentLog = [...gameState.handLog, `Player Action: ${action}`];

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

    addChatMessage('model', response.feedback);
    addThumbRule(response.newRule);

    // Parse Jax's Action for Chips/Bets visualization
    let newAiChips = gameState.aiChips;
    let newAiBet = gameState.aiBet;
    let newPot = gameState.pot;
    let nextStateStage = nextStage;
    let winner = response.winner || null;

    const jaxActionLower = response.jaxAction.toLowerCase();
    
    // Log Jax's move
    const finalLog = [...currentLog, `Jax Reaction: ${response.jaxAction}`];

    if (jaxActionLower.includes("fold")) {
      nextStateStage = GameStage.GAME_OVER;
      winner = 'player';
    } else if (jaxActionLower.includes("call")) {
      // AI matches player's bet
      const callAmount = gameState.playerBet - gameState.aiBet;
      if (callAmount > 0) {
        newAiChips -= callAmount;
        newAiBet += callAmount;
        newPot += callAmount;
      }
    } else if (jaxActionLower.includes("raise")) {
      // Simple heuristic: if AI raises, assume they match call + Raise Amount (e.g. 50)
      const callAmount = gameState.playerBet - gameState.aiBet;
      const raiseAmount = 50; 
      const totalInput = callAmount + raiseAmount;
      
      newAiChips -= totalInput;
      newAiBet += totalInput;
      newPot += totalInput;
    }

    setGameState(prev => ({
      ...prev,
      feedback: response.feedback,
      jaxReaction: response.jaxAction,
      bluffMeter: Math.min(100, Math.max(0, prev.bluffMeter + response.bluffChange)),
      progress: Math.min(100, prev.progress + response.progressChange),
      isProcessing: false,
      stage: nextStateStage,
      pot: newPot,
      aiChips: newAiChips,
      aiBet: newAiBet,
      winner: winner,
      handLog: finalLog
    }));

    if (winner) {
      handleWinDistribution(winner, newPot);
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
            // Don't reset pot yet, we want to show it in the overlay
            playerBet: 0,
            aiBet: 0
        };
    });
  };

  const advanceGameStage = (currentStage: GameStage, deck: CardData[]) => {
    let cardsToDraw = 0;
    let nextStage = currentStage;

    switch (currentStage) {
      case GameStage.PRE_FLOP:
        cardsToDraw = 3;
        nextStage = GameStage.FLOP;
        break;
      case GameStage.FLOP:
        cardsToDraw = 1;
        nextStage = GameStage.TURN;
        break;
      case GameStage.TURN:
        cardsToDraw = 1;
        nextStage = GameStage.RIVER;
        break;
      case GameStage.RIVER:
        nextStage = GameStage.SHOWDOWN;
        break;
    }

    let newCommunity = [...gameState.communityCards];
    let remainingDeck = [...deck];

    if (cardsToDraw > 0) {
      const result = drawCards(remainingDeck, cardsToDraw);
      newCommunity = [...newCommunity, ...result.drawn];
      remainingDeck = result.remaining;
    }

    return { nextStage, newCommunity, remainingDeck };
  };

  // --- ACTIONS ---

  const handleFold = async () => {
    setGameState(prev => ({ 
        ...prev, 
        isProcessing: true,
        handLog: [...prev.handLog, "Player Folds"]
    }));

    const response = await getCoachAdvice(
      gameState.playerHand, gameState.aiHand, gameState.communityCards, 
      "Fold", gameState.pot, gameState.stage, gameState.bluffMeter, gameState.chatHistory,
      gameState.playerChips, gameState.aiChips, gameState.playerBet, gameState.aiBet,
      [...gameState.handLog, "Player Folds"]
    );
    
    addChatMessage('model', response.feedback);
    addThumbRule(response.newRule);

    setGameState(prev => ({
      ...prev,
      stage: GameStage.GAME_OVER,
      feedback: response.feedback,
      jaxReaction: "Jax wins by fold.",
      winner: 'jax',
      isProcessing: false
    }));
    handleWinDistribution('jax', gameState.pot);
  };

  const handleCheckCall = async () => {
    const callCost = gameState.aiBet - gameState.playerBet;
    const isCheck = callCost === 0;
    const actionText = isCheck ? "Player Checks" : `Player Calls $${callCost}`;
    
    const newPlayerChips = gameState.playerChips - callCost;
    const newPlayerBet = gameState.playerBet + callCost;
    const newPot = gameState.pot + callCost;

    const { nextStage, newCommunity, remainingDeck } = advanceGameStage(gameState.stage, gameState.deck);
    
    // Create intermediate log for state update
    const updatedLog = [...gameState.handLog, actionText];
    if (nextStage !== gameState.stage) {
        updatedLog.push(`--- Dealing ${nextStage} ---`);
    }

    setGameState(prev => ({
        ...prev,
        playerChips: newPlayerChips,
        pot: newPot,
        deck: remainingDeck,
        communityCards: newCommunity,
        playerBet: nextStage !== prev.stage ? 0 : newPlayerBet,
        aiBet: nextStage !== prev.stage ? 0 : gameState.aiBet, 
        handLog: updatedLog
    }));
    
    if (nextStage === GameStage.SHOWDOWN) {
       await handleAIInteraction("Check/Call (Showdown)", nextStage);
    } else {
       await handleAIInteraction(actionText, nextStage);
    }
  };

  const handleRaise = async () => {
    const callCost = gameState.aiBet - gameState.playerBet;
    const raiseAmt = 50;
    const totalInput = callCost + raiseAmt;
    const actionText = `Player Raises to $${gameState.playerBet + totalInput}`;

    const newPlayerChips = gameState.playerChips - totalInput;
    const newPlayerBet = gameState.playerBet + totalInput;
    const newPot = gameState.pot + totalInput;

    setGameState(prev => ({
        ...prev,
        isProcessing: true,
        playerChips: newPlayerChips,
        playerBet: newPlayerBet,
        pot: newPot,
        handLog: [...prev.handLog, actionText]
    }));

    const response = await getCoachAdvice(
      gameState.playerHand, gameState.aiHand, gameState.communityCards,
      actionText, newPot, gameState.stage, gameState.bluffMeter, gameState.chatHistory,
      newPlayerChips, gameState.aiChips, newPlayerBet, gameState.aiBet,
      [...gameState.handLog, actionText]
    );

    addChatMessage('model', response.feedback);
    addThumbRule(response.newRule);

    let winner = response.winner || null;
    let nextStage = gameState.stage;
    let newAiChips = gameState.aiChips;
    let newAiBet = gameState.aiBet;
    let finalPot = newPot;
    let finalLog = [...gameState.handLog, actionText, `Jax Reaction: ${response.jaxAction}`];
    
    const jaxActionLower = response.jaxAction.toLowerCase();
    
    if (jaxActionLower.includes("fold")) {
        nextStage = GameStage.GAME_OVER;
        winner = 'player';
    } else if (jaxActionLower.includes("call")) {
        const aiCallCost = newPlayerBet - gameState.aiBet;
        newAiChips -= aiCallCost;
        newAiBet += aiCallCost;
        finalPot += aiCallCost;
        
        const advanced = advanceGameStage(gameState.stage, gameState.deck);
        nextStage = advanced.nextStage;
        if(nextStage !== gameState.stage) finalLog.push(`--- Dealing ${nextStage} ---`);

        setGameState(prev => ({
           ...prev,
           communityCards: advanced.newCommunity,
           deck: advanced.remainingDeck,
           playerBet: 0,
           aiBet: 0
        }));
        newAiBet = 0; 
    }

    setGameState(prev => ({
        ...prev,
        feedback: response.feedback,
        jaxReaction: response.jaxAction,
        stage: nextStage,
        pot: finalPot,
        aiChips: newAiChips === prev.aiChips ? newAiChips : (nextStage !== prev.stage ? 0 : newAiBet), 
        winner: winner,
        isProcessing: false,
        handLog: finalLog
    }));

    if (winner) handleWinDistribution(winner, finalPot);
  };
  
  const handleUserChat = async (text: string) => {
    addChatMessage('user', text);
    setGameState(prev => ({ ...prev, isProcessing: true }));
    const context = `Hand: ${gameState.playerHand.map(c=>c.rank+c.suit)}, Stage: ${gameState.stage}, Pot: ${gameState.pot}, Hand History: ${gameState.handLog.join(', ')}`;
    const response = await sendChat(gameState.chatHistory, text, context);
    addChatMessage('model', response.text);
    addThumbRule(response.newRule);
    setGameState(prev => ({ ...prev, isProcessing: false }));
  };

  // SVG Chip Icon for consistent use
  const PokerChipIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 text-yellow-500 drop-shadow-sm">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" fill="gold" fillOpacity="0.2" />
      <circle cx="12" cy="12" r="6" stroke="currentColor" strokeWidth="1" strokeDasharray="2 2" />
      <text x="12" y="16" textAnchor="middle" fontSize="10" fontWeight="bold" fill="currentColor">$</text>
    </svg>
  );

  const isPlayerTurn = !gameState.isProcessing && gameState.stage !== GameStage.GAME_OVER;
  const isJaxTurn = gameState.isProcessing && gameState.stage !== GameStage.GAME_OVER;

  return (
    <div className="flex h-screen w-full bg-[#0f0f11] text-gray-100 overflow-hidden font-inter selection:bg-indigo-500 selection:text-white">
      
      {/* Sidebar - Left (Desktop Only) */}
      <div className="w-72 flex-shrink-0 bg-[#0a0a0c] border-r border-gray-800 flex flex-col p-4 space-y-4 shadow-xl z-30 h-full relative hidden lg:flex">
         <div className="flex-none space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-black text-indigo-400 tracking-tight">THE SENSEI</h1>
              <p className="text-xs text-gray-500 font-medium">Minimalist Poker Trainer</p>
            </div>
            <button onClick={() => setIsCheatSheetOpen(true)} className="text-gray-500 hover:text-white transition-colors bg-gray-800/50 hover:bg-gray-700 p-2 rounded-lg border border-gray-700">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 0 0 6 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 0 1 6 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 0 1 6-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0 0 18 18a8.967 8.967 0 0 0-6 2.292m0-14.25v14.25" /></svg>
            </button>
          </div>
          
          <div className="bg-gray-900/50 p-3 rounded-lg border border-gray-800">
             <div className="flex justify-between text-xs font-bold mb-1 text-gray-400">
               <span>Trust Meter</span>
               <span className={`${gameState.bluffMeter < 30 ? 'text-rose-400' : 'text-blue-400'}`}>{gameState.bluffMeter}%</span>
             </div>
             <div className="w-full bg-gray-800 rounded-full h-1.5 overflow-hidden">
                <div className={`h-full rounded-full transition-all duration-500 ${gameState.bluffMeter < 30 ? 'bg-rose-500' : 'bg-blue-500'}`} style={{ width: `${gameState.bluffMeter}%` }}></div>
             </div>
          </div>

          <div className="bg-gray-900/80 rounded-lg p-3 border border-gray-800 shadow-sm">
              <h2 className="text-xs font-bold text-rose-400 mb-1 uppercase tracking-wide">Jax Says</h2>
               <p className="text-sm text-gray-300 italic leading-snug">"{gameState.jaxReaction}"</p>
          </div>
        </div>
        <div className="flex-1 min-h-0">
          <CoachChat messages={gameState.chatHistory} onSendMessage={handleUserChat} isProcessing={gameState.isProcessing} />
        </div>
      </div>

      {/* Main Game Area */}
      <div className="flex-1 relative flex flex-col items-center justify-center p-2 bg-[#121214]">
        
        {/* Background Texture */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_#1a1f2e_0%,_#0d0e12_100%)] opacity-100"></div>

        {/* POKER TABLE SURFACE */}
        {/* Updated to Green Gradient Spotlight */}
        <div className="relative w-full max-w-5xl h-[70vh] md:h-[80vh] rounded-[3rem] md:rounded-[8rem] border-[10px] border-[#1e1e24] shadow-[inset_0_0_80px_rgba(0,0,0,0.6),0_20px_50px_rgba(0,0,0,0.5)] bg-[radial-gradient(circle_at_center,_#358f50_0%,_#064e3b_100%)] flex flex-col items-center justify-between py-6 px-4 z-10 overflow-hidden">
            
            {/* Felt Texture - increased opacity for well-lit feel */}
            <div className="absolute inset-0 opacity-20 bg-[url('https://www.transparenttextures.com/patterns/felt.png')] pointer-events-none mix-blend-overlay"></div>
            
            {/* --- OPPONENT (JAX) --- */}
            <div className={`flex flex-col items-center relative transition-all duration-500 ${isJaxTurn ? 'scale-105 opacity-100' : 'opacity-80 scale-100'}`}>
              
              {/* Avatar + Stack */}
              <div className="flex flex-col items-center mb-2">
                 <div className={`w-14 h-14 md:w-16 md:h-16 rounded-full bg-gray-800 border-2 flex items-center justify-center text-2xl shadow-lg relative z-20 ${isJaxTurn ? 'border-rose-500 shadow-rose-500/20' : 'border-gray-600'}`}>
                    🤖
                    {isJaxTurn && <div className="absolute -right-1 -top-1 w-3 h-3 bg-rose-500 rounded-full animate-ping"></div>}
                 </div>
                 <div className="mt-1 bg-gray-900/80 px-2 py-0.5 rounded text-[10px] md:text-xs font-mono text-gray-400 border border-gray-700 flex gap-1">
                   <span>STACK:</span> <span className="text-white font-bold">${gameState.aiChips}</span>
                 </div>
              </div>

              {/* Hand & Bet */}
              <div className="relative">
                 {/* Cards */}
                 <div className="flex justify-center -space-x-12 hover:space-x-1 transition-all duration-300">
                     <div className="transform -rotate-6 origin-bottom-right">
                        <Card hidden={gameState.stage !== GameStage.SHOWDOWN && gameState.stage !== GameStage.GAME_OVER} card={gameState.aiHand[0]} />
                     </div>
                     <div className="transform rotate-6 origin-bottom-left">
                        <Card hidden={gameState.stage !== GameStage.SHOWDOWN && gameState.stage !== GameStage.GAME_OVER} card={gameState.aiHand[1]} />
                     </div>
                 </div>

                 {/* Jax Bet Bubble */}
                 {gameState.aiBet > 0 && (
                    <div className="absolute top-1/2 -right-16 md:-right-24 transform -translate-y-1/2 flex items-center animate-fade-in-up">
                        <div className="bg-gray-900 border border-rose-500/50 text-white px-3 py-1 rounded-full shadow-lg flex items-center gap-1.5">
                            <span className="text-rose-400 text-[10px] font-bold uppercase mr-1">Bet</span>
                            <span className="font-mono font-bold text-sm md:text-base">${gameState.aiBet}</span>
                        </div>
                    </div>
                 )}
              </div>
            </div>

            {/* --- CENTER AREA (BOARD & POT) --- */}
            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 flex flex-col items-center z-10 w-full max-w-lg">
              
              {/* Floating Pot Pill - Enhanced contrast for green table */}
              <div className="mb-3 animate-fade-in-down">
                <div className="bg-black/80 backdrop-blur-md border border-yellow-500/30 px-4 py-1.5 rounded-full shadow-xl flex items-center gap-2">
                    <span className="text-lg">💰</span>
                    <span className="text-yellow-500 text-[10px] font-bold uppercase tracking-wider">Pot</span>
                    <span className="text-white font-mono font-bold text-base md:text-lg">${gameState.pot}</span>
                </div>
              </div>

              {/* Community Cards Container - Darker bg for contrast */}
              <div className="flex space-x-1 md:space-x-2 p-2 bg-black/30 rounded-2xl border border-white/5 shadow-inner">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Card key={i} card={gameState.communityCards[i]} className={!gameState.communityCards[i] ? "opacity-10 scale-95 grayscale" : "scale-100"} />
                ))}
              </div>
            </div>

            {/* --- PLAYER (HERO) --- */}
            <div className={`flex flex-col items-center relative transition-all duration-500 ${isPlayerTurn ? 'scale-105 opacity-100' : 'opacity-90 scale-100'}`}>
               
               {/* Hand & Bet */}
               <div className="relative mb-3">
                 {/* Cards */}
                 <div className="flex justify-center -space-x-12 hover:space-x-1 transition-all duration-300">
                     <div className="transform -rotate-6 origin-bottom-right shadow-xl">
                        <Card card={gameState.playerHand[0]} />
                     </div>
                     <div className="transform rotate-6 origin-bottom-left shadow-xl">
                        <Card card={gameState.playerHand[1]} />
                     </div>
                 </div>

                 {/* Player Bet Bubble */}
                 {gameState.playerBet > 0 && (
                    <div className="absolute top-1/2 -right-16 md:-right-24 transform -translate-y-1/2 flex items-center animate-fade-in-up">
                        <div className="bg-gray-900 border border-blue-500/50 text-white px-3 py-1 rounded-full shadow-lg flex items-center gap-1.5">
                            <span className="text-blue-400 text-[10px] font-bold uppercase mr-1">Bet</span>
                            <span className="font-mono font-bold text-sm md:text-base">${gameState.playerBet}</span>
                        </div>
                    </div>
                 )}
               </div>

               {/* Avatar + Stack */}
               <div className="flex flex-col items-center">
                 <div className={`w-14 h-14 md:w-16 md:h-16 rounded-full bg-gray-800 border-2 flex items-center justify-center text-2xl shadow-lg relative z-20 ${isPlayerTurn ? 'border-blue-500 shadow-blue-500/20' : 'border-gray-600'}`}>
                      😎
                      {isPlayerTurn && <div className="absolute -left-1 -top-1 w-3 h-3 bg-blue-500 rounded-full animate-ping"></div>}
                 </div>
                 <div className="mt-1 bg-gray-900/80 px-2 py-0.5 rounded text-[10px] md:text-xs font-mono text-gray-400 border border-gray-700 flex gap-1">
                   <span>STACK:</span> <span className="text-white font-bold">${gameState.playerChips}</span>
                 </div>
               </div>
            </div>
        </div>

        {/* Controls Overlay */}
        <div className="fixed bottom-6 z-50 w-full flex justify-center pointer-events-none">
           <div className="pointer-events-auto scale-90 md:scale-100 origin-bottom">
             {!gameState.winner && (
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
             )}
             {gameState.isProcessing && (
               <div className="mt-4 bg-gray-900/90 text-white px-6 py-2 rounded-full border border-indigo-500/50 shadow-lg text-sm flex items-center gap-2">
                 <div className="w-2 h-2 bg-indigo-500 rounded-full animate-pulse"></div> Coach is analyzing...
               </div>
             )}
           </div>
        </div>

        {/* Winner Overlay (Minimalist) */}
        {gameState.winner && (
            <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in p-4">
                <div className="bg-[#1a1f2e] p-8 rounded-3xl border border-gray-700 shadow-2xl text-center max-w-lg w-full relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-indigo-500 to-transparent"></div>
                    
                    <div className="text-6xl mb-4 filter drop-shadow-md">
                        {gameState.winner === 'player' ? '🎉' : gameState.winner === 'jax' ? '💀' : '🤝'}
                    </div>
                    <h2 className="text-3xl font-black text-white mb-2 tracking-tight">
                        {gameState.winner === 'player' ? 'VICTORY' : gameState.winner === 'jax' ? 'DEFEAT' : 'SPLIT POT'}
                    </h2>
                    <p className="text-indigo-300 font-mono text-lg mb-6">Pot Won: ${gameState.pot}</p>

                    <div className="bg-gray-900/50 p-4 rounded-xl border border-gray-800 mb-6 text-left">
                         <div className="flex items-center gap-2 mb-2">
                            <span className="text-lg">👨‍🏫</span>
                            <span className="text-indigo-400 font-bold text-xs uppercase tracking-wider">Coach's Feedback</span>
                         </div>
                         <p className="text-gray-300 text-sm leading-relaxed">
                            {gameState.feedback}
                         </p>
                    </div>

                    <button onClick={startNewHand} className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 px-6 rounded-xl shadow-lg transition-transform active:scale-95">
                        Next Hand
                    </button>
                </div>
            </div>
        )}

      </div>
      
      <CheatSheetModal isOpen={isCheatSheetOpen} onClose={() => setIsCheatSheetOpen(false)} rules={gameState.thumbRules} />
    </div>
  );
};

export default App;
