import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

// A panoramic lighting rig. The long softboxes create continuous highlights
// across the doors and hood as the camera moves.
function studio() {
  const map = document.createElement('canvas')
  map.width = 1024
  map.height = 512
  const ctx = map.getContext('2d')
  const light = ctx.createLinearGradient(0, 0, 0, map.height)
  for (const [height, color] of [
    [0, '#b3bfce'], [.24, '#79889b'], [.38, '#d8e2f3'], [.45, '#fbfcff'],
    [.49, '#727587'], [.505, '#191a20'], [.54, '#535459'], [.65, '#888889'], [1, '#333337'],
  ]) light.addColorStop(height, color)
  ctx.fillStyle = light
  ctx.fillRect(0, 0, map.width, map.height)
  for (const [x, y, width, height, color] of [
    [0, 178, 100, 66, '#242630'], [276, 180, 86, 69, '#21252d'],
    [745, 212, 123, 41, '#31353c'], [860, 166, 164, 78, '#242630'],
    [575, 175, 16, 81, '#181b22'], [0, 85, 275, 35, '#fff'],
    [400, 56, 418, 30, '#fff'], [306, 140, 360, 14, '#fff'],
    [630, 210, 28, 60, '#fff'], [101, 196, 33, 69, '#fff'],
  ]) {
    ctx.fillStyle = color
    ctx.fillRect(x, y, width, height)
  }
  const texture = new THREE.CanvasTexture(map)
  texture.mapping = THREE.EquirectangularReflectionMapping
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

// Soft shadow on the ground plus smaller, darker contact patches under the tires.
function contactShadow() {
  const map = document.createElement('canvas')
  map.width = map.height = 1024
  const ctx = map.getContext('2d')
  ctx.fillStyle = '#080b11'
  function patch(x, z, w, h, radius, blur, opacity) {
    ctx.filter = 'blur(' + blur + 'px)'
    ctx.globalAlpha = opacity
    ctx.beginPath()
    ctx.roundRect(512 + (x - w / 2) * 128, 512 + (z - h / 2) * 128, w * 128, h * 128, radius)
    ctx.fill()
  }
  patch(-.2, -.16, 2.52, 5.2, 112, 62, .3)
  patch(0, .02, 1.93, 4.49, 68, 21, .66)
  patch(0, .05, 1.64, 4.2, 54, 10, .94)
  for (const x of [-.81, .81]) {
    for (const z of [1.45, -1.34]) {
      patch(x, z, .42, .8, 28, 12, .8)
      patch(x, z, .27, .38, 10, 3, 1)
    }
  }
  const texture = new THREE.CanvasTexture(map)
  texture.colorSpace = THREE.SRGBColorSpace
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 8),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false, depthWrite: false }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.renderOrder = -1
  return shadow
}

// The GLB switches lights by scaling individual lamp meshes. Parenting the
// glow to each lens keeps it synchronized with those clips and with the doors.
function addGlows(model) {
  const map = document.createElement('canvas')
  map.width = map.height = 128
  const ctx = map.getContext('2d')
  const halo = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  const stops = [[0, '#fff'], [.12, '#ffffffaa'], [.5, '#ffffff20'], [1, '#ffffff00']]
  for (const [offset, color] of stops) halo.addColorStop(offset, color)
  ctx.fillStyle = halo
  ctx.fillRect(0, 0, 128, 128)
  const common = {
    map: new THREE.CanvasTexture(map), blending: THREE.AdditiveBlending,
    transparent: true, toneMapped: false, depthWrite: false,
  }
  const lamps = []
  model.traverse(node => {
    if (node.isMesh && /^LGT_(?!DRL)/.test(node.name)) lamps.push(node)
  })
  for (const lamp of lamps) {
    const isBeam = /HighBeam|Projector/.test(lamp.name)
    const color = lamp.material.emissive
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ ...common, color, opacity: .7 }))
    glow.scale.setScalar(isBeam ? .53 : /Fog|Mirror/.test(lamp.name) ? .12 : .25)
    lamp.add(glow)
    if (!isBeam) continue
    const distance = lamp.name.includes('HighBeam') ? 2.4 : 1.6
    const pool = new THREE.Mesh(
      new THREE.PlaneGeometry(2, distance * 2),
      new THREE.MeshBasicMaterial({ ...common, color, opacity: .45 }),
    )
    pool.rotation.x = -Math.PI / 2
    pool.position.set(lamp.position.x * .28, -.02 - lamp.position.y, distance)
    lamp.add(pool)
  }
}

