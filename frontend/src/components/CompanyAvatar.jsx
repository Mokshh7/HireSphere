import { useState } from 'react';
import { getInitials } from '../utils/formatters';

export default function CompanyAvatar({ company, size = 'md' }) {
  const [imgError, setImgError] = useState(false);
  const name = company?.name || 'HireSphere';
  const logo = company?.logo;

  return (
    <div className={`company-avatar company-avatar-${size}`} aria-hidden="true">
      {logo && !imgError ? (
        <img src={logo} alt={name} onError={() => setImgError(true)} />
      ) : (
        <span>{getInitials(name)}</span>
      )}
    </div>
  );
}
