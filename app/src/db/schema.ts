import {
  integer,
  bigint,
  pgTable,
  varchar,
  pgEnum,
  char,
  uuid,
  date,
  timestamp,
  doublePrecision,
  boolean,
  jsonb,
  time,
  text,
  index,
  customType,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import { defineRelations, sql } from 'drizzle-orm';
import { WebsiteContent } from "@/lib/types";
import { unique } from 'next/dist/build/utils';
import { create } from 'node:domain';

const jsonArrayParser = customType<{ data: string[]; driverData: string }>({
  dataType() {
    return 'jsonb';
  },

  toDriver(value: string[]) {
    return JSON.stringify(value);
  },

  fromDriver(value: unknown) {
    if (typeof value === 'string') {
      try {
        return JSON.parse(value) as string[];
      } catch {
        return [];
      }
    }

    return (value as string[]) || [];
  },
});

const geographyPoint = customType<{
  data:string;
  driverData:string;
}>({
  dataType() {
    return 'geography(Point,4326)';
  }
})

export const userRoleEnum = pgEnum("role", [
  "client", "photographer"
])

export const statusEnum = pgEnum("job_post_status", [
 'open', 'filled', 'completed', 'cancelled'
]);

export const bookingStatusEnum = pgEnum("booking_status", [
  "pending",
  "confirmed",
  "in_progress",
  "completed",
  "cancelled",
  "refunded",
]);
export const webTemplateStatusEnum = pgEnum("template_status", [
   "draft",
      "published",
      "unpublished",
      "suspended",
])
export const eventType = pgEnum("event_type", [
   "page_view",
      "portfolio_view",
      "booking_click",
      "contact_click",
]);

export const jobStatusEnum = pgEnum("job_application_status", ['pending', 'accepted', 'rejected']);
export const users = pgTable('users', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  fullname: varchar({ length: 255 }).notNull(),
  email: varchar({ length: 255 }).notNull(),
  role: userRoleEnum("role").notNull().default("client"),
  passwordHash: varchar('password_hash', { length: 255 }),
  profile_image_url: varchar({ length: 255 }),
  phoneNumber: varchar({ length: 20 }),
  countryCode: char("country_code", { length: 2 })
  .references(() => countries.code),

preferredCurrency: char("preferred_currency", { length: 3 })
  .references(() => currencies.code),

preferredLocale: varchar({ length: 20 })
  .default("en-NG"),

timezone: varchar("timezone", { length: 100 })
  .default("Africa/Lagos"),
  bio: varchar({ length: 400 }),
  location: varchar({ length: 255 }),
  website: varchar({ length: 255 }),
    createdAt: timestamp("created_at", {
      withTimezone: true,
    }).defaultNow().notNull(),
    latitude: doublePrecision("latitude"),
    longitude: doublePrecision("longitude"),
    lastIp: varchar("last_ip", { length: 45 }),
    ipCountryCode: char("ip_country_code", { length: 2 })
      .references(() => countries.code),
    ipCountry: varchar("ip_country", { length: 120 }),
    ipCity: varchar("ip_city", { length: 120 }),
    ipRegion: varchar("ip_region", { length: 120 }),
    ipTimezone: varchar("ip_timezone", { length: 100 }),
    ipLatitude: doublePrecision("ip_latitude"),
    ipLongitude: doublePrecision("ip_longitude"),
    ipIsVpnOrProxy: boolean("ip_is_vpn_or_proxy").notNull().default(false),
    ipLocationUpdatedAt: timestamp("ip_location_updated_at", {
      withTimezone: true,
    }),

    updatedAt: timestamp("updated_at", {
      withTimezone: true,
    }).defaultNow().notNull(),
  
}, (table)=>[
  uniqueIndex("users_email_unique").on(table.email),
  index("users_ip_location_idx").on(table.ipCountryCode, table.ipCity),
]);



export const studioAuthCodes = pgTable(
  "studio_auth_codes",
  {
    id: varchar("id", { length: 36 }).primaryKey(),

    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),

    codeHash: char("code_hash", { length: 64 }).notNull(),

    createdAt: timestamp("created_at")
      .defaultNow()
      .notNull(),

    expiresAt: timestamp("expires_at")
      .notNull(),

    usedAt: timestamp("used_at"),
  },
  (table) => [index("idx_studio_auth_user").on(table.userId)]
);

