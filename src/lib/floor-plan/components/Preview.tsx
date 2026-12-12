import { Canvas } from '@react-three/fiber'
import { catalog, floorBounds } from '../utils/layout'
import type { Floor } from '../types/layout'
import type { readPlanColors } from '../utils/plan-colors'

export default function Preview({ floor, colors }: { floor: Floor; colors: ReturnType<typeof readPlanColors> }) {
  const bounds = floorBounds(floor.rooms)
  const centerX = (bounds.left + bounds.right) / 2
  const centerZ = (bounds.top + bounds.bottom) / 2
  const distance = Math.max(bounds.right - bounds.left, bounds.bottom - bounds.top)
  return (
    <div className="plan-canvas">
      <Canvas camera={{ position: [distance, distance, distance], fov: 50, far: distance * 10 + 100 }}
        onCreated={({ camera }) => camera.lookAt(0, 0, 0)}
        fallback={<p className="grid h-full place-items-center p-4">3D is unavailable on this device.</p>}>
        <ambientLight intensity={1.5} />
        <directionalLight position={[4, 8, 3]} intensity={2} />
        {floor.rooms.map(room => (
          <group key={room.id} position={[room.x - centerX, 0, room.z - centerZ]}>
            <mesh position={[room.width / 2, -0.05, room.depth / 2]}>
              <boxGeometry args={[room.width, 0.1, room.depth]} />
              <meshStandardMaterial color={colors.rooms[room.kind]} />
            </mesh>
            {room.items.map(item => {
              const height = catalog[item.catalogId].height
              return (
                <group key={item.id} position={[item.x, 0, item.z]} rotation={[0, -item.rotation * Math.PI / 180, 0]}>
                  <mesh position={[item.width / 2, height / 2, item.depth / 2]}>
                    <boxGeometry args={[item.width, height, item.depth]} />
                    <meshStandardMaterial color={colors.items[item.catalogId]} />
                  </mesh>
                </group>
              )
            })}
          </group>
        ))}
      </Canvas>
    </div>
  )
}
