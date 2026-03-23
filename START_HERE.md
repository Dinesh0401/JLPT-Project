# 🎯 QUICK START - DO THIS NOW!

## Step 1: Get Your REAL Supabase Anon Key ⚠️

The key you provided seems incomplete. Get the correct one:

1. Go to: https://supabase.com/dashboard/project/twapojkszkbtsmuznbgo
2. Click **Settings** (gear icon) → **API**
3. Under "Project API keys", find **"anon" "public"** key
4. It should be a LONG string starting with `eyJ...` (like 200+ characters)
5. Copy that entire key

Then update this file: `frontend/.env.local`

```env
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOi... (paste full key)
```

---

## Step 2: Run the Database Schema

1. Go to: https://supabase.com/dashboard/project/twapojkszkbtsmuznbgo/sql
2. Click **"New Query"**
3. Open file: `database/supabase-schema.sql` from your project
4. Copy **ALL** contents (Ctrl+A, Ctrl+C)
5. Paste into SQL Editor (Ctrl+V)
6. Click **"Run"** button (or press Ctrl+Enter)
7. You should see success message

---

## Step 3: Disable Email Confirmation

1. Go to: https://supabase.com/dashboard/project/twapojkszkbtsmuznbgo/auth/providers
2. Click on **"Email"**
3. Scroll to "Confirm email"
4. Toggle it **OFF**
5. Click **"Save"**

---

## Step 4: Start Your App

Open terminal in your project folder:

```bash
cd frontend
npm run dev
```

Wait for it to compile, then visit: **http://localhost:3000**

---

## Step 5: Test It!

### Register a New Account:
1. Go to: http://localhost:3000/register
2. Fill in:
   - Name: Your Name
   - Email: test@example.com
   - Password: password123
   - JLPT Level: N5
3. Click "登録 Register"
4. Should redirect to dashboard

### Login:
1. Go to: http://localhost:3000/login
2. Enter same email/password
3. Click "ログイン Sign In"
4. Should see dashboard with your name

### Logout:
1. Click "Logout" button in left sidebar
2. Should redirect to login page

---

## ✅ If Everything Works:

You'll see:
- ✅ Can register new users
- ✅ Can login with email/password
- ✅ Dashboard shows your name and info
- ✅ Logout works
- ✅ Stays logged in when you refresh page

---

## ❌ If Something Doesn't Work:

### "Missing Supabase environment variables"
→ Step 1 not done - update `.env.local` with correct anon key
→ Restart dev server: Stop (Ctrl+C) and run `npm run dev` again

### "relation 'user_profiles' does not exist"
→ Step 2 not done - run the SQL schema in Supabase

### "Invalid login credentials" or "Email confirmation required"
→ Step 3 not done - disable email confirmation

### "Module not found" errors
→ Run `npm install` in the frontend folder

---

## 🆘 Need More Help?

Check these files:
1. **SUMMARY.md** - Complete overview of what was done
2. **SUPABASE_SETUP.md** - Detailed setup instructions
3. **README.md** - Updated with Supabase quick start

Or check:
- Browser console (F12 → Console tab) for frontend errors
- Supabase dashboard → Logs for database errors

---

## 📞 Questions?

Just ask! But first try the steps above **in order**. Each step is required! 🎌
