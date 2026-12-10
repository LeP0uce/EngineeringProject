import {
  customType,
  date,
  index,
  integer,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  unique,
  uuid,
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
