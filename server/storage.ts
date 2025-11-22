import {
  users,
  pegawai,
  pasien,
  pendaftaran,
  rekamMedis,
  obat,
  resepObat,
  suratKeterangan,
  type User,
  type InsertUser,
  type Pegawai,
  type InsertPegawai,
  type Pasien,
  type InsertPasien,
  type Pendaftaran,
  type InsertPendaftaran,
  type RekamMedis,
  type InsertRekamMedis,
  type Obat,
  type InsertObat,
  type ResepObat,
  type InsertResepObat,
  type SuratKeterangan,
  type InsertSuratKeterangan,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, gte, lte, sql } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, user: Partial<InsertUser>): Promise<User | undefined>;
  deleteUser(id: number): Promise<void>;
  getAllUsers(): Promise<User[]>;

  // Pegawai
  getPegawai(id: number): Promise<Pegawai | undefined>;
  getAllPegawai(): Promise<Pegawai[]>;
  createPegawai(data: InsertPegawai): Promise<Pegawai>;
  updatePegawai(id: number, data: Partial<InsertPegawai>): Promise<Pegawai | undefined>;
  deletePegawai(id: number): Promise<void>;

  // Pasien
  getPasien(id: number): Promise<Pasien | undefined>;
  getAllPasien(): Promise<Pasien[]>;
  createPasien(data: InsertPasien): Promise<Pasien>;
  updatePasien(id: number, data: Partial<InsertPasien>): Promise<Pasien | undefined>;
  deletePasien(id: number): Promise<void>;
  getNextNoRm(): Promise<string>;

  // Pendaftaran
  getPendaftaran(id: number): Promise<Pendaftaran | undefined>;
  getPendaftaranByDate(date: string): Promise<Pendaftaran[]>;
  getAllPendaftaran(): Promise<Pendaftaran[]>;
  createPendaftaran(data: InsertPendaftaran): Promise<Pendaftaran>;
  updatePendaftaran(id: number, data: Partial<InsertPendaftaran>): Promise<Pendaftaran | undefined>;
  deletePendaftaran(id: number): Promise<void>;

  // Rekam Medis
  getRekamMedis(id: number): Promise<RekamMedis | undefined>;
  getRekamMedisByPasien(pasienId: number): Promise<RekamMedis[]>;
  getRekamMedisByMonth(year: number, month: number): Promise<RekamMedis[]>;
  createRekamMedis(data: InsertRekamMedis): Promise<RekamMedis>;
  updateRekamMedis(id: number, data: Partial<InsertRekamMedis>): Promise<RekamMedis | undefined>;
  deleteRekamMedis(id: number): Promise<void>;

  // Obat
  getObat(id: number): Promise<Obat | undefined>;
  getAllObat(): Promise<Obat[]>;
  createObat(data: InsertObat): Promise<Obat>;
  updateObat(id: number, data: Partial<InsertObat>): Promise<Obat | undefined>;
  deleteObat(id: number): Promise<void>;

  // Resep Obat
  getResepObatByRekamMedis(rekamMedisId: number): Promise<ResepObat[]>;
  createResepObat(data: InsertResepObat): Promise<ResepObat>;
  deleteResepObat(id: number): Promise<void>;

  // Surat Keterangan
  getSuratKeteranganByRekamMedis(rekamMedisId: number): Promise<SuratKeterangan[]>;
  createSuratKeterangan(data: InsertSuratKeterangan): Promise<SuratKeterangan>;

  // Dashboard Stats
  getDashboardStats(): Promise<{
    totalPasien: number;
    kunjunganBulanIni: number;
    totalRekamMedis: number;
  }>;
  getDailyVisits(year: number, month: number): Promise<Array<{ date: string; kunjungan: number }>>;
  getTopDiagnoses(year: number, month: number, limit: number): Promise<Array<{ diagnosa: string; jumlah: number }>>;
}

export class DatabaseStorage implements IStorage {
  // Users
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async updateUser(id: number, data: Partial<InsertUser>): Promise<User | undefined> {
    const [user] = await db.update(users).set(data).where(eq(users.id, id)).returning();
    return user || undefined;
  }

  async deleteUser(id: number): Promise<void> {
    await db.delete(users).where(eq(users.id, id));
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(desc(users.createdAt));
  }

  // Pegawai
  async getPegawai(id: number): Promise<Pegawai | undefined> {
    const [result] = await db.select().from(pegawai).where(eq(pegawai.id, id));
    return result || undefined;
  }

