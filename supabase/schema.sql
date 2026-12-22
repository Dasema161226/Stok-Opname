-- ============================================================================
-- STOCK OPNAME GUDANG - SUPABASE POSTGRES SCHEMA
-- Jalankan 1x di Supabase Dashboard -> SQL Editor -> New query -> Run
-- ============================================================================

-- 1. Tabel Daftar Barang
CREATE TABLE IF NOT EXISTS public.daftar_barang (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nama_barang text NOT NULL,
  satuan text NOT NULL DEFAULT '',
  link_gambar text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_daftar_barang_nama
  ON public.daftar_barang (nama_barang);

-- 2. Tabel Hasil Stok Opname
CREATE TABLE IF NOT EXISTS public.hasil_stok_opname (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  no integer,
  tanggal_input timestamptz NOT NULL DEFAULT now(),
  nama_barang text NOT NULL,
  qty numeric NOT NULL CHECK (qty >= 0),
  satuan text NOT NULL DEFAULT '',
  keterangan text NOT NULL DEFAULT '',
  link_foto text NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_hasil_stok_opname_no
  ON public.hasil_stok_opname (no);

-- 3. Trigger penomoran urut otomatis (kembali ke 1 saat data direset)
CREATE OR REPLACE FUNCTION public.assign_hasil_stok_opname_no()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_catalog
AS $$
BEGIN
  IF NEW.no IS NULL OR NEW.no <= 0 THEN
    PERFORM pg_advisory_xact_lock(hashtext('hasil_stok_opname_no'));
    SELECT COALESCE(MAX(no), 0) + 1
      INTO NEW.no
      FROM public.hasil_stok_opname;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_assign_hasil_stok_opname_no ON public.hasil_stok_opname;
CREATE TRIGGER trg_assign_hasil_stok_opname_no
  BEFORE INSERT ON public.hasil_stok_opname
  FOR EACH ROW
  EXECUTE FUNCTION public.assign_hasil_stok_opname_no();

-- 4. Ekspos tabel ke Data API & aktifkan Row Level Security (RLS)
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.daftar_barang TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.hasil_stok_opname TO anon, authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;

ALTER TABLE public.daftar_barang ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hasil_stok_opname ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "daftar_barang_select_public" ON public.daftar_barang;
CREATE POLICY "daftar_barang_select_public"
  ON public.daftar_barang FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "daftar_barang_insert_public" ON public.daftar_barang;
CREATE POLICY "daftar_barang_insert_public"
  ON public.daftar_barang FOR INSERT
  TO anon, authenticated
  WITH CHECK (length(trim(nama_barang)) > 0);

DROP POLICY IF EXISTS "hasil_stok_opname_select_public" ON public.hasil_stok_opname;
CREATE POLICY "hasil_stok_opname_select_public"
  ON public.hasil_stok_opname FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "hasil_stok_opname_insert_public" ON public.hasil_stok_opname;
CREATE POLICY "hasil_stok_opname_insert_public"
  ON public.hasil_stok_opname FOR INSERT
  TO anon, authenticated
  WITH CHECK (length(trim(nama_barang)) > 0 AND qty >= 0);

DROP POLICY IF EXISTS "hasil_stok_opname_update_public" ON public.hasil_stok_opname;
CREATE POLICY "hasil_stok_opname_update_public"
  ON public.hasil_stok_opname FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (qty >= 0);

DROP POLICY IF EXISTS "hasil_stok_opname_delete_public" ON public.hasil_stok_opname;
CREATE POLICY "hasil_stok_opname_delete_public"
  ON public.hasil_stok_opname FOR DELETE
  TO anon, authenticated
  USING (true);
