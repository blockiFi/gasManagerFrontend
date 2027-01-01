import store from '../store/index';
import axios from './axios';
import { setToken, setUser ,setUserBusiness, setSubscription, setPermissions, setUnit, clearAuth } from '@/store/AuthenticationSlice';
import { normalizeUnit } from '@/lib/unit';
import { shareRead, getWriteVersion } from '@/lib/sharedReads';

export const LoadSettingsData = async () => {
   await AuthenticateUser();
   const state = store.getState();
   const settings = await getBusinessSettings(state.authentication.token , state.authentication.business.id);
   return {settings}; 
}
export const LoadAnalyticsData = async () => {
   await AuthenticateUser();
   const state = store.getState();

   const locations =  await getBusinessLocations(state.authentication.token , state.authentication.business.id);
   if (locations && Array.isArray(locations.data)) {
      const token = state.authentication.token;
      const businessId = state.authentication.business.id;
      await Promise.all(
         locations.data.map(async (loc) => {
            const salesData = await getSalesByGroup(token, businessId, loc.id, 'weekly');
            loc.salesData = salesData.data;
         })
      );

      return {locations}
   }

}
export const LoadUsersData = async () => {
   await AuthenticateUser();
   const state = store.getState();
   const users = await getBusinessUsers(state.authentication.token , state.authentication.business.id);
   return {users}; 
}

export const LoadCostData = async () => {
   await AuthenticateUser();
   const state = store.getState();
   const locationsOperationalCost = await getAllLocationOperationalCostSummery(state.authentication.token , state.authentication.business.id);
   return {locationsOperationalCost}; 
}
export const LoadPriceData = async () => {
   await AuthenticateUser();
   const state = store.getState();
   const locationData = await getBusinessLocations(state.authentication.token , state.authentication.business.id, 'price');
   return {locationData};
}
export const LoadSupplyData = async () => {
   await AuthenticateUser();
   const state = store.getState();
   const token = state.authentication.token;
   const businessId = state.authentication.business.id;
   const [supplies, locations, suppliers] = await Promise.all([
      getBusinessSupplies(token, businessId),
      getBusinessLocations(token, businessId),
      getBusinessSuppliers(token, businessId),
   ]);

   return {supplies , locations ,suppliers };
}
export const LoadSupplierData = async () => {
   await AuthenticateUser();
    const state = store.getState();
    const token = state.authentication.token;
    const businessId = state.authentication.business.id;
    const [suppliers, supplies] = await Promise.all([
      getBusinessSuppliers(token, businessId),
      getBusinessSupplies(token, businessId),
    ]);
    return { suppliers, supplies };
}
export const LoadDispensersData = async () => {
  await AuthenticateUser();
  const state = store.getState();
  const token = state.authentication.token;
  const businessId = state.authentication.business.id;
  const [dispensers, locations] = await Promise.all([
    getAllBusinessDispensers(token),
    getBusinessLocations(token, businessId),
  ]);
  return { dispensers, locations };
}
export const LoadLocationData =async () =>{
    // {salesData , businessUsers}
    await AuthenticateUser();
    const state = store.getState();
    const token = state.authentication.token;
    const businessId = state.authentication.business.id;
    const [salesData, businessUsers, locations] = await Promise.all([
      getBusinessSalesData(token, businessId),
      getBusinessUsers(token, businessId),
      getBusinessLocations(token, businessId),
    ]);

    return  {salesData , businessUsers , locations};
}
export const LoadSalesData = async (id) => {
   await AuthenticateUser();
    const state = store.getState();
    const token = state.authentication.token || getToken()
    const businessId = state.authentication.business.id
    const [[sales, dispensers, tanks], salesData, locationOverview] = await Promise.all([
      Promise.all([
        getLocationSales(token, businessId, id),
        getLocationDispensers(token, businessId, id),
        getLocationTanks(token, businessId, id),
      ]),
      getSalesByGroup(token, businessId, id, "weekly"),
      getLocationSalesBreakdown(token, businessId, id),
    ])
    return { sales, dispensers, tanks, salesData, locationOverview }
}
export const subscriptionHasAccess = (subscription) => subscription?.has_access === true

