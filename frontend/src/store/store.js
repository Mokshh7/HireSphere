import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../features/auth/authSlice';
import jobsReducer from '../features/jobs/jobsSlice';
import candidateReducer from '../features/candidate/candidateSlice';
import recruiterReducer from '../features/recruiter/recruiterSlice';
import adminReducer from '../features/admin/adminSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    jobs: jobsReducer,
    candidate: candidateReducer,
    recruiter: recruiterReducer,
    admin: adminReducer,
  },
});
