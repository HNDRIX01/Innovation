import { resolve } from 'node:path'
import { createApp } from '../server/app.mjs'
import { channelsFrom } from '../server/channels.mjs'
import { fakePhone } from './fakes.mjs'
import { button, expect, identify, role, test, timeControl } from './helpers.js'

// The built page on its own server, with a fake phone: no real SMS leaves.
async function launch(password = 'secret-1') {
  const phone = await fakePhone({ user: 'sms', password: 'secret-1' })
  const channels = channelsFrom({ SMS_GATEWAY_URL: `127.0.0.1:${phone.port}`, SMS_GATEWAY_USER: 'sms', SMS_GATEWAY_PASSWORD: password })
  const server = createApp({ dist: resolve('dist'), channels, limit: 2 })
  await new Promise((done) => server.listen(0, '127.0.0.1', done))
  return { phone, url: `http://127.0.0.1:${server.address().port}`, stop: () => { for (const s of [server, phone.server]) { s.closeAllConnections(); s.close() } } }
}
async function activate(page) {
  await button(page, 'Code simulé').click()
  await page.getByLabel('Téléphone de cette personne').fill('20 123 456')
  await button(page, 'Activer l’envoi réel').click()
}

test('the code reaches the phone, opens the record, and never shows on the doctor’s screen', async ({ page }) => {
  const app = await launch()
  await page.goto(`${app.url}/#/demo`)
  await button(page, 'Code simulé').click()
  await button(page, 'Tester la liaison avec le téléphone').click()
  await expect(page.getByText('Téléphone joignable : Pixel test.')).toBeVisible()
  await page.getByLabel('Téléphone de cette personne').fill('123')
  await button(page, 'Activer l’envoi réel').click()
  await expect(page.getByRole('alert')).toContainText('huit chiffres')
  await page.getByRole('dialog').getByRole('button', { name: 'Annuler' }).click()
  expect(app.phone.received).toHaveLength(0)

  await activate(page)
  await expect(button(page, 'Code réel par SMS')).toBeVisible()
  await identify(page)
  expect(app.phone.received).toHaveLength(0)
  await button(page, 'Envoyer le code à la patiente').click()
  await expect(page.locator('.transmission')).toContainText('SMS reçu sur le téléphone. +216 •• ••• 456')
  expect(app.phone.received).toHaveLength(1)
  const code = app.phone.received[0].textMessage.text.match(/\d{6}/)[0]
  expect(await page.locator('body').innerText()).not.toContain(code)
  await page.getByLabel('Code communiqué par Fatma').fill(code)
  await button(page, 'Vérifier et ouvrir').click()
  await expect(page.getByText('Allergie à la pénicilline')).toBeVisible()

  const kept = await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, location.href]))
  expect(kept).not.toMatch(/123456|20123|SMS/)
  await timeControl(page, /Réinitialiser la démonstration/)
  await button(page, 'Tout réinitialiser').click()
  await page.goto(`${app.url}/#/demo`)
  await identify(page)
  await button(page, 'Envoyer le code à la patiente').click()
  await expect(page.locator('.transmission')).toHaveCount(0)
  expect(app.phone.received).toHaveLength(1)
  app.stop()
})

test('if the phone fails, the demo goes on with the simulated box', async ({ page }) => {
  const app = await launch('faux')
  await page.goto(`${app.url}/#/demo`)
  await activate(page)
  await identify(page)
  await button(page, 'Envoyer le code à la patiente').click()
  await expect(page.locator('.transmission-failed')).toContainText('mot de passe')
  await role(page, 'Patiente')
  await expect(page.getByRole('list', { name: 'Messages reçus' }).getByRole('listitem')).toHaveCount(1)
  await page.getByRole('link', { name: /Votre code/ }).click()
  await page.getByRole('button', { name: 'Simuler la transmission du code' }).click()
  await button(page, 'Vérifier et ouvrir').click()
  await expect(page.getByText('Allergie à la pénicilline')).toBeVisible()
  app.stop()
})

test('dialogs opened from the presenter bar stay readable, on a phone too', async ({ page }) => {
  const app = await launch()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(`${app.url}/#/demo`)
  const readable = async () => {
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByRole('heading')).toHaveCSS('color', 'rgb(18, 44, 70)')
    await expect(dialog).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  }
  await button(page, 'Code simulé').click()
  await readable()
  await page.getByRole('dialog').getByRole('button', { name: 'Annuler' }).click()
  await timeControl(page, /Réinitialiser la démonstration/)
  await readable()
  app.stop()
})
