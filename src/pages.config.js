/**
 * pages.config.js - Page routing configuration
 * 
 * This file is AUTO-GENERATED. Do not add imports or modify PAGES manually.
 * Pages are auto-registered when you create files in the ./pages/ folder.
 * 
 * THE ONLY EDITABLE VALUE: mainPage
 * This controls which page is the landing page (shown when users visit the app).
 * 
 * Example file structure:
 * 
 *   import HomePage from './pages/HomePage';
 *   import Dashboard from './pages/Dashboard';
 *   import Settings from './pages/Settings';
 *   
 *   export const PAGES = {
 *       "HomePage": HomePage,
 *       "Dashboard": Dashboard,
 *       "Settings": Settings,
 *   }
 *   
 *   export const pagesConfig = {
 *       mainPage: "HomePage",
 *       Pages: PAGES,
 *   };
 * 
 * Example with Layout (wraps all pages):
 *
 *   import Home from './pages/Home';
 *   import Settings from './pages/Settings';
 *   import __Layout from './Layout.jsx';
 *
 *   export const PAGES = {
 *       "Home": Home,
 *       "Settings": Settings,
 *   }
 *
 *   export const pagesConfig = {
 *       mainPage: "Home",
 *       Pages: PAGES,
 *       Layout: __Layout,
 *   };
 *
 * To change the main page from HomePage to Dashboard, use find_replace:
 *   Old: mainPage: "HomePage",
 *   New: mainPage: "Dashboard",
 *
 * The mainPage value must match a key in the PAGES object exactly.
 */
import { lazy } from 'react';
import __Layout from './Layout.jsx';

// Разделы загружаются по требованию: первый экран открывается быстрее,
// остальные подгружаются при первом переходе в раздел.
const AIAssistant = lazy(() => import('./pages/AIAssistant'));
const EmployeeAnalytics = lazy(() => import('./pages/EmployeeAnalytics'));
const ActivityLog = lazy(() => import('./pages/ActivityLog'));
const AdminBusinesses = lazy(() => import('./pages/AdminBusinesses'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const AdvancedSettings = lazy(() => import('./pages/AdvancedSettings'));
const Analytics = lazy(() => import('./pages/Analytics'));
const BusinessAccess = lazy(() => import('./pages/BusinessAccess'));
const ChartSettings = lazy(() => import('./pages/ChartSettings'));
const Customers = lazy(() => import('./pages/Customers'));
const ProductDetail = lazy(() => import('./pages/ProductDetail'));
const Products = lazy(() => import('./pages/Products'));
const Reports = lazy(() => import('./pages/Reports'));
const Returns = lazy(() => import('./pages/Returns'));
const Sales = lazy(() => import('./pages/Sales'));
const Settings = lazy(() => import('./pages/Settings'));
const UserProfile = lazy(() => import('./pages/UserProfile'));
const WarehouseSalesHistory = lazy(() => import('./pages/WarehouseSalesHistory'));
const Warehouses = lazy(() => import('./pages/Warehouses'));
const Expenses = lazy(() => import('./pages/Expenses'));
const ConsignmentProducts = lazy(() => import('./pages/ConsignmentProducts'));
const OwnerPayments = lazy(() => import('./pages/OwnerPayments'));


export const PAGES = {
    "AIAssistant": AIAssistant,
    "EmployeeAnalytics": EmployeeAnalytics,
    "ActivityLog": ActivityLog,
    "AdminBusinesses": AdminBusinesses,
    "AdminDashboard": AdminDashboard,
    "AdvancedSettings": AdvancedSettings,
    "Analytics": Analytics,
    "BusinessAccess": BusinessAccess,
    "ChartSettings": ChartSettings,
    "Customers": Customers,
    "ProductDetail": ProductDetail,
    "Products": Products,
    "Reports": Reports,
    "Returns": Returns,
    "Sales": Sales,
    "Settings": Settings,
    "UserProfile": UserProfile,
    "WarehouseSalesHistory": WarehouseSalesHistory,
    "Warehouses": Warehouses,
    "Expenses": Expenses,
    "ConsignmentProducts": ConsignmentProducts,
    "OwnerPayments": OwnerPayments,
}

export const pagesConfig = {
    mainPage: "AIAssistant",
    Pages: PAGES,
    Layout: __Layout,
};