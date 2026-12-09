export type DashboardTabKey = 'wholesaler' | 'retailer' | 'consumer';

export interface DashboardActivityMetric {
  label: string;
  value: string;
  tone?: 'white' | 'emerald' | 'blue' | 'purple';
}

export interface DashboardSalesPoint {
  name: string;
  sales: number;
}

export interface DashboardCategoryPoint {
  name: string;
  value: number;
  color: string;
  [key: string]: string | number;
}

export interface DashboardDistrictPoint {
  name: string;
  value: number;
}

export interface DashboardRealtimePoint {
  time: string;
  transactions: number;
}

export interface DashboardTabConfig {
  label: string;
  revenueTitle: string;
  revenueSubtitle: string;
  growthText: string;
  salesData: DashboardSalesPoint[];
  categoriesTitle: string;
  categoryData: DashboardCategoryPoint[];
  activityTitle: string;
  activityMetrics: DashboardActivityMetric[];
  districtsTitle: string;
  districtData: DashboardDistrictPoint[];
  realtimeTitle: string;
  realtimeData: DashboardRealtimePoint[];
}

export type DashboardTabsMap = Record<DashboardTabKey, DashboardTabConfig>;

export const DASHBOARD_TAB_KEYS: DashboardTabKey[] = ['wholesaler', 'retailer', 'consumer'];

export const DEFAULT_DASHBOARD_TABS: DashboardTabsMap = {
  wholesaler: {
    label: 'Wholesaler',
    revenueTitle: 'Revenue Overview',
    revenueSubtitle: 'Monthly sales performance',
    growthText: '+24.5%',
    salesData: [
      { name: 'Jan', sales: 4000 },
      { name: 'Feb', sales: 3000 },
      { name: 'Mar', sales: 5000 },
      { name: 'Apr', sales: 4500 },
      { name: 'May', sales: 6000 },
      { name: 'Jun', sales: 5500 },
      { name: 'Jul', sales: 7000 },
    ],
    categoriesTitle: 'Categories',
    categoryData: [
      { name: 'Beverages', value: 35, color: '#667eea' },
      { name: 'Food', value: 28, color: '#764ba2' },
      { name: 'Electronics', value: 20, color: '#6B73FF' },
      { name: 'Personal Care', value: 17, color: '#00d9ff' },
    ],
    activityTitle: "Today's Activity",
    activityMetrics: [
      { label: 'Orders', value: '847', tone: 'white' },
      { label: 'Revenue', value: '1.2M RWF', tone: 'emerald' },
      { label: 'New Retailers', value: '+12', tone: 'blue' },
    ],
    districtsTitle: 'Top Districts by Sales',
    districtData: [
      { name: 'Kigali', value: 4500 },
      { name: 'Huye', value: 2800 },
      { name: 'Rubavu', value: 2200 },
      { name: 'Muhanga', value: 1900 },
      { name: 'Musanze', value: 1700 },
    ],
    realtimeTitle: 'Real-time Transactions',
    realtimeData: [
      { time: '00:00', transactions: 120 },
      { time: '04:00', transactions: 80 },
      { time: '08:00', transactions: 350 },
      { time: '12:00', transactions: 520 },
      { time: '16:00', transactions: 480 },
      { time: '20:00', transactions: 390 },
      { time: '24:00', transactions: 150 },
    ],
  },
  retailer: {
    label: 'Retailer',
    revenueTitle: 'POS Sales Overview',
    revenueSubtitle: 'Monthly store turnover',
    growthText: '+18.2%',
    salesData: [
      { name: 'Jan', sales: 2200 },
      { name: 'Feb', sales: 2600 },
      { name: 'Mar', sales: 3100 },
      { name: 'Apr', sales: 2950 },
      { name: 'May', sales: 3800 },
      { name: 'Jun', sales: 4100 },
      { name: 'Jul', sales: 4750 },
    ],
    categoriesTitle: 'Store Mix',
    categoryData: [
      { name: 'Groceries', value: 42, color: '#667eea' },
      { name: 'LPG & Gas', value: 26, color: '#00d9ff' },
      { name: 'Beverages', value: 20, color: '#764ba2' },
      { name: 'Household', value: 12, color: '#6B73FF' },
    ],
    activityTitle: "Today's Store Activity",
    activityMetrics: [
      { label: 'POS Sales', value: '312', tone: 'white' },
      { label: 'Daily Revenue', value: '485K RWF', tone: 'emerald' },
      { label: 'Active Customers', value: '+28', tone: 'blue' },
    ],
    districtsTitle: 'Top Retail Zones',
    districtData: [
      { name: 'Gasabo', value: 3900 },
      { name: 'Kicukiro', value: 3100 },
      { name: 'Nyarugenge', value: 2650 },
      { name: 'Musanze', value: 1850 },
      { name: 'Huye', value: 1450 },
    ],
    realtimeTitle: 'Hourly POS Checkouts',
    realtimeData: [
      { time: '00:00', transactions: 45 },
      { time: '04:00', transactions: 30 },
      { time: '08:00', transactions: 210 },
      { time: '12:00', transactions: 410 },
      { time: '16:00', transactions: 390 },
      { time: '20:00', transactions: 460 },
      { time: '24:00', transactions: 95 },
    ],
  },
  consumer: {
    label: 'Consumer',
    revenueTitle: 'Wallet & Gas Activity',
    revenueSubtitle: 'Monthly consumer volume',
    growthText: '+31.8%',
    salesData: [
      { name: 'Jan', sales: 1500 },
      { name: 'Feb', sales: 1900 },
      { name: 'Mar', sales: 2400 },
      { name: 'Apr', sales: 2850 },
      { name: 'May', sales: 3400 },
      { name: 'Jun', sales: 3900 },
      { name: 'Jul', sales: 4600 },
    ],
    categoriesTitle: 'Spend Breakdown',
    categoryData: [
      { name: 'Gas Refill', value: 38, color: '#00d9ff' },
      { name: 'Shop Orders', value: 30, color: '#667eea' },
      { name: 'NFC Tap Pay', value: 22, color: '#764ba2' },
      { name: 'Rewards', value: 10, color: '#6B73FF' },
    ],
    activityTitle: "Today's Consumer Pulse",
    activityMetrics: [
      { label: 'Orders Placed', value: '1,240', tone: 'white' },
      { label: 'Wallet Spend', value: '890K RWF', tone: 'emerald' },
      { label: 'Gas Topups', value: '+64', tone: 'blue' },
    ],
    districtsTitle: 'Top Consumer Districts',
    districtData: [
      { name: 'Kigali', value: 5200 },
      { name: 'Rwamagana', value: 2400 },
      { name: 'Rubavu', value: 2100 },
      { name: 'Huye', value: 1750 },
      { name: 'Rusizi', value: 1300 },
    ],
    realtimeTitle: 'Real-time App & NFC Taps',
    realtimeData: [
      { time: '00:00', transactions: 70 },
      { time: '04:00', transactions: 55 },
      { time: '08:00', transactions: 290 },
      { time: '12:00', transactions: 495 },
      { time: '16:00', transactions: 530 },
      { time: '20:00', transactions: 610 },
      { time: '24:00', transactions: 180 },
    ],
  },
};

