import { StrictMode, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/geist'
import '@fontsource-variable/geist-mono'
import './index.css'
import 'react-day-picker/dist/style.css'
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { createBrowserRouter, redirect, RouterProvider } from "react-router-dom"
import { Provider } from 'react-redux';
import store from './store/index.js';
import { AuthenticateUser, LoadAnalyticsData, LoadCostData, LoadDispensersData, LoadLocationData, LoadPriceData, LoadRolesData, LoadSalesData, LoadSettingsData, LoadSupplierData, LoadSupplyData, LoadUsersData, getLocationDispensers, subscriptionHasAccess } from './lib/request.js';
import { CAPABILITIES } from './lib/permissions.js';
import { requireRouteCapability, requireLocationDetailCapability, requireLocationCapability } from './lib/routeGuards.js';
import AppShell from '@/components/layout/AppShell.jsx'
import RouteError from '@/components/shell/RouteError.jsx'
import { TooltipProvider } from '@/components/ui/tooltip.jsx'

const LandingPage = lazy(() => import('./pages/Landing.jsx'))
const HomePage = lazy(() => import('./pages/Home.jsx'))
const DashboardPage = lazy(() => import('./pages/Dashboard.jsx'))
const LocationsPage = lazy(() => import('./pages/Locations.jsx'))
const EmployeesPage = lazy(() => import('./pages/Employees.jsx'))
const OperationalCostPage = lazy(() => import('./pages/OperationalCost.jsx'))
const PricesPage = lazy(() => import('./pages/Prices.jsx'))
const SupplyPage = lazy(() => import('./pages/Supply.jsx'))
const SuppliersPage = lazy(() => import('./pages/Suppliers.jsx'))
const SettingsPage = lazy(() => import('./pages/Settings.jsx'))
const LocationPage = lazy(() => import('./pages/Location.jsx'))
const AnalyticsPage = lazy(() => import('./pages/Analytics.jsx'))
const DispensersPage = lazy(() => import('./pages/Dispensers.jsx'))
const SubscribePage = lazy(() => import('./pages/Subscribe.jsx'))
const RolesPage = lazy(() => import('./pages/Roles.jsx'))
const ImpersonatePage = lazy(() => import('./pages/Impersonate.jsx'))
const RecordSalePage = lazy(() => import('./pages/RecordSale.jsx'))
const DevUiPage = lazy(() => import('./pages/DevUi.jsx'))

/** First paint while the session and the first page's data load. */
function AppSplash() {
  return (
    <div className="grid min-h-screen place-items-center bg-background" role="status" aria-label="Loading Pump Master">
      <div className="flex flex-col items-center gap-4">
        <img src="/pump-master-logo.png" alt="" className="h-12 w-12 rounded-lg" />
        <div className="h-1 w-32 overflow-hidden rounded-full bg-surface-muted">
          <div className="h-full w-[38%] animate-nav-progress rounded-full bg-brand" />
        </div>
      </div>
    </div>
  )
}

const router = createBrowserRouter([
  {
    path: "/",
    element: <AppShell />,
    errorElement: <RouteError fullScreen />,
    children: [
      {
        index: true,
        element: <LandingPage />,
      },
      {
        path: "login",
        element: <HomePage />,
      },
      {
        path: "impersonate",
        element: <ImpersonatePage />,
      },
      // Design system reference. Development builds only.
      ...(import.meta.env.DEV ? [{ path: "dev/ui", element: <DevUiPage /> }] : []),
      {
        path: "dashboard",
        element : <DashboardPage />,
        loader: async ({ request }) => {
         const authenticated = await AuthenticateUser();

          if(!authenticated){
            return redirect('/login')
          }

          const url = new URL(request.url);
          const isSubscribeRoute = url.pathname.endsWith('/subscribe');
          const subscription = store.getState().authentication.subscription;
          if (!isSubscribeRoute && !subscriptionHasAccess(subscription)) {
            return redirect('/dashboard/subscribe');
          }

          return authenticated;
        },
        children : [
         {
          // Pathless wrapper: a page that fails to load shows an in-shell error
          // and the navigation stays usable.
          errorElement: <RouteError />,
          children: [
          {
            path: "",
            loader : async () => {
              const denied = await requireRouteCapability(CAPABILITIES.VIEW_DASHBOARD);
              if (denied) return denied;
              const {salesData , businessUsers , locations  } = await LoadLocationData();
              return {salesData , businessUsers , locations};
            },
           element : <LocationsPage />
          },
          {
            path: "employees",
            loader: async () => {
              const denied = await requireRouteCapability(CAPABILITIES.VIEW_EMPLOYEES);
              if (denied) return denied;
              const { users } = await LoadUsersData();
              return { users };
            },
           element : <EmployeesPage />
          },
          {
            path: "roles",
            loader: async () => {
              const denied = await requireRouteCapability(CAPABILITIES.EMPLOYEE_MANAGE);
              if (denied) return denied;
              const { roles } = await LoadRolesData();
              return { roles };
            },
            element: <RolesPage />,
          },
          {
            path: "cost",
            loader: async () => {
              const denied = await requireRouteCapability(CAPABILITIES.VIEW_OPERATIONAL_COST);
              if (denied) return denied;
              const { locationsOperationalCost } = await LoadCostData();
              return { locationsOperationalCost };
            },
           element : <OperationalCostPage />
          },
          {
            path: "prices",
            loader: async () => {
              const denied = await requireRouteCapability(CAPABILITIES.VIEW_PRICES);
              if (denied) return denied;
              const { locationData } = await LoadPriceData();
              return { locationData };
            },
           element : <PricesPage />
          }
          ,
          {
            path: "supplies",
            loader: async () => {
              const denied = await requireRouteCapability(CAPABILITIES.VIEW_SUPPLIES);
              if (denied) return denied;
              const { supplies, locations, suppliers } = await LoadSupplyData();
              return { supplies, locations, suppliers };
            },
           element : <SupplyPage />
          },
          {
            path: "dispensers",
            loader: async () => {
              const denied = await requireRouteCapability(CAPABILITIES.VIEW_DISPENSERS);
              if (denied) return denied;
              return LoadDispensersData();
            },
            element: <DispensersPage />,
          },
          {
            path: "suppliers",
            loader: async () => {
              const denied = await requireRouteCapability(CAPABILITIES.VIEW_SUPPLIERS);
              if (denied) return denied;
              const { suppliers, supplies } = await LoadSupplierData();
              return { suppliers, supplies };
            },
           element : <SuppliersPage />
          },
          {
            path: "settings",
            loader: async () => {
              const denied = await requireRouteCapability(CAPABILITIES.VIEW_SETTINGS);
              if (denied) return denied;
              const { settings } = await LoadSettingsData();
              return { settings };
            },
           element : <SettingsPage />
          }
          ,
          {
            path: "location/:id",
            loader: async ({ params }) => {
              await AuthenticateUser()
              const subscription = store.getState().authentication.subscription
              const lockedIds = (subscription?.locked_location_ids ?? []).map(String)
              if (lockedIds.includes(String(params.id))) {
                return redirect("/dashboard/subscribe")
              }
              const denied = await requireLocationDetailCapability(params.id)
              if (denied) return denied
              const { sales, dispensers, salesData, locationOverview } = await LoadSalesData(params.id)
              return { sales, dispensers, salesData, locationOverview }
            },
           element : <LocationPage />
          },
          {
            // Full-page sale entry. Frontend-only address; same guards as the location page
            // plus the sales.add capability for this location.
            path: "location/:id/sales/new",
            loader: async ({ params }) => {
              await AuthenticateUser()
              const state = store.getState().authentication
              const lockedIds = (state.subscription?.locked_location_ids ?? []).map(String)
              if (lockedIds.includes(String(params.id))) {
                return redirect("/dashboard/subscribe")
              }
              const denied = await requireLocationCapability(CAPABILITIES.SALES_ADD, params.id)
              if (denied) return denied
              const dispensers = await getLocationDispensers(state.token, state.business.id, params.id)
              return { dispensers, locationId: params.id }
            },
            element: <RecordSalePage />,
          },
          {
            path: "subscribe",
            loader: async () => {
              const denied = await requireRouteCapability(CAPABILITIES.VIEW_BILLING);
              if (denied) return denied;
              return null;
            },
            element: <SubscribePage />,
          },
          {
            path: "analytics",
            loader: async () => {
              const denied = await requireRouteCapability(CAPABILITIES.VIEW_ANALYTICS);
              if (denied) return denied;
              const { locations } = await LoadAnalyticsData();
              return { locations };
            },
            element : <AnalyticsPage />
          }
          ]
         }
        ]


      }
    ]
  }
]);


createRoot(document.getElementById('root')).render(
  <StrictMode>
      <Provider store={store}>
      <TooltipProvider delayDuration={300}>
        <RouterProvider router={router} fallbackElement={<AppSplash />} />
      </TooltipProvider>
      <ToastContainer
        position="top-right"
        autoClose={4000}
        hideProgressBar
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="light"
      />
      </Provider>

  </StrictMode>,
)
