CREATE OR REPLACE FUNCTION public.generate_bloom_id()
RETURNS text
LANGUAGE plpgsql
SET search_path = public
AS $function$
DECLARE
  chars text := 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  candidate text;
  i int;
  exists_count int;
BEGIN
  LOOP
    candidate := 'BLM-';
    FOR i IN 1..6 LOOP
      candidate := candidate || substr(chars, floor(random() * length(chars))::int + 1, 1);
    END LOOP;
    SELECT count(*) INTO exists_count FROM public.profiles WHERE bloom_id = candidate;
    EXIT WHEN exists_count = 0;
  END LOOP;
  RETURN candidate;
END;
$function$;