const c = window.site,
  $ = (s, e = document) => e.querySelector(s),
  all = (s, e = document) => [...e.querySelectorAll(s)],
  home = !!$('#contact')
const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (character) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character],
)
$('link[rel=icon]').href = c.favicon
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const currentService = document.body.dataset.service
const serviceNames = Object.keys(c.services)
const servicePaths = ['google.html', 'meta.html', 'creative.html']
const legalPaths = ['privacy.html', 'terms.html', 'cookies.html']
const defaultLabels = ['Google Ads', 'Meta Ads', 'Creative Lab', 'Privacy', 'Terms', 'Cookies']
const configuredLabels = [...serviceNames, ...Object.keys(c.legal)]
const replaceLabels = (text) => text.replace(/Google Ads|Meta Ads|Creative Lab|\bPrivacy\b|\bTerms\b|\bCookies\b/g,
  (label) => configuredLabels[defaultLabels.indexOf(label)] ?? label,
)
document.title = (home ? '' : replaceLabels(document.title) + ' | ') + c.title
// Меняем только текст и доступные подписи, сохраняя вложенные иконки и разметку.
all('main,aside').forEach((root) => {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  let node
  while ((node = walker.nextNode())) node.textContent = replaceLabels(node.textContent)
  all('[alt],[aria-label]', root).forEach((element) => {
    for (const attribute of ['alt', 'aria-label']) {
      if (element.hasAttribute(attribute)) element.setAttribute(attribute, replaceLabels(element.getAttribute(attribute)))
    }
  })
})
const brand =
  '<a class="brand" href="' + escapeHTML(c.links.Home) + '"><img src="' + escapeHTML(c.logo) + '" alt=""><span data-name></span></a>'
const links = (o) =>
  Object.entries(o)
    .map(([k, v]) => '<a href="' + escapeHTML(v) + '">' + escapeHTML(k) + '</a>')
    .join('')
$('header').innerHTML = `<div class="bar">${brand}<nav id="navigation" aria-label="Main">${Object.entries(
  c.links,
)
  .filter(([k]) => k !== 'Contact')
  .map(([k, v]) =>
    k === 'Services'
      ? `<div class="drop"><a href="${escapeHTML(v)}">${escapeHTML(k)}</a><div>${links(c.services)}</div></div>`
      : `<a href="${escapeHTML(v)}">${escapeHTML(k)}</a>`,
  )
  .join(
    '',
  )}<div class="mobileart" aria-hidden="true"><img src="img/menu0.webp" decoding="async" alt=""><span>${escapeHTML(c.footer)}</span><img src="img/menu1.webp" decoding="async" alt=""></div></nav><a class="contact" href="${escapeHTML(c.links.Contact)}">Contact</a><button class="burger" aria-controls="navigation" aria-label="Open menu" aria-expanded="false"><i></i></button></div>`
$('footer').innerHTML =
  `<div>${brand}<p>${escapeHTML(c.footer)}<br>${escapeHTML(c.address)}</p><a data-email></a></div><div>${links(c.links)}</div><div>${links(c.services)}${links(c.legal)}</div><small>© ${new Date().getFullYear()} ${escapeHTML(c.company)}. ${escapeHTML(c.disclaimer)}</small>`
all('[data-name]').forEach((x) => (x.textContent = c.name))
all('[data-company]').forEach((x) => (x.textContent = c.company + ' · ' + c.address))
all('[data-email]').forEach((x) => {
  x.href = 'mailto:' + c.email
  x.textContent = c.email
})
const burger = $('.burger'),
  nav = $('nav'),
  small = matchMedia('(max-width:1050px)')
