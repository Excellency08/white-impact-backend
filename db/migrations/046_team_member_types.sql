/* Separate public team and advisory profiles while sharing one managed workflow. */

ALTER TABLE public.team_members
  ADD COLUMN IF NOT EXISTS member_type VARCHAR(20) NOT NULL DEFAULT 'member';

UPDATE public.team_members
SET member_type = 'member'
WHERE member_type IS NULL OR member_type = '';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'team_members_member_type_check'
      AND conrelid = 'public.team_members'::regclass
  ) THEN
    ALTER TABLE public.team_members
      ADD CONSTRAINT team_members_member_type_check
      CHECK (member_type IN ('member', 'advisor'));
  END IF;
END;
$$;

CREATE INDEX IF NOT EXISTS idx_team_members_type_active_order
  ON public.team_members (member_type, is_active, display_order, id);

NOTIFY pgrst, 'reload schema';
