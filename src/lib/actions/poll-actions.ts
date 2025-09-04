'use server';

import { createServerComponentClient } from '@/lib/supabase';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

export interface PollWithOptions {
  id: string;
  title: string;
  question: string;
  description?: string | null;
  created_by: string;
  is_active: boolean;
  created_at: string;
  poll_options: {
    id: string;
    text: string;
    votes: number;
  }[];
}

export async function createPoll(formData: FormData) {
  try {
    const supabase = await createServerComponentClient();
    const title = formData.get('title') as string;
    const description = formData.get('description') as string;
    const options = JSON.parse(formData.get('options') as string) as string[];

    // Get the current user
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();
    if (userError || !user) {
      throw new Error('Authentication required');
    }

    // Create the poll
    const { data, error } = await supabase
      .from('polls')
      .insert({
        title,
        description,
        created_by: user.id,
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating poll:', error);
      throw new Error('Failed to create poll');
    }

    // Create poll options
    const optionInserts = options.map((option) => ({
      poll_id: data.id,
      text: option,
      votes: 0,
    }));

    const { error: optionsError } = await supabase
      .from('poll_options')
      .insert(optionInserts);

    if (optionsError) {
      console.error('Error creating poll options:', optionsError);
      throw new Error('Failed to create poll options');
    }

    revalidatePath('/dashboard');
    redirect(`/polls/${data.id}`);
  } catch (error) {
    console.error('Error in createPoll:', error);
    throw error;
  }
}

export async function getPolls() {
  try {
    const supabase = await createServerComponentClient();
    const { data, error } = await supabase
      .from('polls')
      .select(
        `
        *,
        poll_options(*),
        _count:votes(count)
      `
      )
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching polls:', error);
      throw new Error('Failed to fetch polls');
    }

    return data || [];
  } catch (error) {
    console.error('Error in getPolls:', error);
    throw new Error('Failed to fetch polls');
  }
}

export async function getUserPolls(userId: string): Promise<PollWithOptions[]> {
  const supabase = await createServerComponentClient();
  const { data, error } = await supabase
    .from('polls')
    .select(
      `
      id,
      title,
      question,
      description,
      created_by,
      is_active,
      created_at,
      poll_options(id, text, votes)
    `
    )
    .eq('created_by', userId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching user polls:', error);
    throw new Error('Failed to fetch user polls');
  }

  return data || [];
}

export async function getPollById(id: string): Promise<PollWithOptions | null> {
  const supabase = await createServerComponentClient();
  const { data, error } = await supabase
    .from('polls')
    .select(
      `
      id,
      title,
      question,
      description,
      created_by,
      is_active,
      created_at,
      poll_options(id, text, votes)
    `
    )
    .eq('id', id)
    .single();

  if (error) {
    console.error('Error fetching poll:', error);
    return null;
  }

  return data;
}

export async function deletePoll(pollId: string, userId: string) {
  try {
    const supabase = await createServerComponentClient();
    // First verify the poll belongs to the user
    const { data: poll, error: fetchError } = await supabase
      .from('polls')
      .select('created_by')
      .eq('id', pollId)
      .single();

    if (fetchError) {
      console.error('Error fetching poll for deletion:', fetchError);
      throw new Error(`Failed to find poll: ${fetchError.message}`);
    }

    if (!poll) {
      throw new Error('Poll not found');
    }

    if (poll.created_by !== userId) {
      throw new Error('Unauthorized: You can only delete your own polls');
    }

    // Delete the poll (cascade will handle poll_options and votes)
    const { error } = await supabase
      .from('polls')
      .delete()
      .eq('id', pollId)
      .eq('created_by', userId); // Add this for extra security

    if (error) {
      console.error('Error deleting poll:', error);
      throw new Error(`Failed to delete poll: ${error.message}`);
    }

    revalidatePath('/dashboard');
    return { success: true };
  } catch (error) {
    console.error('Error in deletePoll:', error);
    throw error;
  }
}

