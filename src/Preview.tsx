import { Canvas } from '@react-three/fiber'
import { catalog, type Room } from './layout'

export default function Preview({ room }: { room: Room }) {
  const distance = Math.max(room.width, room.depth, room.height)
  return (
    <div className="h-96 overflow-hidden rounded-xl bg-[#e9e5dc]">
      <Canvas key={room.id} camera={{ position: [distance, distance, distance], fov: 50 }}
        onCreated={({ camera }) => camera.lookAt(0, 0, 0)}
        fallback={<p className="p-4">3D is unavailable on this device.</p>}>
        <ambientLight intensity={1.5} />
        <directionalLight position={[4, 8, 3]} intensity={2} />
        <mesh position={[0, -0.05, 0]}>
          <boxGeometry args={[room.width, 0.1, room.depth]} />
          <meshStandardMaterial color="#fffaf0" />
        </mesh>
        {room.items.map(item => {
          const height = catalog[item.catalogId].height
          const angle = item.rotation * Math.PI / 180
          return (
            <group key={item.id} position={[item.x - room.width / 2, 0, item.z - room.depth / 2]}
              rotation={[0, -angle, 0]}>
              <mesh position={[item.width / 2, height / 2, item.depth / 2]}>
                <boxGeometry args={[item.width, height, item.depth]} />
                <meshStandardMaterial color={catalog[item.catalogId].color} />
              </mesh>
            </group>
          )
        })}
      </Canvas>
    </div>
  )
}
