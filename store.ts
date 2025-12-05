import { create } from 'zustand';
import * as THREE from 'three';

export enum ItemType {
  CUBE = 'CUBE',
  SPHERE = 'SPHERE',
  CONE = 'CONE'
}

export interface GameItem {
  id: string;
  type: ItemType;
  position: THREE.Vector3;
  targetPos: THREE.Vector3; // Initial position to return to if dropped
  isGrabbed: boolean;
  isMatched: boolean;
  rotation: THREE.Euler;
}

interface Particle {
  id: number;
  position: THREE.Vector3;
  color: string;
  createdAt: number;
}

interface GameState {
  isPlaying: boolean;
  score: number;
  timeLeft: number;
  items: GameItem[];
  particles: Particle[];
  cursorPos: { x: number; y: number; z: number }; // Normalized 0-1 for X/Y
  isPinching: boolean;
  
  // Actions
  startGame: () => void;
  endGame: () => void;
  resetGame: () => void;
  setCursor: (x: number, y: number, isPinching: boolean) => void;
  updateItems: (viewportWidth: number, viewportHeight: number) => void; // Physics loop
  triggerExplosion: (position: THREE.Vector3, color: string) => void;
  decrementTime: () => void;
}

// Bauhaus Colors
export const COLORS = {
  RED: '#D62828',
  BLUE: '#003049',
  YELLOW: '#F77F00',
  CREAM: '#EAE2B7',
  DARK: '#1A1A1A',
  GREY: '#CCCCCC',
  TARGET_GREY: '#888888'
};

const ITEMS_COUNT = 10;

export const useStore = create<GameState>((set, get) => ({
  isPlaying: false,
  score: 0,
  timeLeft: 60,
  items: [],
  particles: [],
  cursorPos: { x: 0.5, y: 0.5, z: 0 },
  isPinching: false,

  startGame: () => {
    // Generate Items
    const newItems: GameItem[] = [];
    const types = [ItemType.CUBE, ItemType.SPHERE, ItemType.CONE];
    
    // Adjusted layout: More compact horizontal row to prevent clipping
    // Starts at -8 and ends around -0.35 (width ~7.65)
    const startX = -8;
    const gapX = 0.85;

    for (let i = 0; i < ITEMS_COUNT; i++) {
      const type = types[Math.floor(Math.random() * types.length)];
      
      const xPos = startX + (i * gapX);
      const yPos = 0; // Centered vertically
      
      newItems.push({
        id: Math.random().toString(36).substr(2, 9),
        type,
        position: new THREE.Vector3(xPos, yPos, 0),
        targetPos: new THREE.Vector3(xPos, yPos, 0),
        isGrabbed: false,
        isMatched: false,
        rotation: new THREE.Euler(Math.random(), Math.random(), 0)
      });
    }

    set({
      isPlaying: true,
      score: 0,
      timeLeft: 60,
      items: newItems,
      particles: []
    });
  },

  endGame: () => set({ isPlaying: false }),

  resetGame: () => {
    get().startGame();
  },

  setCursor: (x, y, isPinching) => set({ cursorPos: { x, y, z: 0 }, isPinching }),

  triggerExplosion: (position, color) => {
    const newParticles: Particle[] = [];
    for (let i = 0; i < 20; i++) {
      newParticles.push({
        id: Math.random(),
        position: position.clone().add(new THREE.Vector3((Math.random()-0.5), (Math.random()-0.5), 0)),
        color,
        createdAt: Date.now()
      });
    }
    set(state => ({ particles: [...state.particles, ...newParticles] }));
    
    // Cleanup particles after animation
    setTimeout(() => {
        set(state => ({ particles: state.particles.filter(p => Date.now() - p.createdAt < 1000) }));
    }, 1000);
  },

  updateItems: (vpW, vpH) => {
    const { items, cursorPos, isPinching, triggerExplosion, score } = get();
    let scoreUpdated = false;
    let newScore = score;
    
    // Map normalized cursor (0..1) to World Coordinates
    // Screen is roughly -vpW/2 to vpW/2
    const worldCursorX = (cursorPos.x - 0.5) * vpW;
    const worldCursorY = -(cursorPos.y - 0.5) * vpH;
    const worldCursor = new THREE.Vector3(worldCursorX, worldCursorY, 2); 

    const updatedItems = items.map(item => {
      if (item.isMatched) return item;

      const distToCursor = worldCursor.distanceTo(new THREE.Vector3(item.position.x, item.position.y, 2));

      // GRAB LOGIC
      if (isPinching && !item.isGrabbed && distToCursor < 1.2) {
         // Only grab if not already holding something else 
         const alreadyGrabbing = items.some(i => i.isGrabbed && i.id !== item.id);
         if (!alreadyGrabbing) {
           return { ...item, isGrabbed: true };
         }
      }

      // RELEASE LOGIC
      if (!isPinching && item.isGrabbed) {
         // Targets are on the right: 3, 5, 7
         let targetX = 0;
         let color = '';
         
         if (item.type === ItemType.CUBE) { targetX = 3; color = COLORS.RED; }
         if (item.type === ItemType.SPHERE) { targetX = 5; color = COLORS.BLUE; }
         if (item.type === ItemType.CONE) { targetX = 7; color = COLORS.YELLOW; }

         // Match successful if close to target X and relatively central Y
         if (Math.abs(item.position.x - targetX) < 1.0 && Math.abs(item.position.y) < 1.5) {
            triggerExplosion(item.position, color);
            scoreUpdated = true;
            newScore++;
            import('./utils/audio').then(mod => mod.playSparkleSound());
            // Move away and mark matched
            return { ...item, isGrabbed: false, isMatched: true, position: new THREE.Vector3(100, 100, 0) }; 
         } else {
            // Drop fail: Return to original spot
            return { ...item, isGrabbed: false };
         }
      }

      // MOVEMENT LOGIC
      if (item.isGrabbed) {
        // Lerp to cursor
        const lerpedPos = item.position.clone().lerp(worldCursor, 0.2);
        // Tilt based on velocity (fake)
        const tiltX = (worldCursor.y - item.position.y) * 2;
        const tiltY = (worldCursor.x - item.position.x) * 2;
        
        return { 
            ...item, 
            position: lerpedPos, 
            rotation: new THREE.Euler(tiltX, tiltY, 0) 
        };
      } else {
        // Return to start pos if not matched
        const lerpedPos = item.position.clone().lerp(item.targetPos, 0.1);
        return { ...item, position: lerpedPos, rotation: new THREE.Euler(0,0,0) };
      }
    });

    const allMatched = updatedItems.every(i => i.isMatched);
    
    set({ items: updatedItems, score: newScore });
    
    if (allMatched && get().isPlaying) {
        get().endGame();
    }
  },

  decrementTime: () => {
    const { timeLeft, isPlaying, endGame } = get();
    if (isPlaying) {
      if (timeLeft <= 0) {
        endGame();
      } else {
        set({ timeLeft: timeLeft - 1 });
      }
    }
  }
}));