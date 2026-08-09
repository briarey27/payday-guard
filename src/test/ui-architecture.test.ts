import { describe, expect, it } from 'vitest'

const TSX_FILES = import.meta.glob('../**/*.tsx', {
  eager: true,
  import: 'default',
  query: '?raw',
}) as Record<string, string>
const CSS_FILES = import.meta.glob('../**/*.css', {
  eager: true,
  import: 'default',
  query: '?raw',
}) as Record<string, string>
const SVG_FILES = {
  ...import.meta.glob('../**/*.svg', { eager: true, import: 'default', query: '?raw' }),
  ...import.meta.glob('../../public/**/*.svg', { eager: true, import: 'default', query: '?raw' }),
}

describe('UI architecture boundaries', () => {
  it('keeps native controls, text elements, and SVG rendering inside shared UI', () => {
    const violations: string[] = []
    const textElements = 'h[1-6]|p|strong|small|label|legend|dt|dd|summary|em'

    for (const [filePath, source] of Object.entries(TSX_FILES)) {
      if (filePath.endsWith('.test.tsx') || filePath.includes('/shared/ui/')) continue

      if (/<(?:button|input|select|textarea)(?:\s|>)/.test(source)) {
        violations.push(`${filePath} renders a native control`)
      }
      if (/<svg(?:\s|>)/.test(source)) {
        violations.push(`${filePath} renders inline SVG`)
      }
      if (new RegExp(`<(?:${textElements})(?:\\s|>)`).test(source)) {
        violations.push(`${filePath} renders text outside Typography`)
      }
    }

    expect(violations).toEqual([])
  })

  it('keeps visual values centralized in tokens and typography primitives', () => {
    const violations: string[] = []

    for (const [filePath, source] of Object.entries(CSS_FILES)) {
      if (filePath.endsWith('/tokens.css')) continue

      if (/(?:#[0-9a-f]{3,8}|rgba?\(|hsla?\()/i.test(source)) {
        violations.push(`${filePath} declares a literal color`)
      }
      if (/(?:gap|padding(?:-[a-z]+)?|margin(?:-[a-z]+)?):[^;]*(?:px|rem|em)\b/.test(source)) {
        violations.push(`${filePath} declares literal spacing`)
      }
      if (/border-radius:[^;]*(?:px|rem|em)\b/.test(source)) {
        violations.push(`${filePath} declares a literal radius`)
      }

      const isFeatureStyle = filePath.includes('/features/') || filePath.includes('/app/')
      if (isFeatureStyle && /(?:font-size|font-weight|letter-spacing|line-height|text-transform)\s*:/.test(source)) {
        violations.push(`${filePath} owns typography outside shared UI`)
      }
    }

    expect(violations).toEqual([])
  })

  it('stores SVG files only in asset folders', () => {
    const misplaced = Object.keys(SVG_FILES).filter(
      (filePath) => !filePath.includes('/src/assets/icons/')
        && !filePath.includes('/src/assets/brand/')
        && !filePath.includes('/public/assets/icons/')
        && !filePath.startsWith('../assets/icons/')
        && !filePath.startsWith('../assets/brand/'),
    )

    expect(misplaced).toEqual([])
  })

  it('lets default typography inherit the semantic foreground of its container', () => {
    const typographyStyles = Object.entries(CSS_FILES).find(([filePath]) => (
      filePath.endsWith('/shared/ui/Typography.module.css')
    ))?.[1]

    expect(typographyStyles).toMatch(/\.default\s*{\s*color:\s*inherit;/)
  })
})
