import React, { useState, useEffect } from 'react';
import {
  Card,
  Row,
  Col,
  Typography,
  Button,
  Tag,
  Space,
  Tabs,
  Progress,
  message,
  Spin,
  Empty,
  Input,
  Table,
  Badge,
  Alert,
  Statistic,
  Divider,
  Modal,
  Form,
  InputNumber,
  Select,
  Tooltip,
} from 'antd';
import {
  GiftOutlined,
  TrophyOutlined,
  ClockCircleOutlined,
  WalletOutlined,
  FireOutlined,
  TeamOutlined,
  CrownOutlined,
  ShareAltOutlined,
  CopyOutlined,
  CheckCircleOutlined,
  RiseOutlined,
  StarFilled,
  ShoppingOutlined,
  CommentOutlined,
  UserAddOutlined,
  LinkOutlined,
  SendOutlined,
  InfoCircleOutlined,
} from '@ant-design/icons';
import { consumerApi, gasMeterRechargeApi } from '../../services/apiService';
import { FRONTEND_URL } from '../../config';

const { Title, Text, Paragraph } = Typography;
const { TabPane } = Tabs;
const { Option } = Select;

interface RewardsBalance {
  points: number;
  lifetime_points: number;
}

interface RewardTransaction {
  id: string;
  type: string;
  points: number;
  description: string;
  created_at: string;
  meter_id?: string;
  order_amount?: number;
  order_id?: string;
  metadata?: {
    gas_amount?: number;
    order_id?: string;
    referral_code?: string;
  };
}

interface LeaderboardEntry {
  rank: number;
  name: string;
  points: number;
  tier: string;
  is_current_user: boolean;
}


const transactionTypeConfig: any = {
  earned: { color: 'success', icon: '+', label: 'Earned' },
  purchase: { color: 'success', icon: '+', label: 'Purchase Reward' },
  redeemed: { color: 'processing', icon: '-', label: 'Redeemed' },
  redemption: { color: 'processing', icon: '-', label: 'Redeemed' },
  sent: { color: 'warning', icon: '-', label: 'Sent to Meter' },
  order_payment: { color: 'orange', icon: '-', label: 'Order Payment' },
  expired: { color: 'error', icon: '-', label: 'Expired' },
  bonus: { color: 'purple', icon: '+', label: 'Bonus' },
  referral: { color: 'orange', icon: '+', label: 'Referral' },
};

