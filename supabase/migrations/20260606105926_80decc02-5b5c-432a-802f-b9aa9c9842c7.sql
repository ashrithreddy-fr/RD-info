
-- 1. Restrict role self-assignment in handle_new_user
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  requested_role text;
BEGIN
  INSERT INTO public.profiles (user_id, full_name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    NEW.email
  );

  requested_role := NEW.raw_user_meta_data->>'role';

  -- Only allow self-assignment of non-privileged roles. Faculty/teacher
  -- accounts must be provisioned by an administrator out-of-band.
  IF requested_role IN ('student', 'parent') THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, requested_role::app_role);
  ELSE
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'student'::app_role);
  END IF;

  RETURN NEW;
END;
$function$;

-- 2. Remove parent self-link ability; only teachers/faculty can create links
DROP POLICY IF EXISTS "Parents can insert own links" ON public.parent_student_links;

CREATE POLICY "Teachers can manage parent links"
ON public.parent_student_links
FOR ALL
USING (has_role(auth.uid(), 'teacher'::app_role) OR has_role(auth.uid(), 'faculty'::app_role))
WITH CHECK (has_role(auth.uid(), 'teacher'::app_role) OR has_role(auth.uid(), 'faculty'::app_role));

-- 3. Revoke EXECUTE on trigger-only SECURITY DEFINER functions
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.student_submission_insert_check() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.student_submission_update_check() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.update_updated_at_column() FROM PUBLIC, anon, authenticated;
