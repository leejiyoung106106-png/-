import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Ring } from '@react-three/drei';
import * as THREE from 'three';
import { useStore, COLORS } from '../store';

export const Cursor = () => {
  const cursorPos = useStore(state => state.cursorPos);
  const isPinching = useStore(state => state.isPinching);
  const ref = useRef<THREE.Mesh>(null);

  useFrame(({ viewport }) => {
    if (ref.current) {
      // Map normalized 0-1 to viewport coords
      const x = (cursorPos.x - 0.5) * viewport.width;
      const y = -(cursorPos.y - 0.5) * viewport.height;
      
      ref.current.position.set(x, y, 5);
      
      const targetScale = isPinching ? 0.5 : 1;
      ref.current.scale.setScalar(THREE.MathUtils.lerp(ref.current.scale.x, targetScale, 0.2));
    }
  });

  return (
    <Ring ref={ref} args={[0.15, 0.2, 32]}>
      <meshBasicMaterial color={isPinching ? COLORS.YELLOW : 'white'} transparent opacity={0.8} />
    </Ring>
  );
};

export const ParticleSystem = () => {
  const particles = useStore(state => state.particles);
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = new THREE.Object3D();

  useFrame((state, delta) => {
    if (!meshRef.current) return;
    
    // Reset count
    meshRef.current.count = particles.length;

    particles.forEach((particle, i) => {
        const age = (Date.now() - particle.createdAt) / 1000;
        
        // Expand and fly outward
        const expansion = 1 + age * 5;
        dummy.position.copy(particle.position);
        
        // Random velocity simulation based on ID
        const dirX = Math.sin(particle.id * 100) * age * 2;
        const dirY = Math.cos(particle.id * 100) * age * 2;
        
        dummy.position.add(new THREE.Vector3(dirX, dirY, 0));
        dummy.scale.setScalar(Math.max(0, 0.2 - age * 0.2)); // Shrink
        dummy.rotation.set(age, age, age);
        
        dummy.updateMatrix();
        meshRef.current!.setMatrixAt(i, dummy.matrix);
        meshRef.current!.setColorAt(i, new THREE.Color(particle.color));
    });
    
    meshRef.current.instanceMatrix.needsUpdate = true;
    if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, 1000]}>
      <boxGeometry args={[0.3, 0.3, 0.3]} />
      <meshBasicMaterial transparent />
    </instancedMesh>
  );
};