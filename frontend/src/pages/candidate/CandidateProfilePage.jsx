import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Award,
  Briefcase,
  Download,
  Eye,
  FileText,
  FolderGit2,
  GraduationCap,
  Plus,
  Save,
  Trash2,
  Trophy,
  Upload,
  User,
  X,
} from 'lucide-react';
import {
  deleteResume,
  fetchMyProfile,
  updateMyProfile,
  uploadResume,
} from '../../features/candidate/candidateSlice';
import {
  candidateAPI,
  previewBlobInNewTab,
  triggerBlobDownload,
} from '../../services/api';
import { useToast } from '../../context/toastContextInstance';
import { SkeletonRows } from '../../components/LoadingSkeleton';
import { formatDate, formatDateInput, formatFileSize } from '../../utils/formatters';

const emptyPersonal = {
  phone: '',
  headline: '',
  summary: '',
  location: '',
  profilePicture: '',
  linkedin: '',
  github: '',
  portfolio: '',
};

const emptyEducation = {
  institution: '',
  degree: '',
  fieldOfStudy: '',
  startDate: '',
  endDate: '',
  grade: '',
};

const emptyExperience = {
  company: '',
  position: '',
  employmentType: 'full-time',
  location: '',
  startDate: '',
  endDate: '',
  currentlyWorking: false,
  description: '',
};

const emptyCertification = {
  name: '',
  issuingOrganization: '',
  issueDate: '',
  credentialUrl: '',
};

const emptyProject = {
  title: '',
  description: '',
  technologies: '',
  projectUrl: '',
};

export default function CandidateProfilePage() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const {
    profile,
    completionPercentage,
    profileLoading,
    savingProfile,
    uploadingResume,
  } = useSelector((state) => state.candidate);

  useEffect(() => {
    dispatch(fetchMyProfile());
  }, [dispatch]);

  if (profileLoading && !profile) {
    return <SkeletonRows count={5} />;
  }

  return (
    <CandidateProfileEditor
      key={profile?.updatedAt || profile?._id || 'new'}
      user={user}
      profile={profile}
      completionPercentage={completionPercentage}
      savingProfile={savingProfile}
      uploadingResume={uploadingResume}
    />
  );
}

