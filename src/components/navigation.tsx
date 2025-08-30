'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Vote, Plus, User, LogOut } from 'lucide-react';
import { useAuth } from '@/contexts/auth-context';

export function Navigation() {
  const { user, signOut } = useAuth();

  const handleSignOut = async () => {
    await signOut();
  };

  return (
    <nav className="border-b bg-white">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <Link href="/" className="flex items-center space-x-2">
            <Vote className="w-8 h-8 text-primary" />
            <span className="text-xl font-bold">Polling App</span>
          </Link>

          <div className="flex items-center space-x-4">
            <Link href="/polls">
              <Button variant="ghost">View Polls</Button>
            </Link>

            {user ? (
              <>
                <Link href="/polls/create">
                  <Button>
                    <Plus className="w-4 h-4 mr-2" />
                    Create Poll
                  </Button>
                </Link>
                <Link href="/dashboard">
                  <Button variant="outline">
                    <User className="w-4 h-4 mr-2" />
                    Dashboard
                  </Button>
                </Link>
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-600">
                    Hi, {user.user_metadata?.name || user.email}
                  </span>
                  <Button variant="ghost" size="sm" onClick={handleSignOut}>
                    <LogOut className="w-4 h-4" />
                  </Button>
                </div>
              </>
            ) : (
              <Link href="/auth">
                <Button variant="outline">
                  <User className="w-4 h-4 mr-2" />
                  Sign In
                </Button>
              </Link>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