export const loadSubscriptionIntoStore = async (token, businessId) => {
  if (!businessId) return null
  const res = await getSubscription(token, businessId)
  if (res.success) {
    store.dispatch(setSubscription(res.data))
    return res.data
  }
  return null
}

export const loadPermissionsIntoStore = async (token, businessId) => {
  if (!businessId) return null
  const res = await getMyPermissions(token, businessId)
  if (res.success) {
    store.dispatch(setPermissions(res.data))
    return res.data
  }
  return null
}

export const loadUnitIntoStore = async (token, businessId) => {
  if (!businessId) return 'kg'
  const res = await getBusinessSettings(token, businessId)
  if (res.success && Array.isArray(res.data)) {
    const row = res.data.find((s) => s.name === 'unit_of_measure')
    const value = normalizeUnit(row?.value?.value ?? row?.default ?? 'kg')
    store.dispatch(setUnit(value))
    return value
  }
  store.dispatch(setUnit('kg'))
  return 'kg'
}

export const AuthenticateUser = async () => {
    
    const state = store.getState();
    const token = getToken();
    if (!token) {
        return false;
    }

    const needsSession = !state.authentication.authenticated || state.authentication.token !== token;

    if (needsSession) {
        store.dispatch(clearAuth());
        const [user, userBusiness] = await Promise.all([getUser(token), getUserBusiness(token)]);
        if(user.success && userBusiness.success){
            store.dispatch(setToken(token));
            store.dispatch(setUser(user.data));
            store.dispatch(setUserBusiness(userBusiness.data));
            await Promise.all([
              loadSubscriptionIntoStore(token, userBusiness.data?.id),
              loadPermissionsIntoStore(token, userBusiness.data?.id),
              loadUnitIntoStore(token, userBusiness.data?.id),
            ]);
            sessionRefresh = { key: `${token}:${userBusiness.data?.id}`, at: Date.now(), writeVersion: getWriteVersion(), promise: null };
            return true;
        }
        store.dispatch(clearAuth());
        localStorage.removeItem('authToken');
        return false;
    }

    if (state.authentication.business?.id) {
        // Not awaited: the page loads with the session already in the store
        // while subscription, permissions and unit refresh in the background.
        refreshSessionContext(token, state.authentication.business.id);
    }

    return true;
}

/**
 * Subscription, permissions and unit are re-read so role and plan changes
 * apply without signing out. They are refreshed in the background at most
 * once a minute, and on the next navigation after any save, instead of
 * holding up every page change with three requests. The server still checks
 * permissions and subscription on every request.
 */
const SESSION_REFRESH_INTERVAL_MS = 60000
let sessionRefresh = { key: "", at: 0, writeVersion: 0, promise: null }

function refreshSessionContext(token, businessId) {
  const key = `${token}:${businessId}`
  const now = Date.now()
  const fresh =
    sessionRefresh.key === key &&
    now - sessionRefresh.at < SESSION_REFRESH_INTERVAL_MS &&
    sessionRefresh.writeVersion === getWriteVersion()
  if (fresh || (sessionRefresh.promise && sessionRefresh.key === key)) {
    return sessionRefresh.promise ?? Promise.resolve()
  }
  const promise = Promise.all([
    loadSubscriptionIntoStore(token, businessId),
    loadPermissionsIntoStore(token, businessId),
    loadUnitIntoStore(token, businessId),
  ])
    .catch(() => null)
    .finally(() => {
      if (sessionRefresh.promise === promise) sessionRefresh.promise = null
    })
  sessionRefresh = { key, at: now, writeVersion: getWriteVersion(), promise }
  return promise
}
export   const getUser = async(token) => {
    try {
     const response = await  axios.get("/api/user" ,{ headers: {"Authorization" : `Bearer ${token}`} } )
     if(response.status === 200){
        return {
         success : true,
         data : response.data
        }
     }else{
        return { success : false,
         error: [`Authenication Failed!!! ${response.status}`]}
     }
    } catch (error) {
     return { success : false,
        error: ["Error getting data"]}
    
    }
 }
/**
 * Build the add_sales body. With meter photos it is multipart so the backend can
 * store them and link them to the new sale; otherwise plain JSON as before.
 */
