# Polling App

A modern, full-stack polling application built with Next.js 15, TypeScript, and Supabase. Create polls, vote on community content, and manage your polling activity through an intuitive dashboard interface.

## 🚀 Features

- **🔐 Authentication**: Secure user registration and login with Supabase Auth
- **📊 Poll Creation**: Create polls with multiple options and customizable settings
- **🗳️ Real-time Voting**: Vote on polls with instant result updates
- **📱 Responsive Design**: Mobile-first design with Tailwind CSS
- **🎛️ User Dashboard**: Manage your polls, view statistics, and track voting activity
- **🔒 Protected Routes**: Secure access to authenticated features
- **⚡ Server Components**: Optimized performance with Next.js App Router
- **🎨 Modern UI**: Beautiful interface with Shadcn/ui components
- **🔄 Real-time Updates**: Live poll results and vote count updates
- **📈 Analytics**: Vote statistics and engagement metrics

## 🛠️ Tech Stack

### Frontend
- **Framework**: Next.js 15 with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: Shadcn/ui + Radix UI
- **Icons**: Lucide React
- **State Management**: React Context + Server State

### Backend
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth
- **Real-time**: Supabase Realtime
- **API**: Next.js Server Actions
- **File Storage**: Supabase Storage (if needed)

### Development
- **Package Manager**: npm
- **Linting**: ESLint
- **Testing**: Jest
- **Build Tool**: Next.js with Turbopack

## 📁 Project Structure

```
polling-app/
├── src/
│   ├── app/                          # Next.js App Router
│   │   ├── auth/                     # Authentication pages
│   │   │   ├── page.tsx             # Login page
│   │   │   └── register/            # Registration page
│   │   ├── dashboard/               # User dashboard
│   │   │   └── page.tsx            # Dashboard page
│   │   ├── polls/                   # Poll-related pages
│   │   │   ├── page.tsx            # All polls listing
│   │   │   ├── create/             # Create poll page
│   │   │   └── [id]/               # Individual poll pages
│   │   │       ├── page.tsx        # Poll detail/voting
│   │   │       └── edit/           # Edit poll page
│   │   ├── layout.tsx              # Root layout
│   │   ├── page.tsx                # Home page
│   │   └── globals.css             # Global styles
│   ├── components/                  # Reusable components
│   │   ├── ui/                     # Shadcn UI components
│   │   ├── auth/                   # Authentication components
│   │   ├── dashboard/              # Dashboard components
│   │   ├── forms/                  # Form components
│   │   ├── polls/                  # Poll-specific components
│   │   └── navigation.tsx          # Main navigation
│   ├── lib/                        # Utility libraries
│   │   ├── actions/                # Server actions
│   │   ├── services/               # Business logic layer
│   │   ├── repositories/           # Data access layer
│   │   ├── supabase.ts            # Supabase client config
│   │   └── utils.ts               # Utility functions
│   ├── types/                      # TypeScript definitions
│   ├── contexts/                   # React contexts
│   └── hooks/                      # Custom React hooks
├── public/                         # Static assets
├── supabase-schema.sql            # Database schema
└── package.json                   # Dependencies
```

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn
- Supabase account

### 1. Clone the Repository

```bash
git clone <your-repo-url>
cd polling-app
npm install
```

### 2. Supabase Setup

