/**
 * Validation Service
 * Centralized input validation logic
 */

export class ValidationError extends Error {
  constructor(message: string, public field?: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class ValidationService {
  /**
   * Validate poll ID
   */
  static validatePollId(pollId: string): void {
    if (!pollId?.trim()) {
      throw new ValidationError('Poll ID is required', 'pollId');
    }
  }

  /**
   * Validate user ID
   */
  static validateUserId(userId: string): void {
    if (!userId?.trim()) {
      throw new ValidationError('User ID is required', 'userId');
    }
  }

  /**
   * Validate option ID
   */
  static validateOptionId(optionId: string): void {
    if (!optionId?.trim()) {
      throw new ValidationError('Option ID is required', 'optionId');
    }
  }

  /**
   * Validate poll update data
   */
  static validateUpdatePollData(data: {
    title: string;
    question: string;
    description?: string;
    options: { id?: string; text: string }[];
    is_active: boolean;
  }): void {
    if (!data.title?.trim()) {
      throw new ValidationError('Poll title is required', 'title');
    }

    if (data.title.trim().length < 3) {
      throw new ValidationError(
        'Poll title must be at least 3 characters',
        'title'
      );
    }

    if (data.title.trim().length > 100) {
      throw new ValidationError(
        'Poll title must be less than 100 characters',
        'title'
      );
    }

    if (!data.question?.trim()) {
      throw new ValidationError('Poll question is required', 'question');
    }

    if (!Array.isArray(data.options) || data.options.length < 2) {
      throw new ValidationError('At least 2 options are required', 'options');
    }

    // Validate each option
    data.options.forEach((option, index) => {
      if (!option.text?.trim()) {
        throw new ValidationError(
          `Option ${index + 1} text is required`,
          `options.${index}.text`
        );
      }

      if (option.text.trim().length > 200) {
        throw new ValidationError(
          `Option ${index + 1} text is too long`,
          `options.${index}.text`
        );
      }
    });

    // Check for duplicate options
    const optionTexts = data.options.map((opt) =>
      opt.text.trim().toLowerCase()
    );
    const uniqueTexts = new Set(optionTexts);
    if (optionTexts.length !== uniqueTexts.size) {
      throw new ValidationError('Options must be unique', 'options');
    }
  }

  /**
   * Validate email format
   */
  static validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  /**
   * Sanitize string input
   */
  static sanitizeString(input: string): string {
    return input.trim().replace(/\s+/g, ' ');
  }

  /**
   * Validate array of IDs (UUIDs)
   */
  static validateIds(ids: string[]): void {
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    for (const id of ids) {
      if (!uuidRegex.test(id)) {
        throw new ValidationError(`Invalid ID format: ${id}`, 'id');
      }
    }
  }
}
