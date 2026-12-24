// Las cifras que muestra el sitio deben coincidir con las medidas en los repositorios
// (src/data/verificadas.json). Nada de números inventados ni desactualizados.
import { describe, it, expect } from 'vitest'
import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'
import es from '../src/i18n/es.json'
import en from '../src/i18n/en.json'
import verificadas from '../src/data/verificadas.json'

const V = verificadas.proyectos
// Primera cifra de cada etiqueta: la tarjeta muestra un número por línea y el detalle va aparte.
const numeros = (textos) => textos.map((t) => Number(t.match(/\d+/)?.[0]))
const item = (d, id) => d.proyectos.items.find((i) => i.id === id)

describe('cifras verificadas de los proyectos', () => {
  for (const [nombre, d] of [['ES', es], ['EN', en]]) {
    it(`${nombre}: polaris-local-ai muestra 9 ids de texto y visión, 1 modelo de imagen y 41 pruebas`, () => {
      const o = V['polaris-local-ai']
      const n = numeros(item(d, 'polaris-local-ai').numbers)
      expect(n).toEqual([o.modelosTextoVision, o.modelosImagen, o.pruebas])
    })

    it(`${nombre}: Forja muestra 160 pruebas, 109 pruebas de permisos y 13 migraciones`, () => {
      const o = V.Forja
      const n = numeros(item(d, 'Forja').numbers)
      expect(n).toEqual([o.pruebas, o.pruebasPermisos, o.migraciones])
      expect(Object.values(o.detallePermisos).reduce((a, b) => a + b, 0)).toBe(o.pruebasPermisos)
    })

    it(`${nombre}: no queda ninguna cifra antigua o inventada`, () => {
      const texto = JSON.stringify(d.proyectos)
      for (const viejo of ['250+', '81 ', '22 API', '81 tests', '81 pruebas']) expect(texto, viejo).not.toContain(viejo)
    })
  }

  it('la fecha de medición está registrada y no es futura', () => {
    expect(new Date(verificadas.fecha).getTime()).toBeLessThanOrEqual(Date.now())
  })

  it('los proyectos de la página son exactamente los dos elegidos, con enlace a su repositorio', () => {
    for (const d of [es, en]) {
      expect(d.proyectos.items.map((i) => i.id)).toEqual(['Forja', 'polaris-local-ai'])
      for (const i of d.proyectos.items) expect(i.url).toBe(`https://github.com/AvilaCarlosDev/${i.id}`)
    }
  })

  // URL de la demo de transporte privado: URL verificada; cámbiala aquí y en src/i18n/{es,en}.json si cambia.
  const DEMO_TRANSPORTE = 'https://agencia-web-taxi-demo.vercel.app/'
  it('las webs para negocios son las seis demos publicadas, con repositorio correcto', () => {
    const rubros = ['delivery', 'barberia', 'deportes', 'ferreteria', 'floristeria', 'taxi']
    for (const d of [es, en]) {
      expect(d.proyectos.demos.items.map((i) => i.id)).toEqual(rubros.map((r) => `web-${r}-demo`))
      for (const [k, i] of d.proyectos.demos.items.entries()) {
        expect(i.url).toBe(rubros[k] === 'taxi' ? 'https://github.com/AvilaCarlosDev/transporte-privado-demo' : `https://github.com/AvilaCarlosDev/${i.id}`)
        expect(i.demoUrl).toBe(rubros[k] === 'taxi' ? DEMO_TRANSPORTE : `https://agencia-web-${rubros[k]}-demo.vercel.app/`)
      }
    }
  })
})

const pdftotext = spawnSync('pdftotext', ['-v']).error === undefined
const textoPdf = (f) => spawnSync('pdftotext', [resolve(import.meta.dirname, '../public', f), '-'], { encoding: 'utf8' }).stdout.replace(/\s+/g, ' ')

// El CV en PDF se genera aparte y cita las cifras de su propia fecha (verificadas.cv). Si se
// regenera, se actualiza verificadas.cv y esta prueba lo comprueba.
describe.skipIf(!pdftotext)('el CV en PDF cita las cifras registradas para el CV', () => {
  const C = verificadas.cv
  for (const f of ['Carlos-Avila-CV-ES.pdf', 'Carlos-Avila-CV-EN.pdf']) {
    it(`${f}: cifras del CV (${C.fecha}) y ninguna antigua`, () => {
      const t = textoPdf(f)
      for (const c of Object.values(C.cifras)) expect(t, String(c)).toContain(String(c))
      for (const viejo of [/22 (APIs|free)/, /250/, / 81 /]) expect(t, String(viejo)).not.toMatch(viejo)
    })
  }
})
