import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Building2,
  Check,
  ExternalLink,
  Search,
  X,
} from 'lucide-react';
import {
  fetchAllCompanies,
  updateCompanyStatus,
} from '../../features/admin/adminSlice';
import { useToast } from '../../context/toastContextInstance';
import CompanyAvatar from '../../components/CompanyAvatar';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import EmptyState from '../../components/EmptyState';
import { SkeletonRows } from '../../components/LoadingSkeleton';
import { formatDate } from '../../utils/formatters';

export default function AdminCompaniesPage() {
  const dispatch = useDispatch();
  const toast = useToast();
  const { companies, companiesLoading, moderating } = useSelector((state) => state.admin);

  const [statusFilter, setStatusFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [detailCompany, setDetailCompany] = useState(null);

  useEffect(() => {
    dispatch(fetchAllCompanies());
  }, [dispatch]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return companies.filter((c) => {
      if (statusFilter && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.name?.toLowerCase().includes(q) ||
        c.industry?.toLowerCase().includes(q) ||
        c.location?.toLowerCase().includes(q) ||
        c.createdBy?.email?.toLowerCase().includes(q)
      );
    });
  }, [companies, statusFilter, searchQuery]);

  const handleStatusChange = async (company, status) => {
    try {
      await dispatch(updateCompanyStatus({ id: company._id, status })).unwrap();
      toast.success(`${company.name} marked as ${status}.`);
      if (detailCompany?._id === company._id) {
        setDetailCompany((prev) => (prev ? { ...prev, status } : prev));
      }
    } catch (err) {
      toast.error(err || 'Failed to update company status.');
    }
  };

  return (
    <div className="stack-lg">
      <section className="page-header">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-line" />
            COMPANY VERIFICATION
          </div>
          <h1>Registered Companies</h1>
          <p className="muted-text">
            Approve or reject employer accounts before they can publish job openings.
          </p>
        </div>
      </section>

      <section className="filter-bar">
        <div className="filter-pills">
          {['', 'pending', 'approved', 'rejected'].map((st) => (
            <button
              key={st || 'all'}
              type="button"
              className={`filter-pill ${statusFilter === st ? 'active' : ''}`}
              onClick={() => setStatusFilter(st)}
            >
              {st ? st.charAt(0).toUpperCase() + st.slice(1) : 'All'} (
              {st ? companies.filter((c) => c.status === st).length : companies.length})
            </button>
          ))}
        </div>

        <label className="input-with-icon filter-search">
          <Search size={15} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search company, industry, owner..."
          />
        </label>
      </section>

      {companiesLoading ? (
        <SkeletonRows count={4} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No companies found"
          description="No company registrations match your current filter."
        />
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Industry & Location</th>
                  <th>Recruiter Owner</th>
                  <th>Registered</th>
                  <th>Status</th>
                  <th className="th-right">Moderation</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((company) => (
                  <tr key={company._id}>
                    <td>
                      <div className="table-entity">
                        <CompanyAvatar company={company} size="sm" />
                        <div>
                          <button
                            type="button"
                            className="table-link-btn"
                            onClick={() => setDetailCompany(company)}
                          >
                            {company.name}
                          </button>
                          {company.website && (
                            <div className="table-sub">{company.website}</div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td>
                      <div>{company.industry}</div>
                      <div className="table-sub">{company.location}</div>
                    </td>
                    <td>
                      <div>{company.createdBy?.name || '—'}</div>
                      <div className="table-sub">{company.createdBy?.email || ''}</div>
                    </td>
                    <td>{formatDate(company.createdAt)}</td>
                    <td>
                      <StatusBadge status={company.status} />
                    </td>
                    <td className="td-right">
                      <div className="table-actions">
                        {company.status !== 'approved' && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={moderating}
                            onClick={() => handleStatusChange(company, 'approved')}
                          >
                            <Check size={13} /> Approve
                          </button>
                        )}
                        {company.status !== 'rejected' && (
                          <button
                            type="button"
                            className="btn btn-danger-ghost btn-sm"
                            disabled={moderating}
                            onClick={() => handleStatusChange(company, 'rejected')}
                          >
                            <X size={13} /> Reject
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        isOpen={Boolean(detailCompany)}
        onClose={() => setDetailCompany(null)}
        title={detailCompany?.name || 'Company Details'}
        subtitle={`${detailCompany?.industry || ''} · ${detailCompany?.location || ''}`}
      >
        {detailCompany && (
          <div className="stack-md">
            <div className="detail-status-banner">
              <span>Verification Status</span>
              <StatusBadge status={detailCompany.status} />
            </div>

            <div className="subbox">
              <strong>Description</strong>
              <p className="prose">{detailCompany.description}</p>
            </div>

            <dl className="fact-list">
              <div>
                <dt>Owner</dt>
                <dd>
                  {detailCompany.createdBy?.name} ({detailCompany.createdBy?.email})
                </dd>
              </div>
              <div>
                <dt>Website</dt>
                <dd>
                  {detailCompany.website ? (
                    <a
                      href={
                        detailCompany.website.startsWith('http')
                          ? detailCompany.website
                          : `https://${detailCompany.website}`
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="external-link"
                    >
                      {detailCompany.website} <ExternalLink size={12} />
                    </a>
                  ) : (
                    'Not provided'
                  )}
                </dd>
              </div>
            </dl>

            <div className="modal-actions">
              {detailCompany.status !== 'rejected' && (
                <button
                  type="button"
                  className="btn btn-danger-ghost"
                  disabled={moderating}
                  onClick={() => handleStatusChange(detailCompany, 'rejected')}
                >
                  Reject
                </button>
              )}
              {detailCompany.status !== 'approved' && (
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={moderating}
                  onClick={() => handleStatusChange(detailCompany, 'approved')}
                >
                  Approve company
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