  async getAllPegawai(): Promise<Pegawai[]> {
    return await db.select().from(pegawai).orderBy(pegawai.nama);
  }

  async createPegawai(data: InsertPegawai): Promise<Pegawai> {
    const [result] = await db.insert(pegawai).values(data).returning();
    return result;
  }

  async updatePegawai(id: number, data: Partial<InsertPegawai>): Promise<Pegawai | undefined> {
    const [result] = await db.update(pegawai).set(data).where(eq(pegawai.id, id)).returning();
    return result || undefined;
  }

  async deletePegawai(id: number): Promise<void> {
    await db.delete(pegawai).where(eq(pegawai.id, id));
  }

  // Pasien
  async getPasien(id: number): Promise<Pasien | undefined> {
    const [result] = await db.select().from(pasien).where(eq(pasien.id, id));
    return result || undefined;
  }

  async getAllPasien(): Promise<Pasien[]> {
    return await db.select().from(pasien).orderBy(desc(pasien.createdAt));
  }

  async createPasien(data: InsertPasien): Promise<Pasien> {
    const noRm = await this.getNextNoRm();
    const [result] = await db.insert(pasien).values({ ...data, noRm }).returning();
    return result;
  }

  async updatePasien(id: number, data: Partial<InsertPasien>): Promise<Pasien | undefined> {
    const [result] = await db.update(pasien).set(data).where(eq(pasien.id, id)).returning();
    return result || undefined;
  }

  async deletePasien(id: number): Promise<void> {
    await db.delete(pasien).where(eq(pasien.id, id));
  }

  async getNextNoRm(): Promise<string> {
    const [result] = await db
      .select({ maxNoRm: sql<string>`MAX(CAST(no_rm AS INTEGER))` })
      .from(pasien);
    
    const maxNum = result?.maxNoRm ? parseInt(result.maxNoRm) : 0;
    const nextNum = maxNum + 1;
    return nextNum.toString().padStart(5, '0');
  }

  // Pendaftaran
  async getPendaftaran(id: number): Promise<Pendaftaran | undefined> {
    const [result] = await db.select().from(pendaftaran).where(eq(pendaftaran.id, id));
    return result || undefined;
  }

  async getPendaftaranByDate(date: string): Promise<Pendaftaran[]> {
    return await db
      .select()
      .from(pendaftaran)
      .where(eq(pendaftaran.tanggalDaftar, date))
      .orderBy(desc(pendaftaran.createdAt));
  }

  async getAllPendaftaran(): Promise<Pendaftaran[]> {
    return await db.select().from(pendaftaran).orderBy(desc(pendaftaran.createdAt));
  }

  async createPendaftaran(data: InsertPendaftaran): Promise<Pendaftaran> {
    const [result] = await db.insert(pendaftaran).values(data).returning();
    return result;
  }

  async updatePendaftaran(id: number, data: Partial<InsertPendaftaran>): Promise<Pendaftaran | undefined> {
    const [result] = await db.update(pendaftaran).set(data).where(eq(pendaftaran.id, id)).returning();
    return result || undefined;
  }

  async deletePendaftaran(id: number): Promise<void> {
    await db.delete(pendaftaran).where(eq(pendaftaran.id, id));
  }

  // Rekam Medis
  async getRekamMedis(id: number): Promise<RekamMedis | undefined> {
    const [result] = await db.select().from(rekamMedis).where(eq(rekamMedis.id, id));
    return result || undefined;
  }

  async getRekamMedisByPasien(pasienId: number): Promise<RekamMedis[]> {
    return await db
      .select()
      .from(rekamMedis)
      .where(eq(rekamMedis.pasienId, pasienId))
      .orderBy(desc(rekamMedis.tanggalPelayanan));
  }

  async getRekamMedisByMonth(year: number, month: number): Promise<RekamMedis[]> {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59);
    
