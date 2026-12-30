import { Box, Check, ChevronDown, Copy, Download, FileBox, Film,
  Maximize, Minimize, Moon, RotateCcw, Share2, Sun, Users, X, createIcons } from 'lucide'
import { models, paints, views } from './models.js'
import { partControls } from './parts.js'

const $ = selector => document.querySelector(selector)
const modelId = new URLSearchParams(location.search).get('model')
const model = models.find(item => item.id === modelId) ?? models[0]
const icons = { Box, Check, ChevronDown, Copy, Download, FileBox, Film,
  Maximize, Minimize, Moon, RotateCcw, Share2, Sun, Users, X }
const renderIcons = () => createIcons({ icons, attrs: { 'stroke-width': 1.8, 'aria-hidden': 'true' } })
const image = (item, index) => import.meta.env.BASE_URL + item.poster + '-' + index + '.webp'
const body = document.body
const dialog = $('dialog')
const status = $('#status')
const canvas = $('#viewer')
let viewer
let night = false
let rotating = false
let chosen = 0
let currentView = 0
let failed = false

document.title = model.name + ' 2024 · DUO Models'
$('h1').textContent = model.name
$('#english').textContent = model.english
$('#format').textContent = 'GLB · ' + model.files[0].size
$('#poster').src = image(model, 0)
body.classList.toggle('static', !model.animated)
const controls = model.animated && partControls($('#parts'), $('#part-panel'), () => viewer)
$('#parts').hidden = !controls
$('#parts').inert = true

for (const item of models) {
  const link = document.createElement('a')
  link.href = '?model=' + item.id
  link.innerHTML = `<img src="${image(item, 0)}" alt="">
    <div><strong>${item.name}</strong><small>2024 款 · ${item.animated ? '动画版 / 静态版' : '燃油版'}</small></div>`
  if (item === model) {
    link.setAttribute('aria-current', 'page')
    link.innerHTML += '<i data-lucide="check"></i>'
  }
  $('#models').append(link)
}
function library(show) {
  $('#models').hidden = !show
  $('#library').setAttribute('aria-expanded', show)
}
$('#library').onclick = () => library($('#models').hidden)
document.addEventListener('pointerdown', e => {
  if (!e.target.closest('.library')) library(false)
  if (controls && !e.target.closest('#parts, #part-panel')) controls.close()
})
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return
  library(false)
  if (controls) controls.close()
  if (body.classList.contains('expanded')) full(false)
})

function show(title, content) {
  if (controls) controls.close()
  library(false)
  $('#dialog-title').textContent = title
  $('#details').innerHTML = content
  renderIcons()
  if (!dialog.open) dialog.showModal()
}
$('#close').onclick = () => dialog.close()
dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close() })
const description = `<div class="model"><img alt="" src="${image(model, 0)}">
  <div><strong>${model.name}</strong><small>2024 款 · SUV</small></div></div>`

$('#info').onclick = () => {
  const stats = { '文件格式': 'GLB (glTF 2.0)', '文件大小': model.files[0].size, ...model.stats }
  show('模型信息', description + '<dl>' + Object.entries(stats).map(([key, value]) =>
    '<div><dt>' + key + '</dt><dd>' + value + '</dd></div>').join('') +
    '</dl><p>以上为' + (model.animated ? '动画版' : '静态版') +
    '文件数据，网格与三角面按共享几何体去重统计。</p>' +
    '<button class="primary" id="get-file"><i data-lucide="download"></i>下载模型</button>')
  $('#get-file').onclick = download
}
function download() {
  show('下载模型', description + model.files.map(file => `
    <a class="file" download="${model.id}${file.suffix}.glb" href="${file.url}">
      <i data-lucide="${file.suffix ? 'film' : 'file-box'}"></i>
      <div><strong>${file.name}</strong>
        <small>GLB · ${file.size}${file.suffix ? ' · 50 段动画' : ''}</small>
      </div>
      <i data-lucide="download"></i>
    </a>`).join('') + '<p>下载文件保留原始银灰色车漆，网页试色仅用于预览。</p>')
}
const QQ_GROUP = '1062571544'
$('#community').onclick = () => {
  show('用户交流群', `<div class="qq">
      <p class="qq-lede">这是 DUO Models 的用户交流群。车模使用、试色和下载遇到问题，或者想看新车型进度，都可以来群里聊。</p>
      <figure class="qq-card">
        <img src="${import.meta.env.BASE_URL}qq-group.png" width="248" height="229"
             loading="lazy" decoding="async"
             alt="DUO Models 用户 QQ 群二维码，群号 ${QQ_GROUP}">
        <figcaption>扫一扫，加入群聊</figcaption>
      </figure>
      <p class="qq-num"><span>QQ 群号</span><strong>${QQ_GROUP}</strong></p>
      <button id="copy-qq" class="primary"><i data-lucide="copy"></i>复制群号</button>
    </div>`)
  $('#copy-qq').onclick = async () => {
    const button = $('#copy-qq')
    try {
      await copyText(QQ_GROUP)
      button.innerHTML = '<i data-lucide="check"></i>已复制'
      renderIcons()
    } catch {
      button.textContent = '复制失败，请手动输入群号'
    }
  }
}
async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text)
  const area = document.createElement('textarea')
  area.value = text
  area.setAttribute('readonly', '')
  area.style.cssText = 'position:fixed;top:-1000px;opacity:0'
  document.body.appendChild(area)
  area.select()
  try {
    if (!document.execCommand('copy')) throw new Error('copy failed')
  } finally {
    document.body.removeChild(area)
  }
}
$('#download').onclick = download
$('#share').onclick = () => {
  show('分享车模', description + `<input readonly aria-label="车模链接">
    <button id="copy" class="primary"><i data-lucide="copy"></i>复制链接</button>`)
  const input = $('#details input')
  input.value = location.href
  input.onclick = () => input.select()
  $('#copy').onclick = async () => {
    const button = $('#copy')
    try {
      await navigator.clipboard.writeText(input.value)
      button.innerHTML = '<i data-lucide="check"></i>已复制'
      renderIcons()
    } catch {
      input.select()
      button.textContent = '请手动复制上方链接'
    }
  }
}
renderIcons()