function menu(open) {
  document.body.classList.toggle('open', open)
  burger.setAttribute('aria-expanded', String(open))
  burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu')
  all('main,footer,aside').forEach((el) => (el.inert = open))
  if (open) {
    nav.scrollTop = 0
    $('a', nav).focus({ preventScroll: true })
  }
}
burger.onclick = () => menu(!document.body.classList.contains('open'))
small.addEventListener('change', () => menu(false))
document.addEventListener('keydown', (e) => {
  if (!document.body.classList.contains('open')) return
  if (e.key === 'Escape') {
    menu(false)
    burger.focus()
    return
  }
  if (e.key === 'Tab') {
    const items = all('header a,header button'),
      first = items[0],
      last = items.at(-1)
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }
})
const urls = { ...c.legal, ...c.services }
const paths = [...legalPaths, ...servicePaths]
const destinations = [...Object.values(c.legal), ...Object.values(c.services)]
const navigationPaths = {
  'index.html': c.links.Home,
  'index.html#about': c.links.About,
  'index.html#services': c.links.Services,
  'index.html#team': c.links.Team,
  'index.html#reviews': c.links.Reviews,
  'index.html#pricing': c.links.Pricing,
}
all('main a[href],aside a[href]').forEach((a) => {
  const url = a.getAttribute('href')
  const idx = paths.indexOf(url)
  if (idx >= 0) a.href = destinations[idx] || url
  if (navigationPaths[url]) a.href = navigationPaths[url]
  if (url === '#contact' || url === 'index.html#contact') {
    const dest = new URL(c.links.Contact, location.href)
    if (currentService !== undefined) {
      dest.searchParams.set('service', currentService)
      if (a.dataset.plan) dest.searchParams.set('plan', a.dataset.plan)
      if (a.dataset.interest) dest.searchParams.set('example', a.dataset.interest)
    }
    a.href = dest.href
  }
})
const loader = $('.loader')
let leaving = false
document.addEventListener('click', (e) => {
  const a = e.target.closest('a')
  if (
    !a ||
    e.defaultPrevented ||
    e.button !== 0 ||
    e.ctrlKey ||
    e.metaKey ||
    e.shiftKey ||
    e.altKey ||
    a.target ||
    a.download
  )
    return
  if (document.body.classList.contains('open')) menu(false)
  if (a.origin !== location.origin || !['http:', 'https:'].includes(a.protocol)) return
  if (
    a.search === location.search &&
    (a.pathname === location.pathname || (home && a.pathname.endsWith('/index.html')))
  ) {
    const target = document.getElementById(a.hash.slice(1))
    if (target) {
      e.preventDefault()
      history.pushState(null, '', a.href)
      target.scrollIntoView()
    } else if (!a.hash) {
      e.preventDefault()
      history.pushState(null, '', a.href)
      scrollTo(0, 0)
    }
    return
  }
  if (reduced.matches) return
  e.preventDefault()
  if (leaving) return
  leaving = true
  const label =
    a.hash === '#contact'
      ? 'Contact'
      : a.hash
        ? a.hash.slice(1)
        : a.pathname.endsWith('/index.html')
          ? c.name
          : Object.keys(urls).find((k) => {
              const target = new URL(urls[k], location.href)
              return a.origin === target.origin && a.pathname === target.pathname
            }) || c.name
  $('.search-load span').textContent = label
  loader.hidden = false
  const hint = document.createElement('link')
  hint.rel = 'prefetch'
  hint.href = a.href
  document.head.append(hint)
  setTimeout(() => location.assign(a.href), 760)
  setTimeout(() => {
    leaving = false
    loader.hidden = true
  }, 3800)
})
window.addEventListener('pageshow', () => {
  loader.hidden = true
  leaving = false
})
try {
  $('aside').hidden = !!localStorage.getItem('dotpop-policy')
} catch {
  $('aside').hidden = false
}
$('aside button').onclick = () => {
  $('aside').hidden = true
  try {
    localStorage.setItem('dotpop-policy', '1')
  } catch {}
}
all('.slider').forEach((box) => {
  const cards = all('article', box)
  let i = 0,
    x,
    y
  function show(d) {
    i = (i + d + cards.length) % cards.length
    cards.forEach((card, j) => (card.hidden = j !== i))
  }
  show(0)
  all('button', box).forEach((btn, j) => (btn.onclick = () => show(j ? 1 : -1)))
  box.onpointerdown = (e) => {
    x = e.clientX
    y = e.clientY
    if (!e.target.closest('button')) box.setPointerCapture(e.pointerId)
  }
  box.onpointerup = (e) => {
    if (Math.abs(e.clientX - x) > 45 && Math.abs(e.clientY - y) < 65) show(e.clientX < x ? 1 : -1)
  }
  box.onkeydown = (e) => {
    if (e.key === 'ArrowRight') show(1)
    if (e.key === 'ArrowLeft') show(-1)
  }
  setInterval(() => {
    if (
      !document.hidden &&
      !box.querySelector('button:focus-visible') &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      show(1)
  }, 3500)
})
if ($('.switch')) {
  const buttons = all('.switch button'),
    plot = $('.plot')
  let frame = 0,
    visible = false,
    values = [],
    bars = [],
    labels = [],
    unit = '',
    formatter
  function draw(progress) {
    values.forEach((value, i) => {
      bars[i].style.transform = `scaleX(${progress})`
      const number = formatter.format(value * progress)
      labels[i].textContent = unit === '$' ? unit + number : number + unit
    })
  }
  function animate() {
    cancelAnimationFrame(frame)
    if (reduced.matches) {
      draw(1)
      plot.setAttribute('aria-busy', 'false')
      return
    }
    draw(0)
    plot.setAttribute('aria-busy', 'true')
    const start = performance.now()
    function tick(now) {
      const progress = Math.min(1, (now - start) / 1200)
      draw(1 - (1 - progress) ** 3)
      if (progress < 1) frame = requestAnimationFrame(tick)
      else {
        frame = 0
        plot.setAttribute('aria-busy', 'false')
      }
    }
    frame = requestAnimationFrame(tick)
  }
  function compare(i) {
    if (buttons[i].getAttribute('aria-pressed') === 'true') return
    cancelAnimationFrame(frame)
    plot.setAttribute('aria-busy', 'true')
    buttons.forEach((b, j) => b.setAttribute('aria-pressed', j === i))
    const { before, after, note } = buttons[i].dataset
    unit = buttons[i].dataset.unit
    values = [Number(before), Number(after)]
    const decimals = Math.max(...[before, after].map((value) => (value.split('.')[1] || '').length))
    formatter = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })
    plot.innerHTML =
      values
        .map(
          (v, j) =>
            `<div><b>${j ? 'After' : 'Before'}</b><span aria-hidden="true"><u style="width:${(100 * v) / Math.max(...values)}%"></u></span><strong></strong></div>`,
        )
        .join('') +
      '<em>' +
      note +
      '</em>'
    bars = all('u', plot)
    labels = all('strong', plot)
    draw(1)
    plot.setAttribute('aria-busy', 'false')
    if (visible) animate()
  }
  buttons.forEach((b, j) => activate(b, () => compare(j)))
  compare(0)
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return
      visible = true
      animate()
      observer.disconnect()
    },
    { threshold: 0.25 },
  )
  observer.observe(plot)
  reduced.addEventListener('change', () => {
    if (reduced.matches) animate()
  })
}
if (home) {
  $('#contact h2').textContent = c.collaboration.title
  const intro = $('#contact p')
  intro.textContent = c.collaboration.text
  setupTextLens(intro)
  const f = $('form'),
    out = $('output'),
    submit = $('form .btn')
  submit.textContent = c.form.button
  f.action = c.form.endpoint

  const params = new URLSearchParams(location.search)
  const ref = params.has('service')
    ? Number(params.get('service'))
    : Object.values(c.services).findIndex((s) => {
        if (!document.referrer) return false
        const source = new URL(document.referrer)
        const target = new URL(s, location.href)
        return source.origin === target.origin && source.pathname === target.pathname
      })
  setupFields(f, ref, out)
  const brief = $('textarea')
  let preset = ''
  function fillBrief(text) {
    if (!brief.value || brief.value === preset) {
      preset = text
      brief.value = text
    }
  }
  if (Number.isInteger(ref) && serviceNames[ref]) {
    const plan = params.get('plan'),
      example = params.get('example')
    if (plan) fillBrief('I’m interested in the ' + serviceNames[ref] + ' ' + plan.slice(0, 32) + ' plan. ')
    else if (example)
      fillBrief(
        'I’d like to discuss a ' +
          serviceNames[ref] +
          ' campaign like the ' +
          example.slice(0, 45) +
          ' example. ',
      )
  }
  all('.plan a').forEach(
    (a) =>
      (a.onclick = () =>
        fillBrief(
          'I’m interested in the ' + a.closest('article').querySelector('h3').textContent + ' plan. ',
        )),
  )
  f.onsubmit = async (e) => {
    e.preventDefault()
    if (submit.disabled) return
    if (!f.checkValidity() || !f.elements.name.value.trim() || !f.elements.message.value.trim()) {
      const invalid = all('input,textarea', f).find(
        (x) => !x.validity.valid || (['name', 'message'].includes(x.name) && !x.value.trim()),
      )
      invalid.setAttribute('aria-invalid', 'true')
      invalid.focus()
      out.textContent = {
        name: 'Please enter your name.',
        email: 'Enter a valid email address.',
        message: 'Tell us a little about your project.',
        consent: 'Please confirm you have read the privacy policy.',
      }[invalid.name]
      return
    }
    if (/\.example$/i.test(c.email.trim())) {
      out.textContent = 'Preview only. Set a working studio email before sending.'
      return
    }
    submit.disabled = true
    out.textContent = 'Sending…'
    try {
      const r = await fetch(c.form.endpoint, {
        method: 'POST',
        body: new FormData(f),
        signal: AbortSignal.timeout(30000),
      })
      if (!r.ok || (await r.json()).ok !== true) throw Error()
      f.reset()
      out.textContent = c.form.success
    } catch {
      out.textContent = 'Delivery could not be confirmed. Please email ' + c.email
    } finally {
      submit.disabled = false
    }
  }
}
const watch = new IntersectionObserver((entries) =>
  entries.forEach(({ target: t, isIntersecting: v }) => {
    if (v) {
      t.classList.add('in')
      reveal(t)
      watch.unobserve(t)
    }
  }),
)
all('section,.doc article,.bubbles').forEach((s) => watch.observe(s))
const photos = all('.photo'),
  sections = all('section[id]'),
  navItems = all('nav a')
