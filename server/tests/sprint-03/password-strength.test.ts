import { describe, it, expect } from 'vitest';
import {
  evaluatePasswordStrength,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  PASSWORD_RECOMMENDED_LENGTH,
} from '../../src/utils/password-strength.js';

describe('Password Strength Utility (UT-S3-03 - BR-S3-03)', () => {
  it('exposes expected length constants', () => {
    expect(PASSWORD_MIN_LENGTH).toBe(8);
    expect(PASSWORD_RECOMMENDED_LENGTH).toBe(12);
    expect(PASSWORD_MAX_LENGTH).toBe(128);
  });

  it('classifies empty, short (< 8 chars), and single-class passwords as Weak (score: 1, isAcceptable: false)', () => {
    const empty = evaluatePasswordStrength('');
    expect(empty).toEqual({
      tier: 'Weak',
      score: 1,
      classCount: 0,
      isAcceptable: false,
      criteria: {
        hasMinLength: false,
        hasRecommendedLength: false,
        hasUppercase: false,
        hasLowercase: false,
        hasDigit: false,
        hasSpecialSymbol: false,
      },
    });

    const shortAllClasses = evaluatePasswordStrength('Ab1!xyz'); // 7 chars
    expect(shortAllClasses.tier).toBe('Weak');
    expect(shortAllClasses.score).toBe(1);
    expect(shortAllClasses.classCount).toBe(4);
    expect(shortAllClasses.isAcceptable).toBe(false);

    const singleLower = evaluatePasswordStrength('abcdefgh');
    expect(singleLower.tier).toBe('Weak');
    expect(singleLower.score).toBe(1);
    expect(singleLower.classCount).toBe(1);
    expect(singleLower.isAcceptable).toBe(false);

    const singleDigits = evaluatePasswordStrength('123456789012'); // 12 chars, 1 class
    expect(singleDigits.tier).toBe('Weak');
    expect(singleDigits.score).toBe(1);
    expect(singleDigits.isAcceptable).toBe(false);
  });

  it('classifies >= 8 chars with exactly 2 classes as Fair (score: 2, isAcceptable: true)', () => {
    const lowerDigits = evaluatePasswordStrength('abcd1234');
    expect(lowerDigits.tier).toBe('Fair');
    expect(lowerDigits.score).toBe(2);
    expect(lowerDigits.classCount).toBe(2);
    expect(lowerDigits.isAcceptable).toBe(true);

    const upperLowerLong = evaluatePasswordStrength('Abcdefghijkl'); // 12 chars, 2 classes
    expect(upperLowerLong.tier).toBe('Fair');
    expect(upperLowerLong.score).toBe(2);
    expect(upperLowerLong.isAcceptable).toBe(true);
  });

  it('classifies >= 8 chars with 3 classes OR 8–11 chars with 4 classes as Good (score: 3)', () => {
    const threeClassesEight = evaluatePasswordStrength('Abcd1234');
    expect(threeClassesEight.tier).toBe('Good');
    expect(threeClassesEight.score).toBe(3);
    expect(threeClassesEight.classCount).toBe(3);
    expect(threeClassesEight.isAcceptable).toBe(true);

    const threeClassesLong = evaluatePasswordStrength('Abcd12345678'); // 12 chars, 3 classes
    expect(threeClassesLong.tier).toBe('Good');
    expect(threeClassesLong.score).toBe(3);
    expect(threeClassesLong.classCount).toBe(3);

    const fourClassesEight = evaluatePasswordStrength('Ab1!efgh'); // 8 chars, 4 classes
    expect(fourClassesEight.tier).toBe('Good');
    expect(fourClassesEight.score).toBe(3);
    expect(fourClassesEight.classCount).toBe(4);

    const fourClassesEleven = evaluatePasswordStrength('Ab1!efghijk'); // 11 chars, 4 classes
    expect(fourClassesEleven.tier).toBe('Good');
    expect(fourClassesEleven.score).toBe(3);
    expect(fourClassesEleven.classCount).toBe(4);
    expect(fourClassesEleven.criteria.hasRecommendedLength).toBe(false);
  });

  it('classifies >= 12 chars with all 4 classes as Strong (score: 4)', () => {
    const strong = evaluatePasswordStrength('NewStrongPass!26');
    expect(strong).toEqual({
      tier: 'Strong',
      score: 4,
      classCount: 4,
      isAcceptable: true,
      criteria: {
        hasMinLength: true,
        hasRecommendedLength: true,
        hasUppercase: true,
        hasLowercase: true,
        hasDigit: true,
        hasSpecialSymbol: true,
      },
    });
  });

  it('does not trim leading/trailing spaces and treats whitespace/punctuation as special symbols', () => {
    const withSpaces = evaluatePasswordStrength('  Ab12cd  '); // 10 chars, 4 classes (space = special)
    expect(withSpaces.criteria.hasSpecialSymbol).toBe(true);
    expect(withSpaces.tier).toBe('Good');

    const overMax = evaluatePasswordStrength(`Aa1!${'x'.repeat(125)}`); // 129 chars
    expect(overMax.tier).toBe('Strong');
    expect(overMax.isAcceptable).toBe(false);
  });
});
