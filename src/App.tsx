import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, RotateCcw, Info, ChevronDown } from 'lucide-react';
import { CardData, GameState, Suit, Rank, Turn } from './types';
import { createDeck, shuffleDeck, getSuitSymbol, getSuitColor } from './constants';
import Card from './components/Card';
import SuitSelector from './components/SuitSelector';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>({
    deck: [],
    discardPile: [],
    playerHand: [],
    aiHand: [],
    currentTurn: 'player',
    status: 'dealing',
    winner: null,
    activeSuit: null,
  });

  const [showSuitSelector, setShowSuitSelector] = useState(false);
  const [message, setMessage] = useState("Welcome to Crazy Eights!");

  const initGame = useCallback(() => {
    const fullDeck = shuffleDeck(createDeck());
    const playerHand = fullDeck.splice(0, 8);
    const aiHand = fullDeck.splice(0, 8);
    const firstDiscard = fullDeck.pop()!;
    
    setGameState({
      deck: fullDeck,
      discardPile: [firstDiscard],
      playerHand,
      aiHand,
      currentTurn: 'player',
      status: 'playing',
      winner: null,
      activeSuit: firstDiscard.suit,
    });

    if (firstDiscard.rank === Rank.EIGHT) {
      setShowSuitSelector(true);
      setMessage("First card is an 8! Choose a starting suit.");
    } else {
      setMessage("Your turn! Match the suit or rank.");
    }
  }, []);

  useEffect(() => {
    initGame();
  }, [initGame]);

  const checkWinner = (state: GameState) => {
    if (state.playerHand.length === 0) return 'player';
    if (state.aiHand.length === 0) return 'ai';
    return null;
  };

  const isEight = (card: CardData) => card.rank === Rank.EIGHT || String(card.rank) === '8';

  const isPlayable = useCallback((card: CardData) => {
    if (gameState.status !== 'playing') return false;
    const topCard = gameState.discardPile[gameState.discardPile.length - 1];
    if (!topCard) return false;

    // 8 is always playable in Crazy Eights
    if (isEight(card)) return true;

    // Otherwise must match active suit or rank of top card
    return card.suit === gameState.activeSuit || card.rank === topCard.rank;
  }, [gameState.discardPile, gameState.activeSuit, gameState.status]);

  const playCard = (card: CardData, turn: Turn) => {
    if (gameState.status !== 'playing' || gameState.currentTurn !== turn || showSuitSelector) return;
    
    // Double check playability for player
    if (turn === 'player' && !isPlayable(card)) return;

    const newHand = (turn === 'player' ? gameState.playerHand : gameState.aiHand).filter(c => c.id !== card.id);
    const newDiscardPile = [...gameState.discardPile, card];
    
    // If it's an 8, the turn stays with the current player until they choose a suit
    const nextTurn = isEight(card) ? turn : (turn === 'player' ? 'ai' : 'player');
    
    const newState: GameState = {
      ...gameState,
      discardPile: newDiscardPile,
      [turn === 'player' ? 'playerHand' : 'aiHand']: newHand,
      currentTurn: nextTurn,
      activeSuit: isEight(card) ? gameState.activeSuit : card.suit,
    };

    const winner = checkWinner(newState);
    if (winner) {
      setGameState({ ...newState, status: 'gameOver', winner });
      setMessage(winner === 'player' ? "You Win! 🎉" : "AI Wins! 🤖");
      return;
    }

    if (isEight(card)) {
      if (turn === 'player') {
        setGameState(newState);
        setShowSuitSelector(true);
        setMessage("Crazy Eight! Choose a new suit.");
      } else {
        // AI chooses a suit (most frequent suit in hand)
        const suitCounts: Record<string, number> = {};
        newState.aiHand.forEach(c => {
          suitCounts[c.suit] = (suitCounts[c.suit] || 0) + 1;
        });
        const bestSuit = (Object.keys(suitCounts).sort((a, b) => suitCounts[b] - suitCounts[a])[0] as Suit) || Suit.HEARTS;
        
        setGameState({
          ...newState,
          activeSuit: bestSuit,
          currentTurn: 'player'
        });
        setMessage(`AI played an 8 and chose ${bestSuit}!`);
      }
    } else {
      setGameState(newState);
      setMessage(nextTurn === 'player' ? "Your turn!" : "AI is thinking...");
    }
  };

  const drawCard = (turn: Turn) => {
    if (gameState.status !== 'playing' || gameState.currentTurn !== turn || showSuitSelector) return;
    
    let currentDeck = [...gameState.deck];
    let currentDiscard = [...gameState.discardPile];

    // Recycle discard pile if deck is empty
    if (currentDeck.length === 0) {
      if (currentDiscard.length <= 1) {
        setGameState(prev => ({ ...prev, currentTurn: turn === 'player' ? 'ai' : 'player' }));
        setMessage("No cards left to draw! Skipping turn.");
        return;
      }
      
      const topCard = currentDiscard.pop()!;
      currentDeck = shuffleDeck(currentDiscard);
      currentDiscard = [topCard];
      setMessage("Shuffling discard pile into new deck...");
    }

    const drawnCard = currentDeck.pop()!;
    const newHand = [...(turn === 'player' ? gameState.playerHand : gameState.aiHand), drawnCard];
    
    // Check if drawn card is playable immediately
    const canPlayDrawn = (card: CardData) => {
      const topCard = currentDiscard[currentDiscard.length - 1];
      if (isEight(card)) return true;
      return card.suit === gameState.activeSuit || card.rank === topCard.rank;
    };

    if (canPlayDrawn(drawnCard)) {
      setGameState({
        ...gameState,
        deck: currentDeck,
        discardPile: currentDiscard,
        [turn === 'player' ? 'playerHand' : 'aiHand']: newHand,
      });
      setMessage(turn === 'player' ? "You drew a playable card!" : "AI drew a card.");
      // For AI, we let the useEffect handle playing it in the next cycle
      // For player, they can now click it
    } else {
      setGameState({
        ...gameState,
        deck: currentDeck,
        discardPile: currentDiscard,
        [turn === 'player' ? 'playerHand' : 'aiHand']: newHand,
        currentTurn: turn === 'player' ? 'ai' : 'player'
      });
      setMessage(turn === 'player' ? "You drew a card. No match." : "AI drew a card.");
    }
  };

  // AI Logic
  useEffect(() => {
    if (gameState.status === 'playing' && gameState.currentTurn === 'ai' && !showSuitSelector) {
      const timer = setTimeout(() => {
        const playableCards = gameState.aiHand.filter(isPlayable);
        if (playableCards.length > 0) {
          const cardToPlay = playableCards[Math.floor(Math.random() * playableCards.length)];
          playCard(cardToPlay, 'ai');
        } else {
          // If AI has no playable cards, it must draw
          drawCard('ai');
        }
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [gameState.currentTurn, gameState.status, gameState.aiHand.length, gameState.deck.length, showSuitSelector, isPlayable]);

  const handleSuitSelect = (suit: Suit) => {
    setGameState(prev => {
      const isInitialEight = prev.discardPile.length === 1 && prev.discardPile[0].rank === Rank.EIGHT;
      return {
        ...prev,
        activeSuit: suit,
        currentTurn: isInitialEight ? 'player' : 'ai'
      };
    });
    setShowSuitSelector(false);
    setMessage(`Suit changed to ${suit}.`);
  };

  const restartGame = () => {
    setShowSuitSelector(false);
    initGame();
  };

  const topDiscard = gameState.discardPile[gameState.discardPile.length - 1];

  return (
    <div className="min-h-screen bg-emerald-900 text-white font-sans overflow-hidden flex flex-col">
      {/* Header */}
      <header className="p-4 flex justify-between items-center bg-black/20 backdrop-blur-md border-b border-white/10">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center shadow-lg">
            <span className="font-bold text-xl">8</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight">Crazy Eights</h1>
        </div>
        <div className="flex items-center gap-4">
          <button 
            onClick={restartGame}
            className="p-2 hover:bg-white/10 rounded-full transition-colors"
            title="Restart Game"
          >
            <RotateCcw size={20} />
          </button>
          <div className="px-3 py-1 bg-white/10 rounded-full text-sm font-medium">
            Cards Left: {gameState.deck.length}
          </div>
        </div>
      </header>

      {/* Main Game Area */}
      <main className="flex-1 relative p-4 flex flex-col items-center justify-between max-w-6xl mx-auto w-full">
        
        {/* AI Hand */}
        <div className="w-full flex flex-col items-center gap-2">
          <div className="flex items-center gap-2 text-sm text-white/60 mb-2">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
            AI Opponent ({gameState.aiHand.length} cards)
          </div>
          <div className="flex -space-x-12 sm:-space-x-16 overflow-visible">
            {gameState.aiHand.map((card, index) => (
              <Card 
                key={card.id} 
                card={card} 
                isFaceUp={false} 
                className="transform hover:translate-y-2 transition-transform"
              />
            ))}
          </div>
        </div>

        {/* Center Area: Deck and Discard Pile */}
        <div className="flex items-center gap-8 sm:gap-16 my-8">
          {/* Draw Pile */}
          <div className="flex flex-col items-center gap-2">
            <div className="relative">
              {gameState.deck.length > 0 && (
                <div className="absolute -top-1 -left-1 w-full h-full bg-indigo-900 rounded-lg translate-x-1 translate-y-1"></div>
              )}
              <Card 
                isFaceUp={false} 
                onClick={() => drawCard('player')}
                isPlayable={gameState.currentTurn === 'player' && gameState.status === 'playing'}
                className="shadow-2xl"
              />
            </div>
            <span className="text-xs font-bold uppercase tracking-widest text-white/40">Draw</span>
          </div>

          {/* Discard Pile */}
          <div className="flex flex-col items-center gap-2">
            <div className="relative">
              <AnimatePresence mode="popLayout">
                {topDiscard && (
                  <Card 
                    key={topDiscard.id}
                    card={topDiscard} 
                    layoutId={topDiscard.id}
                    className="shadow-2xl"
                  />
                )}
              </AnimatePresence>
              {gameState.activeSuit && topDiscard?.rank === Rank.EIGHT && (
                <div className="absolute -top-4 -right-4 w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-lg border-2 border-indigo-500">
                  <span className={`text-xl ${getSuitColor(gameState.activeSuit)}`}>
                    {getSuitSymbol(gameState.activeSuit)}
                  </span>
                </div>
              )}
            </div>
            <span className="text-xs font-bold uppercase tracking-widest text-white/40">Discard</span>
          </div>
        </div>

        {/* Status Message */}
        <div className="mb-4 text-center">
          <motion.p 
            key={message}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-lg font-semibold bg-black/30 px-6 py-2 rounded-full backdrop-blur-sm border border-white/10"
          >
            {message}
          </motion.p>
          {gameState.activeSuit && (
            <div className="mt-2 flex items-center justify-center gap-2 text-sm">
              <span className="text-white/60">Current Suit:</span>
              <span className={`font-bold ${getSuitColor(gameState.activeSuit)} bg-white px-2 py-0.5 rounded`}>
                {getSuitSymbol(gameState.activeSuit)} {gameState.activeSuit.toUpperCase()}
              </span>
            </div>
          )}
        </div>

        {/* Player Hand */}
        <div className="w-full flex flex-col items-center gap-4">
          <div className="flex -space-x-8 sm:-space-x-12 overflow-x-auto pb-8 px-4 max-w-full no-scrollbar">
            {gameState.playerHand.map((card) => (
              <Card 
                key={card.id} 
                card={card} 
                isPlayable={gameState.currentTurn === 'player' && !showSuitSelector && isPlayable(card)}
                onClick={() => playCard(card, 'player')}
                layoutId={card.id}
              />
            ))}
          </div>
          <div className="flex items-center gap-2 text-sm text-white/60">
            <span className="w-2 h-2 rounded-full bg-green-500"></span>
            Your Hand ({gameState.playerHand.length} cards)
          </div>
        </div>
      </main>

      {/* Modals */}
      <AnimatePresence>
        {showSuitSelector && (
          <SuitSelector onSelect={handleSuitSelect} />
        )}

        {gameState.status === 'gameOver' && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md"
          >
            <div className="text-center p-8">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', damping: 12 }}
                className="mb-6 inline-block p-6 bg-yellow-500 rounded-full shadow-2xl shadow-yellow-500/20"
              >
                <Trophy size={64} className="text-white" />
              </motion.div>
              <h2 className="text-5xl font-black mb-2 tracking-tight">
                {gameState.winner === 'player' ? "VICTORY!" : "DEFEAT"}
              </h2>
              <p className="text-xl text-white/60 mb-8">
                {gameState.winner === 'player' ? "You cleared all your cards!" : "The AI beat you this time."}
              </p>
              <button 
                onClick={restartGame}
                className="px-8 py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl font-bold text-xl shadow-xl transition-all hover:scale-105 active:scale-95 flex items-center gap-3 mx-auto"
              >
                <RotateCcw size={24} />
                Play Again
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <style dangerouslySetInnerHTML={{ __html: `
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}} />
    </div>
  );
};

export default App;
