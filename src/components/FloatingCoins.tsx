import { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';

interface CoinProps {
  count?: number;
}

function Coins({ count = 18 }: CoinProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  
  const geometry = useMemo(() => {
    const geo = new THREE.CylinderGeometry(1, 1, 0.15, 24);
    geo.rotateX(Math.PI / 2);
    return geo;
  }, []);

  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        metalness: 0.9,
        roughness: 0.25,
        color: new THREE.Color(0xf5c542), // Premium gold
        emissive: new THREE.Color(0xf5c542),
        emissiveIntensity: 0.2,
      }),
    []
  );

  const dummy = useMemo(() => new THREE.Object3D(), []);
  
  const offsets = useMemo(() => {
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        x: (Math.random() - 0.5) * 12,
        y: (Math.random() - 0.5) * 8,
        z: -Math.random() * 8,
        rx: Math.random() * Math.PI,
        ry: Math.random() * Math.PI,
        rz: Math.random() * Math.PI,
        s: 0.5 + Math.random() * 1,
        speed: 0.2 + Math.random() * 0.6,
      });
    }
    return arr;
  }, [count]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (!meshRef.current) return;

    for (let i = 0; i < count; i++) {
      const o = offsets[i];
      
      // Orbital motion with depth
      const ox = o.x + Math.sin(t * o.speed + i) * 0.4;
      const oy = o.y + Math.cos(t * o.speed + i * 0.7) * 0.3;
      const oz = o.z + Math.sin(t * o.speed * 0.5 + i * 0.3) * 0.3;

      dummy.position.set(ox, oy, oz);
      
      // Gentle rotation
      dummy.rotation.set(
        o.rx + t * 0.15 * o.speed,
        o.ry + t * 0.1 * o.speed,
        o.rz
      );

      // Breathing scale
      const scale = o.s * (1 + 0.03 * Math.sin(t * o.speed * 2 + i));
      dummy.scale.set(scale, scale, scale);

      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    }
    
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={meshRef} args={[geometry, material, count]} />;
}

export default function FloatingCoins({ enabled = true }: { enabled?: boolean }) {
  if (!enabled) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-0">
      <Canvas
        camera={{ position: [0, 0, 12], fov: 50 }}
        gl={{ alpha: true, antialias: true }}
      >
        <ambientLight intensity={0.4} />
        <directionalLight intensity={0.8} position={[5, 5, 5]} color="#00E6C3" />
        <directionalLight intensity={0.4} position={[-5, -5, -5]} color="#7C46FF" />
        <pointLight position={[0, 0, 5]} intensity={0.5} color="#F5C542" />
        
        <Coins count={18} />
      </Canvas>
    </div>
  );
}
