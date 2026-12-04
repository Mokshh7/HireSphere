export function getRoleHome(role) {
  if (role === 'recruiter') return '/recruiter/dashboard';
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'candidate') return '/candidate/dashboard';
  return '/';
}
