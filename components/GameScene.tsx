import React from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrthographicCamera } from '@react-three/drei';
import { DraggableItem, TargetBox } from './Shapes';
import { Cursor, ParticleSystem } from './Effects';
import { useStore, ItemType } from '../store';

const SceneContent = () => {
  const items = useStore(state => state.items);
  const updateItems = useStore(state => state.updateItems);
  const { viewport } = useThree();

  useFrame(() => {
    updateItems(viewport.width, viewport.height);
  });

  return (
    <>
      <ambientLight intensity={0.8} />
      <directionalLight position={[5, 10, 5]} intensity={1.2} castShadow />
      
      {/* Items */}
      {items.map(item => (
        <DraggableItem key={item.id} item={item} />
      ))}

      {/* Targets - Right Side */}
      <TargetBox type={ItemType.CUBE} xPos={3} />
      <TargetBox type={ItemType.SPHERE} xPos={5} />
      <TargetBox type={ItemType.CONE} xPos={7} />

      <ParticleSystem />
      <Cursor />
    </>
  );
};

const GameScene: React.FC = () => {
  return (
    <div className="absolute inset-0 z-10">
      <Canvas>
        <OrthographicCamera makeDefault position={[0, 0, 10]} zoom={50} />
        <SceneContent />
      </Canvas>
    </div>
  );
};

export default GameScene;