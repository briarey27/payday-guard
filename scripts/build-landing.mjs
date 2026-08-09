import {
  copyFile,
  mkdir,
  rm,
} from 'node:fs/promises'
import path from 'node:path'

const projectRoot = process.cwd()
const outputDirectory = path.join(projectRoot, 'dist-landing')
const assetsDirectory = path.join(outputDirectory, 'assets')
const englishDirectory = path.join(outputDirectory, 'en')

await rm(outputDirectory, { force: true, recursive: true })
await Promise.all([
  mkdir(assetsDirectory, { recursive: true }),
  mkdir(englishDirectory, { recursive: true }),
])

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
    path.join(projectRoot, 'landing/en/index.html'),
    path.join(englishDirectory, 'index.html'),
  ),
  copyFile(
    path.join(projectRoot, 'landing/robots.txt'),
    path.join(outputDirectory, 'robots.txt'),
  ),
  copyFile(
    path.join(projectRoot, 'landing/sitemap.xml'),
    path.join(outputDirectory, 'sitemap.xml'),
  ),
  copyFile(
    path.join(projectRoot, 'src/assets/fonts/manrope-variable.ttf'),
    path.join(assetsDirectory, 'manrope-variable.ttf'),
  ),
  copyFile(
    path.join(projectRoot, 'public/assets/icons/favicon.svg'),
    path.join(assetsDirectory, 'favicon.svg'),
  ),
  copyFile(
    path.join(projectRoot, 'landing/assets/nuqora-money-og-ru.png'),
    path.join(assetsDirectory, 'nuqora-money-og-ru.png'),
  ),
  copyFile(
    path.join(projectRoot, 'landing/assets/nuqora-money-og-en.png'),
    path.join(assetsDirectory, 'nuqora-money-og-en.png'),
  ),
])
