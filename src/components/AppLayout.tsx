import React, { useState, useEffect } from 'react';
import { Layout, Menu, Avatar, Dropdown, Space, Typography, Button, Drawer, Badge } from 'antd';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  DashboardOutlined,
  ShoppingCartOutlined,
  InboxOutlined,
  TeamOutlined,
  DollarOutlined,
  BarChartOutlined,
  UserOutlined,
  LogoutOutlined,
  ShopOutlined,
  HomeOutlined,
  MailOutlined,
  ScanOutlined,
  CreditCardOutlined,
  ApartmentOutlined,
  MenuOutlined,
  CloseOutlined,
  FireOutlined,
  GiftOutlined,
  ClockCircleOutlined,
  CalendarOutlined,
  ProjectOutlined,
  BookOutlined,
  FileTextOutlined,
  TrophyOutlined,
  UserAddOutlined,
  RocketOutlined,
  SettingOutlined,
  ThunderboltOutlined,
  UndoOutlined,
  AppstoreOutlined,
} from '@ant-design/icons';
import { BrandedName } from './BrandedName';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import { UserRole } from '../types/auth';

const ConsumerMobileCartButton: React.FC = () => {
  const { itemCount } = useCart();
  const navigate = useNavigate();
  const location = useLocation();

  const handleCartClick = () => {
    if (location.pathname.startsWith('/consumer/shop')) {
      window.dispatchEvent(new CustomEvent('big-open-shop-cart'));
    } else {
      navigate('/consumer/shop?openCart=1');
    }
  };

  return (
    <button
      type="button"
      onClick={handleCartClick}
      aria-label="Shopping cart"
      className="relative w-[38px] h-[38px] rounded-full bg-[#ecfdf5] border border-[#a7f3d0] flex items-center justify-center shrink-0"
    >
      <ShoppingCartOutlined style={{ fontSize: 19, color: '#059669' }} />
      {itemCount > 0 && (
        <span className="absolute -top-1 -right-1 bg-[#ef4444] text-white text-[10px] font-extrabold rounded-full min-w-[18px] h-[18px] px-1 flex items-center justify-center border-[1.5px] border-white leading-none">
          {itemCount}
        </span>
      )}
    </button>
  );
};

const { Header, Sider, Content } = Layout;
const { Text } = Typography;

