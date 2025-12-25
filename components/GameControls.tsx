import React from 'react';
import { GameStage } from '../types';

interface GameControlsProps {
  onFold: () => void;
  onCheckCall: () => void;
  onRaise: () => void;
  onNextHand: () => void;
  stage: GameStage;
  disabled: boolean;
  playerBet: number;
  aiBet: number;
}

const GameControls: React.FC<GameControlsProps> = ({ 
  onFold, 
  onCheckCall, 
  onRaise, 
  onNextHand, 
  stage, 
  disabled,
  playerBet,
  aiBet 
}) => {
  const isGameOver = stage === GameStage.GAME_OVER || stage === GameStage.SHOWDOWN;
  
  // Calculate Call Cost
  const callCost = Math.max(0, aiBet - playerBet);
  const isCheck = callCost === 0;

  if (isGameOver) {
    return (
      <div className="flex justify-center mt-8 relative z-50">
        <button
          onClick={onNextHand}
          disabled={disabled}
          className="bg-emerald-500 hover:bg-emerald-400 text-white font-black text-2xl py-4 px-12 rounded-full shadow-[0_0_20px_rgba(16,185,129,0.5)] transform transition hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed border-4 border-emerald-300"
        >
          Next Hand ➔
        </button>
      </div>
    );
  }

  return (
    <div className="flex justify-center gap-6 mt-8 relative z-50">
      <button
        onClick={onFold}
        disabled={disabled}
        className="bg-red-600 hover:bg-red-500 text-white font-bold text-xl py-4 px-10 rounded-2xl shadow-xl border-b-4 border-red-800 transform transition active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Fold
      </button>
      <button
        onClick={onCheckCall}
        disabled={disabled}
        className="bg-amber-500 hover:bg-amber-400 text-white font-bold text-xl py-4 px-10 rounded-2xl shadow-xl border-b-4 border-amber-700 transform transition active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed min-w-[160px]"
      >
        {isCheck ? "Check" : `Call $${callCost}`}
      </button>
      <button
        onClick={onRaise}
        disabled={disabled}
        className="bg-blue-600 hover:bg-blue-500 text-white font-bold text-xl py-4 px-10 rounded-2xl shadow-xl border-b-4 border-blue-800 transform transition active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Raise (+50)
      </button>
    </div>
  );
};

export default GameControls;