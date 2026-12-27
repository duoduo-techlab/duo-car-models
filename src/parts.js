const sides = ['front_L', 'front_R', 'rear_L', 'rear_R']
const corners = ['左前', '右前', '左后', '右后']
const windows = sides.map(side => 'Window_' + side + '_Open')
const doors = sides.map(side => 'Door_' + side + '_Open')
const mirrors = ['Mirror_L_Fold', 'Mirror_R_Fold']
const beams = ['Light_LowBeam_On', 'Light_HighBeam_On']
const signals = ['Light_TurnLeft', 'Light_Hazard', 'Light_TurnRight']
const lights = ['Light_DRL_On', ...beams, 'Light_Position_On', 'Light_FogFront_On',
  'Light_FogRear_On', 'Light_Brake_On', ...signals]
const groups = [
  ['车门', '<path d="M3 20v-8l6-7q1-1 3-1h8a1 1 0 0 1 1 1v15H3Zm0-8h18m-7 3h3"/>'],
  ['车窗', '<path d="m3 14 6-9h12v13H3Zm0 0 18-4M9 12l3-4m2 3 1.5-2M5 21h14"/>'],
  ['后视镜', '<path d="M2 10q0-5 6-5h3q7 0 8 7 0 4-4 4H6q-4 0-4-4Zm13 6 2.5 3H22m-17-6h6"/>'],
  ['雨刮', '<path d="M2 7Q12 0 22 7l-3 10q-7-3-14 0ZM12 21l5-11M9 21h5"/>'],
  ['车灯', '<path d="M12 5c13 0 13 14 0 14-2 0-2-14 0-14ZM7 6 2 8m5 2-5 2m5 2-5 2m5 2-5 2"/>'],
  ['车轮', '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6.8"/><circle cx="12" cy="12" r="1.6"/><path d="M12 5.3v5m-6.5-.5 5 1.7m7.9-1.7-5 1.7m-5.4 6 3.1-4.2m4.9 4.2-3.1-4.2"/>'],
]

export function partControls(nav, panel, viewer) {
  const values = new Map()
  const refresh = []
  const panels = []
  let current = -1
  function toggle(index) {
    current = index === current ? -1 : index
    panel.hidden = current === -1
    document.body.classList.toggle('parts-open', !panel.hidden)
    panels.forEach(({ tab, content }, i) => {
      tab.setAttribute('aria-expanded', i === current)
      content.hidden = i !== current
    })
  }

  for (const [i, [title, path]] of groups.entries()) {
    const tab = document.createElement('button')
    tab.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + path + '</svg>' + title
    tab.setAttribute('aria-controls', 'part-panel')
    tab.setAttribute('aria-expanded', false)
    tab.onclick = () => toggle(i)
    nav.append(tab)
    const content = document.createElement('div')
    content.hidden = true
    panel.append(content)
    panels.push({ tab, content })
  }

  function set(key, value) {
    if (value) {
      for (const group of [beams, signals]) {
        if (group.includes(key)) for (const other of group) values.set(other, 0)
      }
    }
    values.set(key, value)
    viewer().set(key, value)
    if (key === 'Sunroof_Open' && value) viewer().roof()
    refresh.forEach(fn => fn())
  }

  function row(index, title) {
    const line = document.createElement('div')
    if (title) {
      const label = document.createElement('span')
      label.textContent = title
      line.append(label)
    }
    panels[index].content.append(line)
    return line
  }

  function button(parent, label, click) {
    const b = document.createElement('button')
    b.textContent = label
    b.onclick = click
    parent.append(b)
    return b
  }

  function switches(parent, keys, labels, allLabels) {
    keys.forEach((key, i) => {
      const b = button(parent, labels[i], () => set(key, values.get(key) ? 0 : 1))
      refresh.push(() => b.setAttribute('aria-pressed', !!values.get(key)))
    })
    if (allLabels) {
      const allOn = () => keys.every(key => values.get(key))
      const all = button(parent, '', () => {
        const next = allOn() ? 0 : 1
        keys.forEach(key => set(key, next))
      })
      refresh.push(() => { all.textContent = allLabels[Number(allOn())] })
    }
  }

  function options(index, title, key, labels, speeds) {
    const line = row(index, title)
    labels.forEach((label, i) => {
      const b = button(line, label, () => set(key, speeds[i]))
      refresh.push(() => b.setAttribute('aria-pressed', (values.get(key) || 0) === speeds[i]))
    })
  }

  switches(row(0), doors, corners.map(name => name + '门'), ['四门全开', '四门全关'])
  switches(row(0), ['Hood_Open', 'Liftgate_Open'], ['发动机盖', '后备箱'])
  switches(row(1), windows, corners.map(name => name + '窗'), ['全部降下', '全部升起'])
  options(1, '天窗', 'Sunroof_Open', ['关闭', '起翘', '打开'], [0, .2, 1])
  switches(row(2), mirrors, ['折叠左侧', '折叠右侧'], ['全部折叠', '全部展开'])
  options(3, '前雨刮', 'Wiper_Front_Low', ['关闭', '慢速', '快速'], [0, 1, 2])
  options(3, '后雨刮', 'Wiper_Rear_Low', ['关闭', '慢速', '快速'], [0, 1, 2])
  switches(row(4), lights.slice(0, 5), ['日行灯', '近光灯', '远光灯', '示廓灯', '前雾灯'])
  switches(row(4), lights.slice(5), ['后雾灯', '刹车灯', '左转向', '双闪', '右转向'])
  options(5, '车轮转速', 'Wheel_Low', ['停止', '低速', '中速', '高速'], [0, 1, 3, 6])

  function reset() {
    values.clear()
    values.set('Light_DRL_On', 1)
    refresh.forEach(fn => fn())
    toggle(-1)
  }
  reset()
  return { reset, close: () => toggle(-1) }
}
