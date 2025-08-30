# Polling App

A modern Next.js application for creating and voting on polls, built with TypeScript, Tailwind CSS, and Shadcn UI components.

## Features

- **User Authentication**: Sign up, sign in, and manage user accounts
- **Poll Creation**: Create polls with multiple options and customizable settings
- **Poll Voting**: Vote on polls and see real-time results
- **Responsive Design**: Modern, mobile-friendly interface
- **TypeScript**: Full type safety throughout the application

## Project Structure

```
src/
├── app/                    # Next.js app router pages
│   ├── auth/              # Authentication pages
│   │   ├── page.tsx       # Login page
│   │   └── register/      # Registration page
│   ├── polls/             # Poll-related pages
│   │   ├── page.tsx       # Polls listing
│   │   └── create/        # Create poll page
│   ├── layout.tsx         # Root layout with navigation
│   └── page.tsx           # Home page
├── components/            # Reusable components
│   ├── ui/               # Shadcn UI components
│   │   ├── button.tsx    # Button component
│   │   ├── input.tsx     # Input component
│   │   └── card.tsx      # Card components
│   ├── forms/            # Form components
│   │   ├── auth-form.tsx # Authentication forms
│   │   └── create-poll-form.tsx # Poll creation form
│   ├── polls/            # Poll-specific components
│   │   └── poll-card.tsx # Individual poll display
│   └── navigation.tsx    # Main navigation
├── lib/                  # Utility libraries
│   ├── utils.ts          # Common utility functions
│   └── api.ts            # API request utilities
├── types/                # TypeScript type definitions
│   └── index.ts          # App-wide types
└── hooks/                # Custom React hooks
    └── use-auth.ts       # Authentication hook
```

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

1. Clone the repository:

```bash
git clone <repository-url>
cd polling-app
```

2. Install dependencies:

```bash
npm install
```

3. Run the development server:

```bash
npm run dev
```

4. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

### Adding New Features

1. **New Pages**: Add routes in the `src/app` directory
2. **New Components**: Create components in `src/components`
3. **New Types**: Add type definitions in `src/types`
4. **New Hooks**: Create custom hooks in `src/hooks`

### Styling

The app uses Tailwind CSS for styling. Shadcn UI components are available in `src/components/ui/`.

## TODO

- [ ] Implement actual authentication backend
- [ ] Add database integration
- [ ] Implement real-time voting updates
- [ ] Add user profile management
- [ ] Add poll categories and search
- [ ] Implement poll sharing functionality
- [ ] Add analytics and reporting

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License.
