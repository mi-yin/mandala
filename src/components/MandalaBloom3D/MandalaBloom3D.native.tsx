import { Canvas, useFrame, useLoader } from '@react-three/fiber/native';
import { Component, Suspense, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Image, type ImageSourcePropType, StyleSheet, View } from 'react-native';
import * as THREE from 'three';

import { BloomMandalaAnimation } from '../BloomMandalaAnimation';
import { createContinuousMandalaGeometry, deformContinuousMandalaGeometry } from './nativeContinuousGeometry';
import { extractNativeArtworkProfile } from './nativeArtworkProfile';
import { createNativeLeafGeometry } from './nativeLeafGeometry';

type Props = {
  artworkSource: ImageSourcePropType;
  artworkTintColor?: string;
  size?: number;
  accentColor?: string;
  petalColors?: string[];
  autoPlay?: boolean;
};

const smooth = (value: number) => {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
};

function ArtworkFlower({
  imageUri,
  tintColor,
  autoPlay,
}: {
  imageUri: string;
  tintColor?: string;
  autoPlay: boolean;
}) {
  const texture = useLoader(THREE.TextureLoader, imageUri);
  const plant = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const innerLayer = useRef<THREE.Group>(null);
  const leftLeaf = useRef<THREE.Group>(null);
  const rightLeaf = useRef<THREE.Group>(null);
  const start = useRef<number | null>(null);
  const profile = useMemo(() => extractNativeArtworkProfile(imageUri), [imageUri]);
  const sheet = useMemo(() => createContinuousMandalaGeometry(profile), [profile]);
  const innerSheet = useMemo(() => createContinuousMandalaGeometry(profile), [profile]);
  const leafGeometry = useMemo(() => createNativeLeafGeometry(), []);

  useEffect(() => { texture.colorSpace = THREE.SRGBColorSpace; texture.needsUpdate = true; }, [texture]);

  const material = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {
      map: { value: texture },
      base: { value: new THREE.Color(tintColor ?? '#FFFFFF').lerp(new THREE.Color('#FFFFFF'), 0.94) },
      cutoutFallback: { value: profile ? 0 : 1 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D map;
      uniform vec3 base;
      uniform float cutoutFallback;
      varying vec2 vUv;
      void main() {
        vec4 pixel = texture2D(map, vUv);
        if (cutoutFallback > 0.5) {
          float cleanWhite = min(pixel.r, min(pixel.g, pixel.b));
          if (pixel.a < 0.04 || cleanWhite > 0.985) discard;
        }
        vec3 artwork = mix(base, pixel.rgb, pixel.a);
        float palePaper = smoothstep(0.72, 0.94, min(artwork.r, min(artwork.g, artwork.b)));
        // Light paper becomes nearly white; black outlines and saturated paint
        // keep their source colors. The petal geometry supplies the silhouette.
        gl_FragColor = vec4(mix(artwork, vec3(1.0), 0.85 * palePaper), 1.0);
      }
    `,
    transparent: false,
    side: THREE.DoubleSide,
    depthWrite: true,
  }), [texture, tintColor, profile]);

  const stemPoint = (y: number) => {
    const t = Math.max(0, Math.min(1, (-y - 0.30) / 5.70));
    const x = -0.01 + 0.115 * Math.sin(2 * Math.PI * t) - 0.065 * Math.sin(Math.PI * t) ** 2;
    const z = -0.52 + 0.06 * smooth(t);
    return new THREE.Vector3(x, y - 0.23 * smooth((-y - 3.70) / 2.30), z);
  };
  const stem = useMemo(() => new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(Array.from({ length: 33 }, (_, i) => stemPoint(-0.30 - 5.70 * i / 32))),
    96, 0.072, 10, false,
  ), []);
  const leftBranch = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    stemPoint(-3.03), new THREE.Vector3(-0.23, -2.86, -0.35),
    new THREE.Vector3(-0.32, -2.78, -0.30),
  ]), 20, 0.024, 7, false), []);
  const rightBranch = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    stemPoint(-3.70), new THREE.Vector3(0.12, -3.52, -0.35),
    new THREE.Vector3(0.23, -3.40, -0.30),
  ]), 20, 0.023, 7, false), []);

  useEffect(() => () => {
    sheet.dispose();
    innerSheet.dispose();
    leafGeometry.dispose();
    stem.dispose();
    leftBranch.dispose();
    rightBranch.dispose();
    material.dispose();
  }, [sheet, innerSheet, leafGeometry, stem, leftBranch, rightBranch, material]);

  useFrame(({ clock }) => {
    if (start.current === null) start.current = clock.elapsedTime;
    const elapsed = autoPlay ? clock.elapsedTime - start.current : 8;
    // The deformation function eases each vertex itself. Passing another
    // eased value here made the bud linger and the middle bloom rush.
    const outerOpen = Math.max(0, Math.min(1, (elapsed - 0.45) / 3.90));
    const innerOpen = Math.max(0, Math.min(1, (elapsed - 0.78) / 4.02));
    const turn = smooth((elapsed - 4.55) / 2.85);
    const leafProgress = Math.max(0, Math.min(1, (elapsed - 0.88) / 2.30));
    const leafOpen = 1 - (1 - leafProgress) ** 3;

    deformContinuousMandalaGeometry(sheet, outerOpen, 'outer');
    deformContinuousMandalaGeometry(innerSheet, innerOpen, 'inner');

    if (innerLayer.current) {
      const innerEase = smooth(innerOpen);
      innerLayer.current.position.z = 0.25 - 0.06 * innerEase;
      innerLayer.current.rotation.z = 0.14 - 0.085 * innerEase;
      innerLayer.current.scale.setScalar(0.52 + 0.16 * innerEase);
    }
    if (leftLeaf.current) {
      leftLeaf.current.rotation.set(-0.38 - 0.18 * leafOpen, -0.16, 0.44 + 0.38 * leafOpen);
      leftLeaf.current.scale.setScalar(0.46 + 0.38 * leafOpen);
    }
    if (rightLeaf.current) {
      rightLeaf.current.rotation.set(-0.30 - 0.14 * leafOpen, 0.22, -0.40 - 0.44 * leafOpen);
      rightLeaf.current.scale.setScalar(0.40 + 0.36 * leafOpen);
    }

    if (head.current) {
      head.current.rotation.set(-Math.PI / 2, 0, 0);
      const settle = smooth((elapsed - 7.40) / 1.20);
      const breathe = autoPlay ? 1 + 0.005 * Math.sin(Math.max(0, elapsed - 7.40) * 1.02) * settle : 1;
      head.current.scale.setScalar((0.89 - 0.01 * Math.max(outerOpen, innerOpen) + 0.10 * turn) * breathe);
    }
    if (plant.current) {
      const turnRaw = Math.max(0, Math.min(1, (elapsed - 4.55) / 2.85));
      plant.current.rotation.set(
        (0.83 + 0.07 * Math.max(outerOpen, innerOpen)) * (1 - turn) + (Math.PI / 2 - 0.08) * turn,
        0.20 * (1 - smooth((elapsed - 4.50) / 2.70)),
        -0.10 * (1 - smooth((elapsed - 4.65) / 2.60)),
      );
      plant.current.position.y = 0.76 * (1 - turn);
      plant.current.scale.setScalar(1 + 0.09 * smooth((turnRaw - 0.45) / 0.55));
    }
  });

  return (
    <group ref={plant} position={[0, 0.76, 0]}>
      <ambientLight intensity={1.3} />
      <mesh geometry={stem}>
        <meshBasicMaterial color="#4F846F" side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={leftBranch}>
        <meshBasicMaterial color="#557F6D" />
      </mesh>
      <mesh geometry={rightBranch}>
        <meshBasicMaterial color="#557F6D" />
      </mesh>
      <mesh position={[-0.01, -6.23, -0.46]}>
        <sphereGeometry args={[0.074, 14, 10]} />
        <meshBasicMaterial color="#4F846F" />
      </mesh>
      <group ref={leftLeaf} position={[-0.32, -2.78, -0.30]}>
        <mesh geometry={leafGeometry}>
          <meshBasicMaterial color="#6FA68B" vertexColors side={THREE.DoubleSide} />
        </mesh>
      </group>
      <group ref={rightLeaf} position={[0.23, -3.40, -0.30]}>
        <mesh geometry={leafGeometry}>
          <meshBasicMaterial color="#5E957C" vertexColors side={THREE.DoubleSide} />
        </mesh>
      </group>
      <mesh position={[-0.01, -0.29, -0.52]} rotation={[Math.PI / 2, 0, 0]} scale={[0.24, 0.27, 0.24]}>
        <sphereGeometry args={[1, 20, 12]} />
        <meshBasicMaterial color="#6B9B7B" side={THREE.DoubleSide} />
      </mesh>
      <group ref={head}>
        <mesh geometry={sheet} material={material} />
        <group ref={innerLayer}>
          <mesh geometry={innerSheet} material={material} />
        </group>
      </group>
    </group>
  );
}

class SceneBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

export function MandalaBloom3D({
  artworkSource, artworkTintColor, size = 350, accentColor = '#18B7AA', autoPlay = true,
}: Props) {
  const imageUri = Image.resolveAssetSource(artworkSource)?.uri;
  const fallback = (
    <BloomMandalaAnimation artworkSource={artworkSource} artworkTintColor={artworkTintColor}
      size={size} accentColor={accentColor} autoPlay={autoPlay} />
  );
  if (!imageUri) return fallback;

  return (
    <SceneBoundary fallback={fallback}>
      <View style={[styles.stage, { width: size, height: size }]}>
        <Canvas
          camera={{ position: [0, -0.05, 11.8], fov: 35 }}
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            right: 0,
            bottom: 0,
          }}
        >
          <Suspense fallback={null}>
            <ArtworkFlower imageUri={imageUri} tintColor={artworkTintColor} autoPlay={autoPlay} />
          </Suspense>
        </Canvas>
      </View>
    </SceneBoundary>
  );
}

const styles = StyleSheet.create({
  stage: { alignSelf: 'center', overflow: 'hidden', backgroundColor: '#F7FCFB' },
});