export interface CtaSectionContent {
  heading: string;
  subheading: string;
  buttonLabel: string;
  buttonUrl: string;
}

export const DEFAULT_CTA_CONTENT: CtaSectionContent = {
  heading: 'Ready to Transform Your Distribution?',
  subheading:
    'Join hundreds of businesses already using Big Innovation Group Ltd platform to streamline their operations and grow revenue.',
  buttonLabel: 'Get Started Today',
  buttonUrl: '/login?role=wholesaler',
};

export function resolveDashboardTabs(rawTabs?: Partial<Record<DashboardTabKey, Partial<DashboardTabConfig>>>): DashboardTabsMap {
  const result = {} as DashboardTabsMap;
  for (const key of DASHBOARD_TAB_KEYS) {
    const def = DEFAULT_DASHBOARD_TABS[key];
    const custom = rawTabs?.[key] || {};
    result[key] = {
      label: custom.label || def.label,
      revenueTitle: custom.revenueTitle || def.revenueTitle,
      revenueSubtitle: custom.revenueSubtitle || def.revenueSubtitle,
      growthText: custom.growthText || def.growthText,
      salesData: Array.isArray(custom.salesData) && custom.salesData.length > 0 ? custom.salesData : def.salesData,
      categoriesTitle: custom.categoriesTitle || def.categoriesTitle,
      categoryData: Array.isArray(custom.categoryData) && custom.categoryData.length > 0 ? custom.categoryData : def.categoryData,
      activityTitle: custom.activityTitle || def.activityTitle,
      activityMetrics:
        Array.isArray(custom.activityMetrics) && custom.activityMetrics.length > 0
          ? custom.activityMetrics
          : def.activityMetrics,
      districtsTitle: custom.districtsTitle || def.districtsTitle,
      districtData: Array.isArray(custom.districtData) && custom.districtData.length > 0 ? custom.districtData : def.districtData,
      realtimeTitle: custom.realtimeTitle || def.realtimeTitle,
      realtimeData: Array.isArray(custom.realtimeData) && custom.realtimeData.length > 0 ? custom.realtimeData : def.realtimeData,
    };
  }
  return result;
}
