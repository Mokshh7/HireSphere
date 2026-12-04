import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { applicationAPI, candidateAPI } from '../../services/api';
import { getSavedJobs, setSavedJobsStorage } from '../../utils/localRegistries';

export const fetchMyProfile = createAsyncThunk(
  'candidate/fetchMyProfile',
  async (_, { rejectWithValue }) => {
    try {
      return await candidateAPI.getMyProfile();
    } catch (error) {
      if (error.status === 404) {
        return { profile: null, completionPercentage: 0, notCreated: true };
      }
      return rejectWithValue(error.message);
    }
  }
);

export const updateMyProfile = createAsyncThunk(
  'candidate/updateMyProfile',
  async (payload, { rejectWithValue }) => {
    try {
      return await candidateAPI.updateMyProfile(payload);
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const uploadResume = createAsyncThunk(
  'candidate/uploadResume',
  async (file, { rejectWithValue }) => {
    try {
      return await candidateAPI.uploadResume(file);
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const deleteResume = createAsyncThunk(
  'candidate/deleteResume',
  async (_, { rejectWithValue }) => {
    try {
      return await candidateAPI.deleteResume();
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const fetchMyApplications = createAsyncThunk(
  'candidate/fetchMyApplications',
  async (_, { rejectWithValue }) => {
    try {
      const data = await applicationAPI.getMyApplications();
      return data.applications || [];
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const applyToJob = createAsyncThunk(
  'candidate/applyToJob',
  async ({ jobId, coverLetter, resumeFile }, { rejectWithValue }) => {
    try {
      return await applicationAPI.applyForJob(jobId, { coverLetter, resumeFile });
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

const candidateSlice = createSlice({
  name: 'candidate',
  initialState: {
    profile: null,
    completionPercentage: 0,
    profileNotCreated: false,
    applications: [],
    savedJobIds: getSavedJobs(null),
    profileLoading: false,
    savingProfile: false,
    uploadingResume: false,
    applicationsLoading: false,
    applying: false,
    error: null,
  },
  reducers: {
    syncSavedJobsForUser: (state, action) => {
      state.savedJobIds = getSavedJobs(action.payload);
    },
    toggleSavedJob: (state, action) => {
      const { jobId, userId } = action.payload;
      const exists = state.savedJobIds.includes(jobId);
      const next = exists
        ? state.savedJobIds.filter((id) => id !== jobId)
        : [jobId, ...state.savedJobIds];
      state.savedJobIds = next;
      setSavedJobsStorage(userId, next);
    },
    resetCandidateState: (state) => {
      state.profile = null;
      state.completionPercentage = 0;
      state.profileNotCreated = false;
      state.applications = [];
      state.savedJobIds = getSavedJobs(null);
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMyProfile.pending, (state) => {
        state.profileLoading = true;
        state.error = null;
      })
      .addCase(fetchMyProfile.fulfilled, (state, action) => {
        state.profileLoading = false;
        state.profile = action.payload.profile || null;
        state.completionPercentage = action.payload.completionPercentage || 0;
        state.profileNotCreated = Boolean(action.payload.notCreated);
      })
      .addCase(fetchMyProfile.rejected, (state, action) => {
        state.profileLoading = false;
        state.error = action.payload;
      })
      .addCase(updateMyProfile.pending, (state) => {
        state.savingProfile = true;
      })
      .addCase(updateMyProfile.fulfilled, (state, action) => {
        state.savingProfile = false;
        state.profile = action.payload.profile;
        state.completionPercentage = action.payload.completionPercentage || 0;
        state.profileNotCreated = false;
      })
      .addCase(updateMyProfile.rejected, (state) => {
        state.savingProfile = false;
      })
      .addCase(uploadResume.pending, (state) => {
        state.uploadingResume = true;
      })
      .addCase(uploadResume.fulfilled, (state, action) => {
        state.uploadingResume = false;
        state.completionPercentage = action.payload.completionPercentage ?? state.completionPercentage;
        if (state.profile) {
          state.profile = { ...state.profile, resume: action.payload.resume };
        }
        state.profileNotCreated = false;
      })
      .addCase(uploadResume.rejected, (state) => {
        state.uploadingResume = false;
      })
      .addCase(deleteResume.fulfilled, (state, action) => {
        state.completionPercentage = action.payload.completionPercentage ?? state.completionPercentage;
        if (state.profile) {
          state.profile = { ...state.profile, resume: null };
        }
      })
      .addCase(fetchMyApplications.pending, (state) => {
        state.applicationsLoading = true;
      })
      .addCase(fetchMyApplications.fulfilled, (state, action) => {
        state.applicationsLoading = false;
        state.applications = action.payload;
      })
      .addCase(fetchMyApplications.rejected, (state) => {
        state.applicationsLoading = false;
      })
      .addCase(applyToJob.pending, (state) => {
        state.applying = true;
      })
      .addCase(applyToJob.fulfilled, (state) => {
        state.applying = false;
      })
      .addCase(applyToJob.rejected, (state) => {
        state.applying = false;
      });
  },
});

export const { syncSavedJobsForUser, toggleSavedJob, resetCandidateState } = candidateSlice.actions;
export default candidateSlice.reducer;
