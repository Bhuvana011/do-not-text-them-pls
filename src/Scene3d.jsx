import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { Float, useGLTF, Environment } from '@react-three/drei'
import starUrl from './assets/star.glb'
import spiralUrl from './assets/spiral2.glb'
import crossUrl from './assets/cross4.glb'

function FloatingModel({ url, position, scale = 1, rotation = [0, 0, 0], speed = 1.4 }) {
  const { scene } = useGLTF(url)
  return (
    <Float speed={speed} rotationIntensity={0.25} floatIntensity={0.45}>
      <primitive object={scene.clone()} position={position} scale={scale} rotation={rotation} />
    </Float>
  )
}

export default function Scene3D({ variant = 'default' }) {
  return (
    <div className="bg-3d" aria-hidden="true">
      <Canvas camera={{ position: [0, 0, 7], fov: 42 }} dpr={[1, 1.5]}>
        <ambientLight intensity={0.8} />
        <directionalLight position={[4, 6, 5]} intensity={1.6} />
        <Suspense fallback={null}>
          <Environment preset="studio" />
          {variant === 'home' ? (
            <>
              <FloatingModel
                url={crossUrl}
                position={[-4.1, 0.9, 0]}
                scale={3.2}
                rotation={[0.5, 0.8, -0.4]}
                speed={1.3}
              />
              <FloatingModel
                url={starUrl}
                position={[4.2, 1.3, 0]}
                scale={0.34}
                rotation={[Math.PI / 2 - 0.3, -0.35, 0.2]}
                speed={1.3}
              />
              <FloatingModel
                url={spiralUrl}
                position={[3.8, -1.7, 0]}
                scale={1.05}
                rotation={[0, Math.PI / 2, 0]}
                speed={1.4}
              />
            </>
          ) : (
            <>
              <FloatingModel url={starUrl}   position={[-4.2,  1.8, 0]} scale={0.42} rotation={[Math.PI / 2 - 0.35, 0.35, 0.2]} speed={1.2} />
              <FloatingModel url={spiralUrl} position={[ 4.3,  0.8, 0]} scale={1.1}  rotation={[0, Math.PI / 2, 0]} speed={1.5} />
              <FloatingModel url={crossUrl}  position={[-3.9, -1.2, 0]} scale={3.5}  rotation={[0.5, 0.8, -0.4]} speed={1.3} />
              <FloatingModel url={starUrl}   position={[ 4.1, -1.8, 0]} scale={0.28} rotation={[Math.PI / 2 + 0.25, -0.4, 0.3]} speed={1.6} />
            </>
          )}
        </Suspense>
      </Canvas>
    </div>
  )
}