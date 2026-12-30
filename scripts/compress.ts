import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { brotliCompress, constants } from 'node:zlib'
import { promisify } from 'node:util'
import type { Plugin } from 'vite'

const compress = promisify(brotliCompress)

// Vite rewrites dynamic-import preload URLs during generateBundle. Read the
// final files after that pass so negotiated responses match their fallbacks.
export function precompress(): Plugin {
  return {
    name: 'precompress-large-assets',
    apply: 'build',
    async writeBundle({ dir }, bundle) {
      if (!dir) return
      await Promise.all(
        Object.keys(bundle).map(async (name) => {
          if (!/\.(js|css)$/.test(name)) return
          const file = join(dir, name)
          const data = await readFile(file)
          if (data.byteLength < 100_000) return
          const source = await compress(data, { params: { [constants.BROTLI_PARAM_QUALITY]: 6 } })
          await writeFile(file + '.br', source)
        }),
      )
    },
  }
}
