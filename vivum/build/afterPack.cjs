/**
 * electron-builder afterPack hook: stamp the Windows exe with Vivum's icon
 * and version metadata using pure-JS resedit — no wine required, so Windows
 * artifacts build cleanly from Linux CI or containers.
 */
const { readFileSync, writeFileSync } = require('fs')
const { join } = require('path')

exports.default = async function afterPack(context) {
  if (context.electronPlatformName !== 'win32') return
  const ResEdit = require('resedit')

  const exePath = join(context.appOutDir, `${context.packager.appInfo.productFilename}.exe`)
  const exe = ResEdit.NtExecutable.from(readFileSync(exePath))
  const res = ResEdit.NtExecutableResource.from(exe)

  const ico = ResEdit.Data.IconFile.from(readFileSync(join(__dirname, 'icon.ico')))
  ResEdit.Resource.IconGroupEntry.replaceIconsForResource(
    res.entries,
    1, // icon group id used by Electron
    1033, // en-US
    ico.icons.map((i) => i.data)
  )

  const versions = ResEdit.Resource.VersionInfo.fromEntries(res.entries)
  const vi = versions[0] ?? ResEdit.Resource.VersionInfo.createEmpty()
  const version = context.packager.appInfo.version
  const [major, minor, patch] = version.split('.').map((n) => parseInt(n, 10) || 0)
  vi.setFileVersion(major, minor, patch, 0, 1033)
  vi.setProductVersion(major, minor, patch, 0, 1033)
  vi.setStringValues(
    { lang: 1033, codepage: 1200 },
    {
      ProductName: 'Vivum',
      FileDescription: 'Vivum — A Living Pet. A Modern Creature.',
      CompanyName: 'Vivum Team',
      LegalCopyright: '© 2026 Vivum Team',
      OriginalFilename: 'Vivum.exe',
      InternalName: 'Vivum',
      FileVersion: version,
      ProductVersion: version
    }
  )
  vi.outputToResourceEntries(res.entries)

  res.outputResource(exe)
  writeFileSync(exePath, Buffer.from(exe.generate()))
  console.log(`  • stamped icon + version info  file=${exePath}`)
}
