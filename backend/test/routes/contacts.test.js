import request from 'supertest'
import { afterAll, beforeEach, describe, expect, test } from 'vitest'
import { createApp } from '../../src/app.js'
import { pool, resetDb } from '../db.js'

const app = createApp()

async function insertContact({ first, last, email = null, company = null, jobTitle = null, connectedOn = null }) {
  const { rows } = await pool.query(
    `INSERT INTO contacts (dedup_key, first_name, last_name, email, company, job_title, connected_on)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
    [`name:${first}|${last}`, first, last, email, company, jobTitle, connectedOn],
  )
  return rows[0].id
}

async function tag(contactId, dimension, value) {
  const { rows } = await pool.query(
    `INSERT INTO tags (dimension, value) VALUES ($1, $2)
     ON CONFLICT (dimension, value) DO UPDATE SET value = excluded.value RETURNING id`,
    [dimension, value],
  )
  await pool.query(`INSERT INTO contact_tags (contact_id, tag_id, source) VALUES ($1, $2, 'regle')`, [contactId, rows[0].id])
}

beforeEach(resetDb)
afterAll(() => pool.end())

describe('GET /api/contacts', () => {
  test('pagine côté serveur, triés par nom', async () => {
    for (let i = 0; i < 120; i++) await insertContact({ first: `P${i}`, last: `Nom${String(i).padStart(3, '0')}` })
    const res = await request(app).get('/api/contacts?pageSize=50&page=3')
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ total: 120, page: 3, pageSize: 50 })
    expect(res.body.items).toHaveLength(20)
    expect(res.body.items[0].lastName).toBe('Nom100')
  })

  test('renvoie les champs du contact et ses tags', async () => {
    const id = await insertContact({
      first: 'Camille', last: 'Laurent', email: 'c.laurent@banque-horizon.fr', company: 'Banque Horizon',
      jobTitle: 'DSI', connectedOn: '2021-03-12',
    })
    await tag(id, 'typeEmail', 'Email pro')
    await tag(id, 'liste', 'Réseau LinkedIn de Marc')
    const res = await request(app).get('/api/contacts')
    expect(res.body.items[0]).toEqual({
      id,
      firstName: 'Camille',
      lastName: 'Laurent',
      email: 'c.laurent@banque-horizon.fr',
      company: 'Banque Horizon',
      jobTitle: 'DSI',
      connectedOn: '2021-03-12',
      linkedinUrl: null,
      tags: expect.arrayContaining([
        { dimension: 'typeEmail', value: 'Email pro' },
        { dimension: 'liste', value: 'Réseau LinkedIn de Marc' },
      ]),
    })
    expect(res.body.items[0].tags).toHaveLength(2)
  })

  test('recherche par prénom, nom complet, société ou email, sans tenir compte de la casse', async () => {
    await insertContact({ first: 'Camille', last: 'Laurent', email: 'c.laurent@banque-horizon.fr', company: 'Banque Horizon' })
    await insertContact({ first: 'Thomas', last: 'Nguyen', email: 'thomas@fineo.fr', company: 'Finéo Assurances' })
    const search = async (q) => (await request(app).get('/api/contacts').query({ search: q })).body
    expect((await search('HORIZON')).total).toBe(1)
    expect((await search('camille')).items[0].lastName).toBe('Laurent')
    expect((await search('camille laurent')).total).toBe(1)
    expect((await search('@fineo')).items[0].lastName).toBe('Nguyen')
    expect((await search('zzz')).total).toBe(0)
  })

  test('traite % et _ comme des caractères ordinaires', async () => {
    await insertContact({ first: 'Camille', last: 'Laurent' })
    const res = await request(app).get('/api/contacts').query({ search: '%' })
    expect(res.body.total).toBe(0)
  })

  test('borne la pagination', async () => {
    await insertContact({ first: 'Camille', last: 'Laurent' })
    const big = await request(app).get('/api/contacts?pageSize=500')
    expect(big.body.pageSize).toBe(100)
    const weird = await request(app).get('/api/contacts?page=-2&pageSize=abc')
    expect(weird.body).toMatchObject({ page: 1, pageSize: 50, total: 1 })
  })
})
