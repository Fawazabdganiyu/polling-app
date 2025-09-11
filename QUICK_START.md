# 🚀 Quick Start Guide

Get the Polling App running in 5 minutes!

## Prerequisites
- Node.js 18+
- A Supabase account (free)

## 1. Clone & Install (30 seconds)

```bash
git clone <your-repo-url>
cd polling-app
npm install
```

## 2. Supabase Setup (2 minutes)

### Create Project
1. Go to [supabase.com](https://supabase.com) → "New project"
2. Wait for project to initialize

### Get Credentials
1. Go to **Settings** → **API**
2. Copy **Project URL** and **anon public** key

### Setup Database
1. Go to **SQL Editor**
2. Copy-paste contents of `supabase-schema.sql`
3. Click **Run**

## 3. Environment Setup (30 seconds)

Create `.env.local`:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

## 4. Run the App (10 seconds)

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## 5. Test It Works (1 minute)

1. **Register**: Go to `/auth` → Create account
2. **Create Poll**: Dashboard → "Create New Poll"
3. **Vote**: Go to `/polls` → Vote on your poll
4. **View Results**: See live results after voting

## 🎉 You're Ready!

### What's Working:
- ✅ User authentication
- ✅ Poll creation
- ✅ Real-time voting
- ✅ Dashboard management
- ✅ Responsive design

### Next Steps:
- Explore the dashboard features
- Create more polls
- Check out the [full README](README.md) for advanced features

## 🐛 Quick Fixes

**Can't connect to Supabase?**
- Double-check your `.env.local` variables
- Make sure Supabase project is active

**Database errors?**
- Run the SQL schema again in Supabase
- Check if all tables were created

**Build errors?**
```bash
rm -rf .next node_modules
npm install
npm run dev
```

---

**Need help?** Check the [troubleshooting section](README.md#-troubleshooting) in the main README.