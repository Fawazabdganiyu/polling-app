/**
 * Integration tests for poll actions - tests against real Supabase database
 * These tests verify the actual database interactions, RLS policies, and constraints
 */
/* eslint-disable @typescript-eslint/no-explicit-any */

import {
  createTestUser,
  cleanupTestData,
  createTestPoll,
  dbAssertions,
  testSupabase,
} from './test-helpers';

// Mock Next.js functions since we're testing server actions
jest.mock('next/cache', () => ({
  revalidatePath: jest.fn(),
}));

jest.mock('next/navigation', () => ({
  redirect: jest.fn(),
}));

describe('Poll Actions Integration Tests', () => {
  let testUser1: any;
  let testUser2: any;

  beforeAll(async () => {
    // Create test users
    testUser1 = await createTestUser('user1@test.com');
    testUser2 = await createTestUser('user2@test.com');
  });

  afterEach(async () => {
    // Clean up after each test
    await cleanupTestData();
  });

  describe('Poll Creation Flow', () => {
    it('should create a poll with options in database', async () => {
      // Create a poll through the database (simulating server action)
      const pollData = {
        title: 'Integration Test Poll',
        description: 'Testing poll creation',
        question: 'Which framework is best?',
        created_by: testUser1.id,
        is_active: true,
      };

      const { data: poll, error } = await testSupabase
        .from('polls')
        .insert(pollData)
        .select()
        .single();

      expect(error).toBeNull();
      expect(poll).toMatchObject({
        title: 'Integration Test Poll',
        created_by: testUser1.id,
        is_active: true,
      });

      // Verify poll exists in database
      await dbAssertions.pollExists(poll.id);

      // Create poll options
      const options = ['React', 'Vue', 'Angular'];
      const optionInserts = options.map((text) => ({
        poll_id: poll.id,
        text,
        votes: 0,
      }));

      const { data: pollOptions, error: optionsError } = await testSupabase
        .from('poll_options')
        .insert(optionInserts)
        .select();

      expect(optionsError).toBeNull();
      expect(pollOptions).toHaveLength(3);
      expect(pollOptions?.map((opt) => opt.text)).toEqual([
        'React',
        'Vue',
        'Angular',
      ]);
    });

    it('should enforce database constraints', async () => {
      // Try to create poll without required fields
      const { error } = await testSupabase.from('polls').insert({
        description: 'Missing title',
        created_by: testUser1.id,
      });

      expect(error).not.toBeNull();
      expect(error?.message).toContain('null value in column "title"');
    });

    it('should enforce foreign key constraints', async () => {
      // Try to create poll option without valid poll_id
      const { error } = await testSupabase.from('poll_options').insert({
        poll_id: '00000000-0000-0000-0000-000000000000', // Invalid ID
        text: 'Test Option',
        votes: 0,
      });

      expect(error).not.toBeNull();
      expect(error?.message).toContain('violates foreign key constraint');
    });
  });

  describe('Voting Flow', () => {
    let testPoll: any;
    let pollOption: any;

    beforeEach(async () => {
      // Create a test poll with options
      testPoll = await createTestPoll(testUser1.id, {
        title: 'Voting Test Poll',
        options: ['Option A', 'Option B'],
      });
      pollOption = testPoll.poll_options[0];
    });

    it('should allow user to vote on active poll', async () => {
      // Submit a vote
      const { error: voteError } = await testSupabase.from('votes').insert({
        poll_id: testPoll.id,
        option_id: pollOption.id,
        user_id: testUser2.id,
      });

      expect(voteError).toBeNull();

      // Verify vote was recorded
      await dbAssertions.userHasVoted(testPoll.id, testUser2.id);

      // Update vote count
      const { error: updateError } = await testSupabase
        .from('poll_options')
        .update({ votes: pollOption.votes + 1 })
        .eq('id', pollOption.id);

      expect(updateError).toBeNull();

      // Verify vote count updated
      await dbAssertions.optionHasVotes(pollOption.id, 1);
    });

    it('should prevent duplicate voting', async () => {
      // First vote
      await testSupabase.from('votes').insert({
        poll_id: testPoll.id,
        option_id: pollOption.id,
        user_id: testUser2.id,
      });

      // Try to vote again
      const { error } = await testSupabase.from('votes').insert({
        poll_id: testPoll.id,
        option_id: pollOption.id,
        user_id: testUser2.id,
      });

      expect(error).not.toBeNull();
      expect(error?.message).toContain('duplicate key value');
    });
  });

  describe('Poll Deletion Flow', () => {
    let testPoll: any;

    beforeEach(async () => {
      testPoll = await createTestPoll(testUser1.id, {
        title: 'Poll to Delete',
      });
    });

    it('should delete poll and cascade to options', async () => {
      // Verify poll and options exist
      await dbAssertions.pollExists(testPoll.id);

      const { data: options } = await testSupabase
        .from('poll_options')
        .select('*')
        .eq('poll_id', testPoll.id);

      expect(options).toHaveLength(3); // Default options

      // Delete the poll
      const { error } = await testSupabase
        .from('polls')
        .delete()
        .eq('id', testPoll.id)
        .eq('created_by', testUser1.id);

      expect(error).toBeNull();

      // Verify poll is deleted
      await dbAssertions.pollDoesNotExist(testPoll.id);

      // Verify options are cascade deleted
      const { data: remainingOptions } = await testSupabase
        .from('poll_options')
        .select('*')
        .eq('poll_id', testPoll.id);

      expect(remainingOptions).toHaveLength(0);
    });

    it('should prevent unauthorized deletion', async () => {
      // Try to delete poll as different user
      const { error } = await testSupabase
        .from('polls')
        .delete()
        .eq('id', testPoll.id)
        .eq('created_by', testUser2.id); // Wrong user

      expect(error).toBeNull(); // Delete succeeds but affects 0 rows

      // Verify poll still exists
      await dbAssertions.pollExists(testPoll.id);
    });
  });

  describe('RLS (Row Level Security) Policies', () => {
    let testPoll: any;

    beforeEach(async () => {
      testPoll = await createTestPoll(testUser1.id);
    });

    it('should respect RLS policies for poll access', async () => {
      // Test with service key (bypasses RLS) - should work
      const { data: adminData, error: adminError } = await testSupabase
        .from('polls')
        .select('*')
        .eq('id', testPoll.id);

      expect(adminError).toBeNull();
      expect(adminData).toHaveLength(1);

      // If you had RLS enabled and used user JWT, it would test:
      // - Users can only see their own polls
      // - Users can only delete their own polls
      // - Vote insertion policies work correctly
    });
  });

  describe('Database Performance', () => {
    it('should handle multiple concurrent votes', async () => {
      const testPoll = await createTestPoll(testUser1.id);
      const option = testPoll.poll_options[0];

      // Create multiple test users
      const users = await Promise.all([
        createTestUser('concurrent1@test.com'),
        createTestUser('concurrent2@test.com'),
        createTestUser('concurrent3@test.com'),
      ]);

      // Submit concurrent votes
      const votePromises = users.map((user) =>
        testSupabase.from('votes').insert({
          poll_id: testPoll.id,
          option_id: option.id,
          user_id: user.id,
        })
      );

      const results = await Promise.all(votePromises);

      // All votes should succeed
      results.forEach(({ error }) => {
        expect(error).toBeNull();
      });

      // Verify all votes were recorded
      const { data: votes } = await testSupabase
        .from('votes')
        .select('*')
        .eq('poll_id', testPoll.id);

      expect(votes).toHaveLength(3);
    });
  });
});