export async function updatePoll(
  pollId: string,
  userId: string,
  data: {
    title: string;
    question: string;
    description?: string;
    options: { id?: string; text: string }[];
    is_active: boolean;
  }
) {
  const supabase = await createServerComponentClient();
  // First verify the poll belongs to the user
  const { data: poll, error: fetchError } = await supabase
    .from('polls')
    .select('created_by')
    .eq('id', pollId)
    .single();

  if (fetchError || !poll) {
    throw new Error('Poll not found');
  }

  if (poll.created_by !== userId) {
    throw new Error('Unauthorized: You can only edit your own polls');
  }

  // Update the poll
  const { error: updateError } = await supabase
    .from('polls')
    .update({
      title: data.title,
      question: data.question,
      description: data.description,
      is_active: data.is_active,
      updated_at: new Date().toISOString(),
    })
    .eq('id', pollId);

  if (updateError) {
    console.error('Error updating poll:', updateError);
    throw new Error('Failed to update poll');
  }

  // Handle poll options updates
  // Get existing options
  const { data: existingOptions, error: optionsError } = await supabase
    .from('poll_options')
    .select('id, text')
    .eq('poll_id', pollId);

  if (optionsError) {
    console.error('Error fetching existing options:', optionsError);
    throw new Error('Failed to fetch existing options');
  }

  const existingOptionIds =
    existingOptions?.map((opt: { id: string }) => opt.id) || [];
  const updatedOptionIds = data.options
    .filter((opt) => opt.id)
    .map((opt) => opt.id!);

  // Delete options that are no longer present
  const optionsToDelete = existingOptionIds.filter(
    (id: string) => !updatedOptionIds.includes(id)
  );
  if (optionsToDelete.length > 0) {
    const { error: deleteError } = await supabase
      .from('poll_options')
      .delete()
      .in('id', optionsToDelete);

    if (deleteError) {
      console.error('Error deleting options:', deleteError);
      throw new Error('Failed to delete options');
    }
  }

  // Update existing options and create new ones
  for (const option of data.options) {
    if (option.id) {
      // Update existing option
      const { error } = await supabase
        .from('poll_options')
        .update({ text: option.text })
        .eq('id', option.id);

      if (error) {
        console.error('Error updating option:', error);
        throw new Error('Failed to update option');
      }
    } else {
      // Create new option
      const { error } = await supabase.from('poll_options').insert({
        poll_id: pollId,
        text: option.text,
        votes: 0,
      });

      if (error) {
        console.error('Error creating option:', error);
        throw new Error('Failed to create option');
      }
    }
  }

  revalidatePath('/dashboard');
  revalidatePath(`/polls/${pollId}`);
  redirect('/dashboard');
}

export async function checkUserVote(
  pollId: string,
  userId?: string
): Promise<boolean> {
  try {
    const supabase = await createServerComponentClient();

    // If userId is not provided, get from session
    let currentUserId = userId;
    if (!currentUserId) {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();
      if (userError || !user) {
        return false;
      }
      currentUserId = user.id;
    }

    const { data, error } = await supabase
      .from('votes')
      .select('id')
      .eq('poll_id', pollId)
      .eq('user_id', currentUserId)
      .single();

    if (error && error.code !== 'PGRST116') {
      // PGRST116 means no rows found
      console.error('Error checking user vote:', error);
      return false;
    }

    return !!data;
  } catch (error) {
    console.error('Error in checkUserVote:', error);
    return false;
  }
}

export async function submitVote(pollId: string, optionId: string) {
  try {
    const supabase = await createServerComponentClient();

    // Get the current user
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();
    if (userError || !user) {
      throw new Error('Authentication required');
    }

    // Verify the poll is active and exists
    const { data: poll, error: pollError } = await supabase
      .from('polls')
      .select('is_active')
      .eq('id', pollId)
      .single();

    if (pollError || !poll) {
      throw new Error('Poll not found');
    }

    if (!poll.is_active) {
      throw new Error('This poll is no longer active');
    }

    // Check if user has already voted
    const hasVoted = await checkUserVote(pollId, user.id);
    if (hasVoted) {
      throw new Error('You have already voted in this poll');
    }

    // Submit the vote
    const { error: voteError } = await supabase.from('votes').insert({
      poll_id: pollId,
      option_id: optionId,
      user_id: user.id,
    });

    if (voteError) {
      console.error('Error submitting vote:', voteError);
      throw new Error('Failed to submit vote');
    }

    // Update the option vote count
    const { data: option, error: optionFetchError } = await supabase
      .from('poll_options')
      .select('votes')
      .eq('id', optionId)
      .single();

    if (optionFetchError || !option) {
      console.error('Error fetching option:', optionFetchError);
      throw new Error('Failed to update vote count');
    }

    const { error: updateError } = await supabase
      .from('poll_options')
      .update({ votes: option.votes + 1 })
      .eq('id', optionId);

    if (updateError) {
      console.error('Error updating vote count:', updateError);
      throw new Error('Failed to update vote count');
    }

    // Revalidate the poll page to show updated results
    revalidatePath(`/polls/${pollId}`);

    return { success: true };
  } catch (error) {
    console.error('Error in submitVote:', error);
    throw error;
  }
}
