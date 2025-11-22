import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Search, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { differenceInYears, parse } from "date-fns";
import type { Pasien } from "@shared/schema";

export default function PendaftaranPage() {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");

  const { data: pasienList, isLoading } = useQuery<Pasien[]>({
    queryKey: ["/api/pasien"],
  });

  const daftarMutation = useMutation({
    mutationFn: async (pasienId: number) => {
      return apiRequest("POST", "/api/pendaftaran", {
        pasienId,
        tanggalDaftar: new Date().toISOString().split("T")[0],
        status: "Menunggu",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pendaftaran"] });
      toast({
        title: "Pendaftaran berhasil",
        description: "Pasien telah terdaftar untuk pelayanan hari ini",
      });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Pendaftaran gagal",
        description: "Terjadi kesalahan saat mendaftarkan pasien",
      });
    },
  });

  const calculateAge = (tanggalLahir: string) => {
    try {
      const birthDate = parse(tanggalLahir, "yyyy-MM-dd", new Date());
      return differenceInYears(new Date(), birthDate);
    } catch {
      return 0;
    }
  };

  const filteredPasien = pasienList?.filter((p) =>
    searchQuery === "" ||
    p.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.nik.includes(searchQuery) ||
    p.noRm.includes(searchQuery)
  ) || [];

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Pendaftaran Pasien</h1>
        <p className="text-muted-foreground">Daftarkan pasien untuk pelayanan hari ini</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Cari Pasien</CardTitle>
          <div className="relative mt-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Cari berdasarkan Nama, NIK, atau No RM..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
              data-testid="input-search-pasien"
            />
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
                  <TableHead className="w-24">Umur</TableHead>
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
                ) : searchQuery === "" ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <Search className="w-8 h-8 text-muted-foreground" />
                        <p className="text-muted-foreground">Mulai ketik untuk mencari pasien</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : filteredPasien.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <Search className="w-8 h-8 text-muted-foreground" />
                        <p className="text-muted-foreground">Pasien tidak ditemukan</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredPasien.map((pasien) => (
                    <TableRow key={pasien.id} data-testid={`row-pasien-${pasien.id}`}>
                      <TableCell className="font-mono">{pasien.noRm}</TableCell>
                      <TableCell className="font-medium">{pasien.nama}</TableCell>
                      <TableCell className="font-mono text-sm">{pasien.nik}</TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="no-default-hover-elevate">
                          {pasien.jenisKelamin}
                        </Badge>
                      </TableCell>
                      <TableCell>{calculateAge(pasien.tanggalLahir)} tahun</TableCell>
                      <TableCell>{pasien.noHp || "-"}</TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          onClick={() => daftarMutation.mutate(pasien.id)}
                          disabled={daftarMutation.isPending}
                          data-testid={`button-daftar-${pasien.id}`}
                        >
                          <UserPlus className="w-4 h-4 mr-2" />
                          Daftarkan
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
