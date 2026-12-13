import { redirect } from 'next/navigation';

// The old token-based reset page is retired. Password recovery now happens
// through the emailed one-time code on the login screen.
export default function RetiredResetPasswordPage() {
  redirect('/admin/login?reset=1');
}
