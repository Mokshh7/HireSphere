import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { jobAPI } from '../../services/api';

export const fetchJobs = createAsyncThunk(
  'jobs/fetchJobs',
  async (params = {}, { rejectWithValue }) => {
    try {
      const cleanParams = {};
      if (params.page) cleanParams.page = params.page;
      if (params.limit) cleanParams.limit = params.limit;
      if (params.search?.trim()) cleanParams.search = params.search.trim();
      if (params.location?.trim()) cleanParams.location = params.location.trim();
      if (params.jobType) cleanParams.jobType = params.jobType;
      return await jobAPI.getJobs(cleanParams);
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const fetchJobById = createAsyncThunk(
  'jobs/fetchJobById',
  async (id, { rejectWithValue }) => {
    try {
      const data = await jobAPI.getJobById(id);
      return data.job;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

const initialFilters = {
  search: '',
  location: '',
  jobType: '',
  page: 1,
  limit: 10,
};

const jobsSlice = createSlice({
  name: 'jobs',
  initialState: {
    jobs: [],
    totalJobs: 0,
    currentPage: 1,
    totalPages: 1,
    filters: initialFilters,
    selectedJob: null,
    loading: false,
    detailLoading: false,
    error: null,
    detailError: null,
  },
  reducers: {
    setJobFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    resetJobFilters: (state) => {
      state.filters = initialFilters;
    },
    clearSelectedJob: (state) => {
      state.selectedJob = null;
      state.detailError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchJobs.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchJobs.fulfilled, (state, action) => {
        state.loading = false;
        state.jobs = action.payload.jobs || [];
        state.totalJobs = action.payload.totalJobs || 0;
        state.currentPage = action.payload.currentPage || 1;
        state.totalPages = action.payload.totalPages || 1;
      })
      .addCase(fetchJobs.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchJobById.pending, (state) => {
        state.detailLoading = true;
        state.detailError = null;
      })
      .addCase(fetchJobById.fulfilled, (state, action) => {
        state.detailLoading = false;
        state.selectedJob = action.payload;
      })
      .addCase(fetchJobById.rejected, (state, action) => {
        state.detailLoading = false;
        state.detailError = action.payload;
      });
  },
});

export const { setJobFilters, resetJobFilters, clearSelectedJob } = jobsSlice.actions;
export default jobsSlice.reducer;
