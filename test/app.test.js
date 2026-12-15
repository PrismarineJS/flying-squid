/* eslint-env mocha */
const { execFileSync } = require('child_process')
const fs = require('fs')
const os = require('os')
const path = require('path')
const expect = require('expect').default

const root = path.join(__dirname, '..')
const captureOptions = `
  const app = require.resolve('./app.js')
  const index = require.resolve('./index.js')
  require.cache[index] = { id: index, filename: index, loaded: true,
    exports: { createMCServer: options => options } }
  process.argv = [process.execPath, app, ...JSON.parse(process.argv[1])]
  process.stdout.write(JSON.stringify(require(app)))
`

function launch (args = []) {
  const output = execFileSync(process.execPath, ['-e', captureOptions, JSON.stringify(args)], {
    cwd: root,
    encoding: 'utf8'
  })
  return JSON.parse(output)
}

describe('app launcher options', () => {
  let configDir

  before(() => {
    configDir = fs.mkdtempSync(path.join(os.tmpdir(), 'flying-squid-config-'))
  })

  after(() => fs.rmSync(configDir, { recursive: true, force: true }))

  function writeSettings (settings) {
    fs.writeFileSync(path.join(configDir, 'settings.json'), JSON.stringify(settings))
  }

  it('uses secure defaults without security flags', () => {
    const options = launch(['--config', configDir])
    expect(options['online-mode']).toBe(true)
    expect(options['everybody-op']).toBe(false)
    expect(options.logging).toBe(true)
  })

  it('preserves settings.json when flags are absent', () => {
    writeSettings({ 'online-mode': false, 'everybody-op': true, logging: false, port: 12345 })
    const options = launch(['--config', configDir])
    expect(options['online-mode']).toBe(false)
    expect(options['everybody-op']).toBe(true)
    expect(options.logging).toBe(false)
    expect(options.port).toBe(12345)
  })

  it('applies enabled flags to settings.json', () => {
    writeSettings({ 'online-mode': true, 'everybody-op': false, logging: false })
    const options = launch(['--config', configDir, '--offline', '--op', '--log'])
    expect(options['online-mode']).toBe(false)
    expect(options['everybody-op']).toBe(true)
    expect(options.logging).toBe(true)
  })

  it('applies disabled flags to settings.json', () => {
    writeSettings({ 'online-mode': false, 'everybody-op': true, logging: true })
    const options = launch(['--config', configDir, '--no-offline', '--no-op', '--no-log'])
    expect(options['online-mode']).toBe(true)
    expect(options['everybody-op']).toBe(false)
    expect(options.logging).toBe(false)
  })
})
