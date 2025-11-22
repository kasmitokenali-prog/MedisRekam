import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Trash2, FileText, ClipboardCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { differenceInYears, parse } from "date-fns";
import type { Pendaftaran, Pasien, Pegawai, Obat, RekamMedis } from "@shared/schema";

interface PendaftaranWithPasien extends Pendaftaran {
  pasien: Pasien;
}

interface AsesmenFormProps {
  pendaftaran: PendaftaranWithPasien;
  onClose: () => void;
  onSelesai: (pendaftaranId: number) => void;
}

const resepSchema = z.object({
  obatId: z.number(),
  jumlah: z.number().min(1),
  dosis: z.string().min(1),
  intervalJam: z.number().min(1),
  aturanPakai: z.string().min(1),
});

const asesmenSchema = z.object({
  pegawaiId: z.number().nullable(),
  keluhan: z.string().optional(),
  sistole: z.number().nullable(),
  diastole: z.number().nullable(),
  pernafasan: z.number().nullable(),
  nadi: z.number().nullable(),
  tinggiBadan: z.number().nullable(),
  beratBadan: z.number().nullable(),
  riwayatAlergi: z.string().optional(),
  kesadaran: z.string().optional(),
  pemeriksaanDiagnostik: z.string().optional(),
  diagnosa: z.string().min(1, "Diagnosa wajib diisi"),
  catatan: z.string().optional(),
  statusPulang: z.string().min(1, "Status pulang wajib diisi"),
  resepObat: z.array(resepSchema),
});

type AsesmenFormData = z.infer<typeof asesmenSchema>;

const kesadaranOptions = [
  { value: "Composmentis", label: "Composmentis (14-15)" },
  { value: "Apatis", label: "Apatis (12-13)" },
  { value: "Delirium", label: "Delirium (10-11)" },
  { value: "Somnolen", label: "Somnolen (7-9)" },
  { value: "Sopor", label: "Sopor (5-6)" },
  { value: "Semi-coma", label: "Semi-coma (4)" },
  { value: "Coma", label: "Coma (3)" },
];

const aturanPakaiOptions = [
  "Sesudah Makan",
  "Sebelum Makan",
  "Saat Makan",
  "Pemakaian Luar",
  "Jika Diperlukan",
];

