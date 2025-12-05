import React, { useRef, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox, Sphere, Cone, Circle, Plane } from '@react-three/drei';
import * as THREE from 'three';
import { COLORS, ItemType, useStore, GameItem } from '../store';

// --- Draggable Items ---

export const DraggableItem: React.FC<{ item: GameItem }> = ({ item }) => {
  const ref = useRef<THREE.Group>(null);

  useFrame(() => {
    if (ref.current) {
        ref.current.position.copy(item.position);
        ref.current.rotation.copy(item.rotation);
        
        // Add floating effect if grabbed
        if (item.isGrabbed) {
            ref.current.position.z = 2; 
        } else {
            ref.current.position.z = 0;
        }
    }
  });

  const material = new THREE.MeshStandardMaterial({ 
    color: item.type === ItemType.CUBE ? COLORS.RED : (item.type === ItemType.SPHERE ? COLORS.BLUE : COLORS.YELLOW),
    roughness: 0.2,
    metalness: 0.1
  });

  return (
    <group ref={ref} scale={item.isGrabbed ? 1.1 : 1}>
      {item.type === ItemType.CUBE && <RoundedBox args={[1, 1, 1]} radius={0.1} material={material} />}
      {item.type === ItemType.SPHERE && <Sphere args={[0.6, 32, 32]} material={material} />}
      {item.type === ItemType.CONE && <Cone args={[0.6, 1.2, 32]} material={material} />}
    </group>
  );
};

// --- Target Boxes ---

const Icon: React.FC<{ type: ItemType }> = ({ type }) => {
    const color = '#333333'; // Deep dark grey for icons
    
    // Position icons on the FRONT face of the box.
    // The box is 1.5x1.5x1.5, centered at [0, -0.75, 0].
    // Front face is at z = 0.75. We place icons slightly in front at z = 0.76.
    // Center of the face is y = -0.75.
    const pos: [number, number, number] = [0, -0.75, 0.76];

    if (type === ItemType.CUBE) {
        return (
            <Plane args={[0.8, 0.8]} position={pos}>
                <meshBasicMaterial color={color} />
            </Plane>
        );
    }
    if (type === ItemType.SPHERE) {
        return (
            <Circle args={[0.4, 32]} position={pos}>
                <meshBasicMaterial color={color} />
            </Circle>
        );
    }
    if (type === ItemType.CONE) {
        return (
            // Triangle: circleGeometry(radius, 3 segments)
            // Rotated 90 deg (PI/2) on Z to point upwards (default starts at 3 o'clock)
            <mesh position={pos} rotation={[0, 0, Math.PI / 2]}>
                <circleGeometry args={[0.5, 3]} />
                <meshBasicMaterial color={color} />
            </mesh>
        );
    }
    return null;
}

export const TargetBox: React.FC<{ type: ItemType; xPos: number }> = ({ type, xPos }) => {
  const matchCount = useStore(state => state.items.filter(i => i.type === type && i.isMatched).length);
  const matchedRef = useRef<THREE.Group>(null);
  const [bouncing, setBouncing] = useState(false);
  const prevCount = useRef(matchCount);
  
  // Trigger bounce when match count increases
  useEffect(() => {
    if (matchCount > prevCount.current) {
        setBouncing(true);
        const timer = setTimeout(() => setBouncing(false), 200);
        return () => clearTimeout(timer);
    }
    prevCount.current = matchCount;
  }, [matchCount]);
  
  useFrame((state, delta) => {
    if (matchedRef.current) {
        const targetScale = bouncing ? 1.2 : 1;
        matchedRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), delta * 15);
    }
  });

  return (
    <group position={[xPos, 0, -1]} ref={matchedRef}>
      {/* Box Body centered at y=-0.75 so top is at y=0 */}
      <RoundedBox args={[1.5, 1.5, 1.5]} radius={0.05} position={[0, -0.75, 0]}>
        <meshStandardMaterial color={COLORS.GREY} transparent opacity={0.8} />
      </RoundedBox>
      
      {/* Icon on Front Face */}
      <Icon type={type} />
    </group>
  );
};