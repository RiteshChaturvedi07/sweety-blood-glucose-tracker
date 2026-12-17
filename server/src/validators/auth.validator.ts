import { z } from 'zod';

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export const registerSchema = z
  .object({
    name: z
      .string({ error: 'Please enter your full name.' })
      .trim()
      .min(2, 'Full name must be at least 2 characters.')
      .max(120, 'Full name must be 120 characters or fewer.'),
    email: z
      .string({ error: 'Please enter your email address.' })
      .trim()
      .transform(normalizeEmail)
      .pipe(z.string().email('Please enter a valid email address.').max(255)),
    password: z
      .string({ error: 'Please enter a password.' })
      .min(8, 'Password must be at least 8 characters long.')
      .max(128, 'Password must be 128 characters or fewer.'),
    confirmPassword: z.string().optional(),
  })
  .refine(
    (data) => data.confirmPassword === undefined || data.password === data.confirmPassword,
    {
      message: 'Passwords do not match.',
      path: ['confirmPassword'],
    },
  );

export const loginSchema = z.object({
  email: z
    .string({ error: 'Please enter your email address.' })
    .trim()
    .transform(normalizeEmail)
    .pipe(z.string().email('Please enter a valid email address.')),
  password: z
    .string({ error: 'Please enter your password.' })
    .min(1, 'Please enter your password.'),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
