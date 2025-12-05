import React, { useEffect, useState } from 'react';
import { useStore } from '../store';
import { generateCompliment } from '../services/gemini';

export const HUD = () => {
  const timeLeft = useStore(state => state.timeLeft);
  const score = useStore(state => state.score);
  const resetGame = useStore(state => state.resetGame);
  const decrementTime = useStore(state => state.decrementTime);
  const isPlaying = useStore(state => state.isPlaying);

  useEffect(() => {
    const timer = setInterval(() => {
      decrementTime();
    }, 1000);
    return () => clearInterval(timer);
  }, [decrementTime]);

  if (!isPlaying) return null;

  return (
    <div className="absolute top-0 left-0 w-full p-6 flex justify-between items-start z-20 pointer-events-none">
      <div className="glass px-6 py-3 rounded-xl text-white">
        <div className="text-sm uppercase tracking-wider opacity-70">Score</div>
        <div className="text-4xl font-bold">{score} / 10</div>
      </div>
      
      <div className="glass px-6 py-3 rounded-xl text-white flex flex-col items-center">
         <div className="text-sm uppercase tracking-wider opacity-70">Time</div>
         <div className={`text-4xl font-bold ${timeLeft < 10 ? 'text-red-400' : 'text-white'}`}>
           {timeLeft}s
         </div>
      </div>

      <button 
        onClick={resetGame}
        className="glass pointer-events-auto px-4 py-2 rounded-lg hover:bg-white/20 transition-colors text-white font-bold"
      >
        Restart ↻
      </button>
    </div>
  );
};

export const EndScreen = () => {
  const isPlaying = useStore(state => state.isPlaying);
  const items = useStore(state => state.items);
  const score = useStore(state => state.score);
  const resetGame = useStore(state => state.resetGame);
  const [message, setMessage] = useState<string>("Loading praise...");

  useEffect(() => {
    if (!isPlaying && items.length > 0) {
      setMessage("Thinking...");
      generateCompliment(score, 10).then(setMessage);
    }
  }, [isPlaying, score, items.length]);

  if (isPlaying) return null;

  // Initial load state check
  if (items.length === 0) return (
      <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80">
        <button onClick={resetGame} className="bg-white text-black px-8 py-4 rounded-full text-2xl font-bold hover:scale-105 transition-transform">
          Start Game
        </button>
      </div>
  );

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="glass p-12 rounded-3xl text-center max-w-md w-full animate-fade-in-up">
        <h1 className="text-5xl font-bold text-white mb-2">Time's Up!</h1>
        <div className="text-8xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-red-500 mb-6">
          {score}
        </div>
        <p className="text-xl text-white/90 mb-8 font-medium leading-relaxed">
          {message}
        </p>
        <button 
          onClick={resetGame}
          className="bg-white text-black px-8 py-3 rounded-full font-bold text-lg hover:bg-gray-200 transition-colors shadow-lg"
        >
          Play Again
        </button>
      </div>
    </div>
  );
};