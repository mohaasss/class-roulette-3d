import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  Component,
  type ErrorInfo,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
} from 'react';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { soundEngine } from '../audio/soundEngine';
import { SECTOR_ANGLE, SECTOR_COUNT, WHEEL_COLORS, WHEEL_SECTORS } from '../constants/wheel';
import {
  type PhysicsSimulation,
  WHEEL_METRICS,
} from '../engine/roulettePhysics';
import {
  createCasinoFeltTexture,
  createMahoganyTexture,
  createNumberRingTexture,
  createPocketFloorTexture,
} from '../engine/wheelTextures';
import type { CameraPreset, SpinPhase, SpinPlan } from '../types/roulette';

interface RouletteCanvas3DProps {
  activeSimulation: PhysicsSimulation | null;
  cameraPreset: CameraPreset;
  onSpinProgress: (info: {
    phase: SpinPhase;
    currentNumber: number;
    currentColor: 'red' | 'black' | 'green';
  }) => void;
  onSpinComplete: (plan: SpinPlan) => void;
  wheelAngleRef: React.MutableRefObject<number>;
  lastWinningSectorIndex: number | null;
}

class CanvasErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  public state = { hasError: false };

  public static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  public componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Handled gracefully via fallback UI
  }

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full items-center justify-center rounded-2xl border border-[#D4AF37]/30 bg-[#0D0D10] p-8 text-center">
          <div>
            <p className="font-display text-lg text-[#D4AF37]">
              Rendering 3D non disponibile
            </p>
            <p className="mt-2 text-sm text-[#F7F3E9]/70">
              Verifica che WebGL sia abilitato nel browser per visualizzare la roulette 3D.
            </p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function buildSlopedNumberRingGeometry(): THREE.BufferGeometry {
  const M = WHEEL_METRICS;
  const geom = new THREE.RingGeometry(
    M.numberRingInnerRadius,
    M.rotorOuterRadius,
    148,
    4,
  );
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const r = Math.hypot(x, y);
    const t = Math.max(
      0,
      Math.min(1, (r - M.numberRingInnerRadius) / (M.rotorOuterRadius - M.numberRingInnerRadius)),
    );
    // Elevate outer rim along +Z before rotating -PI/2 around X (maps +Z -> +Y)
    pos.setZ(i, 0.10 + t * 0.15);
  }
  geom.rotateX(-Math.PI / 2);
  geom.computeVertexNormals();
  return geom;
}

function buildPocketFloorGeometry(): THREE.BufferGeometry {
  const M = WHEEL_METRICS;
  const geom = new THREE.RingGeometry(
    M.pocketInnerRadius,
    M.pocketOuterRadius,
    148,
    1,
  );
  geom.rotateX(-Math.PI / 2);
  geom.computeVertexNormals();
  return geom;
}

function buildMahoganyBowlGeometry(): THREE.LatheGeometry {
  const M = WHEEL_METRICS;
  // Profile points (radius, y) from inner apron lip out to outer mahogany base
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(M.apronInnerRadius, 0.02),
    new THREE.Vector2(M.apronInnerRadius, M.apronInnerY),
    new THREE.Vector2(2.96, 0.48),
    new THREE.Vector2(3.26, 0.72),
    new THREE.Vector2(M.trackBallRadius, M.trackY),
    new THREE.Vector2(M.trackWallRadius, M.trackY + 0.14),
    new THREE.Vector2(3.75, 1.07),
    new THREE.Vector2(4.02, 1.12),
    new THREE.Vector2(M.outerRimRadius, 1.02),
    new THREE.Vector2(4.24, 0.78),
    new THREE.Vector2(4.12, 0.18),
    new THREE.Vector2(3.92, 0.0),
    new THREE.Vector2(2.65, 0.0),
  ];
  return new THREE.LatheGeometry(pts, 96);
}

function buildInnerConeGeometry(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.25),
    new THREE.Vector2(0.86, 0.25),
    new THREE.Vector2(1.12, 0.17),
    new THREE.Vector2(1.46, 0.04),
    new THREE.Vector2(1.46, 0.0),
    new THREE.Vector2(0.0, 0.0),
  ];
  return new THREE.LatheGeometry(pts, 72);
}