const toSaleBody = (data, photos = {}) => {
  if (!photos?.closing && !photos?.opening) return data
  const fd = new FormData()
  Object.entries(data).forEach(([k, v]) => {
    if (v === undefined || v === null) return
    fd.append(k, typeof v === "boolean" ? (v ? "1" : "0") : String(v))
  })
  if (photos.closing) fd.append("closing_photo", photos.closing)
  if (photos.opening) fd.append("opening_photo", photos.opening)
  return fd
}

 /** photos: optional { closing: File, opening: File } meter photos to keep with the sale. */
 export const addSalesRecord = async (token , data, photos) => {
// 
try {
   const body = toSaleBody(data, photos)
   const headers = { "Authorization" : `Bearer ${token}` }
   // The shared axios instance defaults to JSON, which would turn the photo Files into {}.
   if (body instanceof FormData) headers["Content-Type"] = "multipart/form-data"
   const response = await  axios.post("api/business/location/add_sales" , body ,{ headers })
   if(response.status === 200){
      return {
       success : true,
       data : response.data
      }
   }else{
      return { success : false,
       error: [`Authenication Failed!!! ${response.status}`]}
   }
  } catch (error) {
   return { success : false,
      error: error.response.data.errors || ["Error getting data"],
      errorType: error.response?.data?.error_type ?? null}
  
  }
 }
 export   const analyseImage = async(token , data ) => {
   try {
    const response = await  axios.post("/api/analyze-image" , data , 
      { headers: { 'Content-Type': 'multipart/form-data',"Authorization" : `Bearer ${token}`} })
    if(response.status === 200){
       return {
        success : true,
        data : response.data
       }
    }else{
       return { success : false,
        error: [`Authenication Failed!!! ${response.status}`]}
    }
   } catch (error) {
    return { success : false,
       error: error.response?.data?.errors || ["Error getting data"],
       status: error.response?.status ?? null,
       retryAfter: Number(error.response?.headers?.["retry-after"]) || null}
   
   }
}
export   const UserLogin = async(email ,password ) => {
    try {
     const response = await  axios.post("/api/login" , {
         email,
         password
     })
     if(response.status === 200){
        return {
         success : true,
         data : response.data
        }
     }else{
        return { success : false,
         error: [`Authenication Failed!!! ${response.status}`]}
     }
    } catch (error) {
     return { success : false,
        error: error.response.data.errors || ["Error getting data"]}
    
    }
 }
 export const getBusinessSalesData = async(token ,business_id ) => {
    const response = await  axios.post("api/get_business/get_sales_data" , {"business_id" : business_id},  { headers: {"Authorization" : `Bearer ${token}`} })
    if(response.status === 200){
       return {
        success : true,
        data : response.data.data 
       }
    }else{
       return { success : false,
        error: "User Have sale Data"}
    }
 }

/** Single-location slice of get_sales_data (current month + all-time totals in payload row). */
export const getLocationSalesBreakdown = async (token, businessId, locationId) => {
  try {
    const response = await axios.post(
      "api/get_business/get_sales_data",
      { business_id: businessId, location_id: locationId },
      { headers: { Authorization: `Bearer ${token}` } }
    )
    if (response.status === 200) {
      const list = Array.isArray(response.data?.data) ? response.data.data : []
      return { success: true, data: list[0] ?? null }
    }
    return { success: false, error: ["Could not load location sales overview"] }
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.errors || ["Could not load location sales overview"],
    }
  }
}


export const getUserBusiness = async(token) => {
    const response = await  axios.get("/api/get_business" ,  { headers: {"Authorization" : `Bearer ${token}`} })
    if(response.status === 200){
       return {
        success : true,
        data : response.data.data 
       }
    }else{
       return { success : false,
        error: "User Have no Busines"}
    }
}

export const getMyPermissions = async (token, businessId) => {
  try {
    const response = await axios.get("/api/me/permissions", {
      params: { business_id: businessId },
      headers: { Authorization: `Bearer ${token}` },
    })
    if (response.status === 200) {
      return { success: true, data: response.data.data }
    }
    return { success: false, error: "Could not load permissions." }
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.errors?.[0] ?? "Could not load permissions.",
    }
  }
}

export const getBusinessRoles = async (token, businessId) => {
  try {
    const response = await axios.get("/api/business/roles", {
      params: { business_id: businessId },
      headers: { Authorization: `Bearer ${token}` },
    })
    if (response.status === 200) {
      return { success: true, data: response.data.data }
    }
    return { success: false, error: "Could not load roles." }
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.errors?.[0] ?? "Could not load roles.",
    }
  }
}

