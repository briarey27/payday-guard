import {
  copyFile,
  mkdir,
  rm,
} from 'node:fs/promises'
import path from 'node:path'

const projectRoot = process.cwd()
const outputDirectory = path.join(projectRoot, 'dist-landing')
const assetsDirectory = path.join(outputDirectory, 'assets')

await rm(outputDirectory, { force: true, recursive: true })
await mkdir(assetsDirectory, { recursive: true })

await Promise.all([
  copyFile(
    path.join(projectRoot, 'landing/index.html'),
    path.join(outputDirectory, 'index.html'),
  ),
  copyFile(
    path.join(projectRoot, 'landing/styles.css'),
    path.join(outputDirectory, 'styles.css'),
  ),
  copyFile(
    path.join(projectRoot, 'src/assets/fonts/manrope-variable.ttf'),
    path.join(assetsDirectory, 'manrope-variable.ttf'),
  ),
  copyFile(
    path.join(projectRoot, 'public/assets/icons/favicon.svg'),
    path.join(assetsDirectory, 'favicon.svg'),
  ),
])
