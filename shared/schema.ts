import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, serial, timestamp, decimal, date, boolean } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// ========== USERS & AUTHENTICATION ==========
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: varchar("username", { length: 100 }).notNull().unique(),
  password: text("password").notNull(),
  pegawaiId: integer("pegawai_id").references(() => pegawai.id, { onDelete: "set null" }),
  role: varchar("role", { length: 50 }).notNull(), // superadmin, admin, user
  menuPermissions: text("menu_permissions").array(), // array of menu slugs user can access
  createdAt: timestamp("created_at").defaultNow(),
});

export const usersRelations = relations(users, ({ one }) => ({
  pegawai: one(pegawai, {
    fields: [users.pegawaiId],
    references: [pegawai.id],
  }),
}));

// ========== PEGAWAI (STAFF) ==========
export const pegawai = pgTable("pegawai", {
  id: serial("id").primaryKey(),
  nama: varchar("nama", { length: 255 }).notNull(),
  nik: varchar("nik", { length: 20 }).notNull().unique(),
  jenisTenagaMedis: varchar("jenis_tenaga_medis", { length: 100 }).notNull(), // Perawat, Bidan, Dokter, Farmasi, Administrasi
  noHp: varchar("no_hp", { length: 20 }),
  alamat: text("alamat"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const pegawaiRelations = relations(pegawai, ({ many }) => ({
  users: many(users),
  rekamMedis: many(rekamMedis),
}));

// ========== PASIEN (PATIENTS) ==========
export const pasien = pgTable("pasien", {
  id: serial("id").primaryKey(),
  noRm: varchar("no_rm", { length: 5 }).notNull().unique(), // 5 digit auto-generated
  nama: varchar("nama", { length: 255 }).notNull(),
  nik: varchar("nik", { length: 20 }).notNull().unique(),
  jenisKelamin: varchar("jenis_kelamin", { length: 20 }).notNull(), // Laki-laki, Perempuan
  tanggalLahir: date("tanggal_lahir").notNull(),
  noHp: varchar("no_hp", { length: 20 }),
  alamat: text("alamat"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const pasienRelations = relations(pasien, ({ many }) => ({
  pendaftaran: many(pendaftaran),
  rekamMedis: many(rekamMedis),
}));

// ========== PENDAFTARAN (REGISTRATIONS) ==========
export const pendaftaran = pgTable("pendaftaran", {
  id: serial("id").primaryKey(),
  pasienId: integer("pasien_id").notNull().references(() => pasien.id, { onDelete: "cascade" }),
  tanggalDaftar: date("tanggal_daftar").notNull().default(sql`CURRENT_DATE`),
  status: varchar("status", { length: 20 }).notNull().default("Menunggu"), // Menunggu, Selesai
  createdAt: timestamp("created_at").defaultNow(),
});

export const pendaftaranRelations = relations(pendaftaran, ({ one, many }) => ({
  pasien: one(pasien, {
    fields: [pendaftaran.pasienId],
    references: [pasien.id],
  }),
  rekamMedis: many(rekamMedis),
}));

// ========== REKAM MEDIS (MEDICAL RECORDS) ==========
export const rekamMedis = pgTable("rekam_medis", {
  id: serial("id").primaryKey(),
  pendaftaranId: integer("pendaftaran_id").notNull().references(() => pendaftaran.id, { onDelete: "cascade" }),
  pasienId: integer("pasien_id").notNull().references(() => pasien.id, { onDelete: "cascade" }),
  pegawaiId: integer("pegawai_id").references(() => pegawai.id, { onDelete: "set null" }), // pemberi pelayanan
  tanggalPelayanan: timestamp("tanggal_pelayanan").notNull().defaultNow(),
  
  // Asesmen
  keluhan: text("keluhan"),
  sistole: integer("sistole"),
  diastole: integer("diastole"),
  pernafasan: integer("pernafasan"),
  nadi: integer("nadi"),
  tinggiBadan: decimal("tinggi_badan", { precision: 5, scale: 2 }),
  beratBadan: decimal("berat_badan", { precision: 5, scale: 2 }),
  imt: decimal("imt", { precision: 5, scale: 2 }), // auto-calculated
  imtKeterangan: varchar("imt_keterangan", { length: 50 }), // auto-calculated
  riwayatAlergi: text("riwayat_alergi"),
  kesadaran: varchar("kesadaran", { length: 50 }), // GCS level
  pemeriksaanDiagnostik: text("pemeriksaan_diagnostik"),
  diagnosa: text("diagnosa").notNull(),
  catatan: text("catatan"),
  statusPulang: varchar("status_pulang", { length: 50 }).notNull(), // Pulang, Rujuk, Batal Berobat
  
  createdAt: timestamp("created_at").defaultNow(),
});

export const rekamMedisRelations = relations(rekamMedis, ({ one, many }) => ({
  pendaftaran: one(pendaftaran, {
    fields: [rekamMedis.pendaftaranId],
    references: [pendaftaran.id],
  }),
  pasien: one(pasien, {
    fields: [rekamMedis.pasienId],
    references: [pasien.id],
  }),
  pegawai: one(pegawai, {
    fields: [rekamMedis.pegawaiId],
    references: [pegawai.id],
  }),
  resepObat: many(resepObat),
  suratKeterangan: many(suratKeterangan),
}));

// ========== OBAT / BMHP ==========
export const obat = pgTable("obat", {
  id: serial("id").primaryKey(),
  namaObat: varchar("nama_obat", { length: 255 }).notNull(),
  jumlah: integer("jumlah").notNull().default(0),
  expiredDate: date("expired_date"),
  harga: decimal("harga", { precision: 12, scale: 2 }),
  createdAt: timestamp("created_at").defaultNow(),
});

export const obatRelations = relations(obat, ({ many }) => ({
  resepObat: many(resepObat),
}));

// ========== RESEP OBAT (PRESCRIPTIONS) ==========
export const resepObat = pgTable("resep_obat", {
  id: serial("id").primaryKey(),
  rekamMedisId: integer("rekam_medis_id").notNull().references(() => rekamMedis.id, { onDelete: "cascade" }),
  obatId: integer("obat_id").notNull().references(() => obat.id, { onDelete: "restrict" }),
  jumlah: integer("jumlah").notNull(),
  dosis: varchar("dosis", { length: 100 }).notNull(), // e.g., "500mg"
  intervalJam: integer("interval_jam").notNull(), // dalam jam
  aturanPakai: varchar("aturan_pakai", { length: 100 }).notNull(), // Sesudah Makan, Sebelum Makan, etc
  createdAt: timestamp("created_at").defaultNow(),
});

export const resepObatRelations = relations(resepObat, ({ one }) => ({
  rekamMedis: one(rekamMedis, {
    fields: [resepObat.rekamMedisId],
    references: [rekamMedis.id],
  }),
  obat: one(obat, {
    fields: [resepObat.obatId],
    references: [obat.id],
  }),
}));

// ========== SURAT KETERANGAN ==========
export const suratKeterangan = pgTable("surat_keterangan", {
  id: serial("id").primaryKey(),
  rekamMedisId: integer("rekam_medis_id").notNull().references(() => rekamMedis.id, { onDelete: "cascade" }),
  jenisSurat: varchar("jenis_surat", { length: 50 }).notNull(), // Sakit, Sehat
  keterangan: text("keterangan"),
  tanggalMulai: date("tanggal_mulai"),
  tanggalSelesai: date("tanggal_selesai"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const suratKeteranganRelations = relations(suratKeterangan, ({ one }) => ({
  rekamMedis: one(rekamMedis, {
    fields: [suratKeterangan.rekamMedisId],
    references: [rekamMedis.id],
  }),
}));

// ========== INSERT SCHEMAS ==========
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});

export const insertPegawaiSchema = createInsertSchema(pegawai).omit({
  id: true,
  createdAt: true,
});

export const insertPasienSchema = createInsertSchema(pasien).omit({
  id: true,
  noRm: true,
  createdAt: true,
});

export const insertPendaftaranSchema = createInsertSchema(pendaftaran).omit({
  id: true,
  createdAt: true,
});

export const insertRekamMedisSchema = createInsertSchema(rekamMedis).omit({
  id: true,
  createdAt: true,
});

export const insertObatSchema = createInsertSchema(obat).omit({
  id: true,
  createdAt: true,
});

export const insertResepObatSchema = createInsertSchema(resepObat).omit({
  id: true,
  createdAt: true,
});

export const insertSuratKeteranganSchema = createInsertSchema(suratKeterangan).omit({
  id: true,
  createdAt: true,
});

// ========== TYPES ==========
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export type InsertPegawai = z.infer<typeof insertPegawaiSchema>;
export type Pegawai = typeof pegawai.$inferSelect;

export type InsertPasien = z.infer<typeof insertPasienSchema>;
export type Pasien = typeof pasien.$inferSelect;

export type InsertPendaftaran = z.infer<typeof insertPendaftaranSchema>;
export type Pendaftaran = typeof pendaftaran.$inferSelect;

export type InsertRekamMedis = z.infer<typeof insertRekamMedisSchema>;
export type RekamMedis = typeof rekamMedis.$inferSelect;

export type InsertObat = z.infer<typeof insertObatSchema>;
export type Obat = typeof obat.$inferSelect;

export type InsertResepObat = z.infer<typeof insertResepObatSchema>;
export type ResepObat = typeof resepObat.$inferSelect;

export type InsertSuratKeterangan = z.infer<typeof insertSuratKeteranganSchema>;
export type SuratKeterangan = typeof suratKeterangan.$inferSelect;
