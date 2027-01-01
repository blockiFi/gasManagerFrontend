import { createSlice } from '@reduxjs/toolkit';

// Initial state
const initialState = {
  user  : {},
  token : '', 
  business : {}, 
  subscription : null,
  permissions : null,
  unit : 'kg',
  authenticated : false
};

// Create a slice
const AuthenicationSlice = createSlice({
  name: 'authenticaton',
  initialState,
  reducers: {
    setUser: (state , action) => {
      state.user =  action.payload;
    },
    setToken: (state , action) => {
      state.token = action.payload;
      state.authenticated = true;
    },
    setUserBusiness : (state , action) =>{
        state.business = action.payload;
    },
    setSubscription: (state, action) => {
        state.subscription = action.payload;
    },
    setPermissions: (state, action) => {
        state.permissions = action.payload;
    },
    setUnit: (state, action) => {
        state.unit = action.payload;
    },
    clearAuth: () => initialState,
  },
});

// Export actions
export const { setUser, setToken , setUserBusiness, setSubscription, setPermissions, setUnit, clearAuth } = AuthenicationSlice.actions;

// Export the reducer to use in the store
export default AuthenicationSlice.reducer;