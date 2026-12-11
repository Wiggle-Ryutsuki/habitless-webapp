export type PasswordStrengthTier = 'Weak' | 'Fair' | 'Good' | 'Strong';

export interface PasswordStrengthCriteria {
  hasMinLength: boolean;
  hasRecommendedLength: boolean;
  hasUppercase: boolean;
  hasLowercase: boolean;
  hasDigit: boolean;
  hasSpecialSymbol: boolean;
}

export interface PasswordStrengthResult {
  tier: PasswordStrengthTier;
  score: 1 | 2 | 3 | 4;
  classCount: number;
  isAcceptable: boolean;
  criteria: PasswordStrengthCriteria;
}

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_RECOMMENDED_LENGTH = 12;
export const PASSWORD_MAX_LENGTH = 128;

/**
 * Evaluates password complexity across 4 character classes and returns deterministic
 * Weak/Fair/Good/Strong classification parity for server validation (BR-S3-03).
 * Never trims password input so whitespace characters are evaluated literally.
 */
export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  const pwd = typeof password === 'string' ? password : '';

  const hasMinLength = pwd.length >= PASSWORD_MIN_LENGTH;
  const hasRecommendedLength = pwd.length >= PASSWORD_RECOMMENDED_LENGTH;
  const hasUppercase = /[A-Z]/.test(pwd);
  const hasLowercase = /[a-z]/.test(pwd);
  const hasDigit = /[0-9]/.test(pwd);
  const hasSpecialSymbol = /[^A-Za-z0-9]/.test(pwd);

  const classCount =
    Number(hasUppercase) +
    Number(hasLowercase) +
    Number(hasDigit) +
    Number(hasSpecialSymbol);

  let tier: PasswordStrengthTier;
  let score: 1 | 2 | 3 | 4;

  if (!hasMinLength || classCount < 2) {
    tier = 'Weak';
    score = 1;
  } else if (classCount === 2) {
    tier = 'Fair';
    score = 2;
  } else if (classCount === 3 || (pwd.length < PASSWORD_RECOMMENDED_LENGTH && classCount === 4)) {
    tier = 'Good';
    score = 3;
  } else {
    tier = 'Strong';
    score = 4;
  }

  return {
    tier,
    score,
    classCount,
    isAcceptable: hasMinLength && pwd.length <= PASSWORD_MAX_LENGTH && score >= 2,
    criteria: {
      hasMinLength,
      hasRecommendedLength,
      hasUppercase,
      hasLowercase,
      hasDigit,
      hasSpecialSymbol,
    },
  };
}
