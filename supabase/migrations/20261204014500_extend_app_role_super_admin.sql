-- Introduce the super_admin tier in its own migration.
-- Postgres will not let a newly added enum value be used inside the same
-- transaction that adds it, so the enum change lives alone here and every
-- function/policy that references 'super_admin' lives in the next migration.
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'super_admin';
