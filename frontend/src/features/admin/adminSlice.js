import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { companyAPI, jobAPI } from '../../services/api';
import { getPendingJobsRegistry, updateJobStatusInRegistries } from '../../utils/localRegistries';

export const fetchAllCompanies = createAsyncThunk(
  'admin/fetchAllCompanies',
  async (_, { rejectWithValue }) => {
    try {
      const data = await companyAPI.getAllCompanies();
      return data.companies || [];
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const updateCompanyStatus = createAsyncThunk(
  'admin/updateCompanyStatus',
  async ({ id, status }, { rejectWithValue }) => {
    try {
      const data = await companyAPI.updateCompanyStatus(id, status);
      return data.company;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const fetchAdminJobsOverview = createAsyncThunk(
  'admin/fetchJobsOverview',
  async (_, { rejectWithValue }) => {
    try {
      const publicData = await jobAPI.getJobs({ limit: 50 }).catch(() => ({
        jobs: [],
        totalJobs: 0,
      }));
      const approvedJobs = publicData.jobs || [];
      const localPending = getPendingJobsRegistry();
      const map = new Map();

      for (const job of localPending) {
        if (job?._id) map.set(job._id, job);
      }
      for (const job of approvedJobs) {
        if (job?._id) {
          const prev = map.get(job._id) || {};
          map.set(job._id, { ...prev, ...job });
        }
      }

      return {
        allTrackedJobs: Array.from(map.values()).sort(
          (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
        ),
        totalApprovedJobs: publicData.totalJobs ?? approvedJobs.length,
      };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const moderateJobStatus = createAsyncThunk(
  'admin/moderateJobStatus',
  async ({ id, status }, { rejectWithValue }) => {
    try {
      const data = await jobAPI.updateJobStatus(id, status);
      if (data.job) {
        updateJobStatusInRegistries(data.job);
      }
      return data.job;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

const adminSlice = createSlice({
  name: 'admin',
  initialState: {
    companies: [],
    jobs: [],
    totalApprovedJobs: 0,
    companiesLoading: false,
    jobsLoading: false,
    moderating: false,
    error: null,
  },
  reducers: {
    resetAdminState: (state) => {
      state.companies = [];
      state.jobs = [];
      state.totalApprovedJobs = 0;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAllCompanies.pending, (state) => {
        state.companiesLoading = true;
      })
      .addCase(fetchAllCompanies.fulfilled, (state, action) => {
        state.companiesLoading = false;
        state.companies = action.payload;
      })
      .addCase(fetchAllCompanies.rejected, (state, action) => {
        state.companiesLoading = false;
        state.error = action.payload;
      })
      .addCase(updateCompanyStatus.pending, (state) => {
        state.moderating = true;
      })
      .addCase(updateCompanyStatus.fulfilled, (state, action) => {
        state.moderating = false;
        if (action.payload) {
          state.companies = state.companies.map((c) =>
            c._id === action.payload._id ? { ...c, ...action.payload } : c
          );
        }
      })
      .addCase(updateCompanyStatus.rejected, (state) => {
        state.moderating = false;
      })
      .addCase(fetchAdminJobsOverview.pending, (state) => {
        state.jobsLoading = true;
      })
      .addCase(fetchAdminJobsOverview.fulfilled, (state, action) => {
        state.jobsLoading = false;
        state.jobs = action.payload.allTrackedJobs;
        state.totalApprovedJobs = action.payload.totalApprovedJobs;
      })
      .addCase(fetchAdminJobsOverview.rejected, (state) => {
        state.jobsLoading = false;
      })
      .addCase(moderateJobStatus.pending, (state) => {
        state.moderating = true;
      })
      .addCase(moderateJobStatus.fulfilled, (state, action) => {
        state.moderating = false;
        if (action.payload) {
          const exists = state.jobs.some((j) => j._id === action.payload._id);
          state.jobs = exists
            ? state.jobs.map((j) => (j._id === action.payload._id ? { ...j, ...action.payload } : j))
            : [action.payload, ...state.jobs];
        }
      })
      .addCase(moderateJobStatus.rejected, (state) => {
        state.moderating = false;
      });
  },
});

export const { resetAdminState } = adminSlice.actions;
export default adminSlice.reducer;
