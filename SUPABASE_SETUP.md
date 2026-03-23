# Supabase Setup Guide for Japanese Learning Platform

## ✅ What's Been Done

Your project has been configured to use Supabase for authentication and database! Here's what was set up:

1. ✅ Supabase client library installed
2. ✅ Environment variables configured
3. ✅ Authentication system updated (login/register)
4. ✅ Database schema created (`database/supabase-schema.sql`)
5. ✅ Auth state management with Zustand + Supabase

---

## 🚀 Final Steps (You Need to Do This!)

### Step 1: Set Up Database Schema in Supabase

1. **Go to your Supabase project**: https://twapojkszkbtsmuznbgo.supabase.co

2. **Open SQL Editor**:
   - Click on the **SQL Editor** icon in the left sidebar (looks like `</>`)
   - Or go to: https://supabase.com/dashboard/project/twapojkszkbtsmuznbgo/sql

3. **Run the database schema**:
   - Click **"New Query"**
   - Open the file: `database/supabase-schema.sql` from your project
   - Copy **ALL** the contents
   - Paste into the SQL Editor
   - Click **"Run"** (or press Ctrl+Enter)

4. **Verify it worked**:
   - You should see a success message
   - Go to **Table Editor** in the sidebar
   - You should see tables like: `user_profiles`, `vocabulary`, `grammar_rules`, `jlpt_questions`, etc.

---

### Step 2: Important - Check Your Supabase Anon Key

⚠️ **IMPORTANT**: The key you provided (`sb_publishable_Mlqv3FYIz5Inw3qFaP2GLg_mG6zw8fq`) seems short.

Please verify you copied the correct key:

1. Go to **Settings** → **API** in your Supabase dashboard
2. Under "Project API keys", look for **"anon" "public"** key
3. It should be a LONG string starting with `eyJ...`
4. Copy that entire key and update `.env.local`:

```bash
# Open frontend/.env.local and replace the NEXT_PUBLIC_SUPABASE_ANON_KEY value
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGci... (your actual long key)
```

---

### Step 3: Disable Email Confirmation (For Development)

By default, Supabase requires email confirmation. For development, let's disable it:

1. Go to **Authentication** → **Providers** in Supabase
2. Click on **Email** provider
3. Scroll down to **"Confirm email"**
4. Toggle **OFF** "Confirm email"
5. Click **Save**

---

### Step 4: Run Your Frontend

Now you can start your app!

```bash
cd frontend
npm run dev
```

Visit: http://localhost:3000

---

## 📝 How to Test Authentication

### Test Registration:
1. Go to http://localhost:3000/register
2. Fill in:
   - Name: Your Name
   - Email: test@example.com
   - Password: password123 (min 8 chars)
   - JLPT Level: N5 (or any level)
3. Click "登録 Register"
4. You should be redirected to `/dashboard`

### Test Login:
1. Go to http://localhost:3000/login
2. Use the same email/password you registered with
3. Click "ログイン Sign In"
4. You should be logged in and redirected to `/dashboard`

---

## 🔍 Troubleshooting

### "Missing Supabase environment variables"
- Make sure `frontend/.env.local` exists with your credentials
- Restart the dev server after changing `.env.local`

### "relation 'user_profiles' does not exist"
- You didn't run the SQL schema! Go back to Step 1

### "Invalid login credentials"
- Email confirmation might be ON - disable it (Step 3)
- Or check your Supabase **Authentication** → **Users** to see if user was created

### "Error creating user profile"
- The database trigger might not be working
- Check **Table Editor** → `user_profiles` to see if your user exists
- If not, the app will try to create it manually

---

## 📚 Database Tables Created

Your database now has these tables:

1. **user_profiles** - User info (name, JLPT level)
2. **vocabulary** - Japanese vocabulary words
3. **grammar_rules** - Grammar rules and explanations
4. **jlpt_questions** - JLPT exam questions
5. **learning_progress** - Track user progress
6. **exam_results** - Store exam scores
7. **conversation_sessions** - Conversation history

Sample data is included for testing!

---

## 🎯 Next Steps After Setup

Once authentication works:

1. **Add More Vocabulary/Grammar**:
   - Use the SQL Editor to insert more data into `vocabulary` and `grammar_rules` tables

2. **Test the Dashboard**:
   - The dashboard should load and show your user info

3. **Backend APIs** (Optional for later):
   - The backend Python/FastAPI is NOT needed for authentication anymore
   - But it's still needed for:
     - AI conversation features
     - Pronunciation checking
     - Speech-to-text
   - You can set those up later

---

## ✨ Benefits of This Setup

✅ **No backend needed** for authentication
✅ **Automatic user management** with Supabase Auth
✅ **Real database** (PostgreSQL) in the cloud
✅ **Free tier** - perfect for development
✅ **Row Level Security** - your data is protected
✅ **Easy to scale** when you're ready

---

## Need Help?

If something doesn't work, check:
1. Browser console for errors (F12 → Console)
2. Supabase dashboard → Logs
3. Make sure you ran the SQL schema
4. Make sure email confirmation is disabled
5. Restart the dev server

Good luck! 🎌
