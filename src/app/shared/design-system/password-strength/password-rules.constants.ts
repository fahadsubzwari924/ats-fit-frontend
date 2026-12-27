export interface PasswordRule {
  id: string;
  label: string;
  test: (value: string) => boolean;
}

/** The same three rules the design system shows. Only length is enforced. */
export const PASSWORD_RULES: readonly PasswordRule[] = [
  { id: 'len', label: 'At least 8 characters', test: (v) => v.length >= 8 },
  { id: 'num', label: 'A number', test: (v) => /\d/.test(v) },
  { id: 'case', label: 'Upper and lower case letters', test: (v) => /[a-z]/.test(v) && /[A-Z]/.test(v) },
];

export const PASSWORD_MIN_LENGTH = 8;
