import React from 'react';
import { CardData } from '../types';

interface CardProps {
  card?: CardData;
  hidden?: boolean;
  className?: string;
}

const Card: React.FC<CardProps> = ({ card, hidden, className = "" }) => {
  // New Minimalist Dimensions:
  // Mobile: w-11 h-16 (~44px x 64px)
  // Desktop: w-16 h-22 (~64px x 88px)
  
  if (hidden) {
    return (
      <div className={`w-11 h-16 md:w-16 md:h-22 bg-indigo-900 rounded-xl border border-indigo-300/30 shadow-md flex items-center justify-center transform transition-transform duration-300 ${className}`}>
        <div className="w-full h-full bg-[url('https://www.transparenttextures.com/patterns/diagmonds-light.png')] opacity-10 rounded-xl"></div>
        <div className="absolute text-xl md:text-2xl text-indigo-200 opacity-40">♠</div>
      </div>
    );
  }

  if (!card) {
    // Empty slot placeholder - subtle ghost outline
    return (
      <div className={`w-11 h-16 md:w-16 md:h-22 border border-dashed border-white/10 rounded-xl bg-white/5 shadow-inner ${className}`}></div>
    );
  }

  const isRed = card.suit === '♥' || card.suit === '♦';

  return (
    <div className={`relative w-11 h-16 md:w-16 md:h-22 bg-gray-100 rounded-xl shadow-lg flex flex-col items-center justify-between p-1 md:p-1.5 select-none transform hover:-translate-y-1 transition-transform duration-300 ring-1 ring-black/5 ${className}`}>
      {/* Top Left Rank */}
      <div className={`self-start text-xs md:text-sm font-bold leading-none ${isRed ? 'text-rose-500' : 'text-slate-800'} card-font pl-0.5 pt-0.5`}>
        {card.rank}
      </div>

      {/* Center Suit */}
      <div className={`absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-2xl md:text-3xl ${isRed ? 'text-rose-500' : 'text-slate-800'}`}>
        {card.suit}
      </div>

      {/* Bottom Right Rank (Inverted) */}
      <div className={`self-end text-xs md:text-sm font-bold leading-none rotate-180 ${isRed ? 'text-rose-500' : 'text-slate-800'} card-font pr-0.5 pb-0.5`}>
        {card.rank}
      </div>
    </div>
  );
};

export default Card;