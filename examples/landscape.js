// Original vector illustration for the Reader demo. No external assets are needed.
function mix(color, weight, base = '#ffffff') {
  const channel = (c, i) => parseInt(c.slice(i, i + 2), 16)
  return (
    '#' +
    [1, 3, 5]
      .map((i) =>
        Math.round((channel(color, i) * weight + channel(base, i) * (100 - weight)) / 100)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  )
}

globalThis.readerLandscape = function landscape() {
  const bg = '#ffffff',
    kit = '#2865d6',
    ink = '#1b1d21'
  const p = []
  const rect = (x, y, w, h, c) =>
    p.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`)
  const circ = (x, y, r, c) => p.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`)
  const path = (d, c) => p.push(`<path d="${d}" fill="${c}"/>`)
  const line = (x, y, x2, c, w) =>
    p.push(`<path d="M${x} ${y} L${x2} ${y}" stroke="${c}" stroke-width="${w}"/>`)

  rect(0, 0, 800, 1200, mix(kit, 22))
  circ(574, 196, 83, mix(bg, 95))
  path('M0 270 L95 240 160 251 331 189 444 275 509 249 684 314 800 241 V620 H0 Z', mix(kit, 32))
  path(
    'M0 422 L86 353 166 388 285 252 333 269 386 228 448 307 535 389 616 325 725 267 800 318 V700H0Z',
    mix(kit, 53),
  )
  path(
    'M165 389 L285 252 333 269 386 228 448 307 417 291 381 273 370 312 337 290 309 309 286 278 240 346 233 329 Z',
    mix(bg, 90),
  )
  path(
    'M0 351 L107 445 199 485 289 510 363 493 398 534 511 475 605 452 727 397 800 420 V780H0Z',
    mix(ink, 26, mix(kit, 66)),
  )
  path('M0 492 Q185 530 299 648 T800 460 V782H0Z', mix(ink, 47, mix(kit, 75)))
  rect(0, 678, 800, 522, mix(kit, 35))
  path('M0 678 H800 V790 L663 737 497 749 550 716 258 725Z', mix(kit, 50))
  path('M0 784 Q200 728 391 807 C520 858 530 948 800 886 V1200H0Z', mix(kit, 45))
  for (let i = 0; i < 28; i++) {
    const y = 719 + ((i * 57) % 390),
      x = 28 + ((i * 171) % 607)
    line(x, y, x + 24 + ((i * 37) % 106), mix(bg, 58, mix(kit, 38)), 3 + (i % 4))
  }
  path('M0 565Q140 669 310 692L0 739Z M800 520 Q655 652 537 674 L800 689Z', mix(ink, 68, mix(kit, 70)))
  path('M800 887 Q685 902 560 990 T0 1091 V1200H800Z', mix(ink, 51, mix(kit, 65)))
  for (let i = 0; i < 32; i++) {
    const x = 25 + ((i * 71) % 745),
      y = 1130 - x * 0.18 + Math.sin(i * 23) * 36,
      h = 27 + ((i * 37) % 137)
    path(
      'M' + x + ' ' + (y - h) + 'l' + -0.2 * h + ' ' + h + 'h' + 0.4 * h + 'Z',
      mix(ink, 66, mix(kit, 55)),
    )
  }
  path('M0 965 Q194 1116 399 1108 T800 1012 V1200H0Z', mix(ink, 78, mix(kit, 70)))
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1200">' + p.join('') + '</svg>'
  return 'data:image/svg+xml;base64,' + btoa(svg)
}
