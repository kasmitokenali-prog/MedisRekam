import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import { Calendar, CheckCircle2, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { AsesmenForm } from "@/components/asesmen-form";
import type { Pendaftaran, Pasien } from "@shared/schema";

interface PendaftaranWithPasien extends Pendaftaran {
  pasien: Pasien;
}

export default function PelayananPage() {
  const { toast } = useToast();
  const [selectedPendaftaran, setSelectedPendaftaran] = useState<PendaftaranWithPasien | null>(null);
  const today = format(new Date(), "yyyy-MM-dd");

  const { data: pendaftaranList, isLoading } = useQuery<PendaftaranWithPasien[]>({
    queryKey: ["/api/pendaftaran/today"],
  });

  const selesaiMutation = useMutation({
    mutationFn: async (pendaftaranId: number) => {
      return apiRequest("PATCH", `/api/pendaftaran/${pendaftaranId}`, {
        status: "Selesai",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pendaftaran/today"] });
      toast({ title: "Status berhasil diperbarui" });
    },
  });

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Pelayanan Pasien</h1>
        <div className="flex items-center gap-2 text-muted-foreground mt-1">
          <Calendar className="w-4 h-4" />
          <p>{format(new Date(), "EEEE, dd MMMM yyyy", { locale: idLocale })}</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Daftar Pasien Hari Ini</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-24">No RM</TableHead>
                  <TableHead>Nama Pasien</TableHead>
                  <TableHead className="w-32">Jenis Kelamin</TableHead>
                  <TableHead className="w-32">Status</TableHead>
                  <TableHead className="w-40 text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-20" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-24 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : !pendaftaranList || pendaftaranList.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <Clock className="w-8 h-8 text-muted-foreground" />
                        <p className="text-muted-foreground">Belum ada pasien terdaftar hari ini</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  pendaftaranList.map((pendaftaran) => (
                    <TableRow key={pendaftaran.id} data-testid={`row-pendaftaran-${pendaftaran.id}`}>
                      <TableCell className="font-mono">{pendaftaran.pasien.noRm}</TableCell>
                      <TableCell className="font-medium">{pendaftaran.pasien.nama}</TableCell>
                      <TableCell>{pendaftaran.pasien.jenisKelamin}</TableCell>
                      <TableCell>
                        {pendaftaran.status === "Selesai" ? (
                          <Badge variant="default" className="no-default-hover-elevate bg-chart-2">
                            <CheckCircle2 className="w-3 h-3 mr-1" />
                            Selesai
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="no-default-hover-elevate">
                            <Clock className="w-3 h-3 mr-1" />
                            Menunggu
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {pendaftaran.status === "Menunggu" ? (
                          <Button
                            size="sm"
                            onClick={() => setSelectedPendaftaran(pendaftaran)}
                            data-testid={`button-layani-${pendaftaran.id}`}
                          >
                            Layani
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setSelectedPendaftaran(pendaftaran)}
                            data-testid={`button-lihat-${pendaftaran.id}`}
                          >
                            Lihat Detail
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={selectedPendaftaran !== null} onOpenChange={() => setSelectedPendaftaran(null)}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Pelayanan Pasien</DialogTitle>
          </DialogHeader>
          {selectedPendaftaran && (
            <AsesmenForm
              pendaftaran={selectedPendaftaran}
              onClose={() => setSelectedPendaftaran(null)}
              onSelesai={(id) => {
                selesaiMutation.mutate(id);
                setSelectedPendaftaran(null);
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