let ticking = false
function move() {
  ticking = false
  const active = sections.filter((s) => s.getBoundingClientRect().top < innerHeight * 0.44).pop()
  if (!reduced.matches && scrollY < 1000)
    photos.forEach((p, i) => (p.style.translate = '0 ' + Math.min(scrollY, 900) * (i ? -0.09 : 0.09) + 'px'))
  navItems.forEach((a) =>
    a.classList.toggle(
      'active',
      home
        ? a.hash === (active ? '#' + active.id : '') && a.pathname === new URL(c.links.Home, location.href).pathname
        : a.pathname === location.pathname,
    ),
  )
}
window.addEventListener(
  'scroll',
  () => {
    if (!ticking) {
      ticking = true
      requestAnimationFrame(move)
    }
  },
  { passive: true },
)
move()
const anchor = document.getElementById(location.hash.slice(1))
if (anchor)
  document.fonts.ready.then(() => requestAnimationFrame(() => anchor.scrollIntoView({ behavior: 'instant' })))
const icon = (n) => '<img alt="" src="img/' + n + '.webp">'
const symbols = [
  'M3 10 12 3 21 10V21H15V14H9V21H3Z',
  'M12 2A10 10 0 1 1 11.99 2ZM12 10V17M12 6V7',
  'M2 6H10L12 9H22V20H2Z',
  'M8 3A4 4 0 1 0 8.01 3M2 21V18Q8 10 14 18V21M16 5Q22 9 16 12M18 15Q22 16 22 21',
  'M3 4H21V17H11L6 21V17H3ZM7 10H8M12 10H13M17 10H18',
  'M2 3H12L22 13 13 22 2 11ZM7 7H8V8H7Z',
  'M2 5H22V19H2ZM2 5 12 13 22 5',
]
all('nav>a,.drop>a,.contact').forEach((a, i) =>
  a.insertAdjacentHTML(
    'afterbegin',
    `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${symbols[i]}" stroke="#141414" stroke-width="2.2" fill="${['#81e4b7', '#ffc9db', '#ffce46', '#77b4ff', '#7ae7be', '#ff88b7', '#ffd844'][i]}" stroke-linejoin="round" stroke-linecap="round"/></svg>`,
  ),
)
all('[data-logo]').forEach((x) => (x.src = c.logo))
$('footer>div').insertAdjacentHTML(
  'beforeend',
  '<div class="footart">' + ['gmail', 'ads', 'youtube', 'analytics'].map(icon).join('') + '</div>',
)
const pixelFrames = Array.from({ length: 39 }, (_, step) => {
  const points = ['0 0']
  const wave = [7, 3, 6, 0, 4, 8, 2, 6, 1, 5]
  for (let y = 0; y < wave.length; y++) {
    const x = (Math.min(30, Math.max(0, step - wave[y])) * 100) / 30
    points.push(x + '% ' + y * 10 + '%', x + '% ' + (y + 1) * 10 + '%')
  }
  return { clipPath: 'polygon(' + points.join(',') + ',0 100%)' }
})
function reveal(section) {
  if (reduced.matches) return
  const h = $('h1,h2', section)
  if (h && h.animate) h.animate(pixelFrames, { duration: 1580, easing: 'steps(38,end)' })
}
all('.qa').forEach((group) => {
  const panels = all('details', group)
  const motion = new WeakMap()
  function setPanel(panel, expand) {
    const running = motion.get(panel)
    const active = panel.open && !panel.classList.contains('closing')
    if (active === expand) return
    const answer = $('p', panel)
    const start = panel.open ? answer.getBoundingClientRect().height : 0
    const opacity = panel.open ? getComputedStyle(answer).opacity : 0
    running?.cancel()
    if (reduced.matches || !answer.animate) {
      panel.classList.remove('closing')
      panel.open = expand
      motion.delete(panel)
      return
    }
    panel.open = true
    panel.classList.toggle('closing', !expand)
    const full = answer.scrollHeight
    const target = expand ? full : 0
    const fraction = Math.abs(target - start) / Math.max(1, full)
    const animation = answer.animate(
      [
        {height: start + 'px', opacity},
        {height: target + 'px', opacity: expand ? 1 : 0}
      ],
      {duration: Math.max(90, (expand ? 330 : 255) * fraction), easing: 'cubic-bezier(.22,.72,.24,1)', fill: 'both'}
    )
    motion.set(panel, animation)
    animation.onfinish = () => {
      if (motion.get(panel) !== animation) return
      panel.open = expand
      panel.classList.remove('closing')
      animation.cancel()
      motion.delete(panel)
    }
  }
  panels.forEach((panel) => {
    panel.removeAttribute('name')
    $('summary', panel).addEventListener('click', (event) => {
      event.preventDefault()
      const expand = !panel.open || panel.classList.contains('closing')
      panels.forEach(other => setPanel(other, other === panel && expand))
    })
  })
})
all('.folder,.team figure,.plan,.tiles a,.cases a').forEach((item, i) => {
  const text = ['Search', 'Creative', 'Shopping', 'Display', 'Social', 'Video'][i % 6]
  const tape =
    '<span>' +
    icon('ads') +
    text +
    ' · ' + escapeHTML(serviceNames[0]) + ' ' +
    icon('analytics') +
    ' Analytics ' +
    icon('youtube') +
    ' YouTube </span>'
  item.insertAdjacentHTML(
    'beforeend',
    '<div class="tape" aria-hidden="true"><div>' + tape.repeat(4) + '</div></div>',
  )
  if (item.matches('figure')) item.tabIndex = 0
})
all('.folder,form').forEach((el) =>
  el.insertAdjacentHTML(
    'beforeend',
    '<div class="wire" aria-hidden="true">' + '<b></b>'.repeat(10) + '</div>',
  ),
)
all('.bubbles button').forEach((b, i) =>
  activate(b, () => {
    all('.bubbles button').forEach((x) => x.setAttribute('aria-pressed', b === x))
    const reply = $('.coach p')
    if (reply.textContent !== b.dataset.answer) {
      reply.textContent = b.dataset.answer
      if (!reduced.matches)
        reply.animate(
          [
            { opacity: 0.25, transform: 'translateY(4px)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 205 },
        )
    }
  }),
)
if ($('.scene')) {
  const scene = $('.scene'),
    cube = $('.cube')
  const logos =
    '2991148 5968764 2111463 ads youtube chrome photos gmail maps drive 888857 analytics shopping meet calendar docs sheets keep translate'.split(
      ' ',
    )
  const colors = ['#fff', '#b9ceff', '#ff9eca', '#ffd54d', '#fff', '#88ebc7', '#aedbff', '#ffefbf', '#fff']
  const tiles = (offset, num) =>
    Array.from(
      { length: num },
      (_, i) =>
        '<span style="background:' +
        colors[(offset + i) % 9] +
        '">' +
        icon(logos[(offset + i) % logos.length]) +
        '</span>',
    ).join('')
  const layers = []
  for (let j = 0; j < 3; j++) {
    let layer = document.createElement('span')
    layer.className = 'layer'
    for (let k = 0; k < 4; k++)
      layer.insertAdjacentHTML(
        'beforeend',
        `<span class="side" style="transform:rotateY(${90 * k}deg) translateZ(var(--half))">${tiles(3 * j + 9 * k, 3)}</span>`,
      )
    for (let n of [-1, 1])
      layer.insertAdjacentHTML(
        'beforeend',
        `<span class="cap" style="transform:rotateX(${90 * n}deg) translateZ(calc(var(--half)/3))">${(j === 0 && n === 1) || (j === 2 && n === -1) ? tiles(n === 1 ? 10 : 4, 9) : ''}</span>`,
      )
    cube.append(layer)
    layers.push(layer)
  }
  let yaw = -28,
    pitch = -17,
    drag = null,
    step = 0,
    turns = [0, 0, 0]
  function orient() {
    cube.style.transform = 'rotateX(' + pitch + 'deg) rotateY(' + yaw + 'deg)'
  }
  function twist(row = step++ % 3) {
    turns[row] += row === 1 ? -90 : 90
    layers[row].style.transform = 'rotateY(' + turns[row] + 'deg)'
  }
  orient()
  scene.onpointerdown = (e) => {
    drag = [e.clientX, e.clientY, yaw, pitch]
    scene.setPointerCapture(e.pointerId)
    cube.style.transition = 'none'
  }
  scene.onpointermove = (e) => {
    if (!drag) return
    yaw = drag[2] + (e.clientX - drag[0]) * 0.65
    pitch = Math.max(-65, Math.min(65, drag[3] - (e.clientY - drag[1]) * 0.6))
    orient()
  }
  scene.onpointerup = (e) => {
    if (drag && Math.hypot(e.clientX - drag[0], e.clientY - drag[1]) < 6)
      twist(
        Math.min(
          2,
          Math.max(0, Math.floor(((e.clientY - scene.getBoundingClientRect().top) / scene.offsetHeight) * 3)),
        ),
      )
    drag = null
    cube.style.transition = ''
  }
  scene.onpointercancel = () => {
    drag = null
    cube.style.transition = ''
  }
  scene.onclick = (e) => {
    if (!e.detail) twist()
  }
  scene.onkeydown = (e) => {
    if (!e.key.startsWith('Arrow')) return
    e.preventDefault()
    yaw += e.key === 'ArrowRight' ? 45 : e.key === 'ArrowLeft' ? -45 : 0
    pitch = Math.max(-65, Math.min(65, pitch + (e.key === 'ArrowUp' ? 15 : e.key === 'ArrowDown' ? -15 : 0)))
    orient()
  }
  setInterval(() => {
    if (
      !drag &&
      !document.hidden &&
      !reduced.matches &&
      scene.getBoundingClientRect().bottom > 0 &&
      !scene.matches(':hover,:focus-visible')
    ) {
      twist()
      yaw += 90
      orient()
    }
  }, 3400)
}
function setupTextLens(text) {
  const pointer = matchMedia('(hover: hover) and (pointer: fine)'),
    lens = document.createElement('div'),
    glass = document.createElement('div'),
    copy = document.createElement('div'),
    zoom = 1.65
  lens.className = 'text-lens'
  lens.setAttribute('aria-hidden', 'true')
  glass.className = 'text-lens-glass'
  copy.className = 'text-lens-copy'
  glass.append(copy)
  lens.append(glass)
  document.body.append(lens)
  let frame = 0,
    rect,
    size,
    inset,
    x = 0,
    y = 0
  function hide() {
    cancelAnimationFrame(frame)
    frame = 0
    rect = null
    lens.classList.remove('is-visible')
  }
  function draw() {
    frame = 0
    const left = Math.max(8, Math.min(x - size / 2, innerWidth - size - 28)),
      top = Math.max(8, Math.min(y - size / 2, innerHeight - size - 28))
    lens.style.translate = `${left}px ${top}px`
    copy.style.transform = `translate(${x - left - inset - (x - rect.left) * zoom}px, ${y - top - inset - (y - rect.top) * zoom}px) scale(${zoom})`
    lens.classList.add('is-visible')
  }
  function move(event) {
    if (!pointer.matches || event.pointerType === 'touch' || event.buttons) {
      hide()
      return
    }
    x = event.clientX
    y = event.clientY
    if (!rect) {
      const style = getComputedStyle(text)
      rect = text.getBoundingClientRect()
      size = lens.offsetWidth
      inset = glass.offsetLeft
      copy.textContent = text.textContent
      copy.style.width = rect.width + 'px'
      copy.style.font = style.font
      copy.style.letterSpacing = style.letterSpacing
      copy.style.wordSpacing = style.wordSpacing
      copy.style.textAlign = style.textAlign
      copy.style.color = style.color
    }
    if (!frame) frame = requestAnimationFrame(draw)
  }
  function updatePointer() {
    text.classList.toggle('magnify-text', pointer.matches)
    hide()
  }
  updatePointer()
  pointer.addEventListener('change', updatePointer)
  text.addEventListener('pointerenter', move)
  text.addEventListener('pointermove', move)
  text.addEventListener('pointerleave', hide)
  text.addEventListener('pointercancel', hide)
  text.addEventListener('pointerdown', hide)
  window.addEventListener('scroll', hide, { passive: true })
  window.addEventListener('resize', hide)
  window.addEventListener('blur', hide)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hide()
  })
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') hide()
  })
}
function activate(button, change) {
  button.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'touch') change()
  })
  button.addEventListener('focus', change)
  button.addEventListener('click', change)
}
function setupFields(form, ref, out) {
  const field = $('.field'),
    trigger = $('.choose'),
    list = $('#choices'),
    value = form.elements.service
  let current = 0
  const options = c.form.options.map((label, i) => {
    const item = document.createElement('button')
    item.type = 'button'
    item.setAttribute('role', 'option')
    item.tabIndex = -1
    item.textContent = label
    item.onclick = () => {
      choose(i)
      close(true)
    }
    list.append(item)
    return item
  })
  function choose(i) {
    current = i
    value.value = $('#chosen').textContent = c.form.options[i]
    options.forEach((item, j) => item.setAttribute('aria-selected', i === j))
  }
  list.inert = true
  list.hidden = false
  function close(focus) {
    if (list.inert) return
    if (focus) trigger.focus({ preventScroll: true })
    trigger.setAttribute('aria-expanded', 'false')
    list.inert = true
  }
  function open() {
    list.inert = false
    trigger.setAttribute('aria-expanded', 'true')
    options[current].focus({ preventScroll: true })
    list.scrollTop = Math.max(0, options[current].offsetTop - list.clientHeight / 2)
  }
  trigger.onclick = () => (list.inert ? open() : close(true))
  field.onkeydown = (e) => {
    if (e.key === 'Escape') {
      close(true)
      return
    }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return
    e.preventDefault()
    if (list.inert) {
      open()
      return
    }
    const i = options.indexOf(document.activeElement),
      n = options.length
    options[
      e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : (i + (e.key === 'ArrowDown' ? 1 : -1) + n) % n
    ].focus()
  }
  document.addEventListener('pointerdown', (e) => {
    if (!field.contains(e.target)) close(false)
  })
  field.addEventListener('focusout', (e) => {
    if (e.relatedTarget && !field.contains(e.relatedTarget)) close(false)
  })
  form.addEventListener('input', (e) => {
    e.target.removeAttribute('aria-invalid')
    out.textContent = ''
  })
  form.addEventListener('reset', () => queueMicrotask(() => choose(0)))
  const serviceOption = Number.isInteger(ref) && ref >= 0 && ref < serviceNames.length
    ? c.form.options.indexOf(serviceNames[ref])
    : -1
  const defaultOption = c.form.options.indexOf(defaultLabels[ref])
  choose(serviceOption >= 0 ? serviceOption : defaultOption >= 0 ? defaultOption : 0)
}
if ($('.contents')) {
  const chapters = all('.doc article'),
    entries = all('.contents a')
  const highlight = () => {
    const visible = chapters.filter((x) => x.getBoundingClientRect().top <= innerHeight * 0.38).length
    entries.forEach((a, i) =>
      i === Math.max(0, visible - 1)
        ? a.setAttribute('aria-current', 'location')
        : a.removeAttribute('aria-current'),
    )
  }
  addEventListener('scroll', highlight, { passive: true })
  highlight()
}
if ('IntersectionObserver' in window) {
  const motion = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => entry.target.classList.toggle('rest', !entry.isIntersecting))
    },
    { rootMargin: '160px' },
  )
  all('section,.ticker,footer').forEach((el) => motion.observe(el))
}
