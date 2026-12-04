import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { ArrowRight, Briefcase, Lock, Mail, User, UserCheck } from 'lucide-react';
import { clearAuthError, registerUser } from '../features/auth/authSlice';
import { getRoleHome } from '../utils/roles';
import { useToast } from '../context/toastContextInstance';

export default function RegisterPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const toast = useToast();

  const { user, token, loading, error } = useSelector((state) => state.auth);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('candidate');
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    dispatch(clearAuthError());
  }, [dispatch]);

  useEffect(() => {
    if (token && user) {
      navigate(getRoleHome(user.role), { replace: true });
    }
  }, [token, user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationError('');

    if (!name.trim()) {
      setValidationError('Full name is required.');
      return;
    }
    if (password.length < 8) {
      setValidationError('Password must be at least 8 characters.');
      return;
    }

    try {
      const session = await dispatch(
        registerUser({
          name: name.trim(),
          email: email.trim(),
          password,
          role,
        })
      ).unwrap();
      toast.success('Account created! Welcome to HireSphere.');
      navigate(getRoleHome(session.user.role), { replace: true });
    } catch {
      // handled in Redux state
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card card">
        <div className="eyebrow">
          <span className="eyebrow-line" />
          GET STARTED
        </div>
        <h1>Create your account.</h1>
        <p className="muted-text">
          Choose your workspace role to apply for positions or manage hiring for your company.
        </p>

        <form className="form-stack" onSubmit={handleSubmit}>
          <div className="field">
            <span>I am joining as</span>
            <div className="role-selector">
              <button
                type="button"
                className={`role-option ${role === 'candidate' ? 'active' : ''}`}
                onClick={() => setRole('candidate')}
              >
                <UserCheck size={18} />
                <div>
                  <strong>Candidate</strong>
                  <small>Find roles & track applications</small>
                </div>
              </button>

              <button
                type="button"
                className={`role-option ${role === 'recruiter' ? 'active' : ''}`}
                onClick={() => setRole('recruiter')}
              >
                <Briefcase size={18} />
                <div>
                  <strong>Recruiter</strong>
                  <small>Register company & hire talent</small>
                </div>
              </button>
            </div>
          </div>

          <label className="field">
            <span>Full name</span>
            <div className="input-with-icon">
              <User size={16} />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jane Doe"
                autoComplete="name"
              />
            </div>
          </label>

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
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                autoComplete="new-password"
              />
            </div>
          </label>

          {(validationError || error) && (
            <p className="form-error">{validationError || error}</p>
          )}

          <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
            {loading ? 'Creating account…' : 'Create account'} <ArrowRight size={15} />
          </button>
        </form>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