export const createRole = async (token, payload) => {
  try {
    const response = await axios.post("/api/business/roles", payload, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (response.status === 200) {
      return { success: true, data: response.data.data, message: response.data.message }
    }
    return { success: false, error: "Could not create role." }
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.errors?.[0] ?? "Could not create role.",
    }
  }
}

export const updateRole = async (token, roleId, payload) => {
  try {
    const response = await axios.put(`/api/business/roles/${roleId}`, payload, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (response.status === 200) {
      return { success: true, data: response.data.data, message: response.data.message }
    }
    return { success: false, error: "Could not update role." }
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.errors?.[0] ?? "Could not update role.",
    }
  }
}

export const deleteRole = async (token, businessId, roleId) => {
  try {
    const response = await axios.delete(`/api/business/roles/${roleId}`, {
      params: { business_id: businessId },
      headers: { Authorization: `Bearer ${token}` },
    })
    if (response.status === 200) {
      return { success: true, message: response.data.message }
    }
    return { success: false, error: "Could not delete role." }
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.errors?.[0] ?? "Could not delete role.",
    }
  }
}

export const assignUserRole = async (token, userId, payload) => {
  try {
    const response = await axios.post(`/api/business/users/${userId}/roles`, payload, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (response.status === 200) {
      return { success: true, data: response.data.data, message: response.data.message }
    }
    return { success: false, error: "Could not assign role." }
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.errors?.[0] ?? "Could not assign role.",
    }
  }
}

export const revokeUserRole = async (token, userId, assignmentId, businessId) => {
  try {
    const response = await axios.delete(
      `/api/business/users/${userId}/roles/${assignmentId}`,
      {
        params: { business_id: businessId },
        headers: { Authorization: `Bearer ${token}` },
      }
    )
    if (response.status === 200) {
      return { success: true, message: response.data.message }
    }
    return { success: false, error: "Could not revoke role." }
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.errors?.[0] ?? "Could not revoke role.",
    }
  }
}

export const LoadRolesData = async () => {
  await AuthenticateUser()
  const state = store.getState()
  const token = state.authentication.token
  const businessId = state.authentication.business.id
  const roles = await getBusinessRoles(token, businessId)
  return { roles }
}

export const getSubscription = async (token, businessId) => {
  try {
    const response = await axios.get("/api/subscription", {
      params: { business_id: businessId },
      headers: { Authorization: `Bearer ${token}` },
    })
    if (response.status === 200) {
      return { success: true, data: response.data.data }
    }
    return { success: false, error: "Could not load subscription." }
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.errors?.[0] ?? "Could not load subscription.",
    }
  }
}

export const initializeSubscriptionPayment = async (token, businessId, planKey) => {
  try {
    const response = await axios.post(
      "/api/subscription/initialize",
      { business_id: businessId, plan_key: planKey },
      { headers: { Authorization: `Bearer ${token}` } }
    )
    if (response.status === 200) {
      return { success: true, data: response.data.data }
    }
    return { success: false, error: "Could not start payment." }
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.errors?.[0] ?? "Could not start payment.",
    }
  }
}

export const verifySubscriptionPayment = async (token, businessId, reference) => {
  try {
    const response = await axios.post(
      "/api/subscription/verify",
      { business_id: businessId, reference },
      { headers: { Authorization: `Bearer ${token}` } }
    )
    if (response.status === 200) {
      return { success: true, data: response.data.data, message: response.data.message }
    }
    return { success: false, error: "Payment verification failed." }
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.errors?.[0] ?? "Payment verification failed.",
    }
  }
}
export   const getAllLocationOperationalCostSummery = async(token ,businessId ) => {
   try {
    const response = await  axios.post("/api/get_business/operational_cost_details" , {
        "business_id" : businessId
    },  { headers: {"Authorization" : `Bearer ${token}`} })
    if(response.status === 200){
       return {
        success : true,
        data : response.data.data
       }
    }else{
       return { success : false,
        error: "User Have no Location"}
    }
   } catch (error) {
    return { success : false,
       error: "User Have no Location"}
   
   }
}
// 


