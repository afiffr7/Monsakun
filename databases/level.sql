-- Completed Monsakun levels per user.
-- type: 1 = penjumlahan, 2 = pengurangan, 3 = campuran
-- level: 1 - 10
CREATE TABLE IF NOT EXISTS public.level (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    type SMALLINT NOT NULL CHECK (type IN (1, 2, 3)),
    level SMALLINT NOT NULL CHECK (level BETWEEN 1 AND 10),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT level_user_type_level_unique UNIQUE (user_id, type, level)
);

-- Row Level Security: users can only view and record their own completed levels.
ALTER TABLE public.level ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read their own completed levels" ON public.level;
DROP POLICY IF EXISTS "Users can insert their own completed levels" ON public.level;

CREATE POLICY "Users can read their own completed levels"
ON public.level
FOR SELECT
TO authenticated
USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can insert their own completed levels"
ON public.level
FOR INSERT
TO authenticated
WITH CHECK ((SELECT auth.uid()) = user_id);

REVOKE ALL ON TABLE public.level FROM anon, authenticated;
GRANT SELECT, INSERT ON TABLE public.level TO authenticated;

-- Sync public.users.level with the total completed levels for that user_id.
CREATE OR REPLACE FUNCTION public.sync_user_level_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF TG_OP = 'DELETE' OR (TG_OP = 'UPDATE' AND OLD.user_id IS DISTINCT FROM NEW.user_id) THEN
        UPDATE public.users
        SET level = (
            SELECT COUNT(*)::INT
            FROM public.level
            WHERE user_id = OLD.user_id
        )
        WHERE id = OLD.user_id;
    END IF;

    IF TG_OP IN ('INSERT', 'UPDATE') THEN
        UPDATE public.users
        SET level = (
            SELECT COUNT(*)::INT
            FROM public.level
            WHERE user_id = NEW.user_id
        )
        WHERE id = NEW.user_id;
    END IF;

    RETURN NULL;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.sync_user_level_count() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_level_changed ON public.level;
CREATE TRIGGER on_level_changed
AFTER INSERT OR UPDATE OR DELETE ON public.level
FOR EACH ROW
EXECUTE FUNCTION public.sync_user_level_count();
