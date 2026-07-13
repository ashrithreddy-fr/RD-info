
-- 1. Lock down user_roles: deny all writes from regular users
-- RLS is already enabled; since there are no INSERT/UPDATE/DELETE policies, 
-- these operations are already denied by default. But let's be explicit:

CREATE POLICY "Deny all inserts on user_roles"
  ON public.user_roles FOR INSERT
  TO authenticated
  WITH CHECK (false);

CREATE POLICY "Deny all updates on user_roles"
  ON public.user_roles FOR UPDATE
  TO authenticated
  USING (false);

CREATE POLICY "Deny all deletes on user_roles"
  ON public.user_roles FOR DELETE
  TO authenticated
  USING (false);

-- 2. Fix assignment_submissions: prevent students from modifying marks
-- Drop the existing overly-permissive update policy
DROP POLICY IF EXISTS "Students can update own submissions" ON public.assignment_submissions;

-- Create a function that allows students to update only status and submitted_at
CREATE OR REPLACE FUNCTION public.student_submission_update_check()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- If the user is a student, block changes to marks
  IF has_role(auth.uid(), 'student'::app_role) THEN
    IF NEW.marks IS DISTINCT FROM OLD.marks THEN
      RAISE EXCEPTION 'Students cannot modify marks';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER check_student_submission_update
  BEFORE UPDATE ON public.assignment_submissions
  FOR EACH ROW
  EXECUTE FUNCTION public.student_submission_update_check();

-- Re-create a student update policy (row-level only, column protection via trigger)
CREATE POLICY "Students can update own submissions"
  ON public.assignment_submissions FOR UPDATE
  USING (auth.uid() = student_id)
  WITH CHECK (auth.uid() = student_id);

-- Also block students from setting marks on INSERT
CREATE OR REPLACE FUNCTION public.student_submission_insert_check()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF has_role(auth.uid(), 'student'::app_role) AND NEW.marks IS NOT NULL THEN
    RAISE EXCEPTION 'Students cannot set marks on submission';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER check_student_submission_insert
  BEFORE INSERT ON public.assignment_submissions
  FOR EACH ROW
  EXECUTE FUNCTION public.student_submission_insert_check();

-- 3. Restrict parent_student_links inserts to users with parent role
DROP POLICY IF EXISTS "Parents can insert own links" ON public.parent_student_links;

CREATE POLICY "Parents can insert own links"
  ON public.parent_student_links FOR INSERT
  WITH CHECK (
    auth.uid() = parent_id 
    AND has_role(auth.uid(), 'parent'::app_role)
  );