    return await db
      .select()
      .from(rekamMedis)
      .where(
        and(
          gte(rekamMedis.tanggalPelayanan, startDate),
          lte(rekamMedis.tanggalPelayanan, endDate)
        )
      )
      .orderBy(desc(rekamMedis.tanggalPelayanan));
  }

  async createRekamMedis(data: InsertRekamMedis): Promise<RekamMedis> {
    const [result] = await db.insert(rekamMedis).values(data).returning();
    return result;
  }

  async updateRekamMedis(id: number, data: Partial<InsertRekamMedis>): Promise<RekamMedis | undefined> {
    const [result] = await db.update(rekamMedis).set(data).where(eq(rekamMedis.id, id)).returning();
    return result || undefined;
  }

  async deleteRekamMedis(id: number): Promise<void> {
    await db.delete(rekamMedis).where(eq(rekamMedis.id, id));
  }

  // Obat
  async getObat(id: number): Promise<Obat | undefined> {
    const [result] = await db.select().from(obat).where(eq(obat.id, id));
    return result || undefined;
  }

  async getAllObat(): Promise<Obat[]> {
    return await db.select().from(obat).orderBy(obat.namaObat);
  }

  async createObat(data: InsertObat): Promise<Obat> {
    const [result] = await db.insert(obat).values(data).returning();
    return result;
  }

  async updateObat(id: number, data: Partial<InsertObat>): Promise<Obat | undefined> {
    const [result] = await db.update(obat).set(data).where(eq(obat.id, id)).returning();
    return result || undefined;
  }

  async deleteObat(id: number): Promise<void> {
    await db.delete(obat).where(eq(obat.id, id));
  }

  // Resep Obat
  async getResepObatByRekamMedis(rekamMedisId: number): Promise<ResepObat[]> {
    return await db.select().from(resepObat).where(eq(resepObat.rekamMedisId, rekamMedisId));
  }

  async createResepObat(data: InsertResepObat): Promise<ResepObat> {
    const [result] = await db.insert(resepObat).values(data).returning();
    return result;
  }

  async deleteResepObat(id: number): Promise<void> {
    await db.delete(resepObat).where(eq(resepObat.id, id));
  }

  // Surat Keterangan
  async getSuratKeteranganByRekamMedis(rekamMedisId: number): Promise<SuratKeterangan[]> {
    return await db.select().from(suratKeterangan).where(eq(suratKeterangan.rekamMedisId, rekamMedisId));
  }

  async createSuratKeterangan(data: InsertSuratKeterangan): Promise<SuratKeterangan> {
    const [result] = await db.insert(suratKeterangan).values(data).returning();
    return result;
  }

  // Dashboard Stats
  async getDashboardStats(): Promise<{
    totalPasien: number;
    kunjunganBulanIni: number;
    totalRekamMedis: number;
  }> {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

    const [totalPasienResult] = await db
      .select({ count: sql<number>`COUNT(*)::int` })
      .from(pasien);

    const [kunjunganResult] = await db
      .select({ count: sql<number>`COUNT(*)::int` })
      .from(rekamMedis)
      .where(
        and(
          gte(rekamMedis.tanggalPelayanan, startOfMonth),
          lte(rekamMedis.tanggalPelayanan, endOfMonth)
        )
      );

    const [totalRekamMedisResult] = await db
      .select({ count: sql<number>`COUNT(*)::int` })
      .from(rekamMedis);

    return {
      totalPasien: totalPasienResult?.count || 0,
      kunjunganBulanIni: kunjunganResult?.count || 0,
      totalRekamMedis: totalRekamMedisResult?.count || 0,
    };
  }

  async getDailyVisits(year: number, month: number): Promise<Array<{ date: string; kunjungan: number }>> {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59);

    const results = await db
      .select({
        date: sql<string>`TO_CHAR(tanggal_pelayanan, 'DD')`,
        kunjungan: sql<number>`COUNT(*)::int`,
      })
      .from(rekamMedis)
      .where(
        and(
          gte(rekamMedis.tanggalPelayanan, startDate),
          lte(rekamMedis.tanggalPelayanan, endDate)
        )
      )
      .groupBy(sql`TO_CHAR(tanggal_pelayanan, 'DD')`)
      .orderBy(sql`TO_CHAR(tanggal_pelayanan, 'DD')`);

    return results;
  }

  async getTopDiagnoses(year: number, month: number, limit: number): Promise<Array<{ diagnosa: string; jumlah: number }>> {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59);

    const results = await db
      .select({
        diagnosa: rekamMedis.diagnosa,
        jumlah: sql<number>`COUNT(*)::int`,
      })
      .from(rekamMedis)
      .where(
        and(
          gte(rekamMedis.tanggalPelayanan, startDate),
          lte(rekamMedis.tanggalPelayanan, endDate)
        )
      )
      .groupBy(rekamMedis.diagnosa)
      .orderBy(desc(sql`COUNT(*)`))
      .limit(limit);

    return results;
  }
}

export const storage = new DatabaseStorage();
