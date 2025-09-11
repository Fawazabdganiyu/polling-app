/**
 * Integration test setup for testing against real Supabase database
 * This uses a separate test database instance
 */

import { createClient } from '@supabase/supabase-js';
import type { User } from '@supabase/supabase-js';

// Use separate test database (you'd configure this in your Supabase dashboard)
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!; // Has full access

export const testSupabase = createClient(supabaseUrl, supabaseServiceKey);

/**
 * Test user setup - creates a test user for integration tests
 */
export async function createTestUser(
  email: string = 'test@example.com'
): Promise<User> {
  const { data, error } = await testSupabase.auth.admin.createUser({
    email,
    password: 'test-password-123',
    email_confirm: true,
  });

  if (error) throw error;
  return data.user;
}

/**
 * Clean up test data after each test
 */
export async function cleanupTestData() {
  // Delete test votes first (foreign key constraints)
  await testSupabase
    .from('votes')
    .delete()
    .neq('id', '00000000-0000-0000-0000-000000000000');

  // Delete test poll options
  await testSupabase
    .from('poll_options')
    .delete()
    .neq('id', '00000000-0000-0000-0000-000000000000');

  // Delete test polls
  await testSupabase
    .from('polls')
    .delete()
    .neq('id', '00000000-0000-0000-0000-000000000000');

  // Delete test users
  const { data: users } = await testSupabase.auth.admin.listUsers();
  for (const user of users.users) {
    if (user.email?.includes('test')) {
      await testSupabase.auth.admin.deleteUser(user.id);
    }
  }
}

/**
 * Create test poll data
 */
export async function createTestPoll(
  userId: string,
  overrides: Partial<{
    title: string;
    description: string;
    question: string;
    is_active: boolean;
    options: string[];
  }> = {}
) {
  const pollData = {
    title: 'Test Poll',
    description: 'Test Description',
    question: 'What is your favorite color?',
    is_active: true,
    created_by: userId,
    ...overrides,
  };

  const { data: poll, error } = await testSupabase
    .from('polls')
    .insert(pollData)
    .select()
    .single();

  if (error) throw error;

  // Create options
  const options = overrides.options || ['Red', 'Blue', 'Green'];
  const optionInserts = options.map((text) => ({
    poll_id: poll.id,
    text,
    votes: 0,
  }));

  const { data: pollOptions, error: optionsError } = await testSupabase
    .from('poll_options')
    .insert(optionInserts)
    .select();

  if (optionsError) throw optionsError;

  return { ...poll, poll_options: pollOptions };
}

/**
 * Assert database state matches expectations
 */
export const dbAssertions = {
  async pollExists(pollId: string) {
    const { data, error } = await testSupabase
      .from('polls')
      .select('*')
      .eq('id', pollId)
      .single();

    if (error) throw new Error(`Poll ${pollId} should exist but doesn't`);
    return data;
  },

  async pollDoesNotExist(pollId: string) {
    const { data, error } = await testSupabase
      .from('polls')
      .select('*')
      .eq('id', pollId)
      .single();

    if (!error || error.code !== 'PGRST116') {
      throw new Error(`Poll ${pollId} should not exist but does`);
    }
  },

  async userHasVoted(pollId: string, userId: string) {
    const { data, error } = await testSupabase
      .from('votes')
      .select('*')
      .eq('poll_id', pollId)
      .eq('user_id', userId)
      .single();

    if (error)
      throw new Error(`User ${userId} should have voted on poll ${pollId}`);
    return data;
  },

  async optionHasVotes(optionId: string, expectedVotes: number) {
    const { data, error } = await testSupabase
      .from('poll_options')
      .select('votes')
      .eq('id', optionId)
      .single();

    if (error) throw error;
    if (data.votes !== expectedVotes) {
      throw new Error(
        `Option ${optionId} should have ${expectedVotes} votes but has ${data.votes}`
      );
    }
  },
};