function buildTurretSpindleGeometry(): THREE.LatheGeometry {
  const pts: THREE.LatheGeometry['parameters']['points'] = [
    new THREE.Vector2(0.0, 0.24),
    new THREE.Vector2(0.88, 0.24),
    new THREE.Vector2(0.84, 0.30),
    new THREE.Vector2(0.66, 0.34),
    new THREE.Vector2(0.56, 0.44),
    new THREE.Vector2(0.32, 0.56),
    new THREE.Vector2(0.24, 0.72),
    new THREE.Vector2(0.30, 0.80),
    new THREE.Vector2(0.24, 0.88),
    new THREE.Vector2(0.15, 1.03),
    new THREE.Vector2(0.21, 1.12),
    new THREE.Vector2(0.14, 1.22),
    new THREE.Vector2(0.06, 1.28),
    new THREE.Vector2(0.0, 1.30),
  ];
  return new THREE.LatheGeometry(pts, 64);
}

function CameraRig({
  cameraPreset,
  spinPhaseRef,
}: {
  cameraPreset: CameraPreset;
  spinPhaseRef: React.MutableRefObject<SpinPhase>;
}) {
  const { camera, size } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const desiredPos = useRef(new THREE.Vector3(0, 5.5, 5.6));
  const desiredTarget = useRef(new THREE.Vector3(0, 0.25, 0));
  const userDragging = useRef(false);

  useEffect(() => {
    // Snap smoothly whenever preset changes
    userDragging.current = false;
  }, [cameraPreset]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const spinPhase = spinPhaseRef.current;
    const aspect = size.height > 0 ? size.width / size.height : 1.5;
    const portraitScale = aspect < 1 ? Math.min(1.65, 1.05 / Math.max(aspect, 0.62)) : 1;

    if (cameraPreset === 'overhead') {
      desiredPos.current.set(0, 8.2 * portraitScale, 0.95 * portraitScale);
      desiredTarget.current.set(0, 0.2, 0);
    } else if (cameraPreset === 'closeup') {
      desiredPos.current.set(0, 3.05 * portraitScale, 4.65 * portraitScale);
      desiredTarget.current.set(0, 0.35, 0);
    } else {
      // Classic Las Vegas 3/4 view with subtle cinematic focus during drop & settle
      if (spinPhase === 'settling' || spinPhase === 'result' || spinPhase === 'respin-notice') {
        desiredPos.current.set(0, 4.45 * portraitScale, 3.95 * portraitScale);
        desiredTarget.current.set(0, 0.18, 0);
      } else if (spinPhase === 'dropping') {
        desiredPos.current.set(0, 4.95 * portraitScale, 4.85 * portraitScale);
        desiredTarget.current.set(0, 0.22, 0);
      } else {
        desiredPos.current.set(0, 5.45 * portraitScale, 5.55 * portraitScale);
        desiredTarget.current.set(0, 0.24, 0);
      }
    }

    if (!userDragging.current) {
      const lerpAlpha = 1 - Math.exp(-3.2 * dt);
      camera.position.lerp(desiredPos.current, lerpAlpha);
      if (controlsRef.current) {
        controlsRef.current.target.lerp(desiredTarget.current, lerpAlpha);
      }
    }
    controlsRef.current?.update();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enablePan={false}
      enableDamping
      dampingFactor={0.07}
      minDistance={3.6}
      maxDistance={10.5}
      minPolarAngle={0.08}
      maxPolarAngle={Math.PI / 2.25}
      onStart={() => {
        userDragging.current = true;
      }}
      onEnd={() => {
        // Re-engage gentle camera framing on next spin phase shift
      }}
    />
  );
}

