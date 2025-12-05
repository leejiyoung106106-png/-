import React from 'react';
import WebcamController from './components/WebcamController';
import GameScene from './components/GameScene';
import { HUD, EndScreen } from './components/UI';

const App: React.FC = () => {
  return (
    <div className="relative w-full h-screen overflow-hidden bg-neutral-900">
      <WebcamController />
      <GameScene />
      <HUD />
      <EndScreen />
      
      {/* Instructional Overlay (Fades out when playing) */}
      <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 text-white/50 text-sm z-10 pointer-events-none">
        Pinch thumb & index finger to grab. Release to drop.
      </div>
    </div>
  );
};

export default App;