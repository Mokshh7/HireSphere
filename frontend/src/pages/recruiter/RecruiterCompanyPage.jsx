import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Building2, Globe, MapPin, Save } from 'lucide-react';
import {
  fetchMyCompany,
  registerCompany,
  updateMyCompany,
} from '../../features/recruiter/recruiterSlice';
import { useToast } from '../../context/toastContextInstance';
import CompanyAvatar from '../../components/CompanyAvatar';
import StatusBadge from '../../components/StatusBadge';
import { SkeletonRows } from '../../components/LoadingSkeleton';
import { formatDate } from '../../utils/formatters';

const blankCompany = {
  name: '',
  industry: '',
  location: '',
  website: '',
  logo: '',
  description: '',
};

export default function RecruiterCompanyPage() {
  const dispatch = useDispatch();
  const { company, companyLoading, savingCompany } = useSelector((state) => state.recruiter);

  useEffect(() => {
    dispatch(fetchMyCompany());
  }, [dispatch]);

  if (companyLoading && !company) {
    return <SkeletonRows count={3} />;
  }

  return (
    <RecruiterCompanyEditor
      key={company?._id || 'new'}
      company={company}
      savingCompany={savingCompany}
    />
  );
}

function RecruiterCompanyEditor({ company, savingCompany }) {
  const dispatch = useDispatch();
  const toast = useToast();

  const [form, setForm] = useState(() =>
    company
      ? {
          name: company.name || '',
          industry: company.industry || '',
          location: company.location || '',
          website: company.website || '',
          logo: company.logo || '',
          description: company.description || '',
        }
      : blankCompany
  );
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim() || !form.industry.trim() || !form.location.trim() || !form.description.trim()) {
      setError('Company name, industry, location, and description are required.');
      return;
    }

    const payload = {
      name: form.name.trim(),
      industry: form.industry.trim(),
      location: form.location.trim(),
      website: form.website.trim(),
      logo: form.logo.trim(),
      description: form.description.trim(),
    };

    try {
      if (company) {
        await dispatch(updateMyCompany(payload)).unwrap();
        toast.success('Company profile updated.');
      } else {
        await dispatch(registerCompany(payload)).unwrap();
        toast.success('Company registered and submitted for admin approval.');
      }
    } catch (err) {
      setError(err || 'Failed to save company.');
    }
  };

  return (
    <div className="stack-lg">
      <section className="page-header">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-line" />
            EMPLOYER IDENTITY
          </div>
          <h1>{company ? 'Company Profile' : 'Register Your Company'}</h1>
          <p className="muted-text">
            {company
              ? 'Keep your company information accurate for candidates reviewing your openings.'
              : 'Submit your organization profile for admin verification before posting jobs.'}
          </p>
        </div>
        {company && <StatusBadge status={company.status} />}
      </section>

      {company && (
        <section className="card company-preview-card">
          <CompanyAvatar company={{ name: form.name || company.name, logo: form.logo }} size="lg" />
          <div className="company-preview-info">
            <div className="company-banner-title">
              <h2>{form.name || company.name}</h2>
              <StatusBadge status={company.status} />
            </div>
            <div className="detail-chips">
              <span>
                <Building2 size={14} /> {form.industry || company.industry}
              </span>
              <span>
                <MapPin size={14} /> {form.location || company.location}
              </span>
              {(form.website || company.website) && (
                <span>
                  <Globe size={14} /> {form.website || company.website}
                </span>
              )}
            </div>
            <small className="muted-text">Registered on {formatDate(company.createdAt)}</small>
          </div>
        </section>
      )}

      <section className="card">
        <form className="form-stack" onSubmit={handleSubmit}>
          <div className="form-row-2">
            <label className="field">
              <span>Company Name *</span>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Acme Technologies"
              />
            </label>
            <label className="field">
              <span>Industry *</span>
              <input
                type="text"
                required
                value={form.industry}
                onChange={(e) => setForm({ ...form, industry: e.target.value })}
                placeholder="e.g. SaaS, FinTech, Healthcare"
              />
            </label>
          </div>

          <div className="form-row-2">
            <label className="field">
              <span>Headquarters / Location *</span>
              <input
                type="text"
                required
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="e.g. Bengaluru, India"
              />
            </label>
            <label className="field">
              <span>Website</span>
              <input
                type="url"
                value={form.website}
                onChange={(e) => setForm({ ...form, website: e.target.value })}
                placeholder="https://company.com"
              />
            </label>
          </div>

          <label className="field">
            <span>Logo Image URL (Optional)</span>
            <input
              type="url"
              value={form.logo}
              onChange={(e) => setForm({ ...form, logo: e.target.value })}
              placeholder="https://company.com/logo.png"
            />
          </label>

          <label className="field">
            <span>Company Description *</span>
            <textarea
              rows={4}
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe your company's mission, products, and team culture..."
            />
          </label>

          {error && <p className="form-error">{error}</p>}

          <div className="form-actions-end">
            <button type="submit" className="btn btn-primary" disabled={savingCompany}>
              <Save size={15} />
              {savingCompany
                ? 'Saving…'
                : company
                ? 'Update company profile'
                : 'Register company'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