export   const getBusinessSettings = async(token ,businessId ) => {
   try {
    const response = await  axios.post("/api/get_business/settings/get_settings" , {
        "business_id" : businessId
    },  { headers: {"Authorization" : `Bearer ${token}`} })
    if(response.status === 200){
       return {
        success : true,
        data : response.data.data
       }
    }else{
       return { success : false,
        error: "User Have no Location"}
    }
   } catch (error) {
    return { success : false,
       error: "User Have no Location"}
   
   }
}
export   const getBusinessUsers = async(token ,businessId ) => {
   try {
    const response = await  axios.post("/api/business/users/get_business_users" , {
        "business_id" : businessId
    },  { headers: {"Authorization" : `Bearer ${token}`} })
    if(response.status === 200){
       return {
        success : true,
        data : response.data.data
       }
    }else{
       return { success : false,
        error: "User Have no Location"}
    }
   } catch (error) {
    return { success : false,
       error: "User Have no Location"}
   
   }
}
export const getBusinessLocations = (token, businessId, param = '') =>
  shareRead(`locations:${token}:${businessId}:${param}`, () => fetchBusinessLocations(token, businessId, param))

const fetchBusinessLocations = async(token ,businessId  , param = '') => {
    try {
     const response = await  axios.post(`/api/get_business/locations/${param}` , {
         "business_id" : businessId
     },  { headers: {"Authorization" : `Bearer ${token}`} })
     if(response.status === 200){
        return {
         success : true,
         data : response.data.data.locations
        }
     }else{
        return { success : false,
         error: "User Have no Location"}
     }
    } catch (error) {
     return { success : false,
        error: "User Have no Location"}
    
    }
 }

 export const getLocationSales = async (token , businessId ,locationId) =>{
    try {
        const response = await  axios.post("/api/get_business/location/sales" ,
         {
            "business_id" : businessId,
            "location_id" : locationId,
            
        }, 
         { headers: {"Authorization" : `Bearer ${token}`} })
        if(response.status === 200){
           return {
            success : true,
            data : response.data.data,
            miniData : response.data.miniData,
            location : response.data.location
           }
        }else{
           return { success : false,
            error: "User Have no Busines"}
        }
       } catch {
        return { success: false, error: "Could not load sales." }
       }
 }

export const getMonthSalesData = async (_token, businessId, locationId, month, year) => {
  try {
    const response = await axios.post("api/get_business/get_month_sales_data", {
      business_id: businessId,
      location_id: locationId,
      month: String(month),
      year: String(year),
    })
    if (response.status >= 200 && response.status < 300) {
      const body = response.data
      const payload =
        body && typeof body === "object" && body.data != null && typeof body.data === "object"
          ? body.data
          : body
      return { success: true, data: payload }
    }
    return { success: false, data: null }
  } catch (error) {
    return { success: false, data: null, error: error.response?.data ?? error.message }
  }
}