export const jobpost = pgTable('jobpost', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  clientId: integer().notNull().references(() => users.id, { onDelete: 'cascade' }),
  title: varchar({ length: 255 }).notNull(),
  description: varchar({ length: 1000 }).notNull(),
  location: varchar({ length: 255 }).notNull(),
  category: varchar({ length: 255 }).notNull(),
  date: date().notNull(),
  duration_hours: integer().notNull(),
  status: statusEnum("status").default("open").notNull(),
  totalPriceMinor: bigint("total_price_minor", { mode: "bigint" }).notNull(),
  currencyCode: char("currency_code", { length: 3 })
    .notNull()
    .default("NGN")
    .references(() => currencies.code),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const profiles = pgTable('profiles', {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: integer().notNull().references(() => users.id, { onDelete: 'cascade' }),
  phoneNumber: varchar({ length: 20 }),
  imageUrl: varchar({ length: 500 }),
  bio: varchar({ length: 400 }),
  website: varchar({ length: 255 }),
  location: varchar({ length: 255 }),
  profile_image_url: varchar({ length: 255 }),
  updatedAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
});


export const photographer_profiles = pgTable(
  "photographer_profiles",
  {
    id: integer().primaryKey().generatedByDefaultAsIdentity(),

    userId: integer()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),

    phoneNumber: varchar({ length: 20 }),
    bio: varchar({ length: 400 }),
    fullname: varchar({ length: 255 }).notNull(),
    email: varchar({ length: 255 }).notNull(),

    role: userRoleEnum("role")
      .notNull()
      .default("photographer"),

    // Human-readable location
    location: varchar({ length: 255 }),

    // PostGIS geographical coordinates
    locationPoint: geographyPoint("location_point"),

    experience: integer().notNull(),
    hourlyRateMinor: bigint("hourly_rate_minor", { mode: "bigint" }).notNull(),
    currencyCode: char("currency_code", { length: 3 })
      .notNull()
      .default("NGN")
      .references(() => currencies.code),

    specialties: jsonArrayParser("specialties").default([]),
    availability: boolean().notNull(),

    portfolio_image_url: jsonArrayParser("portfolio_image_url").default([]),
    profile_image_url: varchar({ length: 255 }),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    }).defaultNow().notNull(),

    updatedAt: timestamp("updated_at", {
      withTimezone: true,
    }).defaultNow().notNull(),
  },
  (table) => [
    index("photographer_profiles_location_point_idx")
      .using("gist", table.locationPoint),
  ]
);





export const photographerLocations = pgTable(
  "photographer_locations",
  {
    id: uuid("id").primaryKey().defaultRandom(),

    photographerId: integer("photographer_id")
      .notNull()
      .references(() => photographer_profiles.id, {
        onDelete: "cascade",
      }),

    countryCode: char("country_code", { length: 2 }).references(() => countries.code),

    city: varchar("city", { length: 120 }).notNull(),

    region: varchar("region", { length: 120 }),

    postalCode: varchar("postal_code", { length: 30 }),

    address: text("address"),

    latitude: doublePrecision("latitude"),

    longitude: doublePrecision("longitude"),

    timezone: varchar("timezone", { length: 100 })
      .notNull(),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    }).defaultNow().notNull(),
  },
  (table) => [
    index("photographer_location_country_city_idx")
      .on(table.countryCode, table.city),
  ],
);

export const chatmessage = pgTable('chatmessage', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  senderId: integer().notNull().references(() => users.id, { onDelete: 'cascade' }),
  recipientId: integer().notNull().references(() => users.id, { onDelete: 'cascade' }),
  content: text().notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  is_read: boolean().default(false),
});

export const countries = pgTable("countries", {
  code: char("code", {
    length: 2,
  }).primaryKey(),

  name: varchar("name", {
    length: 100,
  }).notNull(),

  apiData: jsonb("api_data")
    .$type<Record<string, unknown>>()
    .notNull()
    .default({}),

  currencyCode: char("currency_code", {
    length: 3,
  })
    .notNull()
    .references(() => currencies.code),

  locale: varchar("locale", {
    length: 20,
  }),

  timezone: varchar("timezone", {
    length: 100,
  }).notNull(),
  phoneCode: varchar("phone_code", { length: 10 }),
  enabled: boolean("enabled")
   
    .default(false),

  createdAt: timestamp("created_at", {
    withTimezone: true,
  }).defaultNow().notNull(),
});

export const booking = pgTable('booking', {

  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  clientName: varchar("client_name", { length: 255 }).notNull(),
  clientEmail: varchar("client_email", { length: 255 }).notNull(),
  clientPhone: varchar("client_phone", { length: 20 }).notNull(),
  clientId: integer().references(() => users.id, { onDelete: 'set null' }),
  photographerId: integer().notNull().references(() => photographer_profiles.id, { onDelete: 'cascade' }),
  serviceLocationId: uuid("service_location_id").references(
    () => photographerLocations.id,
    { onDelete: "set null" },
  ),
  startDate: date().notNull(),
  startTime: time().notNull(),
  startAt: timestamp("start_at", { withTimezone: true }).notNull(),
  timezone: varchar("timezone", { length: 100 }).notNull(),
  durationHours: integer().notNull(),
  location: varchar({ length: 255 }).notNull(),
  type: varchar({ length: 255 }).notNull(),
  status: bookingStatusEnum("status").default("pending").notNull(),
  messages: varchar({ length: 255 }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  totalPriceMinor: bigint("total_price_minor", { mode: "bigint" }).notNull(),
  currencyCode: char("currency_code", { length: 3 })
    .notNull()
    .default("NGN")
    .references(() => currencies.code),
});

export const portfolio = pgTable('portfolio', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  photographer_id: integer().notNull().references(() => photographer_profiles.id, { onDelete: 'cascade' }),
  title: varchar({ length: 255 }),
  description: varchar({ length: 300 }),
  image_url: varchar({ length: 255 }),
});

