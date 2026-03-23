-- Fix the database trigger for user registration
-- Run this in Supabase SQL Editor

-- Drop the old trigger and function
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();

-- Create a better trigger function that won't crash
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
    user_name TEXT;
    user_level TEXT;
BEGIN
    -- Safely extract metadata with defaults
    user_name := COALESCE(NEW.raw_user_meta_data->>'name', 'User');
    user_level := COALESCE(NEW.raw_user_meta_data->>'jlpt_level', 'N5');

    -- Only insert if user_level is valid
    IF user_level NOT IN ('N5', 'N4', 'N3', 'N2', 'N1') THEN
        user_level := 'N5';
    END IF;

    -- Insert user profile
    INSERT INTO public.user_profiles (id, name, jlpt_level)
    VALUES (NEW.id, user_name, user_level::jlpt_level)
    ON CONFLICT (id) DO NOTHING;

    -- Insert learning progress
    INSERT INTO public.learning_progress (user_id)
    VALUES (NEW.id)
    ON CONFLICT (user_id) DO NOTHING;

    RETURN NEW;
EXCEPTION
    WHEN OTHERS THEN
        -- If anything fails, just log it but don't crash
        RAISE WARNING 'Error in handle_new_user: %', SQLERRM;
        RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create the trigger
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_user();