// Menu items per role
const menuItems: Record<UserRole, { key: string; icon: React.ReactNode; label: string; path: string; mobileLabel?: string }[]> = {
  consumer: [
    { key: 'discover-retailers', icon: <ShopOutlined />, label: 'Find & Link Retailer', path: '/consumer/discover-retailers', mobileLabel: 'Link' },
    { key: 'shop', icon: <ShoppingCartOutlined />, label: 'Shop', path: '/consumer/shop', mobileLabel: 'Shop' },
    { key: 'orders', icon: <InboxOutlined />, label: 'My Orders', path: '/consumer/orders', mobileLabel: 'Orders' },
    { key: 'wallet', icon: <CreditCardOutlined />, label: 'Wallet & Cards', path: '/consumer/wallet', mobileLabel: 'Wallet' },
    { key: 'gas', icon: <FireOutlined />, label: 'Gas Top-up', path: '/consumer/gas', mobileLabel: 'Gas Top-up' },
    { key: 'gas-meter-recharge', icon: <ThunderboltOutlined />, label: 'Gas Meter Recharge', path: '/consumer/gas-meter-recharge', mobileLabel: 'Gas' },
    { key: 'rewards', icon: <GiftOutlined />, label: 'Rewards', path: '/consumer/rewards', mobileLabel: 'Rewards' },
    { key: 'profile', icon: <UserOutlined />, label: 'Profile', path: '/consumer/profile', mobileLabel: 'Profile' },
  ],
  employee: [],
  retailer: [
    { key: 'dashboard', icon: <DashboardOutlined />, label: 'Dashboard', path: '/retailer/dashboard', mobileLabel: 'Home' },
    { key: 'pos', icon: <ScanOutlined />, label: 'POS', path: '/retailer/pos', mobileLabel: 'POS' },
    { key: 'add-stock', icon: <ShoppingCartOutlined />, label: 'Add Stock', path: '/retailer/add-stock', mobileLabel: 'Add Stock' },
    { key: 'inventory', icon: <InboxOutlined />, label: 'Inventory', path: '/retailer/inventory', mobileLabel: 'Stock' },
    { key: 'orders', icon: <ShoppingCartOutlined />, label: 'Orders', path: '/retailer/orders', mobileLabel: 'Orders' },
    { key: 'purchase-orders', icon: <InboxOutlined />, label: 'Stock Orders', path: '/retailer/purchase-orders', mobileLabel: 'Wholesale' },
    { key: 'customer-requests', icon: <UserAddOutlined />, label: 'Customer Requests', path: '/retailer/customer-requests', mobileLabel: 'Customers' },
    { key: 'wholesalers', icon: <TeamOutlined />, label: 'Find Wholesaler', path: '/retailer/wholesalers', mobileLabel: 'Wholesalers' },
    { key: 'wallet', icon: <DollarOutlined />, label: 'Wallet & Credit', path: '/retailer/wallet', mobileLabel: 'Wallet' },
    { key: 'management', icon: <CreditCardOutlined />, label: 'My Management', path: '/retailer/management', mobileLabel: 'Manage' },
    { key: 'analytics', icon: <BarChartOutlined />, label: 'Analytics', path: '/retailer/analytics', mobileLabel: 'Stats' },
    { key: 'profit-invoices', icon: <FileTextOutlined />, label: 'Profit Invoices', path: '/retailer/profit-invoices', mobileLabel: 'Invoices' },
    { key: 'taxes', icon: <FileTextOutlined />, label: 'Tax Management', path: '/retailer/taxes', mobileLabel: 'Taxes' },
    { key: 'profile', icon: <UserOutlined />, label: 'Profile', path: '/retailer/profile', mobileLabel: 'Profile' },
  ],
  wholesaler: [
    { key: 'dashboard', icon: <DashboardOutlined />, label: 'Dashboard', path: '/wholesaler/dashboard', mobileLabel: 'Home' },
    { key: 'inventory', icon: <InboxOutlined />, label: 'Inventory', path: '/wholesaler/inventory', mobileLabel: 'Stock' },
    { key: 'orders', icon: <ShoppingCartOutlined />, label: 'Retailer Orders', path: '/wholesaler/orders', mobileLabel: 'Orders' },
    { key: 'retailers', icon: <TeamOutlined />, label: 'My Retailers', path: '/wholesaler/retailers', mobileLabel: 'Retailers' },
    { key: 'link-requests', icon: <UserAddOutlined />, label: 'Link Requests', path: '/wholesaler/link-requests', mobileLabel: 'Requests' },
    { key: 'wallet', icon: <CreditCardOutlined />, label: 'Wallet & Credit', path: '/wholesaler/wallet', mobileLabel: 'Wallet' },
    { key: 'management', icon: <ShopOutlined />, label: 'My Management', path: '/wholesaler/management', mobileLabel: 'Manage' },
    { key: 'analytics', icon: <BarChartOutlined />, label: 'Analytics', path: '/wholesaler/analytics', mobileLabel: 'Stats' },
    { key: 'profit-invoices', icon: <FileTextOutlined />, label: 'Profit Invoices', path: '/wholesaler/profit-invoices', mobileLabel: 'Invoices' },
    { key: 'taxes', icon: <FileTextOutlined />, label: 'Tax Management', path: '/wholesaler/taxes', mobileLabel: 'Taxes' },
    { key: 'profile', icon: <UserOutlined />, label: 'Profile', path: '/wholesaler/profile', mobileLabel: 'Profile' },
  ],
  admin: [
    { key: 'dashboard', icon: <DashboardOutlined />, label: 'Dashboard', path: '/admin/dashboard', mobileLabel: 'Home' },
    { key: 'accounts', icon: <TeamOutlined />, label: 'Account Management', path: '/admin/accounts', mobileLabel: 'Accounts' },
    { key: 'products', icon: <InboxOutlined />, label: 'Product Listing', path: '/admin/products', mobileLabel: 'Products' },
    { key: 'categories', icon: <ApartmentOutlined />, label: 'Categories', path: '/admin/categories', mobileLabel: 'Categories' },
    { key: 'customers', icon: <UserOutlined />, label: 'Customers', path: '/admin/customers', mobileLabel: 'Users' },
    { key: 'retailers', icon: <ShopOutlined />, label: 'Retailers', path: '/admin/retailers', mobileLabel: 'Retailers' },
    { key: 'wholesalers', icon: <TeamOutlined />, label: 'Wholesalers', path: '/admin/wholesalers', mobileLabel: 'Wholesalers' },
    { key: 'loans', icon: <DollarOutlined />, label: 'Loans', path: '/admin/loans', mobileLabel: 'Loans' },
    { key: 'refund-requests', icon: <UndoOutlined />, label: 'Refund Requests', path: '/admin/refund-requests', mobileLabel: 'Refunds' },
    { key: 'profit-invoices', icon: <FileTextOutlined />, label: 'Profit Invoices', path: '/admin/profit-invoices', mobileLabel: 'Profits' },
    { key: 'nfc-cards', icon: <CreditCardOutlined />, label: 'NFC Cards', path: '/admin/nfc-cards', mobileLabel: 'Cards' },
    { key: 'gas-meters', icon: <FireOutlined />, label: 'Gas Meters', path: '/admin/gas-meters', mobileLabel: 'Meters' },
    { key: 'pricing-config', icon: <SettingOutlined />, label: 'Pricing Config', path: '/admin/pricing-config', mobileLabel: 'Pricing' },
    { key: 'reports', icon: <BarChartOutlined />, label: 'Reports', path: '/admin/reports', mobileLabel: 'Reports' },
    { key: 'email-monitoring', icon: <MailOutlined />, label: 'Email Monitoring', path: '/admin/email-monitoring', mobileLabel: 'Emails' },
    { key: 'email-templates', icon: <FileTextOutlined />, label: 'Email Templates', path: '/admin/email-templates', mobileLabel: 'Templates' },
    { key: 'content-management', icon: <FileTextOutlined />, label: 'Website Content', path: '/admin/content', mobileLabel: 'Content' },
    { key: 'taxes', icon: <FileTextOutlined />, label: 'Tax Management', path: '/admin/taxes', mobileLabel: 'Taxes' },
    { key: 'profile', icon: <UserOutlined />, label: 'Profile', path: '/admin/profile', mobileLabel: 'Profile' },
  ],
};

