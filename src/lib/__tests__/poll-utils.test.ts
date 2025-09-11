import {
  validatePollData,
  calculatePollResults,
  canUserVote,
  validatePollUpdateData,
  PollOption,
} from '../poll-utils';

describe('Poll Utils - Pure Functions', () => {
  describe('validatePollData', () => {
    const createFormData = (data: Record<string, string>) => {
      const formData = new FormData();
      Object.entries(data).forEach(([key, value]) => {
        formData.append(key, value);
      });
      return formData;
    };

    it('should validate correct poll data', () => {
      const formData = createFormData({
        title: 'Test Poll',
        description: 'Test Description',
        options: JSON.stringify(['Option 1', 'Option 2', 'Option 3']),
      });

      const result = validatePollData(formData);

      expect(result).toEqual({
        title: 'Test Poll',
        description: 'Test Description',
        options: ['Option 1', 'Option 2', 'Option 3'],
      });
    });

    it('should throw error for empty title', () => {
      const formData = createFormData({
        title: '',
        options: JSON.stringify(['Option 1', 'Option 2']),
      });

      expect(() => validatePollData(formData)).toThrow(
        'Poll title is required'
      );
    });

    it('should throw error for title too short', () => {
      const formData = createFormData({
        title: 'Hi',
        options: JSON.stringify(['Option 1', 'Option 2']),
      });

      expect(() => validatePollData(formData)).toThrow(
        'Poll title must be at least 3 characters'
      );
    });

    it('should throw error for less than 2 options', () => {
      const formData = createFormData({
        title: 'Test Poll',
        options: JSON.stringify(['Option 1']),
      });

      expect(() => validatePollData(formData)).toThrow(
        'Poll must have at least 2 options'
      );
    });

    it('should throw error for duplicate options', () => {
      const formData = createFormData({
        title: 'Test Poll',
        options: JSON.stringify(['Option 1', 'Option 1', 'Option 2']),
      });

      expect(() => validatePollData(formData)).toThrow(
        'Poll options must be unique'
      );
    });

    it('should filter out empty options', () => {
      const formData = createFormData({
        title: 'Test Poll',
        options: JSON.stringify(['Option 1', '', '  ', 'Option 2', 'Option 3']),
      });

      const result = validatePollData(formData);
      expect(result.options).toEqual(['Option 1', 'Option 2', 'Option 3']);
    });
  });

  describe('calculatePollResults', () => {
    it('should calculate percentages correctly', () => {
      const options: PollOption[] = [
        { id: '1', text: 'Option 1', votes: 10 },
        { id: '2', text: 'Option 2', votes: 5 },
        { id: '3', text: 'Option 3', votes: 5 },
      ];

      const results = calculatePollResults(options);

      expect(results).toEqual([
        { id: '1', text: 'Option 1', votes: 10, percentage: 50 },
        { id: '2', text: 'Option 2', votes: 5, percentage: 25 },
        { id: '3', text: 'Option 3', votes: 5, percentage: 25 },
      ]);
    });

    it('should handle zero votes', () => {
      const options: PollOption[] = [
        { id: '1', text: 'Option 1', votes: 0 },
        { id: '2', text: 'Option 2', votes: 0 },
      ];

      const results = calculatePollResults(options);

      expect(results).toEqual([
        { id: '1', text: 'Option 1', votes: 0, percentage: 0 },
        { id: '2', text: 'Option 2', votes: 0, percentage: 0 },
      ]);
    });

    it('should round percentages properly', () => {
      const options: PollOption[] = [
        { id: '1', text: 'Option 1', votes: 1 },
        { id: '2', text: 'Option 2', votes: 1 },
        { id: '3', text: 'Option 3', votes: 1 },
      ];

      const results = calculatePollResults(options);

      expect(results.every((r) => r.percentage === 33)).toBe(true);
    });
  });

  describe('canUserVote', () => {
    const activePoll = { is_active: true, created_by: 'owner-id' };
    const inactivePoll = { is_active: false, created_by: 'owner-id' };

    it('should allow voting for eligible user', () => {
      const result = canUserVote(activePoll, 'user-id', false);
      expect(result).toEqual({ canVote: true });
    });

    it('should prevent voting without authentication', () => {
      const result = canUserVote(activePoll, null, false);
      expect(result).toEqual({
        canVote: false,
        reason: 'Authentication required',
      });
    });

    it('should prevent voting on inactive poll', () => {
      const result = canUserVote(inactivePoll, 'user-id', false);
      expect(result).toEqual({
        canVote: false,
        reason: 'Poll is no longer active',
      });
    });

    it('should prevent double voting', () => {
      const result = canUserVote(activePoll, 'user-id', true);
      expect(result).toEqual({
        canVote: false,
        reason: 'You have already voted in this poll',
      });
    });

    it('should prevent poll creator from voting', () => {
      const result = canUserVote(activePoll, 'owner-id', false);
      expect(result).toEqual({
        canVote: false,
        reason: 'You cannot vote on your own poll',
      });
    });
  });

  describe('validatePollUpdateData', () => {
    it('should validate correct update data', () => {
      const data = {
        title: 'Updated Poll',
        question: 'Updated Question',
        description: 'Updated Description',
        options: [{ id: '1', text: 'Option 1' }, { text: 'New Option' }],
        is_active: true,
      };

      const result = validatePollUpdateData(data);

      expect(result).toEqual({
        title: 'Updated Poll',
        question: 'Updated Question',
        description: 'Updated Description',
        options: [
          { id: '1', text: 'Option 1' },
          { id: undefined, text: 'New Option' },
        ],
        is_active: true,
      });
    });

    it('should throw error for empty title', () => {
      const data = {
        title: '',
        question: 'Question',
        options: [{ text: 'Option 1' }, { text: 'Option 2' }],
        is_active: true,
      };

      expect(() => validatePollUpdateData(data)).toThrow(
        'Poll title is required'
      );
    });
  });
});
