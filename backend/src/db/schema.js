import { sql } from 'drizzle-orm'
import {
  check,
  customType,
  date,
  index,
  integer,
  json,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  unique,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core'

const bytea = customType({
  dataType: () => 'bytea',
})

// Un import = un fichier chargé. Le fichier brut n'est gardé qu'entre l'aperçu et la confirmation.
export const imports = pgTable('imports', {
  id: uuid('id').primaryKey().defaultRandom(),
  fileName: text('file_name').notNull(),
  format: text('format').notNull(),
  status: text('status').notNull().default('pending'),
  rawFile: bytea('raw_file'),
  listTag: text('list_tag'),
  consentAt: timestamp('consent_at', { withTimezone: true }),
  rowsRead: integer('rows_read'),
  duplicates: integer('duplicates'),
  withoutEmail: integer('without_email'),
  ignored: integer('ignored'),
  uniqueCount: integer('unique_count'),
  createdCount: integer('created_count'),
  updatedCount: integer('updated_count'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  confirmedAt: timestamp('confirmed_at', { withTimezone: true }),
})

// Un contact est retrouvé par son email, sinon son profil LinkedIn (linkedin_key, forme normalisée de l'URL),
// sinon sa clé de dédoublonnage : un ré-import d'un fichier sans email ne crée donc pas de doublon.
export const contacts = pgTable(
  'contacts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    dedupKey: text('dedup_key').notNull().unique(),
    firstName: text('first_name'),
    lastName: text('last_name'),
    email: text('email'),
    emailDomain: text('email_domain'),
    company: text('company'),
    jobTitle: text('job_title'),
    connectedOn: date('connected_on'),
    linkedinUrl: text('linkedin_url'),
    linkedinKey: text('linkedin_key'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('contacts_email_idx').on(t.email), index('contacts_linkedin_key_idx').on(t.linkedinKey)],
)

// Provenance de chaque contact (RGPD, art. 14) : un contact peut venir de plusieurs imports.
export const contactSources = pgTable(
  'contact_sources',
  {
    contactId: uuid('contact_id')
      .notNull()
      .references(() => contacts.id, { onDelete: 'cascade' }),
    importId: uuid('import_id')
      .notNull()
      .references(() => imports.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.contactId, t.importId] })],
)

export const tags = pgTable(
  'tags',
  {
    id: serial('id').primaryKey(),
    dimension: text('dimension').notNull(),
    value: text('value').notNull(),
  },
  (t) => [unique('tags_dimension_value_unique').on(t.dimension, t.value)],
)

// source : regle, utilisateur ou ia. confidence : renseignée par le tagging IA (sprint 2).
export const contactTags = pgTable(
  'contact_tags',
  {
    contactId: uuid('contact_id')
      .notNull()
      .references(() => contacts.id, { onDelete: 'cascade' }),
    tagId: integer('tag_id')
      .notNull()
      .references(() => tags.id, { onDelete: 'cascade' }),
    source: text('source').notNull(),
    status: text('status').notNull().default('valide'),
    confidence: integer('confidence'),
  },
  (t) => [primaryKey({ columns: [t.contactId, t.tagId] })],
)

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

// Structure imposée par connect-pg-simple (stockage des sessions).
export const session = pgTable(
  'session',
  {
    sid: varchar('sid').primaryKey(),
    sess: json('sess').notNull(),
    expire: timestamp('expire', { precision: 6 }).notNull(),
  },
  (t) => [index('session_expire_idx').on(t.expire)],
)

export const communities = pgTable('communities', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const communityContacts = pgTable(
  'community_contacts',
  {
    communityId: uuid('community_id')
      .notNull()
      .references(() => communities.id, { onDelete: 'cascade' }),
    contactId: uuid('contact_id')
      .notNull()
      .references(() => contacts.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.communityId, t.contactId] })],
)

// Personnes ayant demandé à ne plus être transmises (RGPD, art. 21). Sans lien vers contacts :
// l'opposition doit survivre à la suppression puis au ré-import de la fiche.
export const oppositions = pgTable(
  'oppositions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    email: text('email').unique(),
    linkedinKey: text('linkedin_key').unique(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [check('oppositions_identifiant_check', sql`${t.email} IS NOT NULL OR ${t.linkedinKey} IS NOT NULL`)],
)

// config : { url, secret } chiffré en AES-256-GCM (voir integrations/crypto.js).
export const integrations = pgTable(
  'integrations',
  {
    id: uuid('id').primaryKey(),
    type: text('type').notNull(),
    name: text('name').notNull(),
    config: text('config').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [check('integrations_type_check', sql`${t.type} IN ('webhook', 'lemlist')`)],
)

// Un envoi d'une communauté. Les noms sont recopiés : l'historique reste lisible après une suppression.
export const sends = pgTable(
  'sends',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    communityId: uuid('community_id').references(() => communities.id, { onDelete: 'set null' }),
    communityName: text('community_name').notNull(),
    integrationId: uuid('integration_id').references(() => integrations.id, { onDelete: 'set null' }),
    integrationName: text('integration_name').notNull(),
    destinationHost: text('destination_host').notNull(),
    contactIds: uuid('contact_ids').array().notNull(),
    sentCount: integer('sent_count').notNull().default(0),
    ignoredCount: integer('ignored_count').notNull().default(0),
    errorCount: integer('error_count').notNull().default(0),
    httpStatus: integer('http_status'),
    responseExcerpt: text('response_excerpt'),
    error: text('error'),
    // Nombre total d'appels HTTP, réessais compris, tous lots confondus.
    attempts: integer('attempts').notNull().default(0),
    status: text('status').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check('sends_status_check', sql`${t.status} IN ('réussi', 'échec')`),
    index('sends_created_at_idx').on(t.createdAt),
  ],
)
