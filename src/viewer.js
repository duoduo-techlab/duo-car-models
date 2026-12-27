import { MathUtils, Spherical } from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createCar } from './scene.js'
import { createMotion } from './motion.js'
import { views } from './models.js'

export async function startViewer({ canvas, frame, model, onProgress, onView, onSpin }) {
  const car = await createCar(canvas, model, onProgress)
  const { renderer, camera } = car
  const motion = model.animated && createMotion(car.model, car.clips)
  const orbit = new OrbitControls(camera, canvas)
  orbit.target.set(0, .8, 0)
  orbit.enablePan = false
  orbit.enableDamping = true
  orbit.dampingFactor = .12
  orbit.minDistance = 3.3
  orbit.maxDistance = 16
  orbit.minPolarAngle = .08
  orbit.maxPolarAngle = Math.PI / 2 - .025
  orbit.rotateSpeed = .62
  orbit.zoomSpeed = .85
  orbit.autoRotateSpeed = 1.6

  let frameId, previousTime, transition
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  const spherical = new Spherical()
  function draw() {
    frameId ??= requestAnimationFrame(tick)
  }

  function spin(on) {
    orbit.autoRotate = on
    if (on) {
      transition = null
      onView(-1)
    }
    onSpin(on)
    draw()
  }

  function goTo({ angle, elevation, distance }, animate = true) {
    spin(false)
    orbit.enableDamping = false
    orbit.update()
    orbit.enableDamping = true
    const theta = orbit.getAzimuthalAngle()
    const delta = MathUtils.euclideanModulo(angle - theta + Math.PI, 2 * Math.PI) - Math.PI
    transition = {
      start: performance.now(), duration: animate && !reducedMotion.matches ? 665 : 0,
      from: new Spherical(orbit.getDistance(), orbit.getPolarAngle(), theta),
      to: new Spherical(distance, Math.PI / 2 - elevation, theta + delta),
    }
    draw()
  }

  function tick(now) {
    frameId = undefined
    const dt = previousTime ? Math.min(.08, (now - previousTime) / 1000) : 1 / 60
    if (transition) {
      const { from, to, start, duration } = transition
      const t = duration ? MathUtils.smootherstep(now - start, 0, duration) : 1
      spherical.set(MathUtils.lerp(from.radius, to.radius, t),
        MathUtils.lerp(from.phi, to.phi, t), MathUtils.lerp(from.theta, to.theta, t))
      camera.position.setFromSpherical(spherical).add(orbit.target)
      if (t === 1) transition = null
      else draw()
    }
    orbit.update(dt)
    if (motion && motion.update(dt)) draw()
    // Counter the perspective shift of the nearest corner in three-quarter views.
    const width = canvas.clientWidth
    const height = canvas.clientHeight
    const size = frame.offsetWidth
    const offsetX = Math.sin(orbit.getAzimuthalAngle() * 2) * size * .041
    const offsetY = frame.offsetTop - height / 2
    const topView = Math.max(0, Math.cos(orbit.getPolarAngle()) - .24)
    canvas.parentElement.classList.toggle('detail', orbit.getDistance() < 8.9 || topView > .4)
    canvas.parentElement.classList.toggle('overhead', topView > .4)
    camera.fov = MathUtils.radToDeg(2 * Math.atan((5.55 + topView * 2.4) * height / (20 * size)))
    camera.setViewOffset(width, height, -offsetX, -offsetY, width, height)
    car.render()
    previousTime = frameId ? now : undefined
  }

  orbit.addEventListener('change', draw)
  function interrupt() {
    transition = null
    spin(false)
    onView(-1)
  }
  orbit.addEventListener('start', interrupt)
  canvas.addEventListener('keydown', event => {
    const moves = {
      ArrowLeft: () => orbit.rotateLeft(.9), ArrowRight: () => orbit.rotateLeft(-.9),
      ArrowUp: () => orbit.rotateUp(.7), ArrowDown: () => orbit.rotateUp(-.7),
      '+': () => orbit.dollyIn(.88), '=': () => orbit.dollyIn(.88), '-': () => orbit.dollyOut(.88),
    }
    if (!moves[event.key]) return
    event.preventDefault()
    interrupt()
    moves[event.key]()
  })
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas
    renderer.setPixelRatio(Math.min(2, Math.max(1.25, devicePixelRatio), 2680 / w))
    renderer.setSize(w, h, false)
    draw()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  observer.observe(frame)
  resize()
  goTo(views[0], false)
  return {
    paint(color) { car.setPaint(color); draw() },
    night(enabled) { car.setNight(enabled); draw() },
    set(key, value) { motion.set(key, value); draw() },
    view(index) { goTo(views[index]); onView(index) },
    roof() { goTo({ angle: 1.1, elevation: .82, distance: 10.5 }); onView(-1) },
    spin,
    reset() {
      if (motion) motion.reset()
      this.view(0)
    },
  }
}
