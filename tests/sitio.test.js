// Pruebas sobre el sitio ya construido (dist/). Ejecutar después de `npm run build`.
import { describe, it, expect, beforeAll } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parse } from 'node-html-parser'

const dist = resolve(import.meta.dirname, '../dist')
const SITIO = 'https://avilacarlosdev.com'
const leer = (r) => readFileSync(resolve(dist, r), 'utf8')
const existe = (r) => existsSync(resolve(dist, r.replace(/^\//, '')))

const PAGINAS = [
  { archivo: 'index.html', path: '/', lang: 'es', otro: '/en/' },
  { archivo: 'en/index.html', path: '/en/', lang: 'en', otro: '/' },
  { archivo: 'privacidad/index.html', path: '/privacidad/', lang: 'es', otro: '/en/privacy/' },
  { archivo: 'en/privacy/index.html', path: '/en/privacy/', lang: 'en', otro: '/privacidad/' },
  { archivo: 'web-para-negocios/index.html', path: '/web-para-negocios/', lang: 'es', otro: '/en/websites-for-business/' },
  { archivo: 'en/websites-for-business/index.html', path: '/en/websites-for-business/', lang: 'en', otro: '/web-para-negocios/' },
  { archivo: 'casos/forja/index.html', path: '/casos/forja/', lang: 'es', otro: '/en/case-studies/forja/' },
  { archivo: 'en/case-studies/forja/index.html', path: '/en/case-studies/forja/', lang: 'en', otro: '/casos/forja/' },
]

beforeAll(() => {
  if (!existsSync(dist)) throw new Error('Falta dist/: ejecuta `npm run build` antes de las pruebas.')
})

describe.each(PAGINAS)('$path', ({ archivo, path, lang, otro }) => {
  let doc
  beforeAll(() => { doc = parse(leer(archivo)) })
  const meta = (sel) => doc.querySelector(sel)?.getAttribute('content')
  const link = (rel, extra = '') => doc.querySelector(`link[rel="${rel}"]${extra}`)?.getAttribute('href')

  it('declara el idioma correcto en <html lang>', () => {
    expect(doc.querySelector('html').getAttribute('lang')).toBe(lang)
  })

  it('título (10–65 caracteres) y descripción (70–165 caracteres)', () => {
    const titulo = doc.querySelector('title').text
    expect(titulo.length).toBeGreaterThanOrEqual(10)
    expect(titulo.length).toBeLessThanOrEqual(65)
    const desc = meta('meta[name="description"]')
    expect(desc.length).toBeGreaterThanOrEqual(70)
    expect(desc.length).toBeLessThanOrEqual(165)
  })

  it('URL canónica absoluta y hreflang recíproco (es, en, x-default)', () => {
    expect(link('canonical')).toBe(SITIO + path)
    expect(link('alternate', `[hreflang="${lang}"]`)).toBe(SITIO + path)
    expect(link('alternate', `[hreflang="${lang === 'es' ? 'en' : 'es'}"]`)).toBe(SITIO + otro)
    expect(link('alternate', '[hreflang="x-default"]')).toBeTruthy()
  })

  it('Open Graph y Twitter completos, con imagen propia que existe', () => {
    for (const p of ['og:title', 'og:description', 'og:url', 'og:type', 'og:site_name', 'og:image', 'og:image:alt', 'og:locale']) {
      expect(meta(`meta[property="${p}"]`), p).toBeTruthy()
    }
    expect(meta('meta[property="og:url"]')).toBe(SITIO + path)
    const img = meta('meta[property="og:image"]')
    expect(img.startsWith(SITIO + '/')).toBe(true)
    expect(existe(img.replace(SITIO, ''))).toBe(true)
    expect(meta('meta[name="twitter:card"]')).toBe('summary_large_image')
    expect(meta('meta[name="twitter:image"]')).toBe(img)
  })

  it('tiene un solo <h1>', () => {
    expect(doc.querySelectorAll('h1')).toHaveLength(1)
  })

  it('robots, favicon, manifest, theme-color y enlace de salto', () => {
    expect(meta('meta[name="robots"]')).toMatch(/index/)
    expect(link('icon', '[sizes="32x32"]')).toBeTruthy()
    expect(link('apple-touch-icon')).toBeTruthy()
    expect(link('manifest')).toBe('/manifest.webmanifest')
    expect(meta('meta[name="theme-color"]')).toBeTruthy()
    expect(doc.querySelector('a.skip').getAttribute('href')).toBe('#contenido')
    expect(doc.querySelector('main#contenido')).not.toBeNull()
  })

  it('datos estructurados JSON-LD válidos (Person + WebSite)', () => {
    const json = JSON.parse(doc.querySelector('script[type="application/ld+json"]').text)
    const tipos = json['@graph'].map((n) => n['@type'])
    expect(tipos).toEqual(expect.arrayContaining(['Person', 'WebSite']))
    const persona = json['@graph'].find((n) => n['@type'] === 'Person')
    expect(persona.sameAs).toEqual(expect.arrayContaining(['https://github.com/AvilaCarlosDev', 'https://www.linkedin.com/in/avilacarlosdev']))
  })

  it('todas las imágenes tienen atributo alt y ninguna es externa', () => {
    for (const img of doc.querySelectorAll('img')) {
      expect(img.getAttribute('alt'), img.outerHTML.slice(0, 80)).not.toBeUndefined()
      expect(img.getAttribute('src')).not.toMatch(/^https?:/)
      expect(existe(img.getAttribute('src')), img.getAttribute('src')).toBe(true)
    }
  })

  it('los enlaces internos existen y los externos son seguros', () => {
    for (const a of doc.querySelectorAll('a[href]')) {
      const href = a.getAttribute('href')
      if (href.startsWith('#')) {
        if (href.length > 1) expect(doc.querySelector(`[id="${href.slice(1)}"]`), href).not.toBeNull()
      } else if (href.startsWith('/')) {
        const ruta = href.split('#')[0]
        expect(existe(ruta) || existe(ruta + 'index.html'), href).toBe(true)
      } else if (href.startsWith('http')) {
        if (a.getAttribute('target') === '_blank') expect(a.getAttribute('rel') ?? '').toMatch(/noopener/)
      }
    }
  })

  it('pie con copyright, privacidad, código fuente y licencia', () => {
    const pie = doc.querySelector('footer').text
    expect(pie).toMatch(/©\s*2026/)
    expect(doc.querySelector('footer a[href*="priva"]')).not.toBeNull()
    expect(doc.querySelector('footer a[href*="github.com/AvilaCarlosDev/carlos-avila-portfolio"]')).not.toBeNull()
  })
})

describe('página de inicio: contenido y accesibilidad', () => {
  for (const [archivo, nombre] of [['index.html', 'ES'], ['en/index.html', 'EN']]) {
    it(`${nombre}: secciones, formulario etiquetado, CV descargable y botón de idioma`, () => {
      const doc = parse(leer(archivo))
      // Alcance acordado por Carlos: quién soy, qué he hecho (los proyectos), CV y formulario. Nada más.
      const ids = ['quien-soy', 'proyectos', 'cv', 'contacto']
      expect(doc.querySelectorAll('main > section').map((s) => s.id)).toEqual(ids)
      expect(doc.querySelector('#por-que'), 'la sección "por qué contratarme" quedó fuera del alcance').toBeNull()
      expect(doc.querySelectorAll('.kick'), 'sin etiquetas numeradas tipo "01 / SECCIÓN"').toHaveLength(0)
      expect(doc.querySelectorAll('.site-nav a').map((a) => a.getAttribute('href'))).toEqual(ids.map((i) => `#${i}`))
      // Cada sección tiene su título (h2)
      for (const id of ids) expect(doc.querySelector(`section#${id} h2`), id).not.toBeNull()
      for (const campo of doc.querySelectorAll('#form-contacto input:not([name="botcheck"]), #form-contacto textarea')) {
        expect(doc.querySelector(`label[for="${campo.getAttribute('id')}"]`), campo.getAttribute('name')).not.toBeNull()
      }
      expect(doc.querySelector('#form-contacto').getAttribute('data-messages')).toContain('correoFalso')
      const descargas = doc.querySelectorAll('a[download]').map((a) => a.getAttribute('href'))
      // miniatura + botón principal (idioma de la página) y botón secundario (el otro idioma)
      const [principal, secundario] = nombre === 'ES' ? ['ES', 'EN'] : ['EN', 'ES']
      expect(descargas.sort()).toEqual([`/Carlos-Avila-CV-${principal}.pdf`, `/Carlos-Avila-CV-${principal}.pdf`, `/Carlos-Avila-CV-${secundario}.pdf`].sort())
      const cambio = doc.querySelector('.lang a')
      expect(cambio.getAttribute('href')).toBe(archivo === 'index.html' ? '/en/' : '/')
    })
  }
})

describe('archivos del sitio', () => {
  it('robots.txt apunta al sitemap y el sitemap lista todas las páginas con hreflang', () => {
    expect(leer('robots.txt')).toMatch(/Sitemap:\s*https:\/\/avilacarlosdev\.com\/sitemap\.xml/)
    const xml = leer('sitemap.xml')
    for (const { path } of PAGINAS) expect(xml).toContain(`<loc>${SITIO}${path}</loc>`)
    expect(xml).toContain('hreflang="en"')
  })

  it('manifest válido con íconos existentes', () => {
    const m = JSON.parse(leer('manifest.webmanifest'))
    expect(m.name).toBeTruthy()
    for (const i of m.icons) expect(existe(i.src), i.src).toBe(true)
  })

  it('security.txt con contacto y fecha de expiración futura', () => {
    const t = leer('.well-known/security.txt')
    expect(t).toMatch(/^Contact:/m)
    const exp = t.match(/^Expires:\s*(.+)$/m)[1]
    expect(new Date(exp).getTime()).toBeGreaterThan(Date.now())
  })

  it('/links/ (enlace de la bio) no se indexa, no está en el sitemap y lleva a negocio y a empresas', () => {
    const doc = parse(leer('links/index.html'))
    expect(doc.querySelector('meta[name="robots"]').getAttribute('content')).toMatch(/noindex/)
    expect(leer('sitemap.xml')).not.toContain('/links/')
    expect(doc.querySelectorAll('h1')).toHaveLength(1)
    const hrefs = doc.querySelectorAll('.camino').map((a) => a.getAttribute('href'))
    expect(hrefs[0]).toMatch(/^https:\/\/wa\.me\/13464919344\?text=/)
    expect(hrefs[1]).toBe('/#cv')
  })

  it('/en/links/ es la versión en inglés y cada idioma enlaza al otro', () => {
    const es = parse(leer('links/index.html'))
    const en = parse(leer('en/links/index.html'))
    expect(en.querySelector('html').getAttribute('lang')).toBe('en')
    expect(en.querySelector('meta[name="robots"]').getAttribute('content')).toMatch(/noindex/)
    expect(leer('sitemap.xml')).not.toContain('/en/links/')
    expect(es.querySelector('.idioma a').getAttribute('href')).toBe('/en/links/')
    expect(en.querySelector('.idioma a').getAttribute('href')).toBe('/links/')
    expect(en.querySelectorAll('.camino')[1].getAttribute('href')).toBe('/en/#cv')
    for (const a of es.querySelectorAll('.redes a')) expect(a.querySelector('svg path')?.getAttribute('d'), a.text).toBeTruthy()
  })

  it('la 404 no se indexa', () => {
    expect(parse(leer('404.html')).querySelector('meta[name="robots"]').getAttribute('content')).toMatch(/noindex/)
  })

  it('og.jpg mide 1200×630', async () => {
    const sharp = (await import('sharp')).default
    const { width, height } = await sharp(resolve(dist, 'og.jpg')).metadata()
    expect([width, height]).toEqual([1200, 630])
  })

  it('vercel.json define CSP restrictiva, HSTS y cabeceras de seguridad', () => {
    const v = JSON.parse(readFileSync(resolve(import.meta.dirname, '../vercel.json'), 'utf8'))
    const cab = Object.fromEntries(v.headers[0].headers.map((h) => [h.key, h.value]))
    expect(cab['Content-Security-Policy']).toMatch(/default-src 'self'/)
    expect(cab['Content-Security-Policy']).toMatch(/connect-src[^;]*api\.web3forms\.com/)
    expect(cab['Content-Security-Policy']).toMatch(/frame-ancestors 'none'/)
    for (const k of ['Strict-Transport-Security', 'X-Content-Type-Options', 'X-Frame-Options', 'Referrer-Policy', 'Permissions-Policy']) expect(cab[k], k).toBeTruthy()
  })

  it('los PDF del CV se sirven como descarga (iPhone ignora el atributo download y los abría en el visor)', () => {
    const v = JSON.parse(readFileSync(resolve(import.meta.dirname, '../vercel.json'), 'utf8'))
    for (const l of ['ES', 'EN']) {
      const regla = v.headers.find((h) => h.source === `/Carlos-Avila-CV-${l}.pdf`)
      expect(regla?.headers, l).toContainEqual({ key: 'Content-Disposition', value: `attachment; filename="Carlos-Avila-CV-${l}.pdf"` })
    }
  })
})

describe('compatibilidad con la CSP (font-src y img-src \'self\')', () => {
  it('ninguna hoja de estilo incrusta fuentes o imágenes como data: URI', async () => {
    const { readdirSync } = await import('node:fs')
    const css = readdirSync(resolve(dist, '_astro')).filter((f) => f.endsWith('.css'))
    expect(css.length).toBeGreaterThan(0)
    const incrustados = css.filter((f) => /url\(\s*["']?data:/.test(readFileSync(resolve(dist, '_astro', f), 'utf8')))
    expect(incrustados, 'CSS con data: URI (la CSP los bloquea)').toEqual([])
  })
})

describe('imágenes: sin recortes accidentales', () => {
  it('cada imagen optimizada conserva la proporción de su original (Astro recorta si se fuerzan ancho y alto)', async () => {
    const sharp = (await import('sharp')).default
    const { readdirSync } = await import('node:fs')
    const originales = Object.fromEntries(readdirSync(resolve(import.meta.dirname, '../src/assets')).map((f) => [f.replace(/\.\w+$/, ''), f]))
    const recortadas = []
    for (const archivo of ['index.html', 'en/index.html']) {
      for (const img of parse(leer(archivo)).querySelectorAll('img[src^="/_astro/"]')) {
        const src = img.getAttribute('src')
        const nombre = src.split('/').pop().split('.')[0]
        if (!originales[nombre]) continue
        const [o, c] = await Promise.all([
          sharp(resolve(import.meta.dirname, '../src/assets', originales[nombre])).metadata(),
          sharp(resolve(dist, src.replace(/^\//, ''))).metadata(),
        ])
        const dif = Math.abs(o.width / o.height - c.width / c.height) / (o.width / o.height)
        if (dif > 0.03) recortadas.push(`${nombre}: original ${o.width}x${o.height} → ${c.width}x${c.height}`)
      }
    }
    expect(recortadas, 'imágenes con proporción alterada (recortadas)').toEqual([])
  })
})

describe('marco del retrato (ventana estilo Mac)', () => {
  it('los tres puntos usan los colores de cerrar, minimizar y ampliar', async () => {
    const { readdirSync } = await import('node:fs')
    const css = readdirSync(resolve(dist, '_astro'))
      .filter((f) => f.endsWith('.css'))
      .map((f) => readFileSync(resolve(dist, '_astro', f), 'utf8'))
      .join('\n')
      .toLowerCase()
    for (const color of ['#ff5f57', '#febc2e', '#28c840']) expect(css, color).toContain(color)
    const puntos = parse(leer('index.html')).querySelectorAll('.frame .bar i')
    expect(puntos).toHaveLength(3)
  })
})

describe('quién soy y proyectos: contenido', () => {
  for (const [archivo, nombre] of [['index.html', 'ES'], ['en/index.html', 'EN']]) {
    it(`${nombre}: quién soy incluye rol actual, idiomas y herramientas`, () => {
      const doc = parse(leer(archivo))
      const q = doc.querySelector('#quien-soy').text
      for (const clave of ['4Geeks Academy', 'B1', 'React', 'Python']) expect(q, clave).toContain(clave)
      expect(doc.querySelectorAll('#quien-soy .chips li').length).toBeGreaterThanOrEqual(8)
    })

    it(`${nombre}: proyectos son los 2 proyectos, con GitHub, captura real y demos en vivo`, () => {
      const doc = parse(leer(archivo))
      expect(doc.querySelectorAll('#proyectos .proj')).toHaveLength(2)
      expect(doc.querySelectorAll('#proyectos .proj h3').map((h) => h.text)).toEqual(['Forja', 'polaris-local-ai'])
      // Cada proyecto se ve con una captura del producto, con texto alternativo descriptivo.
      for (const card of doc.querySelectorAll('#proyectos .proj')) {
        const media = card.querySelector('.shot img, .shot video')
        expect(media, card.querySelector('h3').text).not.toBeNull()
        const nombre = media.getAttribute('alt') ?? media.getAttribute('aria-label') ?? ''
        expect(nombre.length, card.querySelector('h3').text).toBeGreaterThan(15)
      }
      // polaris-local-ai se ve con su escena animada: video liviano que no se descarga hasta que hace falta.
      const isla = doc.querySelector('#proyectos .proj video.anim')
      expect(isla, 'video de la escena').not.toBeNull()
      for (const a of ['muted', 'loop', 'playsinline']) expect(isla.hasAttribute(a), a).toBe(true)
      expect(isla.getAttribute('preload')).toBe('none')
      expect(isla.hasAttribute('autoplay'), 'arranca por script solo si se ve y sin movimiento reducido').toBe(false)
      expect(existe(isla.getAttribute('poster'))).toBe(true)
      for (const src of isla.querySelectorAll('source').map((x) => x.getAttribute('src'))) expect(existe(src), src).toBe(true)
      expect(doc.querySelector('#proyectos .proj a[href="https://forja-trainer.vercel.app/"]'), 'Forja en vivo').not.toBeNull()
      expect(doc.querySelectorAll('#proyectos .demo')).toHaveLength(6)
      expect(doc.querySelectorAll('#proyectos .demo .btn[href*="vercel.app"]')).toHaveLength(6)
      expect(doc.querySelector('#proyectos a[href*="apis-gratis-es"]')).toBeNull()
      expect(doc.querySelector('#trayectoria')).toBeNull()
    })
  }
})

// Dos públicos (pedido de Carlos, 2026-10-07): quien contrata talento y el negocio que necesita una web.
describe('presentación: dos llamadas a la acción', () => {
  // El botón del negocio lleva a la página de servicio, que es la que Google indexa (2026-11-03).
  for (const [archivo, nombre, servicio] of [['index.html', 'ES', '/web-para-negocios/'], ['en/index.html', 'EN', '/en/websites-for-business/']]) {
    it(`${nombre}: "ver proyectos" y "webs para tu negocio"; GitHub y LinkedIn viven en Contacto`, () => {
      const doc = parse(leer(archivo))
      const botones = doc.querySelectorAll('#inicio .cta a')
      expect(botones.map((a) => a.getAttribute('href'))).toEqual(['#proyectos', servicio])
      expect(doc.querySelector('#inicio a[href*="github.com"]')).toBeNull()
      expect(doc.querySelector('#contacto a[href*="github.com/AvilaCarlosDev"]')).not.toBeNull()
      expect(doc.querySelector('#contacto a[href*="linkedin.com/in/avilacarlosdev"]')).not.toBeNull()
    })
  }
})

describe('formulario: ejemplos claros en los campos', () => {
  it.each([['index.html', 'ejemplo@ejemplo.com'], ['en/index.html', 'example@example.com']])('%s: el correo de ejemplo es %s', (archivo, ejemplo) => {
    const doc = parse(leer(archivo))
    expect(doc.querySelector('#c-correo').getAttribute('placeholder')).toBe(ejemplo)
  })
})

const WA = 'https://wa.me/13464919344'

describe('webs para negocios: demos que venden', () => {
  for (const [archivo, nombre] of [['index.html', 'ES'], ['en/index.html', 'EN']]) {
    it(`${nombre}: bloque #negocios con las 6 demos en miniatura, el proceso y WhatsApp`, () => {
      const doc = parse(leer(archivo))
      const bloque = doc.querySelector('#proyectos #negocios')
      expect(bloque, 'el bloque vive dentro de Proyectos, no como sección nueva').not.toBeNull()
      const demos = bloque.querySelectorAll('.demo')
      expect(demos).toHaveLength(6)
      for (const d of demos) expect(d.querySelector('img')?.getAttribute('alt')?.length ?? 0, d.querySelector('h4').text).toBeGreaterThan(10)
      expect(bloque.querySelectorAll('.pasos li')).toHaveLength(3)
      const wa = bloque.querySelector(`a[href^="${WA}"]`)
      expect(wa, 'botón de WhatsApp para cotizar').not.toBeNull()
      expect(wa.getAttribute('rel')).toMatch(/noopener/)
    })

    it(`${nombre}: caso real del Dr. Eddy Hernández antes de las demos y correo visible en contacto`, () => {
      const doc = parse(leer(archivo))
      const cliente = doc.querySelector('#negocios .cliente')
      expect(cliente?.text).toContain('Dr. Eddy Hernández')
      expect(cliente.text, 'sin cifras de resultados inventadas').not.toMatch(/%|\d+ pacientes/)
      expect(doc.querySelector('#contacto a[href="mailto:contacto@avilacarlosdev.com"]')).not.toBeNull()
    })

    it(`${nombre}: contacto ofrece WhatsApp además del formulario`, () => {
      const doc = parse(leer(archivo))
      expect(doc.querySelector(`#contacto a[href^="${WA}"]`)).not.toBeNull()
    })
  }
})

describe('accesibilidad y redacción', () => {
  it('la miniatura del CV nombra lo que muestra (nombre accesible contiene el texto visible)', () => {
    for (const archivo of ['index.html', 'en/index.html']) {
      const a = parse(leer(archivo)).querySelector('a.thumb')
      const visible = a.querySelector('.tag').text.trim()
      expect(a.getAttribute('aria-label')).toContain(visible)
    }
  })

  it('el español usa tú, sin voseo', async () => {
    const es = JSON.stringify((await import('../src/i18n/es.json')).default)
    expect(es).not.toMatch(/\b(buscás|tenés|podés|querés|sabés|escribí|ejecutá|mirá)\b/)
  })
})

// La política de privacidad promete "sin cookies ni analítica" mientras no haya PUBLIC_GA_ID.
// Si se configura el ID, la política cambia sola (Legal.astro) y el aviso de consentimiento aparece.
describe.skipIf(process.env.PUBLIC_GA_ID)('privacidad: sin ID de Google no hay rastreo', () => {
  it.each(PAGINAS)('$path no carga Google ni muestra el aviso de analítica', ({ archivo }) => {
    const html = leer(archivo)
    expect(html).not.toMatch(/googletagmanager|google-analytics/)
    expect(parse(html).querySelector('.consentimiento')).toBeNull()
  })

  it('la política sigue diciendo que el sitio no usa cookies', () => {
    expect(leer('privacidad/index.html')).toContain('no usa cookies')
    expect(leer('en/privacy/index.html')).toContain('uses no cookies')
  })
})

describe('páginas de servicio y de caso', () => {
  it('la portada enlaza a la página de servicio y al caso de Forja en cada idioma', () => {
    const es = parse(leer('index.html'))
    const en = parse(leer('en/index.html'))
    expect(es.querySelector('#negocios a[href="/web-para-negocios/"]')).not.toBeNull()
    expect(es.querySelector('#proyectos a[href="/casos/forja/"]')).not.toBeNull()
    expect(en.querySelector('#negocios a[href="/en/websites-for-business/"]')).not.toBeNull()
    expect(en.querySelector('#proyectos a[href="/en/case-studies/forja/"]')).not.toBeNull()
  })

  it.each(['web-para-negocios/index.html', 'en/websites-for-business/index.html', 'casos/forja/index.html', 'en/case-studies/forja/index.html'])('%s tiene un h1 y llamada a WhatsApp arriba y al final', (archivo) => {
    const doc = parse(leer(archivo))
    expect(doc.querySelectorAll('h1')).toHaveLength(1)
    expect(doc.querySelectorAll(`main a[href^="${WA}"]`)).toHaveLength(2)
  })

  it('las cifras del caso de Forja coinciden con las medidas', async () => {
    const v = (await import('../src/data/verificadas.json')).default.proyectos.Forja
    const html = leer('casos/forja/index.html')
    expect(html).toContain(`${v.pruebas} pruebas propias`)
    expect(html).toContain(`${v.pruebasPermisos} pruebas de permisos`)
    expect(html).toContain(`${v.migraciones} migraciones`)
  })
})

describe('apps para el teléfono: solo PWA, sin prometer tiendas', () => {
  it('la página de servicio ofrece apps instalables y no promete Play Store ni App Store', () => {
    for (const archivo of ['web-para-negocios/index.html', 'en/websites-for-business/index.html']) {
      const html = leer(archivo)
      expect(html).toMatch(/Android y iPhone|Android and iPhone/)
      expect(html).not.toMatch(/Play Store|App Store/)
    }
  })
})

describe('WhatsApp Business', () => {
  it('el número no se muestra en texto: solo va dentro del enlace de WhatsApp', () => {
    for (const archivo of ['index.html', 'en/index.html']) {
      expect(leer(archivo)).not.toContain('+1 346 491 9344')
      expect(leer(archivo)).toContain('https://wa.me/13464919344')
    }
    expect(leer('index.html')).not.toContain('584246223267')
  })
})

// SEO, GEO y AEO (2026-11-03): el negocio como entidad, preguntas frecuentes y lectura por IA.
describe('buscadores e IA', () => {
  const grafo = (archivo) => JSON.parse(parse(leer(archivo)).querySelector('script[type="application/ld+json"]').text)['@graph']

  it('cada página publica el negocio y el Service apunta a él', () => {
    expect(grafo('index.html').some((n) => n['@type'] === 'ProfessionalService' && n['@id'].endsWith('/#negocio'))).toBe(true)
    const servicio = grafo('web-para-negocios/index.html').find((n) => n['@type'] === 'Service')
    expect(servicio.provider['@id']).toMatch(/\/#negocio$/)
    expect(servicio.offers.priceSpecification.minPrice).toBe('350')
  })

  it('las preguntas de la página de servicio salen como FAQPage', () => {
    for (const archivo of ['web-para-negocios/index.html', 'en/websites-for-business/index.html']) {
      const faq = grafo(archivo).find((n) => n['@type'] === 'FAQPage')
      expect(faq.mainEntity.length).toBeGreaterThan(3)
      expect(faq.mainEntity.every((q) => q.name.endsWith('?'))).toBe(true)
    }
  })

  it('Punto Fijo no aparece en la portada ni en el título del servicio', () => {
    for (const archivo of ['index.html', 'en/index.html']) expect(leer(archivo)).not.toContain('Punto Fijo')
    expect(parse(leer('web-para-negocios/index.html')).querySelector('title').text).not.toContain('Punto Fijo')
  })

  it('llms.txt existe y robots.txt deja entrar a los buscadores de IA', () => {
    expect(leer('llms.txt')).toContain('# Carlos Avila (AvilaCarlosDev)')
    const robots = leer('robots.txt')
    for (const bot of ['GPTBot', 'OAI-SearchBot', 'ClaudeBot', 'PerplexityBot']) expect(robots).toContain(`User-agent: ${bot}`)
  })

  it('los PDF del CV no se indexan', () => {
    const v = JSON.parse(readFileSync(resolve(import.meta.dirname, '../vercel.json'), 'utf8'))
    const pdfs = v.headers.filter((h) => h.source.endsWith('.pdf'))
    expect(pdfs).toHaveLength(2)
    for (const h of pdfs) expect(h.headers).toContainEqual({ key: 'X-Robots-Tag', value: 'noindex' })
  })
})