function select(group, index) {
  Array.from($(group).children).forEach((b, i) => b.setAttribute('aria-pressed', i === index))
}
function paint(index) {
  chosen = index
  const [name, color] = paints[index]
  if (viewer) viewer.paint(color)
  $('#color-name').textContent = name
  select('#paints', index)
}
paints.forEach(([name, , swatch], i) => {
  const button = document.createElement('button')
  button.setAttribute('aria-label', name)
  button.title = name
  button.style.setProperty('--color', swatch)
  button.onclick = () => paint(i)
  $('#paints').append(button)
})
paint(0)

function onView(index) {
  currentView = index
  if (index !== -1) $('#poster').src = image(model, index)
  select('#views', index)
}
views.forEach(({ label }, i) => {
  const button = document.createElement('button')
  button.setAttribute('aria-label', label)
  button.title = label
  button.innerHTML = '<img alt="" src="' + image(model, i) + '">'
  button.onclick = () => viewer ? viewer.view(i) : onView(i)
  $('#views').append(button)
})
onView(0)

function onSpin(on) {
  rotating = on
  $('#spin').setAttribute('aria-pressed', on)
  $('#spin').title = on ? '暂停旋转' : '自动旋转'
}
$('#spin').onclick = () => viewer?.spin(!rotating)
$('#night').onclick = () => {
  night = !night
  body.classList.toggle('night', night)
  $('#night').setAttribute('aria-pressed', night)
  viewer?.night(night)
}
$('#reset').onclick = () => {
  if (controls) controls.reset()
  if (viewer) viewer.reset()
  else onView(0)
}

function full(enabled) {
  body.classList.toggle('expanded', enabled)
  const label = enabled ? '退出全屏' : '全屏预览'
  $('#fullscreen').setAttribute('aria-label', label)
  $('#fullscreen').title = label
}
$('#fullscreen').onclick = async () => {
  if (document.fullscreenElement) await document.exitFullscreen()
  else if (body.classList.contains('expanded')) full(false)
  else {
    full(true)
    // iOS browsers can still use an edge-to-edge view without the Fullscreen API.
    try { await document.documentElement.requestFullscreen?.() } catch { full(true) }
  }
}
document.addEventListener('fullscreenchange', () => full(!!document.fullscreenElement))

function fallback(message) {
  failed = true
  body.classList.remove('ready')
  body.classList.add('fallback')
  canvas.parentElement.classList.remove('detail', 'overhead')
  controls && controls.close()
  viewer = null
  onView(0)
  status.textContent = message + '，可切换图片视角或下载模型。'
}
canvas.addEventListener('webglcontextlost', () => fallback('3D 预览已中断'))
async function load() {
  try {
    const { startViewer } = await import('./viewer.js')
    viewer = await startViewer({
      canvas, frame: $('#frame'), model, onView, onSpin,
      onProgress(event) {
        if (!event.total || failed) return
        const pct = Math.min(100, Math.round(100 * event.loaded / event.total))
        status.textContent = pct < 100 ? '正在加载 3D 车模 ' + pct + '%' : '正在渲染 3D 车模'
      },
    })
    if (failed) return
    viewer.paint(paints[chosen][1])
    viewer.night(night)
    if (currentView > 0) viewer.view(currentView)
    requestAnimationFrame(() => {
      if (!failed) {
        body.classList.add('ready')
        $('#parts').inert = false
      }
    })
  } catch (error) {
    console.error(error)
    fallback('3D 预览不可用')
  }
}
load()
