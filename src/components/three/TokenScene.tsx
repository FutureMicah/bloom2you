import { Suspense, useMemo, useRef } from "react";
import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import { Environment, Float, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import glyphAsset from "@/assets/bloom-glyph.png.asset.json";

const GREEN = "#b6ff3c";
const DEEP = "#0d1b0a";

function BloomCoin() {
  const group = useRef<THREE.Group>(null);
  const glyph = useLoader(THREE.TextureLoader, glyphAsset.url);

  const bodyGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(1, 1, 0.2, 96);
    g.rotateX(Math.PI / 2);
    return g;
  }, []);
  const rimGeo = useMemo(() => new THREE.TorusGeometry(1.0, 0.09, 24, 96), []);
  const glyphGeo = useMemo(() => new THREE.PlaneGeometry(1.25, 1.25), []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (group.current) group.current.rotation.y += dt * 0.75;
  });

  const engraved = (z: number, flip: boolean) => (
    <mesh geometry={glyphGeo} position={[0, 0, z]} rotation={[0, flip ? Math.PI : 0, 0]}>
      <meshStandardMaterial
        map={glyph}
        transparent
        alphaMap={glyph}
        color={GREEN}
        emissive={GREEN}
        emissiveIntensity={1.15}
        metalness={0.35}
        roughness={0.25}
        depthWrite={false}
      />
    </mesh>
  );

  return (
    <group ref={group}>
      {/* glossy dark body */}
      <mesh geometry={bodyGeo}>
        <meshPhysicalMaterial
          color={DEEP}
          metalness={0.85}
          roughness={0.12}
          clearcoat={1}
          clearcoatRoughness={0.05}
          envMapIntensity={1.6}
        />
      </mesh>
      {/* glowing green rim */}
      <mesh geometry={rimGeo}>
        <meshStandardMaterial color={GREEN} metalness={0.9} roughness={0.15} emissive={GREEN} emissiveIntensity={0.7} />
      </mesh>
      {engraved(0.105, false)}
      {engraved(-0.105, true)}
    </group>
  );
}

/** Decorative glossy 3D Bloom token. Presentational only; pointer-events disabled. */
export default function TokenScene({ className = "" }: { className?: string }) {
  return (
    <div className={`pointer-events-none select-none ${className}`} aria-hidden>
      <Canvas camera={{ position: [0, 0.5, 3.8], fov: 45 }} gl={{ alpha: true, antialias: true }} dpr={[1, 2]} frameloop="always">
        <ambientLight intensity={0.5} />
        <directionalLight position={[4, 6, 4]} intensity={1.6} color="#eaffd0" />
        <pointLight position={[-3, -2, 2]} intensity={2.2} color={GREEN} />
        <Suspense fallback={null}>
          <Float speed={2} rotationIntensity={0.45} floatIntensity={0.9}>
            <BloomCoin />
          </Float>
          <Environment>
            <Lightformer intensity={2.4} position={[0, 4, 2]} scale={[8, 8, 1]} />
            <Lightformer intensity={1.6} color={GREEN} position={[-4, 1, 1]} rotation-y={Math.PI / 2} scale={[12, 1, 1]} />
            <Lightformer intensity={1} color="#ffffff" position={[4, -1, 1]} rotation-y={-Math.PI / 2} scale={[10, 1, 1]} />
          </Environment>
        </Suspense>
      </Canvas>
    </div>
  );
}