function RouletteWheelScene({
  activeSimulation,
  cameraPreset,
  onSpinProgress,
  onSpinComplete,
  wheelAngleRef,
  lastWinningSectorIndex,
}: RouletteCanvas3DProps) {
  const rotorGroupRef = useRef<THREE.Group>(null);
  const ballGroupRef = useRef<THREE.Group>(null);
  const ballHighlightRef = useRef<THREE.Mesh>(null);

  const spinStartPerfRef = useRef<number | null>(null);
  const firedCueIdxRef = useRef<number>(0);
  const completedSimIdRef = useRef<string | null>(null);
  const lastReportedPhaseRef = useRef<SpinPhase>('idle');
  const lastReportedSectorRef = useRef<number>(-1);
  const phaseStateRef = useRef<SpinPhase>('idle');

  // Procedural geometries & textures memoized cleanly
  const textures = useMemo(() => {
    return {
      numberRing: createNumberRingTexture(),
      pocketFloor: createPocketFloorTexture(),
      mahogany: createMahoganyTexture(),
      felt: createCasinoFeltTexture(),
    };
  }, []);

  useEffect(() => {
    return () => {
      textures.numberRing.dispose();
      textures.pocketFloor.dispose();
      textures.mahogany.dispose();
      textures.felt.dispose();
    };
  }, [textures]);

  const geometries = useMemo(() => {
    return {
      numberRing: buildSlopedNumberRingGeometry(),
      pocketFloor: buildPocketFloorGeometry(),
      mahoganyBowl: buildMahoganyBowlGeometry(),
      innerCone: buildInnerConeGeometry(),
      turretSpindle: buildTurretSpindleGeometry(),
    };
  }, []);

  useEffect(() => {
    return () => {
      geometries.numberRing.dispose();
      geometries.pocketFloor.dispose();
      geometries.mahoganyBowl.dispose();
      geometries.innerCone.dispose();
      geometries.turretSpindle.dispose();
    };
  }, [geometries]);

  // Reset simulation tracking when a new PhysicsSimulation starts
  useEffect(() => {
    if (activeSimulation) {
      spinStartPerfRef.current = performance.now() / 1000;
      firedCueIdxRef.current = 0;
      completedSimIdRef.current = null;
      lastReportedPhaseRef.current = 'spinning';
      lastReportedSectorRef.current = -1;
      phaseStateRef.current = 'spinning';
      soundEngine.startBallRoll();
    } else {
      spinStartPerfRef.current = null;
      phaseStateRef.current = 'idle';
      soundEngine.stopBallRoll();
    }
  }, [activeSimulation]);

  // Precompute 37 fret dividers & 8 brass diamond deflectors
  const pocketFrets = useMemo(() => {
    const midR = (WHEEL_METRICS.pocketInnerRadius + WHEEL_METRICS.pocketOuterRadius) / 2;
    const len = WHEEL_METRICS.pocketOuterRadius - WHEEL_METRICS.pocketInnerRadius;
    return Array.from({ length: SECTOR_COUNT }, (_, i) => {
      const phi = -(i + 0.5) * SECTOR_ANGLE;
      return {
        key: i,
        x: midR * Math.cos(phi),
        z: -midR * Math.sin(phi),
        rotY: phi,
        len,
      };
    });
  }, []);

  const deflectors = useMemo(() => {
    const r = WHEEL_METRICS.deflectorRadius;
    const y = 0.54;
    return Array.from({ length: WHEEL_METRICS.deflectorCount }, (_, i) => {
      const phi = (i * Math.PI * 2) / WHEEL_METRICS.deflectorCount;
      const isDiamond = i % 2 === 0;
      return {
        key: i,
        x: r * Math.cos(phi),
        y,
        z: -r * Math.sin(phi),
        phi,
        isDiamond,
      };
    });
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);

    if (activeSimulation && spinStartPerfRef.current !== null) {
      const nowSec = performance.now() / 1000;
      const elapsed = nowSec - spinStartPerfRef.current;
      const sample = activeSimulation.evaluate(elapsed);

      if (rotorGroupRef.current) {
        rotorGroupRef.current.rotation.y = sample.wheelAngle;
      }
      wheelAngleRef.current = sample.wheelAngle;

      if (ballGroupRef.current) {
        ballGroupRef.current.position.set(sample.ballX, sample.ballY, sample.ballZ);
        // Subtle visual ball spin around tangent axis
        ballGroupRef.current.rotation.x += dt * 14 * sample.ballSpeedRatio;
        ballGroupRef.current.rotation.z -= dt * 10 * sample.ballSpeedRatio;
      }

      // Update rolling noise sound
      if (elapsed < activeSimulation.durationSec) {
        soundEngine.updateBallRoll(sample.ballSpeedRatio, sample.onTrack);
      } else {
        soundEngine.stopBallRoll();
      }

      // Fire exact synchronized deflector & fret clack audio cues
      const cues = activeSimulation.audioCues;
      while (
        firedCueIdxRef.current < cues.length &&
        cues[firedCueIdxRef.current].timeSec <= elapsed
      ) {
        const cue = cues[firedCueIdxRef.current];
        if (cue.kind === 'deflector') {
          soundEngine.playDeflectorHit(cue.intensity);
        } else {
          soundEngine.playPocketClack(cue.intensity);
        }
        firedCueIdxRef.current += 1;
      }

      // Notify UI on phase or sector change without spamming React state every frame
      if (
        sample.phase !== lastReportedPhaseRef.current ||
        sample.currentSectorIndex !== lastReportedSectorRef.current
      ) {
        lastReportedPhaseRef.current = sample.phase;
        lastReportedSectorRef.current = sample.currentSectorIndex;
        phaseStateRef.current = sample.phase;
        const sector = WHEEL_SECTORS[sample.currentSectorIndex];
        onSpinProgress({
          phase: sample.phase,
          currentNumber: sector.number,
          currentColor: sector.color,
        });
      }

      // Fire completion once when simulation reaches end
      if (
        elapsed >= activeSimulation.durationSec &&
        completedSimIdRef.current !== activeSimulation.plan.spinId
      ) {
        completedSimIdRef.current = activeSimulation.plan.spinId;
        soundEngine.stopBallRoll();
        onSpinComplete(activeSimulation.plan);
      }
    } else {
      // Idle gentle Las Vegas showroom rotation
      const nextAngle = wheelAngleRef.current + dt * 0.28;
      wheelAngleRef.current = nextAngle;
      if (rotorGroupRef.current) {
        rotorGroupRef.current.rotation.y = nextAngle;
      }

      // Keep ball sitting gracefully inside the last winning pocket (or sector 0 initially)
      const restSectorIdx = lastWinningSectorIndex ?? 0;
      const localPhi = WHEEL_SECTORS[restSectorIdx].angle;
      const worldAngle = nextAngle + localPhi;
      const r = WHEEL_METRICS.pocketRestRadius;
      const y = WHEEL_METRICS.pocketFloorY + WHEEL_METRICS.ballRadius;
      if (ballGroupRef.current) {
        ballGroupRef.current.position.set(
          r * Math.cos(worldAngle),
          y,
          -r * Math.sin(worldAngle),
        );
      }
    }

    // Pulse subtle winning pocket marker ring if settled
    if (ballHighlightRef.current) {
      const showMarker =
        lastWinningSectorIndex !== null && !activeSimulation;
      ballHighlightRef.current.visible = showMarker;
      if (showMarker) {
        const sector = WHEEL_SECTORS[lastWinningSectorIndex];
        const worldAngle = wheelAngleRef.current + sector.angle;
        const r = WHEEL_METRICS.pocketRestRadius;
        ballHighlightRef.current.position.set(
          r * Math.cos(worldAngle),
          WHEEL_METRICS.pocketFloorY + 0.012,
          -r * Math.sin(worldAngle),
        );
        const pulse = 1 + Math.sin(state.clock.elapsedTime * 4) * 0.08;
        ballHighlightRef.current.scale.set(pulse, pulse, 1);
      }
    }
  });

  return (
    <>
      <color attach="background" args={['#080808']} />
      <fog attach="fog" args={['#080808', 11, 23]} />

      {/* Studio & Vegas Casino Lighting */}
      <ambientLight intensity={0.42} color="#FFF3D6" />
      <spotLight
        position={[3.5, 9.5, 4.2]}
        angle={0.58}
        penumbra={0.7}
        intensity={95}
        color="#FFE8B6"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0004}
      />
      <pointLight position={[-4.5, 4.8, -3.5]} intensity={28} color="#FFD77A" />
      <pointLight position={[0, 3.2, -5.5]} intensity={14} color="#C8102E" />
      <pointLight position={[0, 4.2, 0]} intensity={10} color="#FFF8E8" />

      {/* Procedural HDRI reflections for realistic metallic gold & lacquered mahogany */}
      <Environment resolution={256}>
        <Lightformer
          form="ring"
          intensity={2.4}
          color="#FFF2CC"
          position={[0, 7, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[7, 7, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.6}
          color="#F3D078"
          position={[5, 4, 4]}
          rotation={[0, -Math.PI / 4, 0]}
          scale={[5, 2.5, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.1}
          color="#FFFFFF"
          position={[-5, 5, -3]}
          rotation={[0, Math.PI / 3, 0]}
          scale={[5, 2, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.7}
          color="#C8102E"
          position={[0, 2, -6]}
          scale={[6, 1.5, 1]}
        />
      </Environment>

      <CameraRig
        cameraPreset={cameraPreset}
        spinPhaseRef={phaseStateRef}
      />

      {/* Luxury Casino Baize Felt Table */}
      <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[16, 64]} />
        <meshStandardMaterial
          map={textures.felt}
          roughness={0.92}
          metalness={0.02}
        />
      </mesh>

      {/* Gold inlaid table border ring surrounding the wheel */}
      <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[4.45, 4.54, 96]} />
        <meshStandardMaterial
          color={WHEEL_COLORS.gold}
          metalness={0.85}
          roughness={0.28}
        />
      </mesh>

      {/* Stationary Outer Mahogany Bowl & Brass Rim */}
      <group>
        <mesh geometry={geometries.mahoganyBowl} castShadow receiveShadow>
          <meshPhysicalMaterial
            map={textures.mahogany}
            roughness={0.22}
            metalness={0.06}
            clearcoat={0.95}
            clearcoatRoughness={0.1}
          />
        </mesh>

        {/* Outer metallic gold rim ring */}
        <mesh position={[0, 1.07, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[4.12, 0.075, 20, 96]} />
          <meshStandardMaterial
            color={WHEEL_COLORS.gold}
            metalness={0.92}
            roughness={0.18}
          />
        </mesh>

        {/* Track lip gold inlay ring */}
        <mesh position={[0, 1.06, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[3.73, 0.032, 16, 96]} />
          <meshStandardMaterial
            color={WHEEL_COLORS.goldBright}
            metalness={0.94}
            roughness={0.16}
          />
        </mesh>

        {/* Lower stationary apron gold trim */}
        <mesh position={[0, 0.27, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[2.67, 0.032, 16, 96]} />
          <meshStandardMaterial
            color={WHEEL_COLORS.gold}
            metalness={0.92}
            roughness={0.2}
          />
        </mesh>

        {/* 8 Alternating Diamond & Canoe Brass Deflectors */}
        {deflectors.map((d) => (
          <group
            key={d.key}
            position={[d.x, d.y, d.z]}
            rotation={[0, d.phi, 0]}
          >
            {/* Tilted to match apron slope (+37 deg outward) */}
            <group rotation={[0, 0, 0.65]}>
              <mesh
                rotation={[0, d.isDiamond ? Math.PI / 4 : 0, 0]}
                castShadow
                receiveShadow
              >
                {d.isDiamond ? (
                  <boxGeometry args={[0.20, 0.05, 0.20]} />
                ) : (
                  <boxGeometry args={[0.09, 0.05, 0.34]} />
                )}
                <meshStandardMaterial
                  color={WHEEL_COLORS.goldBright}
                  metalness={0.94}
                  roughness={0.16}
                />
              </mesh>
            </group>
          </group>
        ))}
      </group>

      {/* Rotating Inner Rotor (Numbers, Pockets, Frets, Central Turret) */}
      <group ref={rotorGroupRef}>
        {/* Sloped 37-number European ring */}
        <mesh geometry={geometries.numberRing} receiveShadow>
          <meshPhysicalMaterial
            map={textures.numberRing}
            roughness={0.25}
            metalness={0.08}
            clearcoat={0.75}
            clearcoatRoughness={0.15}
          />
        </mesh>

        {/* Recessed 37 pocket floor wells */}
        <mesh
          geometry={geometries.pocketFloor}
          position={[0, WHEEL_METRICS.pocketFloorY, 0]}
          receiveShadow
        >
          <meshStandardMaterial
            map={textures.pocketFloor}
            roughness={0.55}
            metalness={0.08}
          />
        </mesh>

        {/* Outer pocket ring brass step wall */}
        <mesh position={[0, 0.09, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[WHEEL_METRICS.pocketOuterRadius, 0.024, 14, 96]} />
          <meshStandardMaterial
            color={WHEEL_COLORS.gold}
            metalness={0.92}
            roughness={0.18}
          />
        </mesh>

        {/* Inner pocket ring brass collar */}
        <mesh position={[0, 0.06, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[WHEEL_METRICS.pocketInnerRadius, 0.025, 14, 96]} />
          <meshStandardMaterial
            color={WHEEL_COLORS.gold}
            metalness={0.92}
            roughness={0.18}
          />
        </mesh>

        {/* 37 Raised Metallic Gold Pocket Fret Dividers */}
        {pocketFrets.map((fret) => (
          <mesh
            key={fret.key}
            position={[fret.x, WHEEL_METRICS.pocketFloorY + 0.055, fret.z]}
            rotation={[0, fret.rotY, 0]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[fret.len, 0.11, 0.022]} />
            <meshStandardMaterial
              color={WHEEL_COLORS.goldBright}
              metalness={0.94}
              roughness={0.18}
            />
          </mesh>
        ))}

        {/* Inner brushed brass cone */}
        <mesh geometry={geometries.innerCone} receiveShadow>
          <meshStandardMaterial
            color={WHEEL_COLORS.gold}
            metalness={0.9}
            roughness={0.22}
          />
        </mesh>

        {/* Ornate Central Golden Turret */}
        <mesh geometry={geometries.turretSpindle} castShadow receiveShadow>
          <meshStandardMaterial
            color={WHEEL_COLORS.goldBright}
            metalness={0.95}
            roughness={0.14}
          />
        </mesh>

        {/* 4 Sweeping Brass Cross-Arms & Ball Finials */}
        {[0, Math.PI / 2].map((armAngle, idx) => (
          <group key={idx} rotation={[0, armAngle, 0]}>
            <mesh position={[0, 0.80, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.036, 0.036, 1.48, 20]} />
              <meshStandardMaterial
                color={WHEEL_COLORS.goldBright}
                metalness={0.95}
                roughness={0.14}
              />
            </mesh>
            <mesh position={[0.74, 0.80, 0]} castShadow>
              <sphereGeometry args={[0.088, 24, 24]} />
              <meshStandardMaterial
                color={WHEEL_COLORS.goldBright}
                metalness={0.96}
                roughness={0.12}
              />
            </mesh>
            <mesh position={[-0.74, 0.80, 0]} castShadow>
              <sphereGeometry args={[0.088, 24, 24]} />
              <meshStandardMaterial
                color={WHEEL_COLORS.goldBright}
                metalness={0.96}
                roughness={0.12}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* Subtle golden glow marker around the winning pocket */}
      <mesh
        ref={ballHighlightRef}
        rotation={[-Math.PI / 2, 0, 0]}
        visible={false}
      >
        <ringGeometry args={[0.105, 0.145, 32]} />
        <meshBasicMaterial
          color="#FFE38E"
          transparent
          opacity={0.78}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* 3D Ivory Roulette Ball */}
      <group ref={ballGroupRef}>
        <mesh castShadow>
          <sphereGeometry args={[WHEEL_METRICS.ballRadius, 32, 32]} />
          <meshPhysicalMaterial
            color="#FCF9F2"
            roughness={0.1}
            metalness={0.04}
            clearcoat={1}
            clearcoatRoughness={0.06}
          />
        </mesh>
      </group>
    </>
  );
}

export function RouletteCanvas3D(props: RouletteCanvas3DProps) {
  return (
    <CanvasErrorBoundary>
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ position: [0, 5.45, 5.55], fov: 40, near: 0.1, far: 50 }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
        className="h-full w-full"
      >
        <RouletteWheelScene {...props} />
      </Canvas>
    </CanvasErrorBoundary>
  );
}