1. **Create a Supabase Project**:
   - Go to [supabase.com](https://supabase.com)
   - Create a new project
   - Wait for the project to be ready

2. **Get Your Credentials**:
   - Go to Project Settings → API
   - Copy your `Project URL` and `anon public key`

3. **Set Up Database Schema**:
   - Go to SQL Editor in your Supabase dashboard
   - Copy and run the contents of `supabase-schema.sql`

4. **Configure Authentication**:
   - Go to Authentication → Settings
   - Configure email settings (optional for development)

### 3. Environment Variables

Create a `.env.local` file in the root directory:

```bash
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

# Optional: For production
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

**Example:**
```bash
NEXT_PUBLIC_SUPABASE_URL=https://abcdefghijklmnop.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### 4. Run the Application

```bash
# Development mode
npm run dev

# Build for production
npm run build
npm start

# Run tests
npm test
```

The app will be available at [http://localhost:3000](http://localhost:3000)

## 📖 Usage Examples

### Creating Your First Poll

1. **Register/Login**:
   ```
   Navigate to /auth → Create account or sign in
   ```

2. **Create a Poll**:
   ```
   Dashboard → "Create New Poll" → Fill out form
   ```
   
   Example poll:
   - **Title**: "Favorite Programming Language"
   - **Description**: "What's your preferred language for web development?"
   - **Options**: ["JavaScript", "Python", "Java", "Go"]

3. **Share Your Poll**:
   ```
   Copy the poll URL from /polls/[poll-id]
   ```

### Voting on Polls

1. **Browse Polls**:
   ```
   Navigate to /polls → View all available polls
   ```

2. **Vote**:
   ```
   Click on a poll → Select your choice → Submit vote
   ```

3. **View Results**:
   ```
   Results appear immediately after voting
   ```

### Managing Your Polls

1. **View Dashboard**:
   ```
   /dashboard → See your polls and statistics
   ```

2. **Edit a Poll**:
   ```
   Dashboard → "Edit" button → Modify and save
   ```

3. **Delete a Poll**:
   ```
   Dashboard → "Delete" button → Confirm deletion
   ```

## 🧪 Testing

### Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Generate coverage report
npm run test:coverage
```

### Test Structure

```
tests/
├── components/          # Component tests
├── services/           # Service layer tests
├── actions/            # Server action tests
└── utils/              # Utility function tests
```

### Manual Testing Checklist

- [ ] User registration and login
- [ ] Poll creation with various option counts
- [ ] Voting functionality
- [ ] Dashboard poll management
- [ ] Responsive design on mobile
- [ ] Error handling (network issues, invalid data)

## 🔧 Development

### Available Scripts

```bash
npm run dev         # Start development server (with Turbopack)
npm run build       # Build for production
npm run start       # Start production server
npm run lint        # Run ESLint
npm test           # Run Jest tests
npm run test:watch  # Run tests in watch mode
```

### Adding New Features

1. **New Page**: Add to `src/app/` directory
2. **New Component**: Create in `src/components/`
3. **New Server Action**: Add to `src/lib/actions/`
4. **New Service**: Add to `src/lib/services/`
5. **Database Changes**: Update `supabase-schema.sql`

### Code Architecture

- **Server Actions**: Handle form submissions and server-side logic
- **Services**: Business logic layer (PollService, AuthService, VotingService)
- **Repositories**: Data access layer for database operations
- **Components**: UI components with clear separation of concerns
- **Types**: Comprehensive TypeScript definitions

## 🚀 Deployment

### Vercel (Recommended)

1. **Connect Repository**:
   ```bash
   # Push to GitHub/GitLab
   git add .
   git commit -m "Initial commit"
   git push origin main
   ```

2. **Deploy on Vercel**:
   - Connect your repository
   - Add environment variables
   - Deploy automatically

3. **Environment Variables in Vercel**:
   ```
   NEXT_PUBLIC_SUPABASE_URL=your_production_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_production_key
   ```

### Other Platforms

The app can also be deployed on:
- Netlify
- Railway
- AWS Amplify
- Digital Ocean

## 🐛 Troubleshooting

### Common Issues

1. **Supabase Connection Error**:
   - Check environment variables
   - Verify Supabase project is active
   - Confirm database schema is set up

2. **Authentication Issues**:
   - Check Supabase Auth settings
   - Verify redirect URLs in Supabase dashboard
   - Clear browser cookies/localStorage

3. **Database Errors**:
   - Run the schema SQL again
   - Check RLS policies in Supabase
   - Verify table relationships

4. **Build Errors**:
   - Clear `.next` folder: `rm -rf .next`
   - Reinstall dependencies: `rm -rf node_modules && npm install`
   - Check TypeScript errors: `npm run lint`

### Debug Mode

Enable debug logging:

```bash
# Add to .env.local
DEBUG=true
NEXT_PUBLIC_DEBUG=true
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

### Development Guidelines

- Follow TypeScript best practices
- Write tests for new features
- Use conventional commit messages
- Update documentation for new features

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [Next.js](https://nextjs.org/) - React framework
- [Supabase](https://supabase.com/) - Backend platform
- [Tailwind CSS](https://tailwindcss.com/) - Styling
- [Shadcn/ui](https://ui.shadcn.com/) - UI components
- [Lucide](https://lucide.dev/) - Icons

## 📞 Support

If you encounter any issues:

1. Check the [troubleshooting section](#-troubleshooting)
2. Search existing [GitHub issues](your-repo/issues)
3. Create a new issue with detailed information

---

**Happy Polling! 🗳️**