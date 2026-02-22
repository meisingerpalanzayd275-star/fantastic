import React from 'react';
import { motion } from 'motion/react';
import { CardData, Suit } from '../types';
import { getSuitColor, getSuitSymbol } from '../constants';

interface CardProps {
  card?: CardData;
  isFaceUp?: boolean;
  onClick?: () => void;
  isPlayable?: boolean;
  className?: string;
  layoutId?: string;
}

const Card: React.FC<CardProps> = ({ 
  card, 
  isFaceUp = true, 
  onClick, 
  isPlayable = false,
  className = "",
  layoutId
}) => {
  if (isFaceUp && !card) return null;

  return (
    <motion.div
      layoutId={layoutId}
      whileHover={isPlayable ? { y: -20, scale: 1.05 } : {}}
      whileTap={isPlayable ? { scale: 0.95 } : {}}
      onClick={isPlayable ? onClick : undefined}
      className={`
        relative w-20 h-28 sm:w-24 sm:h-36 rounded-lg shadow-lg
        flex flex-col items-center justify-center border-2
        ${isFaceUp ? 'bg-white border-slate-200' : 'bg-indigo-800 border-indigo-900'}
        ${isPlayable ? 'cursor-pointer ring-4 ring-yellow-400 ring-opacity-50' : 'cursor-default'}
        ${className}
      `}
    >
      {isFaceUp && card ? (
        <>
          <div className={`absolute top-1 left-2 font-bold text-lg ${getSuitColor(card.suit)}`}>
            {card.rank}
          </div>
          <div className={`text-4xl ${getSuitColor(card.suit)}`}>
            {getSuitSymbol(card.suit)}
          </div>
          <div className={`absolute bottom-1 right-2 font-bold text-lg rotate-180 ${getSuitColor(card.suit)}`}>
            {card.rank}
          </div>
        </>
      ) : (
        <div className="w-full h-full flex items-center justify-center p-2">
          <div className="w-full h-full border-2 border-indigo-400 border-dashed rounded-md flex items-center justify-center">
             <span className="text-indigo-300 font-bold text-xl opacity-50">8</span>
          </div>
        </div>
      )}
    </motion.div>
  );
};

export default Card;
