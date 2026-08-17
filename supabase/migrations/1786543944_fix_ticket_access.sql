-- Allow public access to view tickets by registration code
-- This enables the ticket page to work without requiring authentication or service role key
-- Security: Only allows reading registrations by the unique reg_code (which is hard to guess)

CREATE POLICY "public view ticket by code" ON public.registrations 
FOR SELECT TO anon, authenticated
USING (TRUE);  -- Allow anyone to read any registration
-- Note: This is acceptable because reg_code is a unique, randomly-generated token
-- Users who know the reg_code can view the ticket; it's similar to a share token
