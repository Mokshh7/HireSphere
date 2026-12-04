import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { ArrowRight, Lock, Mail } from 'lucide-react';
import { clearAuthError, loginUser } from '../features/auth/authSlice';
import { getRoleHome } from '../utils/roles';
import { useToast } from '../context/toastContextInstance';

export default function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  const { user, token, loading, error } = useSelector((state) => state.auth);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    dispatch(clearAuthError());
  }, [dispatch]);

  useEffect(() => {
    if (token && user) {
      const from = location.state?.from?.pathname;
      navigate(from || getRoleHome(user.role), { replace: true });
    }
  }, [token, user, navigate, location.state]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const session = await dispatch(loginUser({ email: email.trim(), password })).unwrap();
      toast.success(`Welcome back, ${session.user.name.split(' ')[0]}!`);
      const from = location.state?.from?.pathname;
      navigate(from || getRoleHome(session.user.role), { replace: true });
    } catch {
      // handled via Redux error state
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card card">
        <div className="eyebrow">
          <span className="eyebrow-line" />
          ACCOUNT ACCESS
        </div>
        <h1>Welcome back.</h1>
        <p className="muted-text">
          Sign in to access your candidate, recruiter, or admin workspace.
        </p>

        <form className="form-stack" onSubmit={handleSubmit}>
          <label className="field">
            <span>Email address</span>
            <div className="input-with-icon">
              <Mail size={16} />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
              />
            </div>
          </label>

          <label className="field">
            <span>Password</span>
            <div className="input-with-icon">
              <Lock size={16} />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
              />
            </div>
          </label>

          {error && <p className="form-error">{error}</p>}

          <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'} <ArrowRight size={15} />
          </button>
        </form>

        <p className="auth-switch">
          New to HireSphere? <Link to="/register">Create an account</Link>
        </p>
      </div>
    </div>
  );
}
