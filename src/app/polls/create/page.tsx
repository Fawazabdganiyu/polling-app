import { CreatePollForm } from '@/components/forms/create-poll-form';
import { CreatePollData } from '@/types';
import { ProtectedRoute } from '@/components/auth/protected-route';

function CreatePollContent() {
  const handleCreatePoll = async (data: CreatePollData) => {
    // TODO: Implement poll creation logic
    console.log('Creating poll:', data);

    // Here you would typically:
    // 1. Send the data to your API
    // 2. Handle success/error responses
    // 3. Redirect to the new poll or polls list
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Create New Poll</h1>
          <p className="text-gray-600 mt-2">
            Share your question with the community and gather opinions
          </p>
        </div>

        <CreatePollForm onSubmit={handleCreatePoll} />
      </div>
    </div>
  );
}

export default function CreatePollPage() {
  return (
    <ProtectedRoute>
      <CreatePollContent />
    </ProtectedRoute>
  );
}
