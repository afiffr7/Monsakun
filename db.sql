-- Monsakun user profiles. Passwords are managed by Supabase Auth and are
-- never stored in this table.
CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    username VARCHAR(50) NOT NULL UNIQUE,
    level INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Upgrade the previous schema, which stored a required password column and
-- generated profile IDs independently from Supabase Auth IDs.
ALTER TABLE public.users DROP COLUMN IF EXISTS password;
ALTER TABLE public.users ALTER COLUMN id DROP DEFAULT;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conrelid = 'public.users'::regclass
          AND conname = 'users_id_fkey'
    ) THEN
        ALTER TABLE public.users
            ADD CONSTRAINT users_id_fkey
            FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE
            NOT VALID;
    END IF;
END;
$$;

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Izinkan user membaca data sendiri" ON public.users;
DROP POLICY IF EXISTS "Izinkan user mengupdate data sendiri" ON public.users;
DROP POLICY IF EXISTS "Izinkan insert data user baru" ON public.users;
DROP POLICY IF EXISTS "Users can read their own profile" ON public.users;

CREATE POLICY "Users can read their own profile"
ON public.users
FOR SELECT
TO authenticated
USING ((SELECT auth.uid()) = id);

REVOKE ALL ON TABLE public.users FROM anon, authenticated;
GRANT SELECT ON TABLE public.users TO authenticated;

CREATE OR REPLACE FUNCTION public.create_user_profile()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    INSERT INTO public.users (id, username)
    VALUES (NEW.id, NEW.raw_user_meta_data ->> 'username');
    RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.create_user_profile() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.create_user_profile();
