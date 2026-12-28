import { test as base, expect } from '@playwright/test'

export { expect }
// Fatma's fictional identity card number.
export const CIN = '09644821'

export const CLINICAL = /pénicilline|Metformine|Amlodipine|Diabète|Hypertension|Bilan sanguin|chographie/i

// Any console error, page error or request to another host fails the test.
export const test = base.extend({
  page: async ({ page }, use) => {
    const problems = []
    page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) problems.push(m.text()) })
    page.on('pageerror', (e) => problems.push(e.message))
    page.on('request', (r) => { if (!/^(http:\/\/127\.0\.0\.1:\d+\/|data:|blob:|file:)/.test(r.url())) problems.push(`External request: ${r.url()}`) })
    await use(page)
    expect(problems).toEqual([])
  },
})

export const button = (page, name) => page.getByRole('button', { name, exact: true })
export const role = (page, name) => page.getByRole('group', { name: 'Changer de personne' }).getByRole('button', { name }).click()
export const link = (page, name) => page.getByRole('navigation').getByRole('link', { name }).first().click()

export async function timeControl(page, name) {
  await button(page, 'Contrôles du temps').click()
  await page.getByRole('button', { name }).click()
}
export async function identify(page) {
  await button(page, 'Utiliser le cas de Fatma').click()
  await button(page, 'Rechercher').click()
  await button(page, 'Oui, c’est Fatma B.').click()
}
export async function request(page) {
  await page.goto('/#/demo')
  await identify(page)
  await button(page, 'Envoyer le code à la patiente').click()
}
export async function readCode(page) {
  await page.getByRole('button', { name: 'Ouvrir la boîte de Fatma' }).click()
  const code = await page.getByTestId('code').textContent()
  expect(code).toMatch(/^\d{6}$/)
  return code
}
export async function tryCode(page, code) {
  await page.getByLabel('Code communiqué par Fatma').fill(code)
  await button(page, 'Vérifier et ouvrir').click()
}
export async function openRecord(page) {
  await request(page)
  const code = await readCode(page)
  await page.getByRole('button', { name: 'Simuler la transmission du code' }).click()
  await button(page, 'Vérifier et ouvrir').click()
  await expect(page.getByText('Allergie à la pénicilline')).toBeVisible()
  return code
}
export async function emergency(page) {
  await page.goto('/#/demo')
  await identify(page)
  await button(page, 'Accès d’urgence').click()
  await button(page, 'Utiliser un exemple').click()
  await page.getByRole('checkbox').check()
  await button(page, 'Confirmer l’accès d’urgence').click()
}
export const wrong = (code) => [1, 2, 3].map((n) => String((Number(code) + n) % 1_000_000).padStart(6, '0'))
export async function expectNoAccess(page) {
  await page.goto('/#/medecin/historique')
  await expect(page.getByText('Vous n’avez ouvert aucun dossier pendant cette garde.')).toBeVisible()
}
export async function expectLocked(page) {
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/verrouillé|retiré l’accès|session a expiré/)
  await expect(page.locator('main')).not.toContainText(CLINICAL)
}
