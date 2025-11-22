import { db } from "./db";
import { users, pegawai, pasien, obat } from "@shared/schema";
import bcrypt from "bcryptjs";

async function seed() {
  console.log("🌱 Seeding database...");

  try {
    // Check if admin already exists
    const existingAdmin = await db.query.users.findFirst({
      where: (users, { eq }) => eq(users.username, "admin"),
    });

    if (existingAdmin) {
      console.log("✅ Admin user already exists");
      return;
    }

    // Create default superadmin user
    const hashedPassword = await bcrypt.hash("admin123", 10);
    
    const [adminUser] = await db.insert(users).values({
      username: "admin",
      password: hashedPassword,
      pegawaiId: null,
      role: "superadmin",
      menuPermissions: [],
    }).returning();

    console.log("✅ Created superadmin user (username: admin, password: admin123)");

    // Create sample pegawai
    const [dokter] = await db.insert(pegawai).values({
      nama: "Dr. Ahmad Wijaya",
      nik: "3201234567890123",
      jenisTenagaMedis: "Dokter",
      noHp: "081234567890",
      alamat: "Jl. Kesehatan No. 1, Jakarta",
    }).returning();

    const [perawat] = await db.insert(pegawai).values({
      nama: "Siti Nurhaliza",
      nik: "3201234567890124",
      jenisTenagaMedis: "Perawat",
      noHp: "081234567891",
      alamat: "Jl. Medika No. 2, Jakarta",
    }).returning();

    console.log("✅ Created sample pegawai (Dokter dan Perawat)");

    // Create sample pasien
    await db.insert(pasien).values([
      {
        noRm: "00001",
        nama: "Budi Santoso",
        nik: "3273010101850001",
        jenisKelamin: "Laki-laki",
        tanggalLahir: "1985-01-01",
        noHp: "081298765432",
        alamat: "Jl. Merdeka No. 10, Bandung",
      },
      {
        noRm: "00002",
        nama: "Dewi Lestari",
        nik: "3273010101900002",
        jenisKelamin: "Perempuan",
        tanggalLahir: "1990-05-15",
        noHp: "081298765433",
        alamat: "Jl. Sudirman No. 25, Bandung",
      },
    ]);

    console.log("✅ Created sample pasien");

    // Create sample obat
    await db.insert(obat).values([
      {
        namaObat: "Paracetamol 500mg",
        jumlah: 100,
        expiredDate: "2026-12-31",
        harga: "5000",
      },
      {
        namaObat: "Amoxicillin 500mg",
        jumlah: 50,
        expiredDate: "2026-06-30",
        harga: "15000",
      },
      {
        namaObat: "Vitamin C 1000mg",
        jumlah: 200,
        expiredDate: "2027-03-31",
        harga: "10000",
      },
    ]);

    console.log("✅ Created sample obat");
    console.log("\n🎉 Database seeding completed successfully!");
    console.log("\n📝 Login credentials:");
    console.log("   Username: admin");
    console.log("   Password: admin123");
    
  } catch (error) {
    console.error("❌ Seeding failed:", error);
    throw error;
  }
}

seed()
  .then(() => {
    console.log("✅ Done");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Error:", error);
    process.exit(1);
  });