export const RewardsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [balance, setBalance] = useState<RewardsBalance | null>(null);
  const [transactions, setTransactions] = useState<RewardTransaction[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [referralCode, setReferralCode] = useState('');
  const [loading, setLoading] = useState(true);
  const [redeeming, setRedeeming] = useState(false);
  const [redeemAmount, setRedeemAmount] = useState('');
  const [copied, setCopied] = useState(false);

  const [sendToMeterModalVisible, setSendToMeterModalVisible] = useState(false);
  const [gasConfig, setGasConfig] = useState<any>(null);
  const [sendToMeterForm] = Form.useForm();

  // Load initial value from storage, but update dynamically from the profile API
  const [rewardId, setRewardId] = useState<string>(() => {
    try {
      const raw = sessionStorage.getItem('big_user') || sessionStorage.getItem('bigcompany_user') || localStorage.getItem('big_user') || localStorage.getItem('bigcompany_user') || '{}';
      const u = JSON.parse(raw);
      return u.phone || u.phone_number || u.email || u.id || '...';
    } catch {
      return '...';
    }
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      // 1. Fetch Balance
      try {
        const balanceRes = await consumerApi.getRewardsBalance();
        if (balanceRes.data.success) {
          const totalUnits = balanceRes.data.data.total_units || 0;
          setBalance({
            points: totalUnits * 100,
            lifetime_points: totalUnits * 100,
          });
        }
      } catch (e) { console.error('Balance fetch failed', e); }

      // 2. Fetch History
      try {
        const historyRes = await consumerApi.getRewardsHistory(50); // Increased limit
        if (historyRes.data.success && historyRes.data.data.transactions) {
          const transformedTransactions: RewardTransaction[] = historyRes.data.data.transactions.map((item: any) => {
            // Mapping backend types to frontend display types
            let fType = item.type || 'earned';
            if (item.type === 'purchase_reward' || item.type === 'purchase') fType = 'purchase';
            if (item.type === 'sent' || item.type === 'redemption') fType = 'sent';

            return {
              id: item.id.toString(),
              type: fType,
              points: item.points || 0,
              description: item.description || 'Gas reward',
              created_at: item.created_at || new Date().toISOString(),
              meter_id: item.meter_id,
              order_amount: item.order_amount,
              order_id: item.order_id,
              metadata: item.metadata
            };
          });
          setTransactions(transformedTransactions);
        }
      } catch (e) { console.error('History fetch failed', e); }

      // 3. Fetch Referral
      try {
        const referralRes = await consumerApi.getReferralCode();
        if (referralRes.data.success) {
          setReferralCode(referralRes.data.data.referral_code);
        }
      } catch (e) { console.error('Referral fetch failed', e); }

      // 4. Fetch Leaderboard
      try {
        const leaderboardRes = await consumerApi.getLeaderboard('month');
        if (leaderboardRes.data.success) {
          const userId = localStorage.getItem('big_user');
          const currentUserId = userId ? JSON.parse(userId).id : null;

          const leaderboardData = leaderboardRes.data.data?.leaderboard || [];
          const transformedLeaderboard: LeaderboardEntry[] = leaderboardData.map((item: any, index: number) => ({
            rank: item.rank || index + 1,
            name: item.name,
            points: item.points,
            tier: item.tier,
            is_current_user: item.userId === currentUserId || item.is_current_user,
          }));
          setLeaderboard(transformedLeaderboard);
        }
      } catch (e) { console.error('Leaderboard fetch failed', e); }

      // 5. Fetch Gas Config for Minimums
      try {
        const configRes = await gasMeterRechargeApi.getConfig();
        if (configRes.data.success) {
          setGasConfig(configRes.data.data);
        }
      } catch (e) { console.error('Gas config fetch failed', e); }

      // 6. Fetch Profile dynamically for the latest Reward ID
      try {
        const profileRes = await consumerApi.getProfile();
        if (profileRes.data.success && profileRes.data.data.gas_reward_wallet_id) {
          setRewardId(profileRes.data.data.gas_reward_wallet_id);
        }
      } catch (e) { console.error('Profile fetch failed', e); }

    } catch (error) {
      console.error('Failed to fetch rewards data:', error);
      message.error('Failed to load some rewards data');
    } finally {
      setLoading(false);
    }
  };

  const copyReferralCode = () => {
    navigator.clipboard.writeText(referralCode);
    setCopied(true);
    message.success('Referral code copied!');
    setTimeout(() => setCopied(false), 2000);
  };

  const shareReferralCode = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Join Big Innovation Group Ltd',
          text: `Use my referral code ${referralCode} to sign up and get bonus rewards!`,
          url: `https://big.rw/register?ref=${referralCode}`,
        });
      } catch {
        // User cancelled share sheet
      }
    } else {
      copyReferralCode();
    }
  };

  const handleRedeem = async () => {
    const points = parseInt(redeemAmount);
    if (!points || points < 100) {
      message.error('Minimum 100 points to redeem');
      return;
    }
    if (balance && points > balance.points) {
      message.error('Insufficient points');
      return;
    }

    setRedeeming(true);
    try {
      const response = await consumerApi.redeemRewards(points);
      if (response.data.success) {
        const walletCredit = response.data.data.wallet_credit;
        message.success(
          `Redeemed ${points} points for ${walletCredit.toLocaleString()} RWF wallet credit!`
        );
        setRedeemAmount('');
        await fetchData(); // Refresh all data
      } else {
        message.error(response.data.error || 'Failed to redeem points');
      }
    } catch (error: any) {
      console.error('Redemption failed:', error);
      message.error(error.response?.data?.error || 'Failed to redeem points');
    } finally {
      setRedeeming(false);
    }
  };

  const handleSendToMeter = async (values: any) => {
    try {
      setRedeeming(true);
      const response = await consumerApi.sendToMeter({
        meterId: values.meterId,
        amount: values.amount, // Amount in m3
        meterType: values.meterType,
        phone: values.phone
      });

      if (response.data.success) {
        const { token, amount, meterNumber } = response.data.data || {};

        if (token) {
          Modal.success({
            title: 'Reward Sent Successfully!',
            content: (
              <div>
                <p>Successfully sent <strong>{amount} RWF</strong> to Meter <strong>{meterNumber}</strong>.</p>
                <div style={{ background: '#f5f5f5', padding: 12, borderRadius: 8, marginTop: 16, textAlign: 'center' }}>
                  <Text type="secondary" style={{ display: 'block', marginBottom: 4 }}>STS TOKEN</Text>
                  <Title level={3} style={{ margin: 0, letterSpacing: 2, color: '#1890ff' }}>{token}</Title>
                  <Text type="secondary" style={{ fontSize: 11 }}>Enter this code into your gas meter</Text>
                </div>
              </div>
            ),
            okText: 'Done',
          });
        } else {
          message.success(response.data.message || 'Sent successfully!');
        }

        setSendToMeterModalVisible(false);
        sendToMeterForm.resetFields();
        await fetchData();
      }
    } catch (error: any) {
      message.error(error.response?.data?.error || 'Failed to send rewards');
    } finally {
      setRedeeming(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-RW', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const transactionColumns = [
    {
      title: 'Date',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (date: string) => formatDate(date),
      width: 150,
    },
    {
      title: 'Meter ID',
      dataIndex: 'meter_id',
      key: 'meter_id',
      render: (meterId: string) => meterId || 'N/A',
      width: 120,
    },
    {
      title: 'Order Amount',
      dataIndex: 'order_amount',
      key: 'order_amount',
      render: (amount: number) => amount ? `${amount.toLocaleString()} RWF` : 'N/A',
      width: 120,
    },
    {
      title: 'Gas Amount (M³)',
      dataIndex: 'points',
      key: 'points',
      render: (points: number, record: RewardTransaction) => {
        const isPositive = points >= 0;
        const gasAmount = (Math.abs(points) * 0.01).toFixed(4);
        return (
          <Text strong style={{ color: isPositive ? '#52c41a' : '#ff4d4f' }}>
            {isPositive ? '+' : '-'} {gasAmount} M³
          </Text>
        );
      },
    },
    {
      title: 'Order ID / Ref',
      dataIndex: 'order_id',
      key: 'order_id',
      render: (orderId: string, record: RewardTransaction) => {
         if (record.type === 'shared' || record.type === 'converted') {
            return <Text type="secondary">{orderId || record.id}</Text>;
         }
         return orderId ? (
          <Button type="link" size="small" onClick={() => message.info(`View invoice for ${orderId}`)}>
            {orderId}
          </Button>
        ) : 'N/A';
      },
      width: 130,
    },
  ];

  // Custom render for columns to handle types better
  const renderAmount = (points: number, record: RewardTransaction) => {
    const isPositive = points >= 0;
    const gasAmount = (Math.abs(points) * 0.01).toFixed(4);
    return (
      <Text strong style={{ color: isPositive ? '#52c41a' : '#ff4d4f' }}>
        {isPositive ? '+' : '-'} {gasAmount} M³
      </Text>
    );
  };

  // Overwriting columns to use renderAmount
  const columnsWithRender = [
    transactionColumns[0],
    transactionColumns[1],
    transactionColumns[2],
    transactionColumns[3],
    transactionColumns[4]
  ];


  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 100 }}>
        <Spin size="large" />
        <p>Loading rewards...</p>
      </div>
    );
  }

  return (
    <div className="pb-4 md:pb-0">
      {/* Desktop Header Card (unchanged) */}
      <div
        className="hidden md:block"
        style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          padding: 24,
          marginBottom: 16,
          borderRadius: 8,
          color: 'white',
        }}
      >
        <Row gutter={16} align="middle">
          <Col flex={1}>
            <Space direction="vertical" size={2}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <FireOutlined style={{ fontSize: 32 }} />
                <div>
                  <Title level={4} style={{ color: 'white', margin: 0 }}>
                    Gas Rewards
                  </Title>
                  <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12 }}>
                    Earn free gas with every purchase
                  </Text>
                </div>
              </div>
              {/* Show Reward ID */}
              <div style={{ marginTop: 8, background: 'rgba(255,255,255,0.1)', padding: '4px 12px', borderRadius: 16 }}>
                <Text style={{ color: 'white', fontSize: 13 }}>
                  Your Reward ID: <Text strong style={{ color: '#fff' }}>
                    {rewardId}
                  </Text>
                </Text>
              </div>
            </Space>
          </Col>
          <Col>
            <div style={{ textAlign: 'right' }}>
              <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12 }}>
                Available Gas Rewards
              </Text>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 16 }}>
                <Title level={2} style={{ color: 'white', margin: '8px 0 0 0' }}>
                  {((balance?.points || 0) * 0.01).toFixed(4)} M³
                </Title>
                <Tooltip title={(balance?.points || 0) * 0.01 < 0.1 ? `Minimum 0.1 M³ required to send rewards to meter (Current: ${((balance?.points || 0) * 0.01).toFixed(4)} M³)` : ''}>
                  <span>
                    <Button
                      type="primary"
                      icon={<SendOutlined />}
                      onClick={() => setSendToMeterModalVisible(true)}
                      disabled={(balance?.points || 0) * 0.01 < 0.1}
                      style={{
                        background: (balance?.points || 0) * 0.01 < 0.1
                          ? 'rgba(255,255,255,0.1)'
                          : 'rgba(255,255,255,0.2)',
                        border: 'none'
                      }}
                    >
                      Send to Meter
                    </Button>
                  </span>
                </Tooltip>
              </div>
              <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12 }}>
                Cubic Meters
              </Text>
            </div>
          </Col>
        </Row>

        <Text
          style={{
            color: 'rgba(255,255,255,0.85)',
            fontSize: 12,
            display: 'block',
            textAlign: 'center',
            marginTop: 12,
          }}
        >
          Lifetime: {((balance?.lifetime_points || 0) * 0.01).toFixed(4)} M³ earned
        </Text>
      </div>

      {/* Mobile Header Hero matching 7_RewardsScreen */}
      <div
        className="md:hidden rounded-2xl p-4 mb-3 text-white shadow-sm"
        style={{ background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 55%, #6366f1 100%)' }}
      >
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
            <FireOutlined style={{ fontSize: 22, color: '#fbbf24' }} />
          </div>
          <div>
            <div className="text-[17px] font-extrabold leading-tight">Gas Rewards</div>
            <div className="text-[11px] text-white/80">Earn free gas with every purchase</div>
          </div>
        </div>

        <div className="bg-white/15 border border-white/15 rounded-xl p-3 text-center mb-3">
          <div className="text-[10px] font-bold tracking-wider uppercase text-white/80">AVAILABLE GAS REWARDS</div>
          <div className="flex items-baseline justify-center gap-1.5 mt-1">
            <span className="text-[28px] font-extrabold leading-none">
              {((balance?.points || 0) * 0.01).toFixed(4)}
            </span>
            <span className="text-xs font-bold px-1.5 py-0.5 rounded bg-white/20">M³</span>
          </div>
          <div className="text-[11px] text-white/75 mt-0.5">Cubic Meters</div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="bg-white/15 rounded-xl px-2.5 py-1.5 min-w-0 flex-1">
            <div className="text-[9.5px] text-white/75">Your Reward ID</div>
            <div className="text-xs font-bold text-white truncate">{rewardId || '...'}</div>
          </div>
          <button
            type="button"
            disabled={(balance?.points || 0) * 0.01 < 0.1}
            onClick={() => setSendToMeterModalVisible(true)}
            className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border-0 text-xs font-bold focus:outline-none ${
              (balance?.points || 0) * 0.01 < 0.1
                ? 'bg-white/20 text-white/60 cursor-not-allowed'
                : 'bg-white text-[#4f46e5] shadow-sm'
            }`}
          >
            <SendOutlined style={{ fontSize: 12 }} />
            <span>Send to Meter</span>
          </button>
        </div>

        <div className="border-t border-white/15 mt-3 pt-2 text-center text-[11px] text-white/85">
          Lifetime: {((balance?.lifetime_points || 0) * 0.01).toFixed(4)} M³ earned
        </div>
      </div>

      {/* Mobile Tabs & Content matching 7_RewardsScreen */}
      <div className="md:hidden">
        <div className="flex bg-white rounded-xl p-1 mb-4 shadow-sm">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-lg border-0 text-[14px] font-semibold focus:outline-none transition-colors ${
              activeTab === 'overview'
                ? 'bg-[#eef2ff] text-[#4f46e5]'
                : 'bg-transparent text-[#64748b]'
            }`}
          >
            <GiftOutlined style={{ fontSize: 15 }} />
            <span>Overview</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-lg border-0 text-[14px] font-semibold focus:outline-none transition-colors ${
              activeTab === 'history'
                ? 'bg-[#eef2ff] text-[#4f46e5]'
                : 'bg-transparent text-[#64748b]'
            }`}
          >
            <ClockCircleOutlined style={{ fontSize: 15 }} />
            <span>History</span>
          </button>
        </div>

        {activeTab === 'overview' ? (
          <div className="space-y-4">
            <div className="bg-white rounded-[14px] p-4 shadow-sm">
              <div className="text-[15px] font-bold text-[#0f172a] mb-3">How to Earn Gas Rewards</div>

              <div className="flex items-center p-3 rounded-[10px] border bg-[#fff7e6] border-[#ffd591] mb-2.5">
                <div className="w-11 h-11 rounded-full bg-[#ffe7ba] flex items-center justify-center shrink-0">
                  <ShoppingOutlined style={{ fontSize: 22, color: '#ff7300' }} />
                </div>
                <div className="flex-1 mx-3 min-w-0">
                  <div className="text-[14px] font-bold text-[#1e293b]">Shop and get free gas</div>
                  <div className="text-[11px] text-[#64748b] leading-[15px] mt-0.5">
                    Earn gas rewards as you shop with BIG stores
                  </div>
                </div>
                <FireOutlined style={{ fontSize: 20, color: '#ff7300' }} className="shrink-0" />
              </div>

              <div className="flex items-center p-3 rounded-[10px] border bg-[#f9f0ff] border-[#d3adf7] mb-2.5">
                <div className="w-11 h-11 rounded-full bg-[#efdbff] flex items-center justify-center shrink-0">
                  <GiftOutlined style={{ fontSize: 22, color: '#722ed1' }} />
                </div>
                <div className="flex-1 mx-3 min-w-0">
                  <div className="text-[14px] font-bold text-[#1e293b]">Share your gas rewards with your friends</div>
                  <div className="text-[11px] text-[#64748b] leading-[15px] mt-0.5">
                    While shopping, enter your friend&apos;s Reward Wallet ID to share your purchase rewards with them
                  </div>
                </div>
                <ShareAltOutlined style={{ fontSize: 20, color: '#722ed1' }} className="shrink-0" />
              </div>

              <div className="flex items-center p-3 rounded-[10px] border bg-[#e6f7ff] border-[#91d5ff] mb-2.5">
                <div className="w-11 h-11 rounded-full bg-[#bae7ff] flex items-center justify-center shrink-0">
                  <CommentOutlined style={{ fontSize: 22, color: '#1890ff' }} />
                </div>
                <div className="flex-1 mx-3 min-w-0">
                  <div className="text-[14px] font-bold text-[#1e293b]">Share your experience with friends</div>
                  <div className="text-[11px] text-[#64748b] leading-[15px] mt-0.5">
                    Inform friends and family, this information should be known by all
                  </div>
                </div>
                <TeamOutlined style={{ fontSize: 20, color: '#1890ff' }} className="shrink-0" />
              </div>

              <div className="flex items-center p-3 rounded-[10px] border bg-[#f6ffed] border-[#b7eb8f]">
                <div className="w-11 h-11 rounded-full bg-[#d9f7be] flex items-center justify-center shrink-0">
                  <UserAddOutlined style={{ fontSize: 22, color: '#52c41a' }} />
                </div>
                <div className="flex-1 mx-3 min-w-0">
                  <div className="text-[14px] font-bold text-[#1e293b]">Invite friends</div>
                  <div className="text-[11px] text-[#64748b] leading-[15px] mt-0.5">
                    Copy the link and share with friends to sign up
                  </div>
                </div>
                <LinkOutlined style={{ fontSize: 20, color: '#52c41a' }} className="shrink-0" />
              </div>
            </div>

            <div className="bg-white rounded-[14px] p-4 shadow-sm">
              <div className="flex items-center gap-1.5 mb-1">
                <ShareAltOutlined style={{ fontSize: 16, color: '#4f46e5' }} />
                <span className="text-[15px] font-bold text-[#0f172a]">Share Big Innovation Group Ltd</span>
              </div>
              <div className="text-xs text-[#64748b] mb-3">
                Copy the link and share with friends and family to sign up!
              </div>
              <div className="bg-[#f1f5f9] rounded-[10px] p-2">
                <div className="bg-white rounded-md border border-[#e2e8f0] px-2.5 py-2.5 mb-2 font-mono text-xs text-[#334155] truncate">
                  {`${FRONTEND_URL}/consumer`}
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(`${FRONTEND_URL}/consumer`);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                      message.success('Link copied to clipboard!');
                    }}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-white border border-[#cbd5e1] text-[#334155] text-[13px] font-semibold focus:outline-none"
                  >
                    {copied ? <CheckCircleOutlined /> : <CopyOutlined />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (navigator.share) {
                        navigator.share({
                          title: 'Join Big Innovation Group Ltd',
                          text: 'Shop and earn free gas rewards!',
                          url: `${FRONTEND_URL}/consumer`,
                        });
                      } else {
                        navigator.clipboard.writeText(`${FRONTEND_URL}/consumer`);
                        message.info('Share link copied to clipboard!');
                      }
                    }}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-[#4f46e5] border-0 text-white text-[13px] font-semibold focus:outline-none"
                  >
                    <ShareAltOutlined />
                    <span>Share</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-[14px] p-4 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[15px] font-bold text-[#0f172a]">Reward Transactions</span>
              <span className="text-xs text-[#64748b]">{transactions.length} records</span>
            </div>

            {transactions.length === 0 ? (
              <div className="py-8 px-4 text-center">
                <ClockCircleOutlined style={{ fontSize: 44, color: '#cbd5e1' }} />
                <div className="text-[15px] font-bold text-[#334155] mt-2.5">No history yet</div>
                <div className="text-xs text-[#94a3b8] mt-1">
                  Start earning points by buying gas or referring friends!
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                {transactions.map((rec) => {
                  const isPositive = rec.points >= 0;
                  const gasAmount = (Math.abs(rec.points) * 0.01).toFixed(4);
                  return (
                    <div
                      key={rec.id}
                      className="bg-[#f8fafc] rounded-[10px] p-3 border border-[#e2e8f0]"
                    >
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="min-w-0 flex-1 pr-2">
                          <div className="text-[11px] text-[#64748b]">{formatDate(rec.created_at)}</div>
                          <div className="text-[13px] font-semibold text-[#1e293b] mt-0.5 break-words">
                            {rec.description}
                          </div>
                        </div>
                        <div className={`text-[14px] font-extrabold shrink-0 ${isPositive ? 'text-[#16a34a]' : 'text-[#dc2626]'}`}>
                          {isPositive ? '+' : '-'} {gasAmount} M³
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5 text-[11px]">
                        <span className="px-2 py-0.5 rounded bg-white border border-[#e2e8f0]">
                          <span className="text-[#64748b]">Meter: </span>
                          <span className="font-semibold text-[#0f172a]">{rec.meter_id || 'N/A'}</span>
                        </span>
                        <span className="px-2 py-0.5 rounded bg-white border border-[#e2e8f0]">
                          <span className="text-[#64748b]">Order: </span>
                          <span className="font-semibold text-[#0f172a]">
                            {rec.order_amount ? `${Number(rec.order_amount).toLocaleString()} RWF` : 'N/A'}
                          </span>
                        </span>
                        <span className="px-2 py-0.5 rounded bg-white border border-[#e2e8f0]">
                          <span className="text-[#64748b]">Ref: </span>
                          <span className="font-semibold text-[#0f172a]">{rec.order_id || 'N/A'}</span>
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Desktop Tabs (unchanged) */}
      <div className="hidden md:block">
      <Card>
        <Tabs activeKey={activeTab} onChange={setActiveTab}>
          {/* Overview Tab */}
          <TabPane
            tab={
              <span>
                <GiftOutlined />
                Overview
              </span>
            }
            key="overview"
          >
            <Space direction="vertical" style={{ width: '100%' }} size="large">
              {/* How to Earn Gas Rewards */}
              <Card title="How to Earn Gas Rewards" size="small">
                <Space direction="vertical" style={{ width: '100%' }} size="middle">
                  {/* Shop and get free gas */}
                  <Card
                    size="small"
                    style={{ background: '#fff7e6', border: '1px solid #ffd591' }}
                  >
                    <Row align="middle" gutter={16}>
                      <Col>
                        <ShoppingOutlined style={{ fontSize: 32, color: '#ff7300' }} />
                      </Col>
                      <Col flex={1}>
                        <Text strong>Shop and get free gas</Text>
                        <br />
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          Earn gas rewards as you shop with BIG stores
                        </Text>
                      </Col>
                      <Col>
                        <FireOutlined style={{ fontSize: 20, color: '#ff7300' }} />
                      </Col>
                    </Row>
                  </Card>

                  {/* Share your gas rewards */}
                  <Card
                    size="small"
                    style={{ background: '#f9f0ff', border: '1px solid #d3adf7' }}
                  >
                    <Row align="middle" gutter={16}>
                      <Col>
                        <GiftOutlined style={{ fontSize: 32, color: '#722ed1' }} />
                      </Col>
                      <Col flex={1}>
                        <Text strong>Share your gas rewards with your friends</Text>
                        <br />
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          While shopping, enter your friend's Reward Wallet ID to share your purchase rewards with them
                        </Text>
                      </Col>
                      <Col>
                        <ShareAltOutlined style={{ fontSize: 20, color: '#722ed1' }} />
                      </Col>
                    </Row>
                  </Card>

                  {/* Share your experience */}
                  <Card
                    size="small"
                    style={{ background: '#e6f7ff', border: '1px solid #91d5ff' }}
                  >
                    <Row align="middle" gutter={16}>
                      <Col>
                        <CommentOutlined style={{ fontSize: 32, color: '#1890ff' }} />
                      </Col>
                      <Col flex={1}>
                        <Text strong>Share your experience with friends</Text>
                        <br />
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          Inform friends and family, this information should be known by all
                        </Text>
                      </Col>
                      <Col>
                        <TeamOutlined style={{ fontSize: 20, color: '#1890ff' }} />
                      </Col>
                    </Row>
                  </Card>

                  {/* Invite friends */}
                  <Card
                    size="small"
                    style={{ background: '#f6ffed', border: '1px solid #b7eb8f' }}
                  >
                    <Row align="middle" gutter={16}>
                      <Col>
                        <UserAddOutlined style={{ fontSize: 32, color: '#52c41a' }} />
                      </Col>
                      <Col flex={1}>
                        <Text strong>Invite friends</Text>
                        <br />
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          Copy the link and share with friends to sign up
                        </Text>
                      </Col>
                      <Col>
                        <LinkOutlined style={{ fontSize: 20, color: '#52c41a' }} />
                      </Col>
                    </Row>
                  </Card>
                </Space>
              </Card>

              {/* Invite Friends - Share Link */}
              <Card
                title={
                  <Space>
                    <ShareAltOutlined />
                    Share Big Innovation Group Ltd
                  </Space>
                }
                size="small"
              >
                <Paragraph type="secondary">
                  Copy the link and share with friends and family to sign up!
                </Paragraph>
                <Space.Compact style={{ width: '100%' }}>
                  <Input
                    size="large"
                    value={`${FRONTEND_URL}/consumer`}
                    readOnly
                    style={{
                      fontFamily: 'monospace',
                      fontSize: 12,
                    }}
                  />
                  <Button
                    size="large"
                    icon={copied ? <CheckCircleOutlined /> : <CopyOutlined />}
                    onClick={() => {
                      navigator.clipboard.writeText(`${FRONTEND_URL}/consumer`);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                      message.success('Link copied to clipboard!');
                    }}
                  >
                    {copied ? 'Copied' : 'Copy'}
                  </Button>
                  <Button
                    size="large"
                    type="primary"
                    icon={<ShareAltOutlined />}
                    onClick={() => {
                      if (navigator.share) {
                        navigator.share({
                          title: 'Join Big Innovation Group Ltd',
                          text: 'Shop and earn free gas rewards!',
                          url: `${FRONTEND_URL}/consumer`,
                        });
                      } else {
                        message.info('Share link copied to clipboard!');
                      }
                    }}
                  >
                    Share
                  </Button>
                </Space.Compact>
              </Card>
            </Space>
          </TabPane>

          {/* History Tab */}
          <TabPane
            tab={
              <span>
                <ClockCircleOutlined />
                History
              </span>
            }
            key="history"
          >
            <div className="hidden md:block">
              <Table
                dataSource={transactions}
                columns={columnsWithRender}
                rowKey="id"
                pagination={{ pageSize: 10 }}
                locale={{
                  emptyText: (
                    <Empty
                      description="No history yet"
                      image={<ClockCircleOutlined style={{ fontSize: 64, color: '#d9d9d9' }} />}
                    >
                      <Paragraph type="secondary">
                        Start earning points by buying gas or referring friends!
                      </Paragraph>
                    </Empty>
                  ),
                }}
              />
            </div>
            <div className="md:hidden divide-y divide-[#f1f5f9]">
              {transactions.length === 0 ? (
                <div className="py-8 text-center text-xs text-gray-400">No history yet</div>
              ) : (
                transactions.slice(0, 15).map((rec) => {
                  const isPositive = rec.points >= 0;
                  const gasAmount = (Math.abs(rec.points) * 0.01).toFixed(4);
                  return (
                    <div key={rec.id} className="py-2.5 flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-[#0f172a] truncate">{rec.description}</div>
                        <div className="text-[11px] text-[#64748b] mt-0.5">
                          {new Date(rec.created_at).toLocaleDateString()} • {rec.type}
                        </div>
                      </div>
                      <div className={`text-xs font-bold shrink-0 ${isPositive ? 'text-[#16a34a]' : 'text-[#ef4444]'}`}>
                        {isPositive ? '+' : '-'}{gasAmount} M³
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </TabPane>

        </Tabs>
      </Card>
      </div>

      {/* Send to Meter Modal */}
      <Modal
        title={<Space><SendOutlined style={{ color: '#1890ff' }} /><span>Send Gas Rewards to Meter</span></Space>}
        open={sendToMeterModalVisible}
        onCancel={() => setSendToMeterModalVisible(false)}
        footer={null}
        destroyOnClose
        centered
        styles={{ body: { padding: '20px 24px' } }}
      >
        <Form form={sendToMeterForm} onFinish={handleSendToMeter} layout="vertical">
          <Alert
            title={
              <Space>
                <InfoCircleOutlined style={{ color: '#1890ff' }} />
                <Text strong>Available Balance: {((balance?.points || 0) * 0.01).toFixed(4)} M³</Text>
              </Space>
            }
            type="info"
            style={{ marginBottom: 20, borderRadius: 8, background: '#e6f7ff', border: '1px solid #91d5ff' }}
          />

          <Form.Item
            name="meterType"
            label={<Text strong>Meter Type</Text>}
            initialValue="LORA_NB"
            rules={[{ required: true, message: 'Please select a meter type' }]}
          >
            <Select size="large" style={{ borderRadius: 8 }}>
              <Option value="LORA_NB">Zamuka Gas Meter</Option>
              <Option value="GPRS">Tekana Gas Meter</Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="meterId"
            label={<Text strong>Recipient Meter Number</Text>}
            rules={[{ required: true, message: 'Please enter a meter number' }]}
          >
            <Input
              placeholder="Enter meter number"
              size="large"
              style={{ borderRadius: 8 }}
              prefix={<FireOutlined style={{ color: '#bfbfbf' }} />}
            />
          </Form.Item>

          <Form.Item
            name="amount"
            label={<Text strong>Amount (M³)</Text>}
            rules={[
              { required: true, message: 'Please enter amount' },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (value < 0.1) {
                    return Promise.reject(new Error('Minimum transfer amount is 0.1 M³'));
                  }
                  
                  const decimals = value.toString().split('.')[1];
                  if (decimals && decimals.length > 1) {
                    return Promise.reject(new Error('Only one decimal precision allowed (e.g. 0.1, 0.4)'));
                  }

                  if (value <= 0) {
                    return Promise.reject(new Error('Amount must be greater than 0'));
                  }
                  return Promise.resolve();
                },
              }),
            ]}
          >
            <InputNumber
              style={{ width: '100%', borderRadius: 8 }}
              step={0.1}
              min={0.01}
              max={(balance?.points || 0) * 0.01}
              size="large"
              placeholder="0.00"
            />
          </Form.Item>

          <Form.Item
            name="phone"
            label={<Text strong>SMS Phone Number</Text>}
            rules={[{ required: true, message: 'Please enter SMS Phone Number' }]}
          >
            <Input
              placeholder="e.g. 07XXXXXXXX"
              size="large"
              style={{ borderRadius: 8 }}
            />
          </Form.Item>

          <Button
            type="primary"
            htmlType="submit"
            loading={redeeming}
            block
            size="large"
            style={{
              height: 48,
              borderRadius: 8,
              marginTop: 10,
              background: 'linear-gradient(135deg, #1890ff 0%, #096dd9 100%)',
              border: 'none',
              fontWeight: 600,
              boxShadow: '0 4px 12px rgba(24,144,255,0.3)'
            }}
          >
            Send Now
          </Button>
        </Form>
      </Modal>
    </div>
  );
};

export default RewardsPage;