function CandidateProfileEditor({
  user,
  profile,
  completionPercentage,
  savingProfile,
  uploadingResume,
}) {
  const dispatch = useDispatch();
  const toast = useToast();

  const [personalInfo, setPersonalInfo] = useState(() => ({
    ...emptyPersonal,
    ...(profile?.personalInfo || {}),
  }));
  const [skills, setSkills] = useState(() => profile?.skills || []);
  const [skillInput, setSkillInput] = useState('');
  const [education, setEducation] = useState(() => profile?.education || []);
  const [eduDraft, setEduDraft] = useState(emptyEducation);
  const [experience, setExperience] = useState(() => profile?.experience || []);
  const [expDraft, setExpDraft] = useState(emptyExperience);
  const [certifications, setCertifications] = useState(() => profile?.certifications || []);
  const [certDraft, setCertDraft] = useState(emptyCertification);
  const [projects, setProjects] = useState(() => profile?.projects || []);
  const [projDraft, setProjDraft] = useState(emptyProject);
  const [achievements, setAchievements] = useState(() => profile?.achievements || []);
  const [achInput, setAchInput] = useState('');

  const saveSection = async (payload, successMsg) => {
    try {
      await dispatch(updateMyProfile(payload)).unwrap();
      toast.success(successMsg);
    } catch (err) {
      toast.error(err || 'Failed to update profile.');
    }
  };

  const handleSavePersonal = (e) => {
    e.preventDefault();
    saveSection({ personalInfo }, 'Personal information saved.');
  };

  const handleAddSkill = () => {
    const tokens = skillInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (tokens.length === 0) return;
    const merged = Array.from(new Set([...skills, ...tokens]));
    setSkills(merged);
    setSkillInput('');
    saveSection({ skills: merged }, 'Skills updated.');
  };

  const handleRemoveSkill = (skillToRemove) => {
    const next = skills.filter((s) => s !== skillToRemove);
    setSkills(next);
    saveSection({ skills: next }, 'Skill removed.');
  };

  const handleAddExperience = (e) => {
    e.preventDefault();
    if (!expDraft.company.trim() || !expDraft.position.trim()) {
      toast.error('Company and position are required.');
      return;
    }
    const item = {
      ...expDraft,
      company: expDraft.company.trim(),
      position: expDraft.position.trim(),
      startDate: expDraft.startDate || undefined,
      endDate: expDraft.currentlyWorking ? undefined : expDraft.endDate || undefined,
    };
    const next = [item, ...experience];
    setExperience(next);
    setExpDraft(emptyExperience);
    saveSection({ experience: next }, 'Work experience added.');
  };

  const handleRemoveExperience = (idx) => {
    const next = experience.filter((_, i) => i !== idx);
    setExperience(next);
    saveSection({ experience: next }, 'Experience removed.');
  };

  const handleAddEducation = (e) => {
    e.preventDefault();
    if (!eduDraft.institution.trim() || !eduDraft.degree.trim()) {
      toast.error('Institution and degree are required.');
      return;
    }
    const item = {
      ...eduDraft,
      institution: eduDraft.institution.trim(),
      degree: eduDraft.degree.trim(),
      startDate: eduDraft.startDate || undefined,
      endDate: eduDraft.endDate || undefined,
    };
    const next = [item, ...education];
    setEducation(next);
    setEduDraft(emptyEducation);
    saveSection({ education: next }, 'Education added.');
  };

  const handleRemoveEducation = (idx) => {
    const next = education.filter((_, i) => i !== idx);
    setEducation(next);
    saveSection({ education: next }, 'Education entry removed.');
  };

  const handleAddProject = (e) => {
    e.preventDefault();
    if (!projDraft.title.trim()) {
      toast.error('Project title is required.');
      return;
    }
    const item = {
      title: projDraft.title.trim(),
      description: projDraft.description.trim(),
      technologies: projDraft.technologies
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      projectUrl: projDraft.projectUrl.trim(),
    };
    const next = [item, ...projects];
    setProjects(next);
    setProjDraft(emptyProject);
    saveSection({ projects: next }, 'Project added.');
  };

  const handleRemoveProject = (idx) => {
    const next = projects.filter((_, i) => i !== idx);
    setProjects(next);
    saveSection({ projects: next }, 'Project removed.');
  };

  const handleAddCertification = (e) => {
    e.preventDefault();
    if (!certDraft.name.trim()) {
      toast.error('Certification name is required.');
      return;
    }
    const item = {
      ...certDraft,
      name: certDraft.name.trim(),
      issueDate: certDraft.issueDate || undefined,
    };
    const next = [item, ...certifications];
    setCertifications(next);
    setCertDraft(emptyCertification);
    saveSection({ certifications: next }, 'Certification added.');
  };

  const handleRemoveCertification = (idx) => {
    const next = certifications.filter((_, i) => i !== idx);
    setCertifications(next);
    saveSection({ certifications: next }, 'Certification removed.');
  };

  const handleAddAchievement = () => {
    if (!achInput.trim()) return;
    const next = [...achievements, achInput.trim()];
    setAchievements(next);
    setAchInput('');
    saveSection({ achievements: next }, 'Achievement added.');
  };

  const handleRemoveAchievement = (idx) => {
    const next = achievements.filter((_, i) => i !== idx);
    setAchievements(next);
    saveSection({ achievements: next }, 'Achievement removed.');
  };

  const handleResumeUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Only PDF files are allowed.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Resume cannot exceed 5 MB.');
      return;
    }
    try {
      await dispatch(uploadResume(file)).unwrap();
      dispatch(fetchMyProfile());
      toast.success('Resume uploaded successfully.');
    } catch (err) {
      toast.error(err || 'Resume upload failed.');
    }
  };

  const handleDownloadResume = async (preview = false) => {
    try {
      const blob = await candidateAPI.downloadResumeBlob();
      if (preview) {
        previewBlobInNewTab(blob);
      } else {
        triggerBlobDownload(blob, profile?.resume?.originalName || 'resume.pdf');
      }
    } catch (err) {
      toast.error(err.message || 'Could not download resume.');
    }
  };

  const handleDeleteResume = async () => {
    try {
      await dispatch(deleteResume()).unwrap();
      toast.info('Resume removed from your profile.');
    } catch (err) {
      toast.error(err || 'Failed to delete resume.');
    }
  };

  return (
    <div className="stack-lg">
      <section className="page-header">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-line" />
            CANDIDATE PROFILE
          </div>
          <h1>{user?.name || 'Your Profile'}</h1>
          <p className="muted-text">
            Manage your professional details, portfolio links, skills, and PDF resume.
          </p>
        </div>
        <div className="completion-badge-box">
          <div>
            <small>Profile strength</small>
            <strong>{completionPercentage}% complete</strong>
          </div>
          <div className="progress-track progress-sm">
            <div className="progress-fill" style={{ width: `${completionPercentage}%` }} />
          </div>
        </div>
      </section>

      {/* Resume Manager */}
      <section className="card stack-md">
        <div className="section-head">
          <div>
            <h2 className="card-title">
              <FileText size={17} /> Resume (PDF)
            </h2>
            <p className="muted-text">
              Saved resumes can be reused across job applications. Maximum file size: 5 MB.
            </p>
          </div>
          <label className="btn btn-primary btn-sm upload-btn">
            <Upload size={14} />
            {uploadingResume
              ? 'Uploading…'
              : profile?.resume?.originalName
              ? 'Replace PDF'
              : 'Upload PDF'}
            <input
              type="file"
              accept="application/pdf,.pdf"
              onChange={handleResumeUpload}
              disabled={uploadingResume}
            />
          </label>
        </div>

        {profile?.resume?.originalName ? (
          <div className="resume-bar">
            <div className="resume-bar-info">
              <FileText size={20} />
              <div>
                <strong>{profile.resume.originalName}</strong>
                <small>
                  {formatFileSize(profile.resume.size)} · Uploaded{' '}
                  {formatDate(profile.resume.uploadedAt)}
                </small>
              </div>
            </div>
            <div className="resume-bar-actions">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => handleDownloadResume(true)}
              >
                <Eye size={14} /> Preview
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => handleDownloadResume(false)}
              >
                <Download size={14} /> Download
              </button>
              <button
                type="button"
                className="btn btn-danger-ghost btn-sm"
                onClick={handleDeleteResume}
              >
                <Trash2 size={14} /> Delete
              </button>
            </div>
          </div>
        ) : (
          <div className="compact-empty">
            <FileText size={20} />
            <p>No resume uploaded yet. Upload a PDF resume to speed up job applications.</p>
          </div>
        )}
      </section>

      {/* Personal Info */}
      <section className="card stack-md">
        <h2 className="card-title">
          <User size={17} /> Personal Information & Links
        </h2>
        <form className="form-stack" onSubmit={handleSavePersonal}>
          <div className="form-row-2">
            <label className="field">
              <span>Professional Headline</span>
              <input
                type="text"
                value={personalInfo.headline}
                onChange={(e) => setPersonalInfo({ ...personalInfo, headline: e.target.value })}
                placeholder="e.g. Full-Stack MERN Developer"
              />
            </label>
            <label className="field">
              <span>Location</span>
              <input
                type="text"
                value={personalInfo.location}
                onChange={(e) => setPersonalInfo({ ...personalInfo, location: e.target.value })}
                placeholder="e.g. Bengaluru, India"
              />
            </label>
          </div>

          <div className="form-row-2">
            <label className="field">
              <span>Phone Number</span>
              <input
                type="tel"
                value={personalInfo.phone}
                onChange={(e) => setPersonalInfo({ ...personalInfo, phone: e.target.value })}
                placeholder="+91 98765 43210"
              />
            </label>
            <label className="field">
              <span>Profile Picture URL</span>
              <input
                type="url"
                value={personalInfo.profilePicture}
                onChange={(e) =>
                  setPersonalInfo({ ...personalInfo, profilePicture: e.target.value })
                }
                placeholder="https://..."
              />
            </label>
          </div>

          <label className="field">
            <span>About / Professional Summary</span>
            <textarea
              rows={3}
              value={personalInfo.summary}
              onChange={(e) => setPersonalInfo({ ...personalInfo, summary: e.target.value })}
              placeholder="Summarize your background, key strengths, and the roles you are targeting..."
            />
          </label>

          <div className="form-row-3">
            <label className="field">
              <span>LinkedIn URL</span>
              <input
                type="url"
                value={personalInfo.linkedin}
                onChange={(e) => setPersonalInfo({ ...personalInfo, linkedin: e.target.value })}
                placeholder="https://linkedin.com/in/..."
              />
            </label>
            <label className="field">
              <span>GitHub URL</span>
              <input
                type="url"
                value={personalInfo.github}
                onChange={(e) => setPersonalInfo({ ...personalInfo, github: e.target.value })}
                placeholder="https://github.com/..."
              />
            </label>
            <label className="field">
              <span>Portfolio URL</span>
              <input
                type="url"
                value={personalInfo.portfolio}
                onChange={(e) => setPersonalInfo({ ...personalInfo, portfolio: e.target.value })}
                placeholder="https://yoursite.com"
              />
            </label>
          </div>

          <div className="form-actions-end">
            <button type="submit" className="btn btn-primary btn-sm" disabled={savingProfile}>
              <Save size={14} /> {savingProfile ? 'Saving…' : 'Save personal info'}
            </button>
          </div>
        </form>
      </section>

      {/* Skills */}
      <section className="card stack-md">
        <h2 className="card-title">Skills</h2>
        <div className="inline-add-row">
          <input
            type="text"
            value={skillInput}
            onChange={(e) => setSkillInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddSkill();
              }
            }}
            placeholder="Add skills separated by commas (e.g. React, Node.js, MongoDB)"
          />
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleAddSkill}>
            <Plus size={14} /> Add
          </button>
        </div>

        {skills.length > 0 ? (
          <div className="tag-list">
            {skills.map((skill) => (
              <span key={skill} className="tag tag-removable">
                {skill}
                <button
                  type="button"
                  onClick={() => handleRemoveSkill(skill)}
                  aria-label={`Remove ${skill}`}
                >
                  <X size={12} />
                </button>
              </span>
            ))}
          </div>
        ) : (
          <p className="muted-text">No skills added yet. Adding skills enables job skill matching.</p>
        )}
      </section>

      {/* Work Experience */}
      <section className="card stack-md">
        <h2 className="card-title">
          <Briefcase size={17} /> Work Experience
        </h2>

        {experience.length > 0 && (
          <div className="entry-list">
            {experience.map((exp, idx) => (
              <div key={exp._id || idx} className="entry-card">
                <div className="entry-card-head">
                  <div>
                    <strong>{exp.position}</strong>
                    <span>
                      {exp.company}
                      {exp.employmentType ? ` · ${exp.employmentType}` : ''}
                      {exp.location ? ` · ${exp.location}` : ''}
                    </span>
                    <small>
                      {formatDate(exp.startDate)} —{' '}
                      {exp.currentlyWorking ? 'Present' : formatDate(exp.endDate)}
                    </small>
                  </div>
                  <button
                    type="button"
                    className="icon-btn danger"
                    onClick={() => handleRemoveExperience(idx)}
                    aria-label="Remove experience"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
                {exp.description && <p className="entry-desc">{exp.description}</p>}
              </div>
            ))}
          </div>
        )}

        <form className="subform" onSubmit={handleAddExperience}>
          <strong className="subform-title">Add Experience</strong>
          <div className="form-row-2">
            <label className="field">
              <span>Role / Position *</span>
              <input
                type="text"
                value={expDraft.position}
                onChange={(e) => setExpDraft({ ...expDraft, position: e.target.value })}
                placeholder="Software Engineer"
              />
            </label>
            <label className="field">
              <span>Company *</span>
              <input
                type="text"
                value={expDraft.company}
                onChange={(e) => setExpDraft({ ...expDraft, company: e.target.value })}
                placeholder="Acme Corp"
              />
            </label>
          </div>
          <div className="form-row-3">
            <label className="field">
              <span>Employment Type</span>
              <select
                value={expDraft.employmentType}
                onChange={(e) => setExpDraft({ ...expDraft, employmentType: e.target.value })}
              >
                <option value="full-time">Full-time</option>
                <option value="part-time">Part-time</option>
                <option value="internship">Internship</option>
                <option value="contract">Contract</option>
              </select>
            </label>
            <label className="field">
              <span>Start Date</span>
              <input
                type="date"
                value={formatDateInput(expDraft.startDate)}
                onChange={(e) => setExpDraft({ ...expDraft, startDate: e.target.value })}
              />
            </label>
            <label className="field">
              <span>End Date</span>
              <input
                type="date"
                disabled={expDraft.currentlyWorking}
                value={expDraft.currentlyWorking ? '' : formatDateInput(expDraft.endDate)}
                onChange={(e) => setExpDraft({ ...expDraft, endDate: e.target.value })}
              />
            </label>
          </div>
          <div className="form-row-2">
            <label className="field">
              <span>Location</span>
              <input
                type="text"
                value={expDraft.location}
                onChange={(e) => setExpDraft({ ...expDraft, location: e.target.value })}
                placeholder="Remote / Bengaluru"
              />
            </label>
            <label className="checkbox-field">
              <input
                type="checkbox"
                checked={expDraft.currentlyWorking}
                onChange={(e) =>
                  setExpDraft({ ...expDraft, currentlyWorking: e.target.checked })
                }
              />
              <span>I currently work here</span>
            </label>
          </div>
          <label className="field">
            <span>Description</span>
            <textarea
              rows={2}
              value={expDraft.description}
              onChange={(e) => setExpDraft({ ...expDraft, description: e.target.value })}
              placeholder="Key projects, impact, and technologies used..."
            />
          </label>
          <div className="form-actions-end">
            <button type="submit" className="btn btn-secondary btn-sm" disabled={savingProfile}>
              <Plus size={14} /> Add experience
            </button>
          </div>
        </form>
      </section>

      {/* Education */}
      <section className="card stack-md">
        <h2 className="card-title">
          <GraduationCap size={17} /> Education
        </h2>

        {education.length > 0 && (
          <div className="entry-list">
            {education.map((edu, idx) => (
              <div key={edu._id || idx} className="entry-card">
                <div className="entry-card-head">
                  <div>
                    <strong>
                      {edu.degree}
                      {edu.fieldOfStudy ? ` in ${edu.fieldOfStudy}` : ''}
                    </strong>
                    <span>
                      {edu.institution}
                      {edu.grade ? ` · Grade: ${edu.grade}` : ''}
                    </span>
                    <small>
                      {formatDate(edu.startDate)} — {formatDate(edu.endDate)}
                    </small>
                  </div>
                  <button
                    type="button"
                    className="icon-btn danger"
                    onClick={() => handleRemoveEducation(idx)}
                    aria-label="Remove education"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <form className="subform" onSubmit={handleAddEducation}>
          <strong className="subform-title">Add Education</strong>
          <div className="form-row-2">
            <label className="field">
              <span>Institution *</span>
              <input
                type="text"
                value={eduDraft.institution}
                onChange={(e) => setEduDraft({ ...eduDraft, institution: e.target.value })}
                placeholder="University / Institute"
              />
            </label>
            <label className="field">
              <span>Degree *</span>
              <input
                type="text"
                value={eduDraft.degree}
                onChange={(e) => setEduDraft({ ...eduDraft, degree: e.target.value })}
                placeholder="B.Tech / B.Sc / MBA"
              />
            </label>
          </div>
          <div className="form-row-3">
            <label className="field">
              <span>Field of Study</span>
              <input
                type="text"
                value={eduDraft.fieldOfStudy}
                onChange={(e) => setEduDraft({ ...eduDraft, fieldOfStudy: e.target.value })}
                placeholder="Computer Science"
              />
            </label>
            <label className="field">
              <span>Start Date</span>
              <input
                type="date"
                value={formatDateInput(eduDraft.startDate)}
                onChange={(e) => setEduDraft({ ...eduDraft, startDate: e.target.value })}
              />
            </label>
            <label className="field">
              <span>End Date</span>
              <input
                type="date"
                value={formatDateInput(eduDraft.endDate)}
                onChange={(e) => setEduDraft({ ...eduDraft, endDate: e.target.value })}
              />
            </label>
          </div>
          <label className="field">
            <span>Grade / CGPA</span>
            <input
              type="text"
              value={eduDraft.grade}
              onChange={(e) => setEduDraft({ ...eduDraft, grade: e.target.value })}
              placeholder="e.g. 8.9 CGPA"
            />
          </label>
          <div className="form-actions-end">
            <button type="submit" className="btn btn-secondary btn-sm" disabled={savingProfile}>
              <Plus size={14} /> Add education
            </button>
          </div>
        </form>
      </section>

      {/* Projects & Certifications */}
      <div className="dashboard-two-col">
        <section className="card stack-md">
          <h2 className="card-title">
            <FolderGit2 size={17} /> Projects
          </h2>
          {projects.length > 0 && (
            <div className="entry-list">
              {projects.map((proj, idx) => (
                <div key={proj._id || idx} className="entry-card">
                  <div className="entry-card-head">
                    <div>
                      <strong>{proj.title}</strong>
                      {proj.technologies?.length > 0 && (
                        <span>{proj.technologies.join(' · ')}</span>
                      )}
                      {proj.projectUrl && (
                        <small>
                          <a href={proj.projectUrl} target="_blank" rel="noopener noreferrer">
                            {proj.projectUrl}
                          </a>
                        </small>
                      )}
                    </div>
                    <button
                      type="button"
                      className="icon-btn danger"
                      onClick={() => handleRemoveProject(idx)}
                      aria-label="Remove project"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                  {proj.description && <p className="entry-desc">{proj.description}</p>}
                </div>
              ))}
            </div>
          )}

          <form className="subform" onSubmit={handleAddProject}>
            <strong className="subform-title">Add Project</strong>
            <label className="field">
              <span>Project Title *</span>
              <input
                type="text"
                value={projDraft.title}
                onChange={(e) => setProjDraft({ ...projDraft, title: e.target.value })}
                placeholder="Project name"
              />
            </label>
            <label className="field">
              <span>Technologies (comma-separated)</span>
              <input
                type="text"
                value={projDraft.technologies}
                onChange={(e) => setProjDraft({ ...projDraft, technologies: e.target.value })}
                placeholder="React, Express, MongoDB"
              />
            </label>
            <label className="field">
              <span>Project URL</span>
              <input
                type="url"
                value={projDraft.projectUrl}
                onChange={(e) => setProjDraft({ ...projDraft, projectUrl: e.target.value })}
                placeholder="https://github.com/..."
              />
            </label>
            <label className="field">
              <span>Description</span>
              <textarea
                rows={2}
                value={projDraft.description}
                onChange={(e) => setProjDraft({ ...projDraft, description: e.target.value })}
                placeholder="What it does and your contribution..."
              />
            </label>
            <div className="form-actions-end">
              <button type="submit" className="btn btn-secondary btn-sm" disabled={savingProfile}>
                <Plus size={14} /> Add project
              </button>
            </div>
          </form>
        </section>

        <section className="card stack-md">
          <h2 className="card-title">
            <Award size={17} /> Certifications & Achievements
          </h2>
          {certifications.length > 0 && (
            <div className="entry-list">
              {certifications.map((cert, idx) => (
                <div key={cert._id || idx} className="entry-card">
                  <div className="entry-card-head">
                    <div>
                      <strong>{cert.name}</strong>
                      <span>{cert.issuingOrganization || 'Certification'}</span>
                      {cert.issueDate && <small>Issued {formatDate(cert.issueDate)}</small>}
                    </div>
                    <button
                      type="button"
                      className="icon-btn danger"
                      onClick={() => handleRemoveCertification(idx)}
                      aria-label="Remove certification"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <form className="subform" onSubmit={handleAddCertification}>
            <strong className="subform-title">Add Certification</strong>
            <label className="field">
              <span>Certification Name *</span>
              <input
                type="text"
                value={certDraft.name}
                onChange={(e) => setCertDraft({ ...certDraft, name: e.target.value })}
                placeholder="AWS Certified Developer"
              />
            </label>
            <div className="form-row-2">
              <label className="field">
                <span>Issuing Organization</span>
                <input
                  type="text"
                  value={certDraft.issuingOrganization}
                  onChange={(e) =>
                    setCertDraft({ ...certDraft, issuingOrganization: e.target.value })
                  }
                  placeholder="Amazon Web Services"
                />
              </label>
              <label className="field">
                <span>Issue Date</span>
                <input
                  type="date"
                  value={formatDateInput(certDraft.issueDate)}
                  onChange={(e) => setCertDraft({ ...certDraft, issueDate: e.target.value })}
                />
              </label>
            </div>
            <label className="field">
              <span>Credential URL</span>
              <input
                type="url"
                value={certDraft.credentialUrl}
                onChange={(e) => setCertDraft({ ...certDraft, credentialUrl: e.target.value })}
                placeholder="https://..."
              />
            </label>
            <div className="form-actions-end">
              <button type="submit" className="btn btn-secondary btn-sm" disabled={savingProfile}>
                <Plus size={14} /> Add certification
              </button>
            </div>
          </form>

          <div className="divider-line" />

          <h3 className="card-subtitle">
            <Trophy size={15} /> Achievements
          </h3>
          <div className="inline-add-row">
            <input
              type="text"
              value={achInput}
              onChange={(e) => setAchInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddAchievement();
                }
              }}
              placeholder="e.g. Winner, Smart India Hackathon 2025"
            />
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleAddAchievement}
            >
              <Plus size={14} /> Add
            </button>
          </div>
          {achievements.length > 0 && (
            <ul className="achievement-list">
              {achievements.map((item, idx) => (
                <li key={idx}>
                  <span>{item}</span>
                  <button
                    type="button"
                    className="icon-btn danger"
                    onClick={() => handleRemoveAchievement(idx)}
                    aria-label="Remove achievement"
                  >
                    <X size={14} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
