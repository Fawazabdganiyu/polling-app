# 🚀 Deployment Guide

Complete guide for deploying the Polling App to various platforms.

## 📋 Pre-Deployment Checklist

- [ ] Environment variables configured
- [ ] Supabase database schema applied
- [ ] Production Supabase project created
- [ ] All tests passing (`npm test`)
- [ ] Build successful (`npm run build`)
- [ ] No TypeScript errors (`npm run lint`)

## 🌐 Platform Options

### 1. Vercel (Recommended - Easiest)

**Why Vercel?**
- Built for Next.js applications
- Automatic deployments
- Built-in environment variable management
- Global CDN
- Zero configuration

#### Step-by-Step Deployment

1. **Prepare Your Repository**
   ```bash
   git add .
   git commit -m "Ready for deployment"
   git push origin main
   ```

2. **Connect to Vercel**
   - Go to [vercel.com](https://vercel.com)
   - Click "New Project"
   - Import your GitHub repository
   - Select the `polling-app` folder if it's in a monorepo

3. **Configure Environment Variables**
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
   ```

4. **Deploy**
   - Click "Deploy"
   - Wait 2-3 minutes
   - Your app is live! 🎉

5. **Set Up Custom Domain** (Optional)
   - Go to project settings
   - Add your custom domain
   - Update DNS records as instructed

#### Automatic Deployments
Every push to `main` branch automatically deploys to production.

#### Preview Deployments
Every pull request gets a preview URL for testing.

---

### 2. Netlify

**Good for**: Static site hosting with serverless functions

1. **Build Settings**
   ```
   Build command: npm run build
   Publish directory: .next
   ```

2. **Environment Variables**
   ```
   NEXT_PUBLIC_SUPABASE_URL=your_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_key
   ```

3. **Netlify Configuration**
   Create `netlify.toml`:
   ```toml
   [build]
     command = "npm run build"
     publish = ".next"
   
   [[redirects]]
     from = "/*"
     to = "/index.html"
     status = 200
   ```

---

### 3. Railway

**Good for**: Full-stack applications with databases

1. **Connect Repository**
   - Go to [railway.app](https://railway.app)
   - "Deploy from GitHub"
   - Select your repository

2. **Environment Variables**
   ```
   NEXT_PUBLIC_SUPABASE_URL=your_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_key
   ```

3. **Domain Setup**
   - Railway provides a free domain
   - Custom domains available on paid plans

---

### 4. AWS Amplify

**Good for**: AWS ecosystem integration

1. **Connect Repository**
   - AWS Console → Amplify
   - "Connect app" → GitHub
   - Select repository

2. **Build Settings**
   ```yaml
   version: 1
   frontend:
     phases:
       preBuild:
         commands:
           - npm ci
       build:
         commands:
           - npm run build
     artifacts:
       baseDirectory: .next
       files:
         - '**/*'
     cache:
       paths:
         - node_modules/**/*
   ```

3. **Environment Variables**
   - Add in Amplify console
   - Same variables as other platforms

---

### 5. Self-Hosted (VPS/Docker)

**Good for**: Full control and custom infrastructure

#### Using Docker

1. **Create Dockerfile**
   ```dockerfile
   FROM node:18-alpine
   
   WORKDIR /app
   
   COPY package*.json ./
   RUN npm ci --only=production
   
   COPY . .
   RUN npm run build
   
   EXPOSE 3000
   
   CMD ["npm", "start"]
   ```

2. **Create docker-compose.yml**
   ```yaml
   version: '3.8'
   services:
     polling-app:
       build: .
       ports:
         - "3000:3000"
       environment:
         - NEXT_PUBLIC_SUPABASE_URL=your_url
         - NEXT_PUBLIC_SUPABASE_ANON_KEY=your_key
       restart: unless-stopped
   ```

3. **Deploy**
   ```bash
   docker-compose up -d
   ```

#### Using PM2 (Node.js Process Manager)

1. **Install PM2**
   ```bash
   npm install -g pm2
   ```

2. **Create ecosystem.config.js**
   ```javascript
   module.exports = {
     apps: [{
       name: 'polling-app',
       script: 'npm',
       args: 'start',
       env: {
         NODE_ENV: 'production',
         NEXT_PUBLIC_SUPABASE_URL: 'your_url',
         NEXT_PUBLIC_SUPABASE_ANON_KEY: 'your_key'
       }
     }]
   }
   ```

3. **Deploy**
   ```bash
   npm run build
   pm2 start ecosystem.config.js
   pm2 save
   pm2 startup
   ```

---

## 🔒 Production Environment Setup

### Supabase Production Setup

1. **Create Production Project**
   - Separate Supabase project for production
   - Apply same database schema
   - Configure production-specific settings

2. **Environment-Specific Variables**
   ```bash
   # Development (.env.local)
   NEXT_PUBLIC_SUPABASE_URL=https://dev-project.supabase.co
   
   # Production (Platform environment variables)
   NEXT_PUBLIC_SUPABASE_URL=https://prod-project.supabase.co
   ```

3. **Security Settings**
   - Configure RLS (Row Level Security) policies
   - Set up proper CORS origins
   - Review authentication settings

### Performance Optimization

1. **Image Optimization**
   - Use Next.js Image component
   - Configure image domains in `next.config.js`

2. **Caching Strategy**
   ```javascript
   // next.config.js
   module.exports = {
     experimental: {
       serverComponentsExternalPackages: ['@supabase/supabase-js']
     },
     images: {
       domains: ['your-supabase-project.supabase.co']
     }
   }
   ```

3. **Bundle Analysis**
   ```bash
   npm install -D @next/bundle-analyzer
   ```

---

## 📊 Monitoring & Analytics

### Error Tracking

1. **Sentry Integration**
   ```bash
   npm install @sentry/nextjs
   ```

2. **Basic Setup**
   ```javascript
   // sentry.client.config.js
   import * as Sentry from '@sentry/nextjs'
   
   Sentry.init({
     dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
     environment: process.env.NODE_ENV
   })
   ```

### Performance Monitoring

1. **Vercel Analytics** (if using Vercel)
   ```bash
   npm install @vercel/analytics
   ```

2. **Google Analytics**
   ```javascript
   // lib/gtag.js
   export const GA_TRACKING_ID = process.env.NEXT_PUBLIC_GA_ID
   ```

---

## 🔄 CI/CD Pipeline

### GitHub Actions Example

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Production

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '18'
          cache: 'npm'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Run tests
        run: npm test
      
      - name: Run linter
        run: npm run lint
      
      - name: Build application
        run: npm run build

  deploy:
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    steps:
      - name: Deploy to Vercel
        uses: amondnet/vercel-action@v25
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.ORG_ID }}
          vercel-project-id: ${{ secrets.PROJECT_ID }}
          vercel-args: '--prod'
```

---

## 🐛 Common Deployment Issues

### Build Failures

1. **TypeScript Errors**
   ```bash
   npm run lint
   # Fix all TypeScript errors before deploying
   ```

2. **Environment Variables**
   ```bash
   # Ensure all required variables are set
   echo $NEXT_PUBLIC_SUPABASE_URL
   ```

3. **Node Version Mismatch**
   ```json
   // package.json
   "engines": {
     "node": ">=18.0.0"
   }
   ```

### Runtime Issues

1. **CORS Errors**
   - Configure allowed origins in Supabase
   - Check authentication settings

2. **Database Connection**
   - Verify Supabase credentials
   - Check network policies

3. **Server Actions Not Working**
   - Ensure functions are marked with 'use server'
   - Check middleware configuration

### Performance Issues

1. **Slow Loading**
   - Enable compression in hosting platform
   - Optimize images and assets
   - Use Next.js Image component

2. **Database Queries**
   - Add database indexes
   - Optimize complex queries
   - Implement caching

---

## 📈 Post-Deployment

### Health Checks

1. **Functionality Testing**
   - [ ] User registration/login
   - [ ] Poll creation
   - [ ] Voting functionality
   - [ ] Dashboard features

2. **Performance Testing**
   - [ ] Page load speeds
   - [ ] Database query performance
   - [ ] Mobile responsiveness

3. **Security Testing**
   - [ ] Authentication flows
   - [ ] Authorization checks
   - [ ] Input validation

### Backup Strategy

1. **Database Backups**
   - Supabase provides automatic backups
   - Set up additional backup schedule if needed

2. **Code Backups**
   - Repository is your backup
   - Tag releases for easy rollback

### Scaling Considerations

1. **Database Scaling**
   - Monitor Supabase usage
   - Upgrade plan as needed

2. **Application Scaling**
   - Most platforms auto-scale
   - Monitor performance metrics

---

## 🎯 Quick Deployment Commands

### Vercel CLI
```bash
npm i -g vercel
vercel --prod
```

### Railway CLI
```bash
npm i -g @railway/cli
railway login
railway deploy
```

### Netlify CLI
```bash
npm i -g netlify-cli
netlify deploy --prod
```

---

**🎉 Congratulations!** Your Polling App is now live and ready for users!

Remember to:
- Monitor application performance
- Keep dependencies updated
- Regularly backup your data
- Scale resources as usage grows