import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Plus, Search, Edit, Trash2, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertPasienSchema, type Pasien } from "@shared/schema";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { differenceInYears, format, parse } from "date-fns";

const pasienFormSchema = insertPasienSchema.extend({
  tanggalLahir: z.string().min(1, "Tanggal lahir wajib diisi"),
});

type PasienFormData = z.infer<typeof pasienFormSchema>;

export default function PasienPage() {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingPasien, setEditingPasien] = useState<Pasien | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const { data: pasienList, isLoading } = useQuery<Pasien[]>({
    queryKey: ["/api/pasien"],
  });

  const form = useForm<PasienFormData>({
    resolver: zodResolver(pasienFormSchema),
    defaultValues: {
      nama: "",
      nik: "",
      jenisKelamin: "Laki-laki",
      tanggalLahir: "",
      noHp: "",
      alamat: "",
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: PasienFormData) => {
      return apiRequest("POST", "/api/pasien", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pasien"] });
      setIsDialogOpen(false);
      form.reset();
      toast({ title: "Pasien berhasil ditambahkan" });
    },
    onError: () => {
      toast({ variant: "destructive", title: "Gagal menambahkan pasien" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: PasienFormData }) => {
      return apiRequest("PATCH", `/api/pasien/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pasien"] });
      setIsDialogOpen(false);
      setEditingPasien(null);
      form.reset();
      toast({ title: "Pasien berhasil diperbarui" });
    },
    onError: () => {
      toast({ variant: "destructive", title: "Gagal memperbarui pasien" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("DELETE", `/api/pasien/${id}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pasien"] });
      setDeleteId(null);
      toast({ title: "Pasien berhasil dihapus" });
    },
    onError: () => {
      toast({ variant: "destructive", title: "Gagal menghapus pasien" });
    },
  });

  const onSubmit = (data: PasienFormData) => {
    if (editingPasien) {
      updateMutation.mutate({ id: editingPasien.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (pasien: Pasien) => {
    setEditingPasien(pasien);
    form.reset({
      nama: pasien.nama,
      nik: pasien.nik,
      jenisKelamin: pasien.jenisKelamin,
      tanggalLahir: pasien.tanggalLahir,
      noHp: pasien.noHp || "",
      alamat: pasien.alamat || "",
    });
    setIsDialogOpen(true);
  };

  const handleAddNew = () => {
    setEditingPasien(null);
    form.reset();
    setIsDialogOpen(true);
  };

  const calculateAge = (tanggalLahir: string) => {
    try {
      const birthDate = parse(tanggalLahir, "yyyy-MM-dd", new Date());
      return differenceInYears(new Date(), birthDate);
    } catch {
      return 0;
    }
  };

  const filteredPasien = pasienList?.filter((p) =>
    p.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.nik.includes(searchQuery) ||
    p.noRm.includes(searchQuery)
  ) || [];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Data Pasien</h1>
          <p className="text-muted-foreground">Kelola data pasien terdaftar</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={handleAddNew} data-testid="button-add-pasien">
              <Plus className="w-4 h-4 mr-2" />
              Tambah Pasien
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingPasien ? "Edit Pasien" : "Tambah Pasien Baru"}</DialogTitle>
              <DialogDescription>
                {editingPasien ? "Perbarui informasi pasien" : "Nomor RM akan di-generate otomatis"}
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="nama"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nama Lengkap</FormLabel>
                        <FormControl>
                          <Input {...field} data-testid="input-nama" placeholder="Nama pasien" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="nik"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>NIK</FormLabel>
                        <FormControl>
                          <Input {...field} data-testid="input-nik" placeholder="16 digit NIK" maxLength={20} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="jenisKelamin"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Jenis Kelamin</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-jenis-kelamin">
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="Laki-laki">Laki-laki</SelectItem>
                            <SelectItem value="Perempuan">Perempuan</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="tanggalLahir"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Tanggal Lahir</FormLabel>
                        <FormControl>
                          <Input {...field} data-testid="input-tanggal-lahir" type="date" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="noHp"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>No. HP</FormLabel>
                      <FormControl>
                        <Input {...field} data-testid="input-no-hp" placeholder="Nomor telepon" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="alamat"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Alamat</FormLabel>
                      <FormControl>
                        <Textarea {...field} data-testid="input-alamat" placeholder="Alamat lengkap" rows={3} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Batal
                  </Button>
                  <Button type="submit" data-testid="button-submit" disabled={createMutation.isPending || updateMutation.isPending}>
                    {createMutation.isPending || updateMutation.isPending ? "Menyimpan..." : "Simpan"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Cari berdasarkan nama, NIK, atau No RM..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
                data-testid="input-search-pasien"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-24">No RM</TableHead>
                  <TableHead>Nama</TableHead>
                  <TableHead>NIK</TableHead>
                  <TableHead className="w-32">Jenis Kelamin</TableHead>
                  <TableHead className="w-32">Umur</TableHead>
                  <TableHead>No. HP</TableHead>
                  <TableHead className="w-32 text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-28" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-24 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : filteredPasien.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <FileText className="w-8 h-8 text-muted-foreground" />
                        <p className="text-muted-foreground">Tidak ada data pasien</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredPasien.map((pasien) => (
                    <TableRow key={pasien.id} data-testid={`row-pasien-${pasien.id}`}>
                      <TableCell className="font-mono">{pasien.noRm}</TableCell>
                      <TableCell className="font-medium">{pasien.nama}</TableCell>
                      <TableCell className="font-mono text-sm">{pasien.nik}</TableCell>
                      <TableCell>{pasien.jenisKelamin}</TableCell>
                      <TableCell>{calculateAge(pasien.tanggalLahir)} tahun</TableCell>
                      <TableCell>{pasien.noHp || "-"}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleEdit(pasien)}
                            data-testid={`button-edit-${pasien.id}`}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setDeleteId(pasien.id)}
                            data-testid={`button-delete-${pasien.id}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <AlertDialog open={deleteId !== null} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Pasien?</AlertDialogTitle>
            <AlertDialogDescription>
              Tindakan ini tidak dapat dibatalkan. Data pasien dan semua rekam medis terkait akan dihapus.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteId && deleteMutation.mutate(deleteId)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
