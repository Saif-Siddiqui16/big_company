import React, { useState, useEffect } from 'react';
import {
  Card,
  Row,
  Col,
  Typography,
  Avatar,
  Form,
  Input,
  Button,
  Divider,
  message,
  Space,
  Tag,
  List,
  Switch,
  Spin,
  Modal,
} from 'antd';
import {
  UserOutlined,
  PhoneOutlined,
  MailOutlined,
  HomeOutlined,
  EditOutlined,
  SaveOutlined,
  BellOutlined,
  LockOutlined,
  CreditCardOutlined,
  HistoryOutlined,
  ShopOutlined,
  LinkOutlined,
  CalendarOutlined,
  MobileOutlined,
  SettingOutlined,
  EnvironmentOutlined,
  RightOutlined,
  LogoutOutlined,
  ClockCircleOutlined,
  ThunderboltOutlined,
  ShoppingOutlined,
  KeyOutlined,
  SafetyCertificateOutlined,
  FileTextOutlined,
  ExportOutlined,
} from '@ant-design/icons';
import { useAuth } from '../../contexts/AuthContext';
import { API_URL } from '../../config';
import { authApi } from '../../services/apiService';

const { Title, Text } = Typography;

export const ProfilePage: React.FC = () => {
  const { user, token, logout } = useAuth();
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [form] = Form.useForm();
  const [pinForm] = Form.useForm();
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<'account' | 'activity' | 'settings'>('account');

  // State for API data
  const [profileData, setProfileData] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [activity, setActivity] = useState<any[]>([]);
  const [preferences, setPreferences] = useState<any>(null);

  // Fetch all profile data on mount
  useEffect(() => {
    fetchProfileData();
  }, []);

  const fetchProfileData = async () => {
    if (!token) {
      setPageLoading(false);
      return;
    }

    try {
      setPageLoading(true);

      const headers = {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      };

      // Fetch all data in parallel
      const [profileRes, statsRes, activityRes, preferencesRes] = await Promise.all([
        fetch(`${API_URL}/store/customers/me`, { headers }),
        fetch(`${API_URL}/store/customers/me/stats`, { headers }),
        fetch(`${API_URL}/store/customers/me/activity`, { headers }),
        fetch(`${API_URL}/store/customers/me/preferences`, { headers }),
      ]);

      const profileJson = await profileRes.json();
      const statsJson = await statsRes.json();
      const activityJson = await activityRes.json();
      const preferencesJson = await preferencesRes.json();

      if (profileJson.success) {
        setProfileData(profileJson.data);
        // Update form with fetched data after render
        setTimeout(() => {
          form.setFieldsValue({
            name: profileJson.data.full_name || user?.name,
            phone: profileJson.data.phone || user?.phone,
            email: profileJson.data.email || user?.email,
            address: profileJson.data.address || '',
            landmark: profileJson.data.landmark || '',
          });
        }, 0);
      }

      if (statsJson.success) {
        setStats(statsJson.data);
      }

      if (activityJson.success) {
        setActivity(activityJson.data);
      }

      if (preferencesJson.success) {
        setPreferences(preferencesJson.data);
      }
    } catch (error) {
      console.error('Error fetching profile data:', error);
      message.error('Failed to load profile data');
    } finally {
      setPageLoading(false);
    }
  };

  const handleSave = async (values: any) => {
    if (!token) return;

    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/store/customers/me`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          full_name: values.name,
          phone: values.phone,
          email: values.email,
          address: values.address,
          landmark: values.landmark,
        }),
      });

      const data = await response.json();

      if (data.success) {
        message.success('Profile updated successfully');
        setProfileData(data.data);
        setEditing(false);
      } else {
        message.error(data.error || 'Failed to update profile');
      }
    } catch (error) {
      console.error('Error updating profile:', error);
      message.error('Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePin = async (values: any) => {
    setLoading(true);
    try {
      await authApi.updatePin({
        new_pin: values.new_pin,
      });
      message.success('PIN updated successfully');
      setIsPinModalOpen(false);
      pinForm.resetFields();
    } catch (error: any) {
      message.error(error.response?.data?.error || 'Failed to update PIN');
    } finally {
      setLoading(false);
    }
  };

  const handlePreferenceChange = async (key: string, value: boolean) => {
    if (!token) return;

    try {
      const updatedPreferences = {
        push_notifications: preferences?.push_notifications,
        email_notifications: preferences?.email_notifications,
        sms_notifications: preferences?.sms_notifications,
        [key]: value,
      };

      const response = await fetch(`${API_URL}/store/customers/me/preferences`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updatedPreferences),
      });

      const data = await response.json();

      if (data.success) {
        setPreferences(data.data);
        message.success('Preferences updated successfully');
      } else {
        message.error(data.error || 'Failed to update preferences');
      }
    } catch (error) {
      console.error('Error updating preferences:', error);
      message.error('Failed to update preferences');
    }
  };

  if (pageLoading) {
    return (
      <div style={{ padding: '24px', textAlign: 'center', marginTop: '100px' }}>
        <Spin size="large" />
        <div style={{ marginTop: 16 }}>Loading profile...</div>
      </div>
    );
  }

  return (
    <div className="p-0 md:p-6">
      {/* Desktop Header (unchanged) */}
      <div
        className="hidden md:block"
        style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          padding: '32px',
          borderRadius: 12,
          marginBottom: 24,
          color: 'white',
        }}
      >
        <Row align="middle" gutter={24}>
          <Col>
            <Avatar
              size={100}
              icon={<UserOutlined />}
              style={{
                backgroundColor: 'rgba(255,255,255,0.2)',
                border: '3px solid white',
              }}
            />
          </Col>
          <Col flex={1}>
            <Title level={2} style={{ color: 'white', margin: 0 }}>
              {profileData?.full_name || user?.name || 'Consumer'}
            </Title>
            <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 16 }}>
              <PhoneOutlined /> {profileData?.phone || user?.phone || '+250788000001'}
            </Text>
            <div style={{ marginTop: 8 }}>
              {profileData?.is_verified && <Tag color="green">Verified Account</Tag>}
              {profileData?.membership_type === 'premium' && <Tag color="blue">Premium Member</Tag>}
              {profileData?.membership_type === 'standard' && <Tag color="default">Standard Member</Tag>}
            </div>
          </Col>
          <Col>
            <Button
              type={editing ? 'primary' : 'default'}
              icon={editing ? <SaveOutlined /> : <EditOutlined />}
              onClick={() => (editing ? form.submit() : setEditing(true))}
              loading={loading}
              style={editing ? {} : { background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white' }}
            >
              {editing ? 'Save Changes' : 'Edit Profile'}
            </Button>
          </Col>
        </Row>
      </div>

      {/* Mobile Profile Hero matching 8_ProfileScreen */}
      <div
        className="md:hidden rounded-[18px] p-[18px] mb-3.5 text-white"
        style={{
          background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 55%, #6366f1 100%)',
          boxShadow: '0 4px 12px rgba(79, 70, 229, 0.25)',
        }}
      >
        <div className="flex items-center">
          <div className="w-14 h-14 rounded-full bg-white/20 border-[2.5px] border-white flex items-center justify-center text-[22px] font-extrabold shrink-0">
            {(profileData?.full_name || user?.name || 'C').charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1 ml-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[18px] font-extrabold tracking-tight truncate">
                {profileData?.full_name || user?.name || 'Consumer'}
              </span>
              <button
                type="button"
                onClick={() => (editing ? form.submit() : setEditing(true))}
                className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white/25 border border-white/35 text-white text-xs font-bold focus:outline-none"
              >
                {editing ? <SaveOutlined style={{ fontSize: 12 }} /> : <EditOutlined style={{ fontSize: 12 }} />}
                <span>{editing ? 'Save' : 'Edit'}</span>
              </button>
            </div>
            <div className="text-xs text-white/90 font-medium mt-0.5 flex items-center gap-1">
              <PhoneOutlined style={{ fontSize: 11 }} />
              <span>{profileData?.phone || user?.phone || '+250788000001'}</span>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 mt-2.5 pl-[68px]">
          {profileData?.is_verified && (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-[10px] bg-[#16a34a] text-white">
              ✓ Verified Account
            </span>
          )}
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-[10px] bg-white/20 text-white">
            {profileData?.membership_type === 'premium' ? 'Premium Member' : 'Standard Member'}
          </span>
        </div>
      </div>

      {/* Mobile 3-Column Stats Card matching 8_ProfileScreen */}
      <div className="md:hidden grid grid-cols-3 divide-x divide-[#f1f5f9] rounded-[14px] bg-white border border-[#e2e8f0] py-3.5 px-2 mb-3.5 shadow-sm text-center">
        <div className="px-1">
          <div className="text-[16px] font-extrabold text-[#1e293b]">{stats?.total_orders ?? 0}</div>
          <div className="text-[11px] font-semibold text-[#64748b] mt-0.5">Total Orders</div>
          <div className="text-[9px] text-[#94a3b8]">Online + Shop</div>
        </div>
        <div className="px-1">
          <div className="text-[16px] font-extrabold text-[#059669] truncate">
            {(stats?.wallet_balance ?? 0).toLocaleString()}
          </div>
          <div className="text-[11px] font-semibold text-[#64748b] mt-0.5">Balance (RWF)</div>
          <div className="text-[9px] text-[#94a3b8]">Dashboard + Credit</div>
        </div>
        <div className="px-1">
          <div className="text-[16px] font-extrabold text-[#d97706]">
            {stats?.gas_rewards?.toFixed(4) ?? '0.0000'}
          </div>
          <div className="text-[11px] font-semibold text-[#64748b] mt-0.5">Gas Rewards</div>
          <div className="text-[9px] text-[#94a3b8]">Cubic Meters (M³)</div>
        </div>
      </div>

      {/* Mobile Tab Bar matching 8_ProfileScreen: Account | Recent Activity | Settings */}
      <div className="md:hidden flex bg-white rounded-xl p-1 mb-4 shadow-sm border border-[#e2e8f0]">
        <button
          type="button"
          onClick={() => setMobileTab('account')}
          className={`flex-1 flex items-center justify-center gap-1 py-2.5 rounded-lg border-0 text-[12px] font-semibold focus:outline-none transition-colors ${
            mobileTab === 'account' ? 'bg-[#eef2ff] text-[#4f46e5] font-bold' : 'bg-transparent text-[#64748b]'
          }`}
        >
          <UserOutlined style={{ fontSize: 14 }} />
          <span>Account</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('activity')}
          className={`flex-1 flex items-center justify-center gap-1 py-2.5 rounded-lg border-0 text-[12px] font-semibold focus:outline-none transition-colors ${
            mobileTab === 'activity' ? 'bg-[#eef2ff] text-[#4f46e5] font-bold' : 'bg-transparent text-[#64748b]'
          }`}
        >
          <ClockCircleOutlined style={{ fontSize: 14 }} />
          <span>Recent Activity</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('settings')}
          className={`flex-1 flex items-center justify-center gap-1 py-2.5 rounded-lg border-0 text-[12px] font-semibold focus:outline-none transition-colors ${
            mobileTab === 'settings' ? 'bg-[#eef2ff] text-[#4f46e5] font-bold' : 'bg-transparent text-[#64748b]'
          }`}
        >
          <SettingOutlined style={{ fontSize: 14 }} />
          <span>Settings</span>
        </button>
      </div>

      {/* Mobile Tab Content matching 8_ProfileScreen */}
      <div className="md:hidden">
        {mobileTab === 'account' && !editing && (
          <div className="space-y-3.5 mb-3.5">
            {/* Personal Information Key-Value Card */}
            <div className="bg-white rounded-[14px] p-4 shadow-sm border border-[#e2e8f0]">
              <div className="flex items-center justify-between mb-3.5">
                <div className="flex items-center gap-2">
                  <UserOutlined style={{ fontSize: 18, color: '#4f46e5' }} />
                  <span className="text-[15px] font-bold text-[#0f172a]">Personal Information</span>
                </div>
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="bg-transparent border-0 p-0 text-[13px] font-bold text-[#4f46e5] focus:outline-none"
                >
                  Edit
                </button>
              </div>

              <div className="divide-y divide-[#f1f5f9]">
                <div className="flex items-center justify-between py-2.5 gap-3">
                  <span className="text-[13px] text-[#64748b] font-medium">Full Name</span>
                  <span className="text-[13px] font-semibold text-[#0f172a] text-right truncate max-w-[62%]">
                    {profileData?.full_name || user?.name || 'N/A'}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2.5 gap-3">
                  <span className="text-[13px] text-[#64748b] font-medium">Phone Number</span>
                  <span className="text-[13px] font-semibold text-[#0f172a] text-right">
                    {profileData?.phone || user?.phone || 'N/A'}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2.5 gap-3">
                  <span className="text-[13px] text-[#64748b] font-medium">Email Address</span>
                  <span className="text-[13px] font-semibold text-[#0f172a] text-right truncate max-w-[62%]">
                    {profileData?.email || user?.email || 'N/A'}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2.5 gap-3">
                  <span className="text-[13px] text-[#64748b] font-medium">Delivery Address</span>
                  <span className="text-[13px] font-semibold text-[#0f172a] text-right break-words max-w-[62%]">
                    {profileData?.address || 'No address saved'}
                  </span>
                </div>
                {profileData?.landmark && (
                  <div className="flex items-center justify-between py-2.5 gap-3">
                    <span className="text-[13px] text-[#64748b] font-medium">Landmark / Gate</span>
                    <span className="text-[13px] font-semibold text-[#0f172a] text-right break-words max-w-[62%]">
                      {profileData.landmark}
                    </span>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setEditing(true)}
                className="w-full mt-3.5 py-2.5 px-3 rounded-lg bg-[#eef2ff] border-0 text-[#4f46e5] text-[13px] font-bold flex items-center justify-center gap-1.5 focus:outline-none"
              >
                <EnvironmentOutlined style={{ fontSize: 15 }} />
                <span>Update Delivery Address &amp; Landmark</span>
              </button>
            </div>

            {/* My Linked Retailer Card */}
            {(() => {
              const primaryRetailer = profileData?.linkedRetailer || profileData?.linkedRetailers?.[0];
              return (
                <div className="bg-white rounded-[14px] p-4 shadow-sm border border-[#e2e8f0]">
                  <div className="flex items-center justify-between mb-3.5">
                    <div className="flex items-center gap-2">
                      <ShopOutlined style={{ fontSize: 18, color: '#059669' }} />
                      <span className="text-[15px] font-bold text-[#0f172a]">My Linked Retailer</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => { window.location.href = '/consumer/retailers'; }}
                      className="bg-transparent border-0 p-0 text-[13px] font-bold text-[#059669] focus:outline-none"
                    >
                      Change
                    </button>
                  </div>

                  {primaryRetailer ? (
                    <>
                      <div className="flex items-center bg-[#f8fafc] rounded-xl p-3 border border-[#e2e8f0]">
                        <div className="w-11 h-11 rounded-full bg-[#ecfdf5] flex items-center justify-center shrink-0">
                          <ShopOutlined style={{ fontSize: 20, color: '#059669' }} />
                        </div>
                        <div className="flex-1 min-w-0 ml-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-[#0f172a] truncate">
                              {primaryRetailer.shopName || primaryRetailer.name}
                            </span>
                            <span className="px-1.5 py-0.5 rounded-md bg-[#dcfce7] text-[#16a34a] text-[10px] font-bold shrink-0">
                              Primary
                            </span>
                          </div>
                          <div className="text-[11px] text-[#64748b] mt-0.5 truncate">
                            {primaryRetailer.address || primaryRetailer.location || 'Linked store'}
                          </div>
                          {primaryRetailer.phone && (
                            <div className="text-[11px] text-[#64748b] mt-0.5 flex items-center gap-1">
                              <PhoneOutlined style={{ fontSize: 10 }} />
                              <span>{primaryRetailer.phone}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => { window.location.href = `/consumer/shop?retailerId=${primaryRetailer.id}`; }}
                        className="w-full mt-3 py-2.5 px-3 rounded-lg bg-[#059669] border-0 text-white text-[13px] font-bold flex items-center justify-center gap-1.5 focus:outline-none"
                      >
                        <ShopOutlined style={{ fontSize: 15 }} />
                        <span>Shop at Linked Store</span>
                      </button>
                    </>
                  ) : (
                    <div className="py-5 text-center">
                      <ShopOutlined style={{ fontSize: 34, color: '#cbd5e1' }} />
                      <div className="text-sm font-bold text-[#0f172a] mt-2">No Retailer Linked Yet</div>
                      <div className="text-xs text-[#64748b] mt-1">
                        Link with a local BIG store to start shopping and earning free cooking gas!
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}

        {mobileTab === 'activity' && (
          <div className="bg-white rounded-[14px] p-4 shadow-sm border border-[#e2e8f0] mb-4">
            <div className="flex items-center justify-between mb-3.5">
              <div className="flex items-center gap-2">
                <ClockCircleOutlined style={{ fontSize: 18, color: '#4f46e5' }} />
                <span className="text-[15px] font-bold text-[#0f172a]">Recent Account Activity</span>
              </div>
              <span className="text-xs text-[#64748b]">{activity.length} events</span>
            </div>

            {activity.length === 0 ? (
              <div className="py-8 px-4 text-center">
                <ClockCircleOutlined style={{ fontSize: 40, color: '#cbd5e1' }} />
                <div className="text-sm font-bold text-[#0f172a] mt-2">No Recent Activity</div>
                <div className="text-xs text-[#64748b] mt-1">
                  Your gas meter recharges, NFC wallet purchases, and grocery orders will appear here.
                </div>
              </div>
            ) : (
              <div className="divide-y divide-[#f1f5f9]">
                {activity.map((item, idx) => {
                  const t = String(item.type || '').toLowerCase();
                  const a = String(item.action || '').toLowerCase();
                  const conf =
                    t.includes('recharge') || a.includes('recharge') || a.includes('gas')
                      ? { icon: <ThunderboltOutlined />, color: '#f59e0b', bg: '#fffbeb', badge: 'Recharge' }
                      : t.includes('wallet') || a.includes('wallet') || a.includes('pos') || a.includes('nfc')
                        ? { icon: <CreditCardOutlined />, color: '#10b981', bg: '#ecfdf5', badge: 'Wallet' }
                        : { icon: <ShoppingOutlined />, color: '#3b82f6', bg: '#eff6ff', badge: 'Order' };

                  return (
                    <div key={idx} className="py-3 flex items-center gap-3">
                      <div
                        className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 text-[18px]"
                        style={{ backgroundColor: conf.bg, color: conf.color }}
                      >
                        {conf.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13px] font-semibold text-[#0f172a] leading-snug">
                            {item.action}
                          </span>
                          <span
                            className="px-1.5 py-0.5 rounded-[6px] text-[10px] font-bold border shrink-0"
                            style={{ backgroundColor: conf.bg, color: conf.color, borderColor: conf.color }}
                          >
                            {conf.badge}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#94a3b8] mt-1">{item.time || 'Recent'}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {mobileTab === 'settings' && (
          <div className="space-y-3.5 mb-4">
            {/* Notification Preferences */}
            <div className="bg-white rounded-[14px] p-4 shadow-sm border border-[#e2e8f0]">
              <div className="flex items-center gap-2 mb-3.5">
                <BellOutlined style={{ fontSize: 18, color: '#9333ea' }} />
                <span className="text-[15px] font-bold text-[#0f172a]">Notification Preferences</span>
              </div>

              <div className="divide-y divide-[#f1f5f9]">
                <div className="flex items-center justify-between py-2.5 gap-3">
                  <div>
                    <div className="text-[13px] font-bold text-[#0f172a]">Push Notifications</div>
                    <div className="text-[11px] text-[#64748b] mt-0.5">
                      Receive live order status updates and discounts
                    </div>
                  </div>
                  <Switch
                    checked={preferences?.push_notifications ?? true}
                    onChange={(checked) => handlePreferenceChange('push_notifications', checked)}
                  />
                </div>
                <div className="flex items-center justify-between py-2.5 gap-3">
                  <div>
                    <div className="text-[13px] font-bold text-[#0f172a]">Email Notifications</div>
                    <div className="text-[11px] text-[#64748b] mt-0.5">
                      Receive order invoices and receipts via email
                    </div>
                  </div>
                  <Switch
                    checked={preferences?.email_notifications ?? true}
                    onChange={(checked) => handlePreferenceChange('email_notifications', checked)}
                  />
                </div>
                <div className="flex items-center justify-between py-2.5 gap-3">
                  <div>
                    <div className="text-[13px] font-bold text-[#0f172a]">SMS Notifications</div>
                    <div className="text-[11px] text-[#64748b] mt-0.5">
                      Receive SMS tokens and essential account alerts
                    </div>
                  </div>
                  <Switch
                    checked={preferences?.sms_notifications ?? false}
                    onChange={(checked) => handlePreferenceChange('sms_notifications', checked)}
                  />
                </div>
              </div>
            </div>

            {/* Security & Access */}
            <div className="bg-white rounded-[14px] p-4 shadow-sm border border-[#e2e8f0] space-y-2.5">
              <div className="flex items-center gap-2 mb-1">
                <LockOutlined style={{ fontSize: 18, color: '#ea580c' }} />
                <span className="text-[15px] font-bold text-[#0f172a]">Security &amp; Access</span>
              </div>

              <button
                type="button"
                onClick={() => setIsPinModalOpen(true)}
                className="w-full flex items-center p-3 rounded-[10px] bg-[#f8fafc] border border-[#e2e8f0] text-left focus:outline-none"
              >
                <div className="w-9 h-9 rounded-full bg-[#fff7ed] flex items-center justify-center shrink-0">
                  <KeyOutlined style={{ fontSize: 17, color: '#ea580c' }} />
                </div>
                <div className="flex-1 min-w-0 mx-3">
                  <div className="text-[13px] font-bold text-[#0f172a]">Change 4-Digit Security PIN</div>
                  <div className="text-[11px] text-[#64748b]">Used for POS orders and wallet payment verification</div>
                </div>
                <RightOutlined style={{ fontSize: 12, color: '#94a3b8' }} />
              </button>

              <button
                type="button"
                onClick={() => { window.location.href = '/consumer/wallet'; }}
                className="w-full flex items-center p-3 rounded-[10px] bg-[#f8fafc] border border-[#e2e8f0] text-left focus:outline-none"
              >
                <div className="w-9 h-9 rounded-full bg-[#ecfdf5] flex items-center justify-center shrink-0">
                  <CreditCardOutlined style={{ fontSize: 17, color: '#059669' }} />
                </div>
                <div className="flex-1 min-w-0 mx-3">
                  <div className="text-[13px] font-bold text-[#0f172a]">Manage Payment Methods</div>
                  <div className="text-[11px] text-[#64748b]">Manage linked NFC Cards and payment wallets</div>
                </div>
                <RightOutlined style={{ fontSize: 12, color: '#94a3b8' }} />
              </button>

              <a
                href="https://big.co.rw/privacy-policy"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center p-3 rounded-[10px] bg-[#f8fafc] border border-[#e2e8f0] text-left no-underline"
              >
                <div className="w-9 h-9 rounded-full bg-[#eff6ff] flex items-center justify-center shrink-0">
                  <SafetyCertificateOutlined style={{ fontSize: 17, color: '#2563eb' }} />
                </div>
                <div className="flex-1 min-w-0 mx-3">
                  <div className="text-[13px] font-bold text-[#0f172a]">Privacy Policy</div>
                  <div className="text-[11px] text-[#64748b]">View how we collect and protect your data</div>
                </div>
                <ExportOutlined style={{ fontSize: 13, color: '#94a3b8' }} />
              </a>

              <a
                href="https://big.co.rw/terms-of-service"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center p-3 rounded-[10px] bg-[#f8fafc] border border-[#e2e8f0] text-left no-underline"
              >
                <div className="w-9 h-9 rounded-full bg-[#eff6ff] flex items-center justify-center shrink-0">
                  <FileTextOutlined style={{ fontSize: 17, color: '#2563eb' }} />
                </div>
                <div className="flex-1 min-w-0 mx-3">
                  <div className="text-[13px] font-bold text-[#0f172a]">Terms of Service</div>
                  <div className="text-[11px] text-[#64748b]">Review terms governing BIG platform use</div>
                </div>
                <ExportOutlined style={{ fontSize: 13, color: '#94a3b8' }} />
              </a>

              <button
                type="button"
                onClick={logout}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-[10px] bg-[#fef2f2] border border-[#fecaca] text-[#dc2626] text-[13px] font-bold focus:outline-none"
              >
                <LogoutOutlined />
                <span>Log Out from All Devices</span>
              </button>
            </div>
          </div>
        )}
      </div>

      <Row gutter={[24, 24]}>
        {/* Personal Information (Single Form: hidden on mobile unless editing; always shown on desktop) */}
        <Col xs={24} lg={16}>
          <Card
            title={<><UserOutlined /> Personal Information</>}
            className={editing ? '' : 'hidden md:block'}
          >
            <Form
              form={form}
              layout="vertical"
              onFinish={handleSave}
            >
              <Row gutter={16}>
                <Col xs={24} sm={12}>
                  <Form.Item name="name" label="Full Name">
                    <Input
                      prefix={<UserOutlined />}
                      disabled={!editing}
                      placeholder="Enter your full name"
                    />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item name="phone" label="Phone Number">
                    <Input
                      prefix={<PhoneOutlined />}
                      disabled={!editing}
                      placeholder="Phone number"
                    />
                  </Form.Item>
                </Col>
              </Row>
              <Row gutter={16}>
                <Col xs={24} sm={12}>
                  <Form.Item name="email" label="Email Address">
                    <Input
                      prefix={<MailOutlined />}
                      disabled={!editing}
                      placeholder="Enter email"
                    />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item name="address" label="Delivery Address">
                    <Input
                      prefix={<HomeOutlined />}
                      disabled={!editing}
                      placeholder="Enter address"
                    />
                  </Form.Item>
                </Col>
              </Row>
              <Form.Item name="landmark" label="Landmark/Additional Info">
                <Input.TextArea
                  disabled={!editing}
                  placeholder="Any landmark or additional delivery instructions"
                  rows={2}
                />
              </Form.Item>
              {editing && (
                <Space>
                  <Button type="primary" htmlType="submit" loading={loading}>
                    Save Changes
                  </Button>
                  <Button onClick={() => setEditing(false)}>Cancel</Button>
                </Space>
              )}
            </Form>
          </Card>

          {/* Settings (Desktop only — mobile shown under Settings tab above) */}
          <Card className="hidden md:block" title={<><BellOutlined /> Preferences & Settings</>} style={{ marginTop: 24 }}>
            <List>
              <List.Item
                actions={[
                  <Switch
                    checked={preferences?.push_notifications ?? true}
                    onChange={(checked) => handlePreferenceChange('push_notifications', checked)}
                  />
                ]}
              >
                <List.Item.Meta
                  avatar={<BellOutlined style={{ fontSize: 20, color: '#667eea' }} />}
                  title="Push Notifications"
                  description="Receive order updates and promotions"
                />
              </List.Item>
              <List.Item
                actions={[
                  <Switch
                    checked={preferences?.email_notifications ?? true}
                    onChange={(checked) => handlePreferenceChange('email_notifications', checked)}
                  />
                ]}
              >
                <List.Item.Meta
                  avatar={<MailOutlined style={{ fontSize: 20, color: '#667eea' }} />}
                  title="Email Notifications"
                  description="Receive order confirmations via email"
                />
              </List.Item>
              <List.Item
                actions={[
                  <Switch
                    checked={preferences?.sms_notifications ?? false}
                    onChange={(checked) => handlePreferenceChange('sms_notifications', checked)}
                  />
                ]}
              >
                <List.Item.Meta
                  avatar={<PhoneOutlined style={{ fontSize: 20, color: '#667eea' }} />}
                  title="SMS Notifications"
                  description="Receive SMS for important updates"
                />
              </List.Item>
            </List>
          </Card>
        </Col>

        {/* Sidebar (Desktop only — mobile shown inside Account / Activity / Settings tabs above) */}
        <Col xs={24} lg={8} className="hidden md:block">
          {/* Account Stats (Desktop only — mobile shown above) */}
          <Card className="hidden md:block">
            <Row gutter={16}>
              <Col span={12}>
                <div style={{ textAlign: 'center', padding: '16px 0' }}>
                  <Text type="secondary">Total Orders</Text>
                  <Title level={2} style={{ margin: '8px 0 0', color: '#667eea' }}>
                    {stats?.total_orders ?? 0}
                  </Title>
                  <Text type="secondary" style={{ fontSize: 12 }}>Online + Shop Orders</Text>
                </div>
              </Col>
              <Col span={12}>
                <div style={{ textAlign: 'center', padding: '16px 0' }}>
                  <Text type="secondary">Available Balance</Text>
                  <Title level={4} style={{ margin: '8px 0 0', color: '#52c41a' }}>
                    {stats?.wallet_balance?.toLocaleString() ?? 0} RWF
                  </Title>
                  <Text type="secondary" style={{ fontSize: 12 }}>Dashboard + Credit</Text>
                </div>
              </Col>
            </Row>
            <Divider />
            <Row gutter={16}>
              <Col span={24}>
                <div style={{ textAlign: 'center', padding: '16px 0' }}>
                  <Text type="secondary">Gas Rewards</Text>
                  <Title level={3} style={{ margin: '8px 0 0', color: '#fa8c16' }}>
                    {stats?.gas_rewards?.toFixed(4) ?? 0} M³
                  </Title>
                  <Text type="secondary" style={{ fontSize: 12 }}>Cubic Meters</Text>
                </div>
              </Col>
            </Row>
          </Card>

          {/* Security */}
          <Card title={<><LockOutlined /> Security</>} style={{ marginTop: 24 }}>
            <Space direction="vertical" style={{ width: '100%' }}>
              <Button
                block
                icon={<LockOutlined />}
                onClick={() => {
                  setIsPinModalOpen(true);
                }}
              >
                Change PIN
              </Button>
              <Button
                block
                icon={<CreditCardOutlined />}
                onClick={() => {
                  window.location.href = '/consumer/wallet';
                }}
              >
                Manage Payment Methods
              </Button>
              <Button block type="text" danger onClick={logout}>
                Logout from All Devices
              </Button>
            </Space>
          </Card>

          {/* My Linked Retailers */}
          <Card
            title={<><LinkOutlined /> My Linked Retailers</>}
            style={{ marginTop: 24 }}
          >
            {profileData?.linkedRetailers && profileData.linkedRetailers.length > 0 ? (
              <List
                dataSource={profileData.linkedRetailers}
                renderItem={(retailer: any) => (
                  <List.Item key={retailer.id}>
                    <div style={{ width: '100%' }}>
                      <div style={{ display: 'flex', alignItems: 'center', marginBottom: 12 }}>
                        <Avatar
                          size={40}
                          icon={<ShopOutlined />}
                          style={{ backgroundColor: retailer.id === profileData.linkedRetailer?.id ? '#52c41a' : '#1890ff', marginRight: 12 }}
                        />
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <Text strong style={{ fontSize: 14, display: 'block' }}>
                              {retailer.shopName}
                            </Text>
                            {retailer.id === profileData.linkedRetailer?.id && (
                              <Tag color="green" style={{ margin: 0, fontSize: 10 }}>Primary</Tag>
                            )}
                          </div>
                          <Text type="secondary" style={{ fontSize: 12 }}>ID: {retailer.id}</Text>
                        </div>
                      </div>
                      <Space direction="vertical" size={2} style={{ width: '100%', paddingLeft: 52 }}>
                        {retailer.phone && (
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            <PhoneOutlined style={{ marginRight: 8 }} />
                            {retailer.phone}
                          </Text>
                        )}
                        {retailer.address && (
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            <HomeOutlined style={{ marginRight: 8 }} />
                            {retailer.address}
                          </Text>
                        )}
                      </Space>
                      <div style={{ marginTop: 12, paddingLeft: 52 }}>
                        <Button
                          type="primary"
                          size="small"
                          ghost
                          onClick={() => window.location.href = `/consumer/shop?retailerId=${retailer.id}`}
                        >
                          Shop Now
                        </Button>
                      </div>
                    </div>
                  </List.Item>
                )}
              />
            ) : (
              <div style={{ textAlign: 'center', color: '#999', padding: '16px 0' }}>
                <ShopOutlined style={{ fontSize: 32, marginBottom: 8 }} />
                <div>No retailers linked yet</div>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  Discover and link with retailers to start shopping
                </Text>
              </div>
            )}
          </Card>

          {/* Recent Activity */}
          <Card title={<><HistoryOutlined /> Recent Activity</>} style={{ marginTop: 24 }}>
            <List
              size="small"
              dataSource={activity}
              locale={{ emptyText: 'No recent activity' }}
              renderItem={(item) => (
                <List.Item>
                  <List.Item.Meta
                    avatar={
                      <Tag
                        color={
                          item.type === 'order' ? 'blue' : item.type === 'wallet' ? 'green' : 'purple'
                        }
                      >
                        {item.type}
                      </Tag>
                    }
                    title={item.action}
                    description={item.time}
                  />
                </List.Item>
              )}
            />
          </Card>
        </Col>
      </Row>

      {/* PIN Change Modal */}
      <Modal
        title="Change PIN"
        open={isPinModalOpen}
        onCancel={() => setIsPinModalOpen(false)}
        footer={null}
        destroyOnClose
      >
        <Form form={pinForm} layout="vertical" onFinish={handleUpdatePin}>
          <Form.Item
            name="new_pin"
            label="New PIN"
            rules={[
              { required: true, message: 'Please enter new PIN' },
              { len: 4, message: 'PIN must be exactly 4 digits' },
              { pattern: /^\d+$/, message: 'PIN must contain only numbers' }
            ]}
          >
            <Input.Password prefix={<MobileOutlined />} maxLength={4} />
          </Form.Item>
          <Form.Item
            name="confirm_pin"
            label="Confirm New PIN"
            dependencies={['new_pin']}
            rules={[
              { required: true, message: 'Please confirm new PIN' },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue('new_pin') === value) {
                    return Promise.resolve();
                  }
                  return Promise.reject(new Error('PINs do not match'));
                },
              }),
            ]}
          >
            <Input.Password prefix={<MobileOutlined />} maxLength={4} />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" loading={loading} block>
              Update PIN
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default ProfilePage;
