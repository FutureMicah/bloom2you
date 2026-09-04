import { Suspense, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Float, Lightformer } from "@react-three/drei";
import * as THREE from "three";

function Coin({ tint = "#f5c542" }: { tint?: string }) {
  const ref = useRef<THREE.Group>(null);
  const geo = useMemo(() => {
    const g = new THREE.CylinderGeometry(1, 1, 0.18, 64);
    g.rotateX(Math.PI / 2);
    return g;
  }, []);
  const ring = useMemo(() => new THREE.TorusGeometry(1.02, 0.06, 16, 64), []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (ref.current) ref.current.rotation.y += dt * 0.8;
  });

  return (
    <group ref={ref}>
      <mesh geometry={geo}>
        <meshStandardMaterial color={tint} metalness={0.95} roughness={0.18} emissive={tint} emissiveIntensity={0.12} />
      </mesh>
      <mesh geometry={ring}>
        <meshStandardMaterial color="#ffffff" metalness={1} roughness={0.25} />
      </mesh>
    </group>
  );
}

/** Small decorative 3D coin. Purely presentational; pointer-events disabled. */
export default function TokenScene({ className = "", tint }: { className?: string; tint?: string }) {
  return (
    <div className={`pointer-events-none select-none ${className}`} aria-hidden>
      <Canvas camera={{ position: [0, 0.6, 4], fov: 45 }} gl={{ alpha: true, antialias: true }} dpr={[1, 2]}>
        <ambientLight intensity={0.6} />
        <directionalLight position={[4, 6, 4]} intensity={1.4} />
        <Suspense fallback={null}>
          <Float speed={2} rotationIntensity={0.5} floatIntensity={0.9}>
            <Coin tint={tint} />
          </Float>
          <Environment>
            <Lightformer intensity={2.2} position={[0, 4, 2]} scale={[8, 8, 1]} />
            <Lightformer intensity={1.2} color="#7cf7c2" position={[-4, 1, 1]} rotation-y={Math.PI / 2} scale={[12, 1, 1]} />
          </Environment>
        </Suspense>
      </Canvas>
    </div>
  );
}