export function AsesmenForm({ pendaftaran, onClose, onSelesai }: AsesmenFormProps) {
  const { toast } = useToast();
  const [imt, setImt] = useState<{ value: number; keterangan: string } | null>(null);

  const { data: pegawaiList } = useQuery<Pegawai[]>({
    queryKey: ["/api/pegawai"],
  });

  const { data: obatList } = useQuery<Obat[]>({
    queryKey: ["/api/obat"],
  });

  const { data: riwayatRekamMedis } = useQuery<RekamMedis[]>({
    queryKey: ["/api/rekam-medis/pasien", pendaftaran.pasienId],
  });

  const form = useForm<AsesmenFormData>({
    resolver: zodResolver(asesmenSchema),
    defaultValues: {
      pegawaiId: null,
      keluhan: "",
      sistole: null,
      diastole: null,
      pernafasan: null,
      nadi: null,
      tinggiBadan: null,
      beratBadan: null,
      riwayatAlergi: "",
      kesadaran: "Composmentis",
      pemeriksaanDiagnostik: "",
      diagnosa: "",
      catatan: "",
      statusPulang: "Pulang",
      resepObat: [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "resepObat",
  });

  const tinggiBadan = form.watch("tinggiBadan");
  const beratBadan = form.watch("beratBadan");

  useEffect(() => {
    if (tinggiBadan && beratBadan && tinggiBadan > 0 && beratBadan > 0) {
      const tinggiMeter = tinggiBadan / 100;
      const imtValue = beratBadan / (tinggiMeter * tinggiMeter);
      
      let keterangan = "";
      if (imtValue < 18.5) keterangan = "Kurus";
      else if (imtValue < 25) keterangan = "Normal";
      else if (imtValue < 30) keterangan = "Gemuk";
      else keterangan = "Obesitas";

      setImt({ value: parseFloat(imtValue.toFixed(2)), keterangan });
    } else {
      setImt(null);
    }
  }, [tinggiBadan, beratBadan]);

  const saveMutation = useMutation({
    mutationFn: async (data: AsesmenFormData) => {
      const payload = {
        pendaftaranId: pendaftaran.id,
        pasienId: pendaftaran.pasienId,
        pegawaiId: data.pegawaiId,
        keluhan: data.keluhan || "",
        sistole: data.sistole,
        diastole: data.diastole,
        pernafasan: data.pernafasan,
        nadi: data.nadi,
        tinggiBadan: data.tinggiBadan,
        beratBadan: data.beratBadan,
        imt: imt?.value || null,
        imtKeterangan: imt?.keterangan || null,
        riwayatAlergi: data.riwayatAlergi || "",
        kesadaran: data.kesadaran || "",
        pemeriksaanDiagnostik: data.pemeriksaanDiagnostik || "",
        diagnosa: data.diagnosa,
        catatan: data.catatan || "",
        statusPulang: data.statusPulang,
        resepObat: data.resepObat,
      };

      return apiRequest("POST", "/api/rekam-medis", payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pendaftaran/today"] });
      queryClient.invalidateQueries({ queryKey: ["/api/rekam-medis/pasien", pendaftaran.pasienId] });
      toast({ title: "Rekam medis berhasil disimpan" });
      onSelesai(pendaftaran.id);
    },
    onError: () => {
      toast({ variant: "destructive", title: "Gagal menyimpan rekam medis" });
    },
  });

  const onSubmit = (data: AsesmenFormData) => {
    saveMutation.mutate(data);
  };

  const calculateAge = (tanggalLahir: string) => {
    try {
      const birthDate = parse(tanggalLahir, "yyyy-MM-dd", new Date());
      return differenceInYears(new Date(), birthDate);
    } catch {
      return 0;
    }
  };

  return (
    <div className="space-y-6">
      {/* Patient Identity Card */}
      <Card className="bg-sidebar">
        <CardContent className="p-4">
          <div className="grid grid-cols-4 gap-4">
            <div>
              <p className="text-xs text-muted-foreground">No. RM</p>
              <p className="font-mono font-semibold">{pendaftaran.pasien.noRm}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Nama Pasien</p>
              <p className="font-semibold">{pendaftaran.pasien.nama}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Jenis Kelamin</p>
              <p>{pendaftaran.pasien.jenisKelamin}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Umur</p>
              <p>{calculateAge(pendaftaran.pasien.tanggalLahir)} tahun</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="asesmen" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="asesmen" data-testid="tab-asesmen">
            <ClipboardCheck className="w-4 h-4 mr-2" />
            Asesmen Pasien
          </TabsTrigger>
          <TabsTrigger value="surat" data-testid="tab-surat">
            <FileText className="w-4 h-4 mr-2" />
            Surat Keterangan
          </TabsTrigger>
          <TabsTrigger value="riwayat" data-testid="tab-riwayat">
            <FileText className="w-4 h-4 mr-2" />
            Riwayat Berobat
          </TabsTrigger>
        </TabsList>

        <TabsContent value="asesmen" className="space-y-4 mt-4">
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Informasi Pelayanan</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Pemberi Pelayanan</Label>
                  <Select
                    value={form.watch("pegawaiId")?.toString() || ""}
                    onValueChange={(value) => form.setValue("pegawaiId", value ? parseInt(value) : null)}
                  >
                    <SelectTrigger data-testid="select-pegawai">
                      <SelectValue placeholder="Pilih tenaga medis" />
                    </SelectTrigger>
                    <SelectContent>
                      {pegawaiList?.filter(p => ["Dokter", "Perawat", "Bidan"].includes(p.jenisTenagaMedis)).map((pegawai) => (
                        <SelectItem key={pegawai.id} value={pegawai.id.toString()}>
                          {pegawai.nama} - {pegawai.jenisTenagaMedis}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Keluhan</Label>
                  <Textarea
                    {...form.register("keluhan")}
                    data-testid="input-keluhan"
                    placeholder="Keluhan pasien"
                    rows={3}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Vital Signs</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-4 gap-4">
                  <div>
                    <Label>Sistole (mmHg)</Label>
                    <Input
                      type="number"
                      {...form.register("sistole", { valueAsNumber: true })}
                      data-testid="input-sistole"
                      placeholder="120"
                    />
                  </div>
                  <div>
                    <Label>Diastole (mmHg)</Label>
                    <Input
                      type="number"
                      {...form.register("diastole", { valueAsNumber: true })}
                      data-testid="input-diastole"
                      placeholder="80"
                    />
                  </div>
                  <div>
                    <Label>Pernafasan (x/menit)</Label>
                    <Input
                      type="number"
                      {...form.register("pernafasan", { valueAsNumber: true })}
                      data-testid="input-pernafasan"
                      placeholder="20"
                    />
                  </div>
                  <div>
                    <Label>Nadi (x/menit)</Label>
                    <Input
                      type="number"
                      {...form.register("nadi", { valueAsNumber: true })}
                      data-testid="input-nadi"
                      placeholder="80"
                    />
                  </div>
                </div>

                <Separator className="my-4" />

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label>Tinggi Badan (cm)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      {...form.register("tinggiBadan", { valueAsNumber: true })}
                      data-testid="input-tinggi-badan"
                      placeholder="170"
                    />
                  </div>
                  <div>
                    <Label>Berat Badan (kg)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      {...form.register("beratBadan", { valueAsNumber: true })}
                      data-testid="input-berat-badan"
                      placeholder="60"
                    />
                  </div>
                  <div>
                    <Label>IMT (Otomatis)</Label>
                    <div className="flex items-center gap-2 h-10">
                      {imt ? (
                        <>
                          <Badge variant="secondary" className="no-default-hover-elevate">{imt.value}</Badge>
                          <Badge variant="outline" className="no-default-hover-elevate">{imt.keterangan}</Badge>
                        </>
                      ) : (
                        <span className="text-sm text-muted-foreground">-</span>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Pemeriksaan</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Riwayat Alergi</Label>
                  <Input
                    {...form.register("riwayatAlergi")}
                    data-testid="input-alergi"
                    placeholder="Alergi obat/makanan"
                  />
                </div>

                <div>
                  <Label>Kesadaran (GCS)</Label>
                  <Select
                    value={form.watch("kesadaran") || ""}
                    onValueChange={(value) => form.setValue("kesadaran", value)}
                  >
                    <SelectTrigger data-testid="select-kesadaran">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {kesadaranOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Pemeriksaan Diagnostik</Label>
                  <Textarea
                    {...form.register("pemeriksaanDiagnostik")}
                    data-testid="input-diagnostik"
                    placeholder="Hasil pemeriksaan diagnostik"
                    rows={3}
                  />
                </div>

                <div>
                  <Label>Diagnosa *</Label>
                  <Textarea
                    {...form.register("diagnosa")}
                    data-testid="input-diagnosa"
                    placeholder="Diagnosa penyakit"
                    rows={3}
                  />
                  {form.formState.errors.diagnosa && (
                    <p className="text-sm text-destructive mt-1">{form.formState.errors.diagnosa.message}</p>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
                <CardTitle className="text-base">Terapi Obat</CardTitle>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => append({ obatId: 0, jumlah: 1, dosis: "", intervalJam: 8, aturanPakai: "Sesudah Makan" })}
                  data-testid="button-add-obat"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Tambah Obat
                </Button>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {fields.map((field, index) => (
                    <div key={field.id} className="flex items-start gap-2 p-3 border rounded-md">
                      <div className="flex-1 grid grid-cols-5 gap-3">
                        <div>
                          <Label className="text-xs">Obat</Label>
                          <Select
                            value={form.watch(`resepObat.${index}.obatId`)?.toString() || ""}
                            onValueChange={(value) => form.setValue(`resepObat.${index}.obatId`, parseInt(value))}
                          >
                            <SelectTrigger className="h-9">
                              <SelectValue placeholder="Pilih" />
                            </SelectTrigger>
                            <SelectContent>
                              {obatList?.map((obat) => (
                                <SelectItem key={obat.id} value={obat.id.toString()}>
                                  {obat.namaObat}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label className="text-xs">Jumlah</Label>
                          <Input
                            type="number"
                            className="h-9"
                            {...form.register(`resepObat.${index}.jumlah`, { valueAsNumber: true })}
                            placeholder="1"
                          />
                        </div>
                        <div>
                          <Label className="text-xs">Dosis</Label>
                          <Input
                            className="h-9"
                            {...form.register(`resepObat.${index}.dosis`)}
                            placeholder="500mg"
                          />
                        </div>
                        <div>
                          <Label className="text-xs">Interval (jam)</Label>
                          <Input
                            type="number"
                            className="h-9"
                            {...form.register(`resepObat.${index}.intervalJam`, { valueAsNumber: true })}
                            placeholder="8"
                          />
                        </div>
                        <div>
                          <Label className="text-xs">Aturan Pakai</Label>
                          <Select
                            value={form.watch(`resepObat.${index}.aturanPakai`) || ""}
                            onValueChange={(value) => form.setValue(`resepObat.${index}.aturanPakai`, value)}
                          >
                            <SelectTrigger className="h-9">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {aturanPakaiOptions.map((option) => (
                                <SelectItem key={option} value={option}>
                                  {option}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => remove(index)}
                        className="mt-6"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                  {fields.length === 0 && (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      Belum ada obat ditambahkan
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Penutup</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Catatan</Label>
                  <Textarea
                    {...form.register("catatan")}
                    data-testid="input-catatan"
                    placeholder="Catatan tambahan"
                    rows={3}
                  />
                </div>

                <div>
                  <Label>Status Pulang *</Label>
                  <Select
                    value={form.watch("statusPulang")}
                    onValueChange={(value) => form.setValue("statusPulang", value)}
                  >
                    <SelectTrigger data-testid="select-status-pulang">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Pulang">Pulang</SelectItem>
                      <SelectItem value="Rujuk">Rujuk</SelectItem>
                      <SelectItem value="Batal Berobat">Batal Berobat</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={onClose}>
                Batal
              </Button>
              <Button type="submit" disabled={saveMutation.isPending} data-testid="button-save-asesmen">
                {saveMutation.isPending ? "Menyimpan..." : "Simpan Rekam Medis"}
              </Button>
            </div>
          </form>
        </TabsContent>

        <TabsContent value="surat" className="mt-4">
          <Card>
            <CardContent className="p-6">
              <p className="text-muted-foreground text-center">
                Fitur Surat Keterangan Sakit/Sehat akan tersedia setelah menyimpan rekam medis
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="riwayat" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Riwayat Rekam Medis</CardTitle>
            </CardHeader>
            <CardContent>
              {!riwayatRekamMedis || riwayatRekamMedis.length === 0 ? (
                <p className="text-muted-foreground text-center py-4">Belum ada riwayat rekam medis</p>
              ) : (
                <div className="space-y-3">
                  {riwayatRekamMedis.map((rm) => (
                    <div key={rm.id} className="p-4 border rounded-md space-y-2">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-medium">{rm.diagnosa}</p>
                          <p className="text-sm text-muted-foreground">
                            {new Date(rm.tanggalPelayanan).toLocaleDateString("id-ID", {
                              year: "numeric",
                              month: "long",
                              day: "numeric",
                            })}
                          </p>
                        </div>
                        <Badge variant="outline" className="no-default-hover-elevate">{rm.statusPulang}</Badge>
                      </div>
                      {rm.keluhan && (
                        <p className="text-sm"><span className="font-medium">Keluhan:</span> {rm.keluhan}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
