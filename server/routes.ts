import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import bcrypt from "bcryptjs";
import session from "express-session";
import createMemoryStore from "memorystore";

const MemoryStore = createMemoryStore(session);

// Session middleware
declare module "express-session" {
  interface SessionData {
    userId: number;
  }
}

// Auth middleware
async function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.session.userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  
  // Attach user to request
  const user = await storage.getUser(req.session.userId);
  if (!user) {
    return res.status(401).json({ message: "User tidak ditemukan" });
  }
  
  (req as any).user = user;
  next();
}

// Role-based authorization
function requireRole(...allowedRoles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = (req as any).user;
    if (!user || !allowedRoles.includes(user.role)) {
      return res.status(403).json({ message: "Akses ditolak: Role tidak sesuai" });
    }
    next();
  };
}

// Permission-based authorization
function requirePermission(menuSlug: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = (req as any).user;
    if (!user) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    
    // Superadmin has access to everything
    if (user.role === "superadmin") {
      return next();
    }
    
    // Check if user has permission
    if (!user.menuPermissions || !user.menuPermissions.includes(menuSlug)) {
      return res.status(403).json({ message: "Akses ditolak: Tidak memiliki permission untuk menu ini" });
    }
    
    next();
  };
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Setup session
  app.use(
    session({
      secret: process.env.SESSION_SECRET || "emr-secret-key-change-in-production",
      resave: false,
      saveUninitialized: false,
      cookie: {
        secure: process.env.NODE_ENV === "production",
        httpOnly: true,
        maxAge: 24 * 60 * 60 * 1000, // 24 hours
      },
      store: new MemoryStore({
        checkPeriod: 86400000, // prune expired entries every 24h
      }),
    })
  );

  // ========== AUTHENTICATION ==========
  app.post("/api/auth/login", async (req: Request, res: Response) => {
    try {
      const { username, password } = req.body;

      if (!username || !password) {
        return res.status(400).json({ message: "Username dan password wajib diisi" });
      }

      const user = await storage.getUserByUsername(username);
      if (!user) {
        return res.status(401).json({ message: "Username atau password salah" });
      }

      const isValid = await bcrypt.compare(password, user.password);
      if (!isValid) {
        return res.status(401).json({ message: "Username atau password salah" });
      }

      req.session.userId = user.id;

      const { password: _, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ message: "Terjadi kesalahan saat login" });
    }
  });

  app.post("/api/auth/logout", (req: Request, res: Response) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ message: "Gagal logout" });
      }
      res.json({ message: "Logout berhasil" });
    });
  });

  app.get("/api/auth/me", async (req: Request, res: Response) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const user = await storage.getUser(req.session.userId);
    if (!user) {
      return res.status(404).json({ message: "User tidak ditemukan" });
    }

    const { password: _, ...userWithoutPassword } = user;
    res.json(userWithoutPassword);
  });

  // ========== USERS ==========
  // Allow superadmin (has access to everything) or users with "users" permission
  app.get("/api/users", requireAuth, async (req: Request, res: Response) => {
    const user = (req as any).user;
    
    // Check if user is superadmin or has users permission
    if (user.role !== "superadmin" && (!user.menuPermissions || !user.menuPermissions.includes("users"))) {
      return res.status(403).json({ message: "Akses ditolak: Tidak memiliki permission untuk menu ini" });
    }
    try {
      const users = await storage.getAllUsers();
      
      const usersWithPegawai = await Promise.all(
        users.map(async (user) => {
          const pegawai = user.pegawaiId ? await storage.getPegawai(user.pegawaiId) : null;
          const { password: _, ...userWithoutPassword } = user;
          return { ...userWithoutPassword, pegawai };
        })
      );

      res.json(usersWithPegawai);
    } catch (error) {
      console.error("Get users error:", error);
      res.status(500).json({ message: "Gagal mengambil data user" });
    }
  });

  app.post("/api/users", requireAuth, requireRole("superadmin"), async (req: Request, res: Response) => {
    try {
      const { username, password, pegawaiId, role, menuPermissions } = req.body;

      const existing = await storage.getUserByUsername(username);
      if (existing) {
        return res.status(400).json({ message: "Username sudah digunakan" });
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      const user = await storage.createUser({
        username,
        password: hashedPassword,
        pegawaiId: pegawaiId || null,
        role,
        menuPermissions: menuPermissions || [],
      });

      const { password: _, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Create user error:", error);
      res.status(500).json({ message: "Gagal menambahkan user" });
    }
  });

  app.patch("/api/users/:id", requireAuth, requireRole("superadmin"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const { username, password, pegawaiId, role, menuPermissions } = req.body;

      const updateData: any = {
        username,
        pegawaiId: pegawaiId || null,
        role,
        menuPermissions: menuPermissions || [],
      };

      if (password) {
        updateData.password = await bcrypt.hash(password, 10);
      }

      const user = await storage.updateUser(id, updateData);
      if (!user) {
        return res.status(404).json({ message: "User tidak ditemukan" });
      }

      const { password: _, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Update user error:", error);
      res.status(500).json({ message: "Gagal memperbarui user" });
    }
  });

  app.delete("/api/users/:id", requireAuth, requireRole("superadmin"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteUser(id);
      res.json({ message: "User berhasil dihapus" });
    } catch (error) {
      console.error("Delete user error:", error);
      res.status(500).json({ message: "Gagal menghapus user" });
    }
  });

  // ========== PEGAWAI ==========
  app.get("/api/pegawai", requireAuth, requirePermission("pegawai"), async (req: Request, res: Response) => {
    try {
      const pegawaiList = await storage.getAllPegawai();
      res.json(pegawaiList);
    } catch (error) {
      console.error("Get pegawai error:", error);
      res.status(500).json({ message: "Gagal mengambil data pegawai" });
    }
  });

  app.post("/api/pegawai", requireAuth, requirePermission("pegawai"), async (req: Request, res: Response) => {
    try {
      const pegawai = await storage.createPegawai(req.body);
      res.json(pegawai);
    } catch (error) {
      console.error("Create pegawai error:", error);
      res.status(500).json({ message: "Gagal menambahkan pegawai" });
    }
  });

  app.patch("/api/pegawai/:id", requireAuth, requirePermission("pegawai"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const pegawai = await storage.updatePegawai(id, req.body);
      if (!pegawai) {
        return res.status(404).json({ message: "Pegawai tidak ditemukan" });
      }
      res.json(pegawai);
    } catch (error) {
      console.error("Update pegawai error:", error);
      res.status(500).json({ message: "Gagal memperbarui pegawai" });
    }
  });

  app.delete("/api/pegawai/:id", requireAuth, requirePermission("pegawai"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deletePegawai(id);
      res.json({ message: "Pegawai berhasil dihapus" });
    } catch (error) {
      console.error("Delete pegawai error:", error);
      res.status(500).json({ message: "Gagal menghapus pegawai" });
    }
  });

  // ========== PASIEN ==========
  app.get("/api/pasien", requireAuth, requirePermission("pasien"), async (req: Request, res: Response) => {
    try {
      const pasienList = await storage.getAllPasien();
      res.json(pasienList);
    } catch (error) {
      console.error("Get pasien error:", error);
      res.status(500).json({ message: "Gagal mengambil data pasien" });
    }
  });

  app.post("/api/pasien", requireAuth, requirePermission("pasien"), async (req: Request, res: Response) => {
    try {
      const pasien = await storage.createPasien(req.body);
      res.json(pasien);
    } catch (error) {
      console.error("Create pasien error:", error);
      res.status(500).json({ message: "Gagal menambahkan pasien" });
    }
  });

  app.patch("/api/pasien/:id", requireAuth, requirePermission("pasien"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const pasien = await storage.updatePasien(id, req.body);
      if (!pasien) {
        return res.status(404).json({ message: "Pasien tidak ditemukan" });
      }
      res.json(pasien);
    } catch (error) {
      console.error("Update pasien error:", error);
      res.status(500).json({ message: "Gagal memperbarui pasien" });
    }
  });

  app.delete("/api/pasien/:id", requireAuth, requirePermission("pasien"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deletePasien(id);
      res.json({ message: "Pasien berhasil dihapus" });
    } catch (error) {
      console.error("Delete pasien error:", error);
      res.status(500).json({ message: "Gagal menghapus pasien" });
    }
  });

  // ========== PENDAFTARAN ==========
  app.get("/api/pendaftaran/today", requireAuth, requirePermission("pendaftaran"), async (req: Request, res: Response) => {
    try {
      const today = new Date().toISOString().split("T")[0];
      const pendaftaranList = await storage.getPendaftaranByDate(today);
      
      const withPasien = await Promise.all(
        pendaftaranList.map(async (p) => {
          const pasien = await storage.getPasien(p.pasienId);
          return { ...p, pasien };
        })
      );

      res.json(withPasien);
    } catch (error) {
      console.error("Get pendaftaran error:", error);
      res.status(500).json({ message: "Gagal mengambil data pendaftaran" });
    }
  });

  app.post("/api/pendaftaran", requireAuth, requirePermission("pendaftaran"), async (req: Request, res: Response) => {
    try {
      const pendaftaran = await storage.createPendaftaran(req.body);
      res.json(pendaftaran);
    } catch (error) {
      console.error("Create pendaftaran error:", error);
      res.status(500).json({ message: "Gagal mendaftarkan pasien" });
    }
  });

  app.patch("/api/pendaftaran/:id", requireAuth, requirePermission("pelayanan"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const pendaftaran = await storage.updatePendaftaran(id, req.body);
      if (!pendaftaran) {
        return res.status(404).json({ message: "Pendaftaran tidak ditemukan" });
      }
      res.json(pendaftaran);
    } catch (error) {
      console.error("Update pendaftaran error:", error);
      res.status(500).json({ message: "Gagal memperbarui pendaftaran" });
    }
  });

  // ========== REKAM MEDIS ==========
  app.get("/api/rekam-medis/pasien/:pasienId", requireAuth, requirePermission("pelayanan"), async (req: Request, res: Response) => {
    try {
      const pasienId = parseInt(req.params.pasienId);
      const rekamMedisList = await storage.getRekamMedisByPasien(pasienId);
      res.json(rekamMedisList);
    } catch (error) {
      console.error("Get rekam medis error:", error);
      res.status(500).json({ message: "Gagal mengambil riwayat rekam medis" });
    }
  });

  app.post("/api/rekam-medis", requireAuth, requirePermission("pelayanan"), async (req: Request, res: Response) => {
    try {
      const { resepObat, ...rekamMedisData } = req.body;

      // Create rekam medis
      const rekamMedis = await storage.createRekamMedis(rekamMedisData);

      // Create resep obat if any
      if (resepObat && Array.isArray(resepObat) && resepObat.length > 0) {
        await Promise.all(
          resepObat.map((resep: any) =>
            storage.createResepObat({
              ...resep,
              rekamMedisId: rekamMedis.id,
            })
          )
        );

        // Update stok obat
        await Promise.all(
          resepObat.map(async (resep: any) => {
            const obat = await storage.getObat(resep.obatId);
            if (obat) {
              await storage.updateObat(resep.obatId, {
                jumlah: obat.jumlah - resep.jumlah,
              });
            }
          })
        );
      }

      res.json(rekamMedis);
    } catch (error) {
      console.error("Create rekam medis error:", error);
      res.status(500).json({ message: "Gagal menyimpan rekam medis" });
    }
  });

  // ========== OBAT ==========
  app.get("/api/obat", requireAuth, requirePermission("farmasi"), async (req: Request, res: Response) => {
    try {
      const obatList = await storage.getAllObat();
      res.json(obatList);
    } catch (error) {
      console.error("Get obat error:", error);
      res.status(500).json({ message: "Gagal mengambil data obat" });
    }
  });

  app.post("/api/obat", requireAuth, requirePermission("farmasi"), async (req: Request, res: Response) => {
    try {
      const obat = await storage.createObat(req.body);
      res.json(obat);
    } catch (error) {
      console.error("Create obat error:", error);
      res.status(500).json({ message: "Gagal menambahkan obat" });
    }
  });

  app.patch("/api/obat/:id", requireAuth, requirePermission("farmasi"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const obat = await storage.updateObat(id, req.body);
      if (!obat) {
        return res.status(404).json({ message: "Obat tidak ditemukan" });
      }
      res.json(obat);
    } catch (error) {
      console.error("Update obat error:", error);
      res.status(500).json({ message: "Gagal memperbarui obat" });
    }
  });

  app.delete("/api/obat/:id", requireAuth, requirePermission("farmasi"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteObat(id);
      res.json({ message: "Obat berhasil dihapus" });
    } catch (error) {
      console.error("Delete obat error:", error);
      res.status(500).json({ message: "Gagal menghapus obat" });
    }
  });

  // ========== DASHBOARD ==========
  app.get("/api/dashboard/stats", requireAuth, requirePermission("beranda"), async (req: Request, res: Response) => {
    try {
      const stats = await storage.getDashboardStats();
      res.json(stats);
    } catch (error) {
      console.error("Get dashboard stats error:", error);
      res.status(500).json({ message: "Gagal mengambil statistik" });
    }
  });

  app.get("/api/dashboard/daily-visits", requireAuth, requirePermission("beranda"), async (req: Request, res: Response) => {
    try {
      const now = new Date();
      const visits = await storage.getDailyVisits(now.getFullYear(), now.getMonth() + 1);
      res.json(visits);
    } catch (error) {
      console.error("Get daily visits error:", error);
      res.status(500).json({ message: "Gagal mengambil data kunjungan" });
    }
  });

  app.get("/api/dashboard/top-diagnoses", requireAuth, requirePermission("beranda"), async (req: Request, res: Response) => {
    try {
      const now = new Date();
      const diagnoses = await storage.getTopDiagnoses(now.getFullYear(), now.getMonth() + 1, 10);
      res.json(diagnoses);
    } catch (error) {
      console.error("Get top diagnoses error:", error);
      res.status(500).json({ message: "Gagal mengambil data diagnosa" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
