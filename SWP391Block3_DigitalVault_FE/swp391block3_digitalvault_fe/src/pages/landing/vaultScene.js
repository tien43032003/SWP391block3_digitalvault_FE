import {
  ACESFilmicToneMapping,
  AmbientLight,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Points,
  PointsMaterial,
  Scene,
  SphereGeometry,
  TorusGeometry,
  WebGLRenderer,
} from 'three'
import { clamp } from '../../utils/scrollMath'
import { fitToViewport, sampleCamera } from './cameraKeyframes'

// Dựng cảnh 3D cửa két sắt kim loại champagne.
// progressRef.current (0..1) điều khiển máy ảnh; trả về { dispose, setMotionOff } để dọn dẹp và đổi tuỳ chọn chuyển động.
// Phần này cần WebGL nên không có unit test, được kiểm tra bằng mắt trên trình duyệt; logic máy ảnh nằm ở cameraKeyframes (đã có test).

const DUST_COUNT = 160

function easeOut(x) {
  return 1 - Math.pow(1 - x, 3)
}

// Tạo môi trường phản chiếu: vài tấm sáng đặt quanh để kim loại có ánh phản chiếu như trong studio
function buildEnvironment(renderer) {
  const generator = new PMREMGenerator(renderer)
  const env = new Scene()
  env.background = new Color(0x0c0609)
  const panel = (w, h, color, strength, position) => {
    const mesh = new Mesh(
      new PlaneGeometry(w, h),
      new MeshBasicMaterial({ color: new Color(color).multiplyScalar(strength), side: DoubleSide }),
    )
    mesh.position.set(...position)
    mesh.lookAt(0, 0, 0)
    env.add(mesh)
  }
  panel(9, 5, 0xffd9a0, 4.2, [-6, 5, 6])
  panel(6, 7, 0xff9a6a, 1.1, [8, -1, 5])
  panel(12, 2, 0xfff2dc, 2.6, [0, 8, 2])
  panel(4, 9, 0xc9a07a, 1.6, [-9, -2, -1])
  const target = generator.fromScene(env, 0.04)
  env.traverse((o) => {
    o.geometry?.dispose()
    o.material?.dispose()
  })
  generator.dispose()
  return target
}

