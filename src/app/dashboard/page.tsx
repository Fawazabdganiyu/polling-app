'use client';

import { ProtectedRoute } from '@/components/auth/protected-route';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus, TrendingUp, Users } from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '@/contexts/auth-context';

function DashboardContent() {
  const { user } = useAuth();

  // Mock data - replace with actual data from your backend
  const userStats = {
    totalPolls: 12,
    totalVotes: 156,
    activePolls: 8,
  };

  const recentPolls = [
    {
      id: '1',
      title: 'Favorite Programming Language',
      votes: 45,
      isActive: true,
    },
    { id: '2', title: 'Best Pizza Topping', votes: 67, isActive: true },
    { id: '3', title: 'Preferred IDE', votes: 23, isActive: false },
  ];

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600 mt-2">
          Welcome back, {user?.user_metadata?.name || user?.email}! Here&apos;s
          an overview of your polling activity.
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid md:grid-cols-3 gap-6 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Polls</CardTitle>
            <Plus className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{userStats.totalPolls}</div>
            <p className="text-xs text-muted-foreground">Created polls</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Votes</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{userStats.totalVotes}</div>
            <p className="text-xs text-muted-foreground">Received votes</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Polls</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{userStats.activePolls}</div>
            <p className="text-xs text-muted-foreground">Currently active</p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Polls */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Recent Polls</CardTitle>
            <CardDescription>Your latest poll creations</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentPolls.map((poll) => (
                <div
                  key={poll.id}
                  className="flex items-center justify-between p-3 border rounded-lg"
                >
                  <div>
                    <h4 className="font-medium">{poll.title}</h4>
                    <p className="text-sm text-muted-foreground">
                      {poll.votes} votes • {poll.isActive ? 'Active' : 'Closed'}
                    </p>
                  </div>
                  <Link href={`/polls/${poll.id}`}>
                    <Button variant="outline" size="sm">
                      View
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>What would you like to do?</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Link href="/polls/create" className="block">
              <Button className="w-full">
                <Plus className="w-4 h-4 mr-2" />
                Create New Poll
              </Button>
            </Link>
            <Link href="/polls" className="block">
              <Button variant="outline" className="w-full">
                <TrendingUp className="w-4 h-4 mr-2" />
                View All Polls
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <ProtectedRoute>
      <DashboardContent />
    </ProtectedRoute>
  );
}