export const getAllBusinessDispensers = async (token) => {
  try {
    const response = await axios.get("api/get_business/all_dispenser", {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (response.status === 200) {
      return { success: true, data: response.data.data };
    }
    return { success: false, data: [], error: "Could not load dispensers." };
  } catch (error) {
    return {
      success: false,
      data: [],
      error: error.response?.data?.message ?? "Could not load dispensers.",
    };
  }
}

 export const getLocationDispensers = async(token ,business_id ,  locationID) => {
    const response = await  axios.post("api/get_business/location/dispenser" , {"business_id" : business_id , "location_id" : locationID},  { headers: {"Authorization" : `Bearer ${token}`} })
    if(response.status === 200){
       return {
        success : true,
        data : response.data.data 
       }
    }else{
       return { success : false,
        error: "User Have no Busines"}
    }
}

export const getLocationTanks = async (token, business_id, locationID) => {
  try {
    const response = await axios.post(
      "api/business/location/tanks",
      { business_id, location_id: locationID },
      { headers: { Authorization: `Bearer ${token}` } }
    )
    if (response.status === 200) {
      return { success: true, data: response.data.data }
    }
    return { success: false, data: [], error: "Could not load tanks." }
  } catch (error) {
    return {
      success: false,
      data: [],
      error: error.response?.data?.errors?.[0] ?? "Could not load tanks.",
    }
  }
}

export const addTank = async (token, payload) => {
  try {
    const response = await axios.post("api/business/add_tank", payload, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (response.status === 200) {
      return { success: true, data: response.data.data }
    }
    return { success: false, error: "Could not add tank." }
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.errors?.[0] ?? "Could not add tank.",
    }
  }
}

export const getSalesReceipt = async (token , salesID , businessID , LocationID) => {
   try {
    const response = await  axios.post(`api/get_business/location/dispenser/${LocationID}` , 
    {
        'business_id' : businessID,
        'location_id' : LocationID,
        'sales_id' : salesID
    }
    ,{ headers: {"Authorization" : `Bearer ${token}`} })
    if(response.status === 200){
       return {
        success : true,
        data : response.data.data 
       }
    }else{
       return { success : false,
        error: "User Have no Busines"}
    }
   } catch {
    return { success : false,
        error: "Something happened "}
   }
}

export const getBusinessSuppliers = async (token , business_id) => {
    try {
        const response = await  axios.post("api/business/supplier/get_business_suppliers" , 
        {
            'business_id' : business_id
        }
        ,{ headers: {"Authorization" : `Bearer ${token}`} })
        if(response.status === 200){
           return {
            success : true,
            data : response.data.data 
           }
        }else{
           return { success : false,
            error: "User Have no Busines"}
        }
       } catch (error) {
        return { success : false,
            error: "Something happened "}
       }
}
 
export const getSalesByGroup = async (token , business_id , location_id ,groupParameter , all = false) => {
   try {
       const response = await  axios.post("api/get_business/sales_by_group" , 
       {
           'business_id' : business_id,
           'location_id' : location_id,
           'groupParameter' : groupParameter,
           'all' : all
       }
       ,{ headers: {"Authorization" : `Bearer ${token}`} })
       if(response.status === 200){
          return {
           success : true,
           data : response.data.data 
          }
       }else{
          return { success : false,
           error: "User Have no Busines"}
       }
      } catch (error) {
       return { success : false,
           error: "Something happened "}
      }
}
export const getBusinessSupplies = (token, business_id) =>
  shareRead(`supplies:${token}:${business_id}`, () => fetchBusinessSupplies(token, business_id))

const fetchBusinessSupplies = async (token , business_id) => {
   try {
       const response = await  axios.post("api/business/supply/get_business_supplies" , 
       {
           'business_id' : business_id
       }
       ,{ headers: {"Authorization" : `Bearer ${token}`} })
       if(response.status === 200){
          return {
           success : true,
           data : response.data.data 
          }
       }else{
          return { success : false,
           error: "User Have no Busines"}
       }
      } catch (error) {
       return { success : false,
           error: "Something happened "}
      }
}

export const getSupplyDetails = async (token, business_id, supply_id) => {
  try {
    const response = await axios.post(
      "api/business/supply/get_supply_details",
      { business_id, supply_id },
      { headers: { Authorization: `Bearer ${token}` } }
    )
    if (response.status === 200) {
      return { success: true, data: response.data.data }
    }
    return { success: false, error: "Could not load supply details." }
  } catch (error) {
    return {
      success: false,
      error: error?.response?.data?.errors?.[0] ?? "Could not load supply details.",
    }
  }
}

export const updatePendingSupply = async (token, payload) => {
  try {
    const res = await axios.post("api/business/supply/update_business_supply", payload, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (res.status === 200 && res.data?.code === 200) {
      return { success: true, data: res.data.data, message: res.data.message }
    }
    return { success: false, error: res.data?.errors?.[0] ?? "Could not update supply." }
  } catch (e) {
    return { success: false, error: e?.response?.data?.errors?.[0] ?? "Could not update supply." }
  }
}

export const transferSupply = async (token, payload) => {
  try {
    const res = await axios.post("api/business/supply/transfer_business_supply", payload, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (res.status === 200 && res.data?.code === 200) {
      return { success: true, data: res.data.data, message: res.data.message }
    }
    return { success: false, error: res.data?.errors?.[0] ?? "Transfer failed." }
  } catch (e) {
    return { success: false, error: e?.response?.data?.errors?.[0] ?? "Transfer failed." }
  }
}
 export const storeToken = (token) => {
    localStorage.setItem('authToken', token);
  };
  export const getToken = () => {
    return localStorage.getItem('authToken');
  };
  