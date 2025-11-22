import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Plus, Search, Edit, Trash2, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertObatSchema, type Obat } from "@shared/schema";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { differenceInMonths, parse, isBefore, addMonths } from "date-fns";

const obatFormSchema = insertObatSchema.extend({
  expiredDate: z.string().optional(),
  harga: z.string().optional(),
});

type ObatFormData = z.infer<typeof obatFormSchema>;

export default function FarmasiPage() {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingObat, setEditingObat] = useState<Obat | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const { data: obatList, isLoading } = useQuery<Obat[]>({
    queryKey: ["/api/obat"],
  });

  const form = useForm<ObatFormData>({
    resolver: zodResolver(obatFormSchema),
    defaultValues: {
      namaObat: "",
      jumlah: 0,
      expiredDate: "",
      harga: "",
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: ObatFormData) => {
      return apiRequest("POST", "/api/obat", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/obat"] });
      setIsDialogOpen(false);
      form.reset();
      toast({ title: "Obat/BMHP berhasil ditambahkan" });
    },
    onError: () => {
      toast({ variant: "destructive", title: "Gagal menambahkan obat" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: ObatFormData }) => {
      return apiRequest("PATCH", `/api/obat/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/obat"] });
      setIsDialogOpen(false);
      setEditingObat(null);
      form.reset();
      toast({ title: "Obat/BMHP berhasil diperbarui" });
    },
    onError: () => {
      toast({ variant: "destructive", title: "Gagal memperbarui obat" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("DELETE", `/api/obat/${id}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/obat"] });
      setDeleteId(null);
      toast({ title: "Obat/BMHP berhasil dihapus" });
    },
    onError: () => {
      toast({ variant: "destructive", title: "Gagal menghapus obat" });
    },
  });

  const onSubmit = (data: ObatFormData) => {
    if (editingObat) {
      updateMutation.mutate({ id: editingObat.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (obat: Obat) => {
    setEditingObat(obat);
    form.reset({
      namaObat: obat.namaObat,
      jumlah: obat.jumlah,
      expiredDate: obat.expiredDate || "",
      harga: obat.harga || "",
    });
    setIsDialogOpen(true);
  };

  const handleAddNew = () => {
    setEditingObat(null);
    form.reset();
    setIsDialogOpen(true);
  };

  const isExpiringSoon = (expiredDate: string | null) => {
    if (!expiredDate) return false;
    try {
      const exp = parse(expiredDate, "yyyy-MM-dd", new Date());
      const threeMonthsFromNow = addMonths(new Date(), 3);
      return isBefore(exp, threeMonthsFromNow);
    } catch {
      return false;
    }
  };

  const filteredObat = obatList?.filter((o) =>
    o.namaObat.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Farmasi - Stok Obat/BMHP</h1>
          <p className="text-muted-foreground">Kelola stok obat dan bahan medis habis pakai</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={handleAddNew} data-testid="button-add-obat">
              <Plus className="w-4 h-4 mr-2" />
              Tambah Obat/BMHP
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{editingObat ? "Edit Obat/BMHP" : "Tambah Obat/BMHP Baru"}</DialogTitle>
              <DialogDescription>
                Masukkan informasi obat atau bahan medis habis pakai
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="namaObat"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nama Obat/BMHP</FormLabel>
                      <FormControl>
                        <Input {...field} data-testid="input-nama-obat" placeholder="Contoh: Paracetamol 500mg" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="jumlah"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Jumlah Stok</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                          data-testid="input-jumlah"
                          placeholder="100"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="expiredDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tanggal Expired</FormLabel>
                      <FormControl>
                        <Input {...field} data-testid="input-expired-date" type="date" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="harga"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Harga Satuan (Rp)</FormLabel>
                      <FormControl>
                        <Input {...field} data-testid="input-harga" type="number" placeholder="5000" />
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
                placeholder="Cari obat/BMHP..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
                data-testid="input-search-obat"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama Obat/BMHP</TableHead>
                  <TableHead className="w-32">Jumlah Stok</TableHead>
                  <TableHead className="w-40">Expired Date</TableHead>
                  <TableHead className="w-40">Harga Satuan</TableHead>
                  <TableHead className="w-32 text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-28" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-24 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : filteredObat.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center">
                      <p className="text-muted-foreground">Tidak ada data obat/BMHP</p>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredObat.map((obat) => (
                    <TableRow key={obat.id} data-testid={`row-obat-${obat.id}`}>
                      <TableCell className="font-medium">{obat.namaObat}</TableCell>
                      <TableCell>
                        <Badge
                          variant={obat.jumlah < 10 ? "destructive" : "secondary"}
                          className="no-default-hover-elevate"
                        >
                          {obat.jumlah}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {obat.expiredDate ? (
                          <div className="flex items-center gap-2">
                            <span className="text-sm">
                              {new Date(obat.expiredDate).toLocaleDateString("id-ID")}
                            </span>
                            {isExpiringSoon(obat.expiredDate) && (
                              <AlertTriangle className="w-4 h-4 text-destructive" />
                            )}
                          </div>
                        ) : (
                          "-"
                        )}
                      </TableCell>
                      <TableCell>
                        {obat.harga
                          ? `Rp ${parseFloat(obat.harga).toLocaleString("id-ID")}`
                          : "-"}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleEdit(obat)}
                            data-testid={`button-edit-${obat.id}`}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setDeleteId(obat.id)}
                            data-testid={`button-delete-${obat.id}`}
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
            <AlertDialogTitle>Hapus Obat/BMHP?</AlertDialogTitle>
            <AlertDialogDescription>
              Tindakan ini tidak dapat dibatalkan. Data obat akan dihapus permanen.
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
