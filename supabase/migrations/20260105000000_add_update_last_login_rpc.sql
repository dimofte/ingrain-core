-- Migration: Add update_last_login RPC function
-- Fixes timestamp consistency: last_login_at should use server NOW() not client time

-- ============================================
-- 1. Create update_last_login RPC function
-- ============================================
-- Called by client on successful OAuth callback
-- Uses server NOW() for consistent timestamp

CREATE OR REPLACE FUNCTION public.update_last_login(p_user_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE public.users
  SET last_login_at = NOW()
  WHERE id = p_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.update_last_login(UUID) TO authenticated;
