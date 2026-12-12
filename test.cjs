const { chromium } = require('playwright-core')
;(async () => {
  let b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader', '--no-sandbox'] })
  try {
    let p = await b.newPage({ viewport: { width: 1440, height: 900 } })
    p.on('pageerror', (e) => console.log(e))
    await p.goto('file:///' + process.cwd().replaceAll('\\', '/') + '/Studio.html')
    await p.waitForFunction(() => window.ready)
    for (let k of process.argv.slice(2)) {
      for (let a of k.split('+'))
        await p.getByRole('button', { name: a, exact: true }).click({ timeout: 20000 })
      await p.waitForTimeout(1450)
      await p.screenshot({ path: k + '.jpg', quality: 93 })
    }
  } finally {
    await b.close()
  }
})()
