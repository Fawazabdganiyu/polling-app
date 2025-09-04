/**
 * Test utility to create sample polls for testing the dashboard
 * This should only be used in development
 */

import { supabase } from '@/lib/supabase-client';

export async function createSamplePolls(userId: string) {
  const samplePolls = [
    {
      title: 'Favorite Programming Language',
      question: 'What is your favorite programming language?',
      description:
        'Let us know which programming language you prefer for web development',
      created_by: userId,
      is_active: true,
      options: [
        { text: 'JavaScript', votes: 15 },
        { text: 'TypeScript', votes: 23 },
        { text: 'Python', votes: 18 },
        { text: 'Go', votes: 7 },
      ],
    },
    {
      title: 'Best Frontend Framework',
      question: 'Which frontend framework do you prefer?',
      description: 'Share your preference for frontend development',
      created_by: userId,
      is_active: true,
      options: [
        { text: 'React', votes: 32 },
        { text: 'Vue.js', votes: 21 },
        { text: 'Angular', votes: 14 },
        { text: 'Svelte', votes: 8 },
      ],
    },
    {
      title: 'Remote Work Preference',
      question: 'What is your preferred work setup?',
      description: null,
      created_by: userId,
      is_active: false,
      options: [
        { text: 'Fully Remote', votes: 45 },
        { text: 'Hybrid', votes: 30 },
        { text: 'Office-based', votes: 12 },
      ],
    },
  ];

  for (const poll of samplePolls) {
    try {
      // Create the poll
      const { data: pollData, error: pollError } = await supabase
        .from('polls')
        .insert({
          title: poll.title,
          question: poll.question,
          description: poll.description,
          created_by: poll.created_by,
          is_active: poll.is_active,
        })
        .select()
        .single();

      if (pollError) {
        console.error('Error creating poll:', pollError);
        continue;
      }

      // Create the poll options
      const optionsToInsert = poll.options.map((option) => ({
        poll_id: pollData.id,
        text: option.text,
        votes: option.votes,
      }));

      const { error: optionsError } = await supabase
        .from('poll_options')
        .insert(optionsToInsert);

      if (optionsError) {
        console.error('Error creating poll options:', optionsError);
      }

      console.log(`Created poll: ${poll.title}`);
    } catch (error) {
      console.error('Error creating sample poll:', error);
    }
  }
}
