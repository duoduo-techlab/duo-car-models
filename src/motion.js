import { AnimationMixer, LoopOnce, LoopRepeat, MathUtils } from 'three'

const beams = ['Light_LowBeam_On', 'Light_HighBeam_On']
const signals = ['Light_TurnLeft', 'Light_TurnRight', 'Light_Hazard']

export function createMotion(model, clips) {
  const mixer = new AnimationMixer(model)
  const actions = new Map()
  const parts = new Map()
  for (const clip of clips) {
    const key = clip.name
    if (!/(_Open|_Fold|_Low|_On)$/.test(key) && !signals.includes(key)) continue
    const action = mixer.clipAction(clip)
    actions.set(key, action)
    if (key.endsWith('_Open') || key.endsWith('_Fold')) {
      const pane = key.startsWith('Window_')
        ? model.getObjectByName(key.replace('Window_', 'door_').replace('_Open', '_glass'))
        : null
      parts.set(key, { action, pane, target: 0 })
    }
  }

  function set(key, value) {
    const action = actions.get(key)
    if (!action) return
    if (parts.has(key)) {
      parts.get(key).target = MathUtils.clamp(value, 0, 1) * action.getClip().duration
    } else if (key.startsWith('Light_')) {
      if (!value) {
        action.stop()
        return
      }
      const group = signals.includes(key) ? signals : beams.includes(key) ? beams : []
      for (const name of group) {
        if (name !== key) actions.get(name)?.stop()
      }
      if (group !== signals) {
        action.time = action.getClip().duration
        action.paused = true
      }
      action.play()
    } else if (value > 0) {
      action.paused = false
      action.timeScale = value
      action.setLoop(LoopRepeat, Infinity).play()
    } else if (key.startsWith('Wiper_')) {
      // Let the blades finish their current sweep before parking.
      action.clampWhenFinished = true
      action.setLoop(LoopOnce, 1)
    } else {
      action.paused = true
    }
  }

  function reset() {
    mixer.stopAllAction()
    for (const part of parts.values()) {
      part.target = 0
      // The exported window morphs default to all ones. Their closed pose
      // comes from the first animation sample, including on the first render.
      part.action.paused = true
      part.action.play()
      if (part.pane) part.pane.visible = true
    }
    set('Light_DRL_On', 1)
    mixer.update(0)
  }

  function update(dt) {
    let moving = false
    // Seek along the same opening clip in either direction. This also keeps
    // the support rods and window morph targets in sync on mid-motion changes.
    for (const { action, pane, target } of parts.values()) {
      if (action.time === target) continue
      const delta = target - action.time
      action.time = Math.abs(delta) <= dt ? target : action.time + Math.sign(delta) * dt
      if (pane) pane.visible = action.time < action.getClip().duration
      if (action.time !== target) moving = true
    }
    mixer.update(dt)
    for (const action of actions.values()) {
      if (action.isRunning()) return true
    }
    return moving
  }

  reset()
  return { set, reset, update }
}