export const job_applications = pgTable('job_applications', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  jobId: integer().notNull().references(() => jobpost.id, { onDelete: 'cascade' }),
  photographerId: integer().notNull().references(() => photographer_profiles.id, { onDelete: 'cascade' }),
  message: varchar({ length: 255 }).notNull(),
  bidAmountMinor: bigint("bid_amount_minor", { mode: "bigint" }),
  currencyCode: char("currency_code", { length: 3 }).references(() => currencies.code),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  status: jobStatusEnum("job_application_status").default("pending").notNull(),
  isRead: boolean().default(false),
});

export const photographer_portfolios = pgTable('photographer_portfolios', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  photographerId: integer().notNull().references(() => photographer_profiles.id, { onDelete: 'cascade' }),
  title: varchar({ length: 255 }).notNull(),
  description: varchar({ length: 1000 }).notNull(),
  imageUrl: jsonb('imageUrl').$type<string[]>().default([]),
  category: jsonb('category').$type<string[]>().default([]),
  location: varchar({ length: 255 }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
});

export const currencies = pgTable("currencies", {
  code: char("code", { length: 3 }).primaryKey(),

  name: varchar("name", { length: 100 }).notNull(),

  symbol: varchar("symbol", { length: 10 }).notNull(),

  decimalPlaces: integer("decimal_places")
    .notNull()
    .default(2),

  enabled: boolean("enabled")
    .notNull()
    .default(true),
})

export const photographer_datasets = pgTable('photographer_datasets', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  title: varchar({ length: 255 }).notNull(),
  city: varchar({ length: 255 }).notNull(),
  state: varchar({ length: 255 }).notNull(),
  countryCode: char({ length: 2 })
    .notNull()
    .references(() => countries.code),
  reviewsCount: integer().notNull(),
  totalScore: integer().notNull(),
  categories: jsonb('categories').$type<string[]>().default([]),
  categoryName: varchar({ length: 255 }).notNull(),
  website: varchar({ length: 255 }).notNull(),
  claimed: integer().references(() => users.id, { onDelete: 'cascade' }),
  phone: varchar({ length: 255 }).notNull(),
  url: varchar({ length: 255 }).notNull(),
  street: varchar({ length: 255 }).notNull(),
});

export const websiteTemplates = pgTable(
  "website_templates",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),

    key: varchar("key", { length: 50 })
      .notNull()
      .unique(),

    name: varchar("name", { length: 100 })
      .notNull(),

    description: varchar("description", { length: 500 }),

    previewImage: varchar("preview_image", { length: 500 }),

    version: integer("version").default(1).notNull(),

    isActive: boolean("is_active")
      .default(true)
      .notNull(), 

      createdAt: timestamp("created_at")
      .defaultNow()
      .notNull(),
    
    })


    export const photographerWebsites = pgTable(
  "photographer_websites",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),

    userId: integer("user_id")
      .notNull()
      .unique()
      .references(() => users.id, { onDelete: "cascade" }),

    templateId: integer("template_id")
      .notNull()
      .references(() => websiteTemplates.id, { onDelete: "restrict" }),

    slug: varchar("slug", { length: 100 })
      .notNull()
      .unique(),

    status: webTemplateStatusEnum("template_status").default("draft").notNull(),

    draftContent: jsonb("draft_content")
      .$type<WebsiteContent>()
      .notNull(),

    publishedContent: jsonb("published_content")
      .$type<WebsiteContent>(),

    draftRevision: integer("draft_revision")
      .default(1).notNull(),

    publishedRevision: integer("published_revision"),

    publishedAt: timestamp("published_at"),

    createdAt: timestamp("created_at")
      .defaultNow().notNull(),

    updatedAt: timestamp("updated_at")
      .defaultNow()
      .notNull(),
  }
);


export const websiteVersions = pgTable(
  "website_versions",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),

    websiteId: integer("website_id")
      .notNull()
      .references(() => photographerWebsites.id, { onDelete: "cascade" }),

    revision: integer("revision").notNull(),

    templateId: integer("template_id")
      .notNull()
      .references(() => websiteTemplates.id, { onDelete: "restrict" }),

    content: jsonb("content")
      .$type<WebsiteContent>()
      .notNull(),

    publishedAt: timestamp("published_at")
      .defaultNow()
      .notNull(),
  }
);

export const websiteEvents = pgTable(
  "website_events",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),

    websiteId: integer("website_id")
      .notNull()
      .references(() => photographerWebsites.id, { onDelete: "cascade" }),

    eventType: eventType("event_type")
      .notNull(),

    createdAt: timestamp("created_at")
      .defaultNow()
      .notNull(),
  }
);



export type MessageSelect = typeof chatmessage.$inferSelect;
export type MessageInsert = typeof chatmessage.$inferInsert;

export const relations = defineRelations({ users, photographer_profiles, profiles }, (r) => ({
  users: {
    photographer_profiles: r.one.photographer_profiles({
      from: r.users.id,
      to: r.photographer_profiles.userId,
    }),
    profiles: r.one.profiles({
      from: r.users.id,
      to: r.profiles.userId,
    }),
  },
}));
