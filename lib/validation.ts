import { z } from 'zod';

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, 'Handle must be at least 3 characters')
  .max(24, 'Handle must be 24 characters or fewer')
  .regex(/^[a-z0-9_]+$/, 'Use lowercase letters, numbers, and underscores only');

export const passwordSchema = z
  .string()
  .min(10, 'Password must be at least 10 characters')
  .max(128, 'Password must be 128 characters or fewer');

const optionalText = (max: number) =>
  z.string().trim().max(max, `Keep this to ${max} characters or fewer`).transform(value => value || null);

export const createPromiseSchema = z.object({
  promiseeUsername: usernameSchema,
  inviteCode: z
    .string()
    .trim()
    .min(10, 'Enter the one-time invite code they shared with you')
    .max(48, 'That invite code is not valid'),
  description: z
    .string()
    .trim()
    .min(8, 'Describe the promise in at least 8 characters')
    .max(180, 'Keep the promise to 180 characters or fewer'),
  successCriteria: z
    .string()
    .trim()
    .min(10, 'Make success clear in at least 10 characters')
    .max(500, 'Keep the definition of done to 500 characters or fewer'),
  whyItMatters: optionalText(300),
  supportNeeded: optionalText(300),
  changePlan: optionalText(300),
  dueAt: z.number().int().finite(),
  creatorTimeZone: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .refine(value => {
      try {
        new Intl.DateTimeFormat('en-US', { timeZone: value }).format();
        return true;
      } catch {
        return false;
      }
    }, 'Choose a valid time zone'),
  safetyAcknowledged: z.literal(true, {
    error: 'Confirm that this promise is voluntary and safe for both people',
  }),
});

export const selfOutcomeSchema = z.enum([
  'completed',
  'partly_completed',
  'unable',
  'needs_change',
  'waiting',
]);

export const perspectiveSchema = z.enum(['aligned', 'different_view']);

export const outcomeNoteSchema = z
  .string()
  .trim()
  .min(3, 'Add a short note so the other person has context')
  .max(500, 'Keep the note to 500 characters or fewer');

export const repairPlanSchema = z
  .string()
  .trim()
  .min(10, 'Share a concrete next step in at least 10 characters')
  .max(700, 'Keep the repair plan to 700 characters or fewer');

export const reportReasonSchema = z
  .string()
  .trim()
  .min(5, 'Tell us briefly what is unsafe or inappropriate')
  .max(500, 'Keep the report to 500 characters or fewer');

export function validateDueDate(dueAt: number, now = Date.now()): string | null {
  const oneHour = 60 * 60 * 1000;
  const oneYear = 365 * 24 * 60 * 60 * 1000;
  if (!Number.isFinite(dueAt)) return 'Choose a valid due date';
  if (dueAt < now + oneHour) return 'Choose a due date at least one hour away';
  if (dueAt > now + oneYear) return 'Choose a due date within the next year';
  return null;
}

export function firstZodError(error: z.ZodError): string {
  return error.issues[0]?.message || 'Check the information and try again';
}
