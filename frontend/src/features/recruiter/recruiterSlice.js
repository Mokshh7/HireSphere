import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { applicationAPI, companyAPI, jobAPI } from '../../services/api';
import {
  getRecruiterJobsRegistry,
  removeRecruiterJobFromRegistry,
  saveRecruiterJobToRegistry,
  updateJobStatusInRegistries,
  upsertPendingJobRegistry,
} from '../../utils/localRegistries';

export const fetchMyCompany = createAsyncThunk(
  'recruiter/fetchMyCompany',
  async (_, { rejectWithValue }) => {
    try {
      const data = await companyAPI.getMyCompany();
      return data.company;
    } catch (error) {
      if (error.status === 404) {
        return null;
      }
      return rejectWithValue(error.message);
    }
  }
);

export const registerCompany = createAsyncThunk(
  'recruiter/registerCompany',
  async (payload, { rejectWithValue }) => {
    try {
      const data = await companyAPI.register(payload);
      return data.company;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const updateMyCompany = createAsyncThunk(
  'recruiter/updateMyCompany',
  async (payload, { rejectWithValue }) => {
    try {
      const data = await companyAPI.updateMyCompany(payload);
      return data.company;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const fetchRecruiterJobs = createAsyncThunk(
  'recruiter/fetchRecruiterJobs',
  async (userId, { rejectWithValue }) => {
    try {
      const [publicRes, appRes] = await Promise.all([
        jobAPI.getJobs({ limit: 50 }).catch(() => ({ jobs: [] })),
        applicationAPI.getRecruiterApplications().catch(() => ({ applications: [] })),
      ]);

      const localJobs = getRecruiterJobsRegistry(userId);
      const map = new Map();

      for (const job of localJobs) {
        if (job?._id) map.set(job._id, job);
      }

      for (const job of publicRes.jobs || []) {
        const owner = typeof job.postedBy === 'object' ? job.postedBy._id : job.postedBy;
        if (owner === userId) {
          const existing = map.get(job._id) || {};
          const merged = { ...existing, ...job };
          map.set(job._id, merged);
          saveRecruiterJobToRegistry(userId, merged);
        }
      }

      // Ensure jobs referenced by recruiter applications appear even if created elsewhere
      for (const app of appRes.applications || []) {
        if (app.job?._id && !map.has(app.job._id)) {
          map.set(app.job._id, {
            ...app.job,
            company: app.company,
            status: app.job.status || 'approved',
          });
        }
      }

      return Array.from(map.values()).sort(
        (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
      );
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const createRecruiterJob = createAsyncThunk(
  'recruiter/createJob',
  async ({ payload, userId }, { rejectWithValue }) => {
    try {
      const data = await jobAPI.createJob(payload);
      if (data.job) {
        saveRecruiterJobToRegistry(userId, data.job);
        upsertPendingJobRegistry(data.job);
      }
      return data.job;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const updateRecruiterJob = createAsyncThunk(
  'recruiter/updateJob',
  async ({ id, payload, userId }, { rejectWithValue }) => {
    try {
      const data = await jobAPI.updateJob(id, payload);
      if (data.job) {
        saveRecruiterJobToRegistry(userId, data.job);
        updateJobStatusInRegistries(data.job);
      }
      return data.job;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const closeRecruiterJob = createAsyncThunk(
  'recruiter/closeJob',
  async ({ id, userId }, { rejectWithValue }) => {
    try {
      const data = await jobAPI.closeJob(id);
      if (data.job) {
        saveRecruiterJobToRegistry(userId, data.job);
        updateJobStatusInRegistries(data.job);
      }
      return data.job;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const deleteRecruiterJob = createAsyncThunk(
  'recruiter/deleteJob',
  async ({ id, userId }, { rejectWithValue }) => {
    try {
      const data = await jobAPI.deleteJob(id);
      removeRecruiterJobFromRegistry(userId, id);
      return data.jobId || id;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const fetchRecruiterApplications = createAsyncThunk(
  'recruiter/fetchApplications',
  async (params = {}, { rejectWithValue }) => {
    try {
      const clean = {};
      if (params.jobId) clean.jobId = params.jobId;
      if (params.status) clean.status = params.status;
      const data = await applicationAPI.getRecruiterApplications(clean);
      return data.applications || [];
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const updateApplicationStatus = createAsyncThunk(
  'recruiter/updateApplicationStatus',
  async ({ id, status, note }, { rejectWithValue }) => {
    try {
      const data = await applicationAPI.updateApplicationStatus(id, { status, note });
      return { id, status: data.status, statusHistory: data.statusHistory };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const updateRecruiterNotes = createAsyncThunk(
  'recruiter/updateRecruiterNotes',
  async ({ id, recruiterNotes }, { rejectWithValue }) => {
    try {
      const data = await applicationAPI.updateRecruiterNotes(id, recruiterNotes);
      return { id, recruiterNotes: data.recruiterNotes };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

const recruiterSlice = createSlice({
  name: 'recruiter',
  initialState: {
    company: null,
    companyLoading: false,
    savingCompany: false,
    jobs: [],
    jobsLoading: false,
    savingJob: false,
    applications: [],
    applicationsLoading: false,
    updatingApplication: false,
    error: null,
  },
  reducers: {
    resetRecruiterState: (state) => {
      state.company = null;
      state.jobs = [];
      state.applications = [];
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMyCompany.pending, (state) => {
        state.companyLoading = true;
      })
      .addCase(fetchMyCompany.fulfilled, (state, action) => {
        state.companyLoading = false;
        state.company = action.payload;
      })
      .addCase(fetchMyCompany.rejected, (state, action) => {
        state.companyLoading = false;
        state.error = action.payload;
      })
      .addCase(registerCompany.pending, (state) => {
        state.savingCompany = true;
      })
      .addCase(registerCompany.fulfilled, (state, action) => {
        state.savingCompany = false;
        state.company = action.payload;
      })
      .addCase(registerCompany.rejected, (state) => {
        state.savingCompany = false;
      })
      .addCase(updateMyCompany.pending, (state) => {
        state.savingCompany = true;
      })
      .addCase(updateMyCompany.fulfilled, (state, action) => {
        state.savingCompany = false;
        state.company = action.payload;
      })
      .addCase(updateMyCompany.rejected, (state) => {
        state.savingCompany = false;
      })
      .addCase(fetchRecruiterJobs.pending, (state) => {
        state.jobsLoading = true;
      })
      .addCase(fetchRecruiterJobs.fulfilled, (state, action) => {
        state.jobsLoading = false;
        state.jobs = action.payload;
      })
      .addCase(fetchRecruiterJobs.rejected, (state) => {
        state.jobsLoading = false;
      })
      .addCase(createRecruiterJob.pending, (state) => {
        state.savingJob = true;
      })
      .addCase(createRecruiterJob.fulfilled, (state, action) => {
        state.savingJob = false;
        if (action.payload) {
          state.jobs = [action.payload, ...state.jobs.filter((j) => j._id !== action.payload._id)];
        }
      })
      .addCase(createRecruiterJob.rejected, (state) => {
        state.savingJob = false;
      })
      .addCase(updateRecruiterJob.pending, (state) => {
        state.savingJob = true;
      })
      .addCase(updateRecruiterJob.fulfilled, (state, action) => {
        state.savingJob = false;
        if (action.payload) {
          state.jobs = state.jobs.map((j) => (j._id === action.payload._id ? action.payload : j));
        }
      })
      .addCase(updateRecruiterJob.rejected, (state) => {
        state.savingJob = false;
      })
      .addCase(closeRecruiterJob.fulfilled, (state, action) => {
        if (action.payload) {
          state.jobs = state.jobs.map((j) => (j._id === action.payload._id ? action.payload : j));
        }
      })
      .addCase(deleteRecruiterJob.fulfilled, (state, action) => {
        state.jobs = state.jobs.filter((j) => j._id !== action.payload);
      })
      .addCase(fetchRecruiterApplications.pending, (state) => {
        state.applicationsLoading = true;
      })
      .addCase(fetchRecruiterApplications.fulfilled, (state, action) => {
        state.applicationsLoading = false;
        state.applications = action.payload;
      })
      .addCase(fetchRecruiterApplications.rejected, (state) => {
        state.applicationsLoading = false;
      })
      .addCase(updateApplicationStatus.pending, (state) => {
        state.updatingApplication = true;
      })
      .addCase(updateApplicationStatus.fulfilled, (state, action) => {
        state.updatingApplication = false;
        const { id, status, statusHistory } = action.payload;
        state.applications = state.applications.map((app) =>
          app._id === id ? { ...app, status, statusHistory } : app
        );
      })
      .addCase(updateApplicationStatus.rejected, (state) => {
        state.updatingApplication = false;
      })
      .addCase(updateRecruiterNotes.fulfilled, (state, action) => {
        const { id, recruiterNotes } = action.payload;
        state.applications = state.applications.map((app) =>
          app._id === id ? { ...app, recruiterNotes } : app
        );
      });
  },
});

export const { resetRecruiterState } = recruiterSlice.actions;
export default recruiterSlice.reducer;