// Visibility is baked per POSITION accessor, so instanced meshes reuse the same data.
function applyOcclusion({ parser, scene }, data) {
  if (!data) return
  const { meshes, accessors } = parser.json
  const positions = new Set(meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)))
  const offsets = new Map()
  let total = 0
  for (const id of [...positions].sort((a, b) => a - b)) {
    offsets.set(id, total)
    total += accessors[id].count
  }
  if (data.byteLength !== total) return
  const ao = new Uint8Array(data)
  scene.updateMatrixWorld(true)
  const point = new THREE.Vector3()
  scene.traverse(mesh => {
    if (!mesh.isMesh) return
    const ref = parser.associations.get(mesh)
    const id = meshes[ref.meshes].primitives[ref.primitives].attributes.POSITION
    const offset = offsets.get(id)
    const rgb = new Uint8Array(accessors[id].count * 3)
    const position = mesh.geometry.attributes.position
    for (let i = 0; i < rgb.length; i += 3) {
      let light = 255 * (.18 + .82 * (ao[offset + i / 3] / 255) ** 1.25)
      if (mesh.material.name === 'body') {
        const height = point.fromBufferAttribute(position, i / 3).applyMatrix4(mesh.matrixWorld).y
        light *= .54 + .46 * THREE.MathUtils.smoothstep(height, .26, .96)
      }
      rgb.fill(light, i, i + 3)
    }
    mesh.geometry.setAttribute('color', new THREE.BufferAttribute(rgb, 3, true))
    mesh.material.vertexColors = true
  })
}

export async function createCar(canvas, { url, animated }, progress) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.toneMappingExposure = 1.1
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(24, 1, .05, 60)
  scene.environment = studio()
  scene.environmentIntensity = 1.55
  const key = new THREE.DirectionalLight(0xfffaf5, 2.5)
  key.position.set(5, 7, 4)
  const rim = new THREE.DirectionalLight(0xe5efff, 2.6)
  rim.position.set(-4, 3, -4)
  scene.add(key, rim, contactShadow())

  const [gltf, ao] = await Promise.all([
    new GLTFLoader().loadAsync(url, progress),
    fetch(import.meta.env.BASE_URL + (animated ? 'occlusion-ii.bin' : 'occlusion.bin'))
      .then(r => r.arrayBuffer()).catch(() => null),
  ])
  applyOcclusion(gltf, ao)
  const model = gltf.scene
  model.position.y = -.008
  scene.add(model)

  const paint = model.getObjectByName('body_shell').material
  // The source left mirror omits the paint assignment on its first primitive.
  if (!animated) model.getObjectByName('mirror_L').children[0].material = paint
  const silver = paint.color.clone()
  model.traverse(mesh => {
    if (!mesh.isMesh) return
    const material = mesh.material
    switch (material.name) {
      case 'body':
        material.roughness = .27
        material.metalness = .49
        material.clearcoat = .54
        material.clearcoatRoughness = .14
        break
      case 'black':
        material.color.set(0x17181a)
        material.roughness = .38
        break
      case 'nikel':
        material.roughness = .21
        break
      case 'glass':
        material.transmission = 0
        material.color.set(0x10191f)
        material.transparent = true
        material.opacity = .76
        material.side = THREE.FrontSide
        material.envMapIntensity = 1
        break
      case 'glass1':
        material.opacity = .25
        break
      default:
        if (!animated && material.name.startsWith('LGT_')) {
          material.emissiveIntensity = material.name === 'LGT_mat_drl' ? 3 : 0
        }
    }
  })
  if (animated) {
    addGlows(model)
  } else {
    // Darken the empty space behind the open wheel arches in the older GLB.
    const liner = new THREE.BoxGeometry(1.69, .61, .98)
    const matte = new THREE.MeshBasicMaterial({ color: 0x090a0d, toneMapped: false })
    for (const z of [1.45, -1.34]) {
      const well = new THREE.Mesh(liner, matte)
      well.position.set(0, .56, z)
      model.add(well)
    }
  }

  return {
    renderer, scene, camera, model, clips: gltf.animations,
    setPaint(hex) {
      if (hex) paint.color.set(hex)
      else paint.color.copy(silver)
    },
    setNight(enabled) {
      scene.environmentIntensity = enabled ? .48 : 1.55
      key.intensity = enabled ? .75 : 2.5
      rim.intensity = enabled ? 1.25 : 2.6
    },
    render() { renderer.render(scene, camera) },
  }
}
