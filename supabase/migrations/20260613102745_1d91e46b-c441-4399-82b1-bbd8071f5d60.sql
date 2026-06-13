
DROP POLICY IF EXISTS "Users can upload own KYC files" ON storage.objects;
CREATE POLICY "Users can upload own KYC files"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'kyc-documents' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "Users can read own KYC files" ON storage.objects;
CREATE POLICY "Users can read own KYC files"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'kyc-documents'
  AND ((storage.foldername(name))[1] = auth.uid()::text OR public.has_role(auth.uid(), 'admin'))
);

DROP POLICY IF EXISTS "Admins manage KYC files" ON storage.objects;
CREATE POLICY "Admins manage KYC files"
ON storage.objects FOR ALL TO authenticated
USING (bucket_id = 'kyc-documents' AND public.has_role(auth.uid(), 'admin'))
WITH CHECK (bucket_id = 'kyc-documents' AND public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.sync_profile_kyc_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.profiles SET kyc_status = 'pending' WHERE id = NEW.user_id;
  ELSIF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status THEN
    UPDATE public.profiles SET kyc_status = NEW.status::text WHERE id = NEW.user_id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_kyc_status ON public.kyc_documents;
CREATE TRIGGER trg_sync_kyc_status
AFTER INSERT OR UPDATE ON public.kyc_documents
FOR EACH ROW EXECUTE FUNCTION public.sync_profile_kyc_status();

ALTER PUBLICATION supabase_realtime ADD TABLE public.kyc_documents;