// Mobile bottom nav items (limited to 5 most important items per role)
const mobileBottomNavItems: Record<UserRole, string[]> = {
  consumer: ['shop', 'orders', 'gas-meter-recharge', 'wallet'],
  employee: ['attendance', 'projects', 'payslips', 'profile'],
  retailer: ['dashboard', 'pos', 'customer-requests', 'orders', 'wallet'],
  wholesaler: ['dashboard', 'orders', 'retailers', 'wallet', 'management'],
  admin: ['dashboard', 'employees', 'payroll', 'accounts', 'customers'],
};

// Theme colors per role
const themeColors: Record<UserRole, { primary: string; gradient: string; light: string }> = {
  consumer: { primary: '#10b981', gradient: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', light: 'rgba(16, 185, 129, 0.1)' },
  employee: { primary: '#f59e0b', gradient: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)', light: 'rgba(245, 158, 11, 0.1)' },
  retailer: { primary: '#3b82f6', gradient: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)', light: 'rgba(59, 130, 246, 0.1)' },
  wholesaler: { primary: '#8b5cf6', gradient: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)', light: 'rgba(139, 92, 246, 0.1)' },
  admin: { primary: '#ef4444', gradient: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)', light: 'rgba(239, 68, 68, 0.1)' },
};

export const AppLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const [drawerVisible, setDrawerVisible] = useState(false);

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
      if (window.innerWidth >= 768) {
        setDrawerVisible(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  if (!user) return null;

  const currentMenuItems = menuItems[user.role];
  const themeColor = themeColors[user.role];
  const bottomNavKeys = mobileBottomNavItems[user.role];
  const bottomNavItems = bottomNavKeys
    .map((key) => currentMenuItems?.find((item) => item.key === key))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  const handleMenuClick = (path: string) => {
    navigate(path);
    setDrawerVisible(false);
  };

  const handleLogout = () => {
    logout();
    // Redirect to home page after logout
    window.location.href = '/';
  };

  const userMenuItems = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: 'Profile',
      onClick: () => navigate(`/${user.role}/profile`),
    },
    {
      key: 'divider',
      type: 'divider' as const,
    },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: 'Logout',
      danger: true,
      onClick: handleLogout,
    },
  ];

  // Find active menu key based on current path (longest match first to handle prefixes like /gas vs /gas-meter-recharge)
  const activeKey = [...(currentMenuItems || [])]
    .sort((a, b) => b.path.length - a.path.length)
    .find((item) => location.pathname.startsWith(item.path))?.key || 
    currentMenuItems?.[0]?.key || 'dashboard';

  // Ensure menu items exist
  if (!currentMenuItems || currentMenuItems.length === 0) {
    console.error('No menu items found for role:', user.role);
    return null;
  }

  // Mobile Layout
  if (isMobile) {
    const isConsumerMobile = user.role === 'consumer';
    const userDisplayName = user.name || user.email?.split('@')[0] || 'Consumer';
    const userInitial = userDisplayName.charAt(0).toUpperCase();
    const isMoreActive = ['discover-retailers', 'gas', 'rewards', 'profile'].includes(activeKey);
    const consumerActiveTabIdx =
      activeKey === 'shop'
        ? 0
        : activeKey === 'orders'
          ? 1
          : activeKey === 'gas-meter-recharge'
            ? 2
            : activeKey === 'wallet'
              ? 3
              : 4;

    return (
      <div className={`min-h-screen ${isConsumerMobile ? 'bg-[#f8fafc]' : 'bg-gray-50'} flex flex-col w-full max-w-full overflow-x-hidden`}>
        {/* Mobile Header */}
        {isConsumerMobile ? (
          <header className="fixed top-0 left-0 right-0 z-50 h-14 bg-white border-b border-[#f1f5f9] shadow-[0_1px_3px_rgba(0,0,0,0.05)] flex items-center justify-between px-3.5 max-w-full">
            <button
              type="button"
              onClick={() => setDrawerVisible(true)}
              aria-label="Open menu"
              className="w-[38px] h-[38px] shrink-0 flex items-center justify-center rounded-[10px] bg-[#f8fafc] border border-[#e2e8f0] text-[#0f172a]"
            >
              <MenuOutlined style={{ fontSize: 19 }} />
            </button>

            <div className="flex-1 flex flex-col items-center justify-center px-2 min-w-0">
              <div className="h-[26px] flex items-center justify-center overflow-hidden">
                <img src="/logo-big.png" alt="BIG" className="h-[34px] w-auto object-contain" />
              </div>
              <span className="text-[8.5px] font-black tracking-[1px] text-[#047857] leading-none mt-0.5 uppercase truncate max-w-full">
                BIG INNOVATION GROUP LTD
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <ConsumerMobileCartButton />
              <Dropdown menu={{ items: userMenuItems }} placement="bottomRight" trigger={['click']}>
                <button type="button" aria-label="User profile" className="relative p-0.5 shrink-0 bg-transparent border-0">
                  <div className="w-9 h-9 rounded-full bg-[#059669] border-2 border-[#d1fae5] flex items-center justify-center text-white text-[15px] font-extrabold leading-none">
                    {userInitial}
                  </div>
                  <span className="absolute bottom-0.5 right-0.5 w-2.5 h-2.5 rounded-full bg-[#22c55e] border-2 border-white" />
                </button>
              </Dropdown>
            </div>
          </header>
        ) : (
          <header
            className="fixed top-0 left-0 right-0 z-50 h-14 flex items-center justify-between gap-2 px-3 shadow-sm max-w-full overflow-hidden"
            style={{ background: themeColor.gradient }}
          >
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <button
                onClick={() => setDrawerVisible(true)}
                className="w-9 h-9 shrink-0 flex items-center justify-center rounded-lg bg-white/20 text-white"
              >
                <MenuOutlined style={{ fontSize: 18 }} />
              </button>
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <div className="w-10 h-10 shrink-0 bg-white rounded-lg flex items-center justify-center shadow-sm overflow-hidden">
                  <img src="/logo-big.png" alt="BIG Logo" style={{ height: 42, width: 'auto', objectFit: 'contain' }} />
                </div>
                <div className="min-w-0 flex-1">
                  <BrandedName size="sm" isWhite className="block truncate w-full" />
                </div>
              </div>
            </div>

            <Dropdown menu={{ items: userMenuItems }} placement="bottomRight" trigger={['click']}>
              <button className="shrink-0 flex items-center gap-1.5 bg-white/20 rounded-full px-2 py-1 pr-2.5">
                <Avatar
                  style={{ backgroundColor: 'white', color: themeColor.primary }}
                  icon={<UserOutlined />}
                  size={26}
                />
                <span className="text-white text-xs font-medium max-w-[72px] truncate">
                  {user.name || user.email?.split('@')[0]}
                </span>
              </button>
            </Dropdown>
          </header>
        )}

        {/* Mobile Drawer Menu */}
        <Drawer
          title={
            isConsumerMobile ? (
              <div className="flex items-center justify-between w-full">
                <div className="flex flex-col items-center">
                  <div className="h-[32px] flex items-center justify-center overflow-hidden">
                    <img src="/logo-big.png" alt="BIG" className="h-[40px] w-auto object-contain" />
                  </div>
                  <span className="text-[9px] font-black tracking-[1px] text-[#047857] uppercase leading-none mt-0.5">
                    BIG INNOVATION GROUP LTD
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerVisible(false)}
                  aria-label="Close menu"
                  className="p-1.5 text-[#64748b] hover:text-[#0f172a] rounded-lg bg-transparent border-0"
                >
                  <CloseOutlined style={{ fontSize: 18 }} />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <div
                  className="w-16 h-16 rounded-xl flex items-center justify-center overflow-hidden"
                  style={{ background: 'white', border: '1px solid #f0f0f0' }}
                >
                  <img src="/logo-big.png" alt="B" style={{ height: 60, objectFit: 'contain' }} />
                </div>
                <div>
                  <BrandedName size="lg" color={themeColor.primary} />
                  <div className="text-[10px] text-gray-400 uppercase tracking-widest mt-1.5 font-medium">{user.role} Portal</div>
                </div>
              </div>
            )
          }
          placement="left"
          width={isConsumerMobile ? 300 : 280}
          closable={!isConsumerMobile}
          onClose={() => setDrawerVisible(false)}
          open={drawerVisible}
          closeIcon={<CloseOutlined />}
          styles={{
            wrapper: isConsumerMobile ? { maxWidth: '82vw' } : undefined,
            body: { padding: 0, display: 'flex', flexDirection: 'column', height: '100%' },
            header: {
              borderBottom: '1px solid #f1f5f9',
              padding: isConsumerMobile ? '14px 16px' : undefined,
            },
          }}
        >
          <div className="flex flex-col flex-1 justify-between py-2 overflow-y-auto">
            <div>
              {isConsumerMobile && (
                <div className="mx-3 mt-1 mb-2.5 p-3 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#059669] text-white font-extrabold text-base flex items-center justify-center shrink-0">
                    {userInitial}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[15px] font-bold text-[#0f172a] truncate">{userDisplayName}</div>
                    <div className="text-xs font-semibold text-[#059669] capitalize">{user.role}</div>
                  </div>
                  <span className="w-2 h-2 rounded-full bg-[#22c55e] shrink-0" />
                </div>
              )}

              {/* Menu Items */}
              <div className={isConsumerMobile ? 'px-3 space-y-0.5' : ''}>
                {currentMenuItems.map((item) => {
                  const isActive = activeKey === item.key;
                  if (isConsumerMobile) {
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => handleMenuClick(item.path)}
                        className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-[10px] border-0 text-left transition-colors ${
                          isActive ? 'bg-[#e6f4ea]' : 'bg-transparent hover:bg-[#f8fafc]'
                        }`}
                      >
                        <span
                          className="w-7 flex items-center justify-center shrink-0"
                          style={{ fontSize: 18, color: isActive ? '#059669' : '#64748b' }}
                        >
                          {item.icon}
                        </span>
                        <span
                          className={`text-sm flex-1 truncate ${
                            isActive ? 'font-bold text-[#065f46]' : 'font-medium text-[#475569]'
                          }`}
                        >
                          {item.label}
                        </span>
                      </button>
                    );
                  }
                  return (
                    <div
                      key={item.key}
                      className={`flex items-center gap-3 px-4 py-3 cursor-pointer transition-all ${isActive
                        ? 'border-r-4'
                        : 'hover:bg-gray-50'
                        }`}
                      style={{
                        backgroundColor: isActive ? themeColor.light : undefined,
                        borderColor: isActive ? themeColor.primary : undefined,
                      }}
                      onClick={() => handleMenuClick(item.path)}
                    >
                      <span style={{ fontSize: 20, color: isActive ? themeColor.primary : '#6b7280' }}>
                        {item.icon}
                      </span>
                      <span
                        className="font-medium"
                        style={{ color: isActive ? themeColor.primary : '#374151' }}
                      >
                        {item.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {isConsumerMobile ? (
              <div className="mt-3 pt-3 px-4 pb-2 border-t border-[#f1f5f9]">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-[10px] bg-[#fef2f2] border border-[#fecaca] text-left mb-2.5"
                >
                  <span className="w-7 h-7 rounded-full bg-[#fee2e2] flex items-center justify-center shrink-0">
                    <LogoutOutlined style={{ fontSize: 15, color: '#dc2626' }} />
                  </span>
                  <span className="text-sm font-bold text-[#dc2626]">Log Out</span>
                </button>
                <div className="flex items-center justify-center gap-2.5 text-[11px] text-[#94a3b8]">
                  <a href="/privacy-policy" className="hover:text-gray-600">Privacy Policy</a>
                  <span>•</span>
                  <a href="/terms-of-service" className="hover:text-gray-600">Terms of Service</a>
                </div>
              </div>
            ) : (
              <div>
                <div className="h-px bg-gray-100 my-2" />

                {/* Logout */}
                <div
                  className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-red-50 transition-colors"
                  onClick={handleLogout}
                >
                  <LogoutOutlined style={{ fontSize: 20, color: '#ef4444' }} />
                  <span className="text-red-500 font-medium">Logout</span>
                </div>

                <div className="px-4 pt-3 pb-2 flex items-center gap-3 text-xs text-gray-400">
                  <a href="/privacy-policy" className="hover:text-gray-600">Privacy Policy</a>
                  <span>•</span>
                  <a href="/terms-of-service" className="hover:text-gray-600">Terms of Service</a>
                </div>
              </div>
            )}
          </div>
        </Drawer>

        {/* Main Content */}
        <main className={`flex-1 mt-14 ${isConsumerMobile ? 'mb-[60px]' : 'mb-16'} overflow-y-auto overflow-x-hidden w-full`}>
          <div className={isConsumerMobile ? 'p-3' : 'p-4'}>
            <Outlet />
          </div>
        </main>

        {/* Mobile Bottom Navigation */}
        {isConsumerMobile ? (
          <nav
            className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-[#e2e8f0] shadow-[0_-2px_6px_rgba(0,0,0,0.05)]"
            style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
          >
            <div className="relative grid grid-cols-5 h-[60px]">
              <div
                className="pointer-events-none absolute top-0 left-0 w-1/5 flex justify-center transition-transform duration-200"
                style={{ transform: `translateX(${consumerActiveTabIdx * 100}%)` }}
              >
                <div className="w-7 h-[3px] rounded-b bg-[#059669]" />
              </div>

              {bottomNavItems.map((item) => {
                const isActive = activeKey === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleMenuClick(item.path)}
                    className="flex flex-col items-center justify-center h-full pt-1 bg-transparent border-0"
                  >
                    <span style={{ fontSize: 20, color: isActive ? '#059669' : '#94a3b8', lineHeight: 1 }}>
                      {item.icon}
                    </span>
                    <span
                      className={`text-[11px] mt-1 leading-none ${
                        isActive ? 'text-[#059669] font-extrabold' : 'text-[#94a3b8] font-semibold'
                      }`}
                    >
                      {item.mobileLabel || item.label}
                    </span>
                  </button>
                );
              })}

              <button
                key="more"
                type="button"
                onClick={() => setDrawerVisible(true)}
                className="flex flex-col items-center justify-center h-full pt-1 bg-transparent border-0"
              >
                <span style={{ fontSize: 20, color: isMoreActive ? '#059669' : '#94a3b8', lineHeight: 1 }}>
                  <AppstoreOutlined />
                </span>
                <span
                  className={`text-[11px] mt-1 leading-none ${
                    isMoreActive ? 'text-[#059669] font-extrabold' : 'text-[#94a3b8] font-semibold'
                  }`}
                >
                  More
                </span>
              </button>
            </div>
          </nav>
        ) : (
          <nav
            className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 shadow-lg"
            style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
          >
            <div className="flex items-center justify-around h-16">
              {bottomNavItems.map((item) => {
                const isActive = activeKey === item.key;
                return (
                  <button
                    key={item.key}
                    onClick={() => handleMenuClick(item.path)}
                    className={`flex flex-col items-center justify-center flex-1 h-full py-1 px-1 transition-opacity ${isActive ? 'opacity-100' : 'opacity-65 hover:opacity-100'
                      }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center mb-0.5 transition-all ${isActive ? 'shadow-lg' : ''
                        }`}
                      style={{
                        background: isActive ? themeColor.gradient : 'transparent',
                        color: isActive ? 'white' : '#6b7280',
                        fontSize: 20,
                      }}
                    >
                      {item.icon}
                    </div>
                    <span
                      className={`text-[10px] font-medium transition-colors ${isActive ? '' : 'text-gray-500'
                        }`}
                      style={{ color: isActive ? themeColor.primary : undefined }}
                    >
                      {item.mobileLabel || item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </nav>
        )}
      </div>
    );
  }

  // Desktop Layout
  return (
    <Layout style={{ minHeight: '100vh' }}>
      {/* Sidebar - Fixed */}
      <Sider
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        theme="light"
        style={{
          position: 'fixed',
          left: 0,
          top: 0,
          bottom: 0,
          height: '100vh',
          overflow: 'auto',
          boxShadow: '2px 0 8px rgba(0,0,0,0.1)',
          zIndex: 100,
        }}
      >
        {/* Logo */}
        <div
          style={{
            height: 180,
            padding: '10px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            borderBottom: '1px solid #f0f0f0',
            transition: 'all 0.2s',
            overflow: 'hidden',
            backgroundColor: '#fff',
            textAlign: 'center'
          }}
        >
          {collapsed ? (
            <img src="/logo-big.png" alt="B" style={{ height: 60, width: 'auto', objectFit: 'contain' }} />
          ) : (
            <>
              <div style={{ height: 120, display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', overflow: 'hidden' }}>
                <img 
                  src="/logo-big.png" 
                  alt="BIG" 
                  style={{ 
                    height: 100, 
                    width: 'auto', 
                    objectFit: 'contain',
                  }} 
                />
              </div>
              <div style={{ marginTop: 5, zIndex: 10, position: 'relative' }}>
                <BrandedName 
                  size="xl" 
                  color={user.role === 'consumer' ? '#059669' : themeColor.primary} 
                />
              </div>
            </>
          )}
        </div>

        {/* Menu */}
        <Menu
          mode="inline"
          selectedKeys={[activeKey]}
          style={{ borderRight: 0, marginTop: 8 }}
          items={currentMenuItems.map((item) => ({
            key: item.key,
            icon: item.icon,
            label: item.label,
            onClick: () => handleMenuClick(item.path),
          }))}
        />
        {!collapsed && (
          <div style={{ padding: '12px 16px', fontSize: 11, color: '#9ca3af', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <a href="/privacy-policy" style={{ color: '#6b7280' }}>Privacy Policy</a>
            <span>•</span>
            <a href="/terms-of-service" style={{ color: '#6b7280' }}>Terms of Service</a>
          </div>
        )}
      </Sider>

      <Layout style={{ marginLeft: collapsed ? 80 : 200, transition: 'margin-left 0.2s' }}>
        {/* Header - Fixed */}
        <Header
          style={{
            position: 'fixed',
            top: 0,
            right: 0,
            left: collapsed ? 80 : 200,
            background: '#fff',
            padding: '0 24px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
            zIndex: 99,
            transition: 'left 0.2s',
          }}
        >
          <div />

          {/* User dropdown */}
          <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
            <Space style={{ cursor: 'pointer', padding: '8px 0' }}>
              <Avatar
                style={{ backgroundColor: themeColor.primary }}
                icon={<UserOutlined />}
                size="default"
              />
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                minWidth: 80,
                maxWidth: 180,
              }}>
                <Text
                  strong
                  style={{
                    display: 'block',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    maxWidth: '100%',
                    lineHeight: 1.3,
                  }}
                >
                  {user.name || user.email}
                </Text>
                <Text
                  type="secondary"
                  style={{
                    fontSize: 11,
                    lineHeight: 1.2,
                    textTransform: 'capitalize',
                  }}
                >
                  {user.role}
                </Text>
              </div>
            </Space>
          </Dropdown>
        </Header>

        {/* Content - Scrollable */}
        <Content
          style={{
            marginTop: 64,
            padding: 24,
            background: '#fff',
            borderRadius: 8,
            minHeight: 'calc(100vh - 64px - 48px)',
            overflow: 'auto',
          }}
        >
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
};