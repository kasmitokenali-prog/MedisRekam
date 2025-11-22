import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Plus, Search, Edit, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertPegawaiSchema, type Pegawai } from "@shared/schema";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

const pegawaiFormSchema = insertPegawaiSchema;
type PegawaiFormData = z.infer<typeof pegawaiFormSchema>;

const jenisTenagaMedisOptions = ["Perawat", "Bidan", "Dokter", "Farmasi", "Administrasi"];

export default function PegawaiPage() {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingPegawai, setEditingPegawai] = useState<Pegawai | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const { data: pegawaiList, isLoading } = useQuery<Pegawai[]>({
    queryKey: ["/api/pegawai"],
  });

  const form = useForm<PegawaiFormData>({
    resolver: zodResolver(pegawaiFormSchema),
    defaultValues: {
      nama: "",
      nik: "",
      jenisTenagaMedis: "Perawat",
      noHp: "",
      alamat: "",
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: PegawaiFormData) => {
      return apiRequest("POST", "/api/pegawai", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pegawai"] });
      setIsDialogOpen(false);
      form.reset();
      toast({ title: "Pegawai berhasil ditambahkan" });
    },
    onError: () => {
      toast({ variant: "destructive", title: "Gagal menambahkan pegawai" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: PegawaiFormData }) => {
      return apiRequest("PATCH", `/api/pegawai/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pegawai"] });
      setIsDialogOpen(false);
      setEditingPegawai(null);
      form.reset();
      toast({ title: "Pegawai berhasil diperbarui" });
    },
    onError: () => {
      toast({ variant: "destructive", title: "Gagal memperbarui pegawai" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("DELETE", `/api/pegawai/${id}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pegawai"] });
      setDeleteId(null);
      toast({ title: "Pegawai berhasil dihapus" });
    },
    onError: () => {
      toast({ variant: "destructive", title: "Gagal menghapus pegawai" });
    },
  });

  const onSubmit = (data: PegawaiFormData) => {
    if (editingPegawai) {
      updateMutation.mutate({ id: editingPegawai.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (pegawai: Pegawai) => {
    setEditingPegawai(pegawai);
    form.reset({
      nama: pegawai.nama,
      nik: pegawai.nik,
      jenisTenagaMedis: pegawai.jenisTenagaMedis,
      noHp: pegawai.noHp || "",
      alamat: pegawai.alamat || "",
    });
    setIsDialogOpen(true);
  };

  const handleAddNew = () => {
    setEditingPegawai(null);
    form.reset();
    setIsDialogOpen(true);
  };

  const filteredPegawai = pegawaiList?.filter((p) =>
    p.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.nik.includes(searchQuery)
  ) || [];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Data Pegawai</h1>
          <p className="text-muted-foreground">Kelola data tenaga medis dan administrasi</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={handleAddNew} data-testid="button-add-pegawai">
              <Plus className="w-4 h-4 mr-2" />
              Tambah Pegawai
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingPegawai ? "Edit Pegawai" : "Tambah Pegawai Baru"}</DialogTitle>
              <DialogDescription>
                Masukkan informasi pegawai dan tenaga medis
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
                          <Input {...field} data-testid="input-nama" placeholder="Nama pegawai" />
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

                <FormField
                  control={form.control}
                  name="jenisTenagaMedis"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Jenis Tenaga Medis</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-jenis-tenaga-medis">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {jenisTenagaMedisOptions.map((jenis) => (
                            <SelectItem key={jenis} value={jenis}>
                              {jenis}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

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
                placeholder="Cari berdasarkan nama atau NIK..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
                data-testid="input-search-pegawai"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama</TableHead>
                  <TableHead>NIK</TableHead>
                  <TableHead>Jenis Tenaga Medis</TableHead>
                  <TableHead>No. HP</TableHead>
                  <TableHead className="w-32 text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-28" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-20" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-24 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : filteredPegawai.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center">
                      <p className="text-muted-foreground">Tidak ada data pegawai</p>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredPegawai.map((pegawai) => (
                    <TableRow key={pegawai.id} data-testid={`row-pegawai-${pegawai.id}`}>
                      <TableCell className="font-medium">{pegawai.nama}</TableCell>
                      <TableCell className="font-mono text-sm">{pegawai.nik}</TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="no-default-hover-elevate">
                          {pegawai.jenisTenagaMedis}
                        </Badge>
                      </TableCell>
                      <TableCell>{pegawai.noHp || "-"}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleEdit(pegawai)}
                            data-testid={`button-edit-${pegawai.id}`}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setDeleteId(pegawai.id)}
                            data-testid={`button-delete-${pegawai.id}`}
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
            <AlertDialogTitle>Hapus Pegawai?</AlertDialogTitle>
            <AlertDialogDescription>
              Tindakan ini tidak dapat dibatalkan. Data pegawai akan dihapus permanen.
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