function buildDoor() {
  const gold = new MeshStandardMaterial({ color: 0xeccab0, metalness: 1, roughness: 0.3 })
  const goldSoft = new MeshStandardMaterial({ color: 0xc79f86, metalness: 1, roughness: 0.4 })
  const body = new MeshStandardMaterial({ color: 0x5a2d3e, metalness: 0.85, roughness: 0.36 })
  const dark = new MeshStandardMaterial({ color: 0x34182a, metalness: 0.6, roughness: 0.5 })

  const door = new Group()
  const add = (geometry, material, x = 0, y = 0, z = 0, parent = door) => {
    const mesh = new Mesh(geometry, material)
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }

  add(new CylinderGeometry(2.45, 2.45, 0.5, 128), body).rotation.x = Math.PI / 2
  add(new TorusGeometry(2.55, 0.26, 40, 160), goldSoft)
  add(new TorusGeometry(2.0, 0.07, 24, 160), gold, 0, 0, 0.27)
  add(new TorusGeometry(1.25, 0.05, 24, 120), gold, 0, 0, 0.27)
  add(new CylinderGeometry(1.2, 1.2, 0.06, 96), dark, 0, 0, 0.27).rotation.x = Math.PI / 2

  // Vạch chia quanh mặt số: gộp thành hai InstancedMesh (vạch nhỏ và vạch lớn) thay vì 72 mesh riêng
  const helper = new Object3D()
  const minor = new InstancedMesh(new BoxGeometry(0.035, 0.12, 0.05), gold, 60)
  const major = new InstancedMesh(new BoxGeometry(0.035, 0.24, 0.05), gold, 12)
  let minorIndex = 0
  let majorIndex = 0
  for (let i = 0; i < 72; i++) {
    const angle = (i / 72) * Math.PI * 2
    helper.position.set(Math.cos(angle) * 1.62, Math.sin(angle) * 1.62, 0.28)
    helper.rotation.z = angle + Math.PI / 2
    helper.updateMatrix()
    if (i % 6 === 0) major.setMatrixAt(majorIndex++, helper.matrix)
    else minor.setMatrixAt(minorIndex++, helper.matrix)
  }
  door.add(minor, major)

  // Bu lông viền: thân trụ và mũ cầu, mỗi loại một InstancedMesh
  const bolts = new InstancedMesh(new CylinderGeometry(0.15, 0.15, 0.3, 32), gold, 12)
  const caps = new InstancedMesh(new SphereGeometry(0.1, 24, 16), goldSoft, 12)
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2
    helper.position.set(Math.cos(angle) * 2.22, Math.sin(angle) * 2.22, 0.26)
    helper.rotation.set(Math.PI / 2, 0, 0)
    helper.updateMatrix()
    bolts.setMatrixAt(i, helper.matrix)
    helper.position.z = 0.42
    helper.rotation.set(0, 0, 0)
    helper.updateMatrix()
    caps.setMatrixAt(i, helper.matrix)
  }
  door.add(bolts, caps)

  for (const side of [-1, 1]) add(new CylinderGeometry(0.22, 0.22, 0.9, 32), goldSoft, -2.78, side * 1.2, 0)

  // Vô lăng ba tay cầm, xoay theo tiến độ cuộn
  const wheel = new Group()
  wheel.position.z = 0.55
  door.add(wheel)
  add(new CylinderGeometry(0.5, 0.56, 0.3, 64), gold, 0, 0, 0, wheel).rotation.x = Math.PI / 2
  add(new TorusGeometry(0.98, 0.05, 24, 100), gold, 0, 0, 0, wheel)
  for (let k = 0; k < 3; k++) {
    const angle = (k / 3) * Math.PI * 2
    add(new CylinderGeometry(0.06, 0.07, 1.96, 24), gold, 0, 0, 0, wheel).rotation.z = angle
    for (const end of [-1, 1]) {
      add(
        new SphereGeometry(0.17, 32, 24),
        goldSoft,
        Math.cos(angle + Math.PI / 2) * 0.98 * end,
        Math.sin(angle + Math.PI / 2) * 0.98 * end,
        0,
        wheel,
      )
    }
  }
  add(new SphereGeometry(0.2, 32, 24), goldSoft, 0, 0, 0.18, wheel)

  return { door, wheel }
}

export function createVaultScene(canvas, { progressRef, motionOff: initialMotionOff }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.0

  const scene = new Scene()
  const camera = new PerspectiveCamera(30, 1, 0.05, 100)

  const envTarget = buildEnvironment(renderer)
  scene.environment = envTarget.texture

  const { door, wheel } = buildDoor()
  scene.add(door)

  // Hạt bụi vàng lơ lửng tạo chiều sâu
  const dustPositions = new Float32Array(DUST_COUNT * 3)
  const dustSeeds = []
  for (let i = 0; i < DUST_COUNT; i++) {
    dustPositions[i * 3] = (Math.random() - 0.5) * 14
    dustPositions[i * 3 + 1] = (Math.random() - 0.5) * 9
    dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 7 - 1
    dustSeeds.push(Math.random() * Math.PI * 2)
  }
  const dustGeometry = new BufferGeometry()
  dustGeometry.setAttribute('position', new BufferAttribute(dustPositions, 3))
  const dust = new Points(
    dustGeometry,
    new PointsMaterial({ color: 0xe2c29a, size: 0.035, transparent: true, opacity: 0.65, depthWrite: false }),
  )
  scene.add(dust)

  // Từ r155 đèn dùng đơn vị vật lý nên nhân thêm PI để giữ độ sáng như thiết kế gốc
  const key = new DirectionalLight(0xffe0b8, 1.1 * Math.PI)
  key.position.set(-4, 5, 7)
  const rim = new DirectionalLight(0xff8a6a, 0.7 * Math.PI)
  rim.position.set(7, -1, -3)
  scene.add(key, rim, new AmbientLight(0xffffff, 0.15 * Math.PI))

  let motionOff = initialMotionOff
  let aspect = 1
  let smoothed = progressRef.current
  let pointerX = 0
  let pointerY = 0
  let easedX = 0
  let easedY = 0
  let visible = true
  let frameId = 0
  const startTime = performance.now()

  const resize = () => {
    const width = canvas.clientWidth
    const height = canvas.clientHeight
    if (!width || !height) return
    renderer.setSize(width, height, false)
    aspect = width / height
    camera.aspect = aspect
    camera.updateProjectionMatrix()
    renderFrame(performance.now())
  }

  function renderFrame(now) {
    const t = (now - startTime) / 1000
    const target = progressRef.current
    smoothed = motionOff ? target : smoothed + (target - smoothed) * 0.085

    const sample = fitToViewport(sampleCamera(clamp(smoothed, 0, 1)), aspect)
    const parallax = motionOff ? 0 : 1
    easedX += (pointerX - easedX) * 0.05
    easedY += (pointerY - easedY) * 0.05
    const intro = motionOff ? 1 : easeOut(Math.min(t / 1.8, 1))

    camera.position.set(
      sample.position[0] + easedX * 0.25 * parallax,
      sample.position[1] - easedY * 0.15 * parallax,
      sample.position[2],
    )
    camera.lookAt(sample.target[0], sample.target[1], sample.target[2])

    door.rotation.y = sample.doorRotationY + (1 - intro) * -1.3
    door.rotation.x = motionOff ? 0 : Math.sin(t * 0.6) * 0.02
    door.scale.setScalar(0.88 + 0.12 * intro)
    wheel.rotation.z = -smoothed * Math.PI * 7 - (motionOff ? 0 : t * 0.08)

    if (!motionOff) {
      dust.rotation.y = t * 0.02
      for (let i = 0; i < DUST_COUNT; i++) {
        dustPositions[i * 3 + 1] += Math.sin(t + dustSeeds[i]) * 0.0009
      }
      dustGeometry.attributes.position.needsUpdate = true
    }
    renderer.render(scene, camera)
  }

  const loop = (now) => {
    cancelAnimationFrame(frameId)
    if (!visible || document.hidden) return
    renderFrame(now)
    frameId = requestAnimationFrame(loop)
  }

  const onPointerMove = (event) => {
    pointerX = (event.clientX / window.innerWidth - 0.5) * 2
    pointerY = (event.clientY / window.innerHeight - 0.5) * 2
  }
  const onVisibility = () => {
    if (!document.hidden) loop(performance.now())
  }
  window.addEventListener('pointermove', onPointerMove)
  document.addEventListener('visibilitychange', onVisibility)

  // Chỉ vẽ khi canvas còn nằm trong khung nhìn để tiết kiệm pin
  const intersection = new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting
    if (visible) loop(performance.now())
  })
  intersection.observe(canvas)
  const resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(canvas)

  resize()
  loop(performance.now())

  return {
    // Đổi tuỳ chọn chuyển động: bật "giảm chuyển động" thì dừng hạt bụi, bóng đổ nghiêng theo chuột và quán tính
    setMotionOff(value) {
      motionOff = value
      if (value) {
        pointerX = 0
        pointerY = 0
      }
      renderFrame(performance.now())
    },
    dispose() {
      cancelAnimationFrame(frameId)
      window.removeEventListener('pointermove', onPointerMove)
      document.removeEventListener('visibilitychange', onVisibility)
      intersection.disconnect()
      resizeObserver.disconnect()
      scene.traverse((object) => {
        object.geometry?.dispose()
        object.material?.dispose()
      })
      envTarget.dispose()
      renderer.dispose()
    },
  }
}
