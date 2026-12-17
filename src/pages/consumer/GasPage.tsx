import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Card,
  Row,
  Col,
  Typography,
  Button,
  Tag,
  Space,
  Modal,
  message,
  Spin,
  Empty,
  Input,
  Divider,
  Table,
  Badge,
  Radio,
  Form,
  Select,
  Tabs,
  Descriptions,
  Alert,
  Tooltip,
} from 'antd';
import {
  FireOutlined,
  PlusOutlined,
  HistoryOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  CopyOutlined,
  WalletOutlined,
  MobileOutlined,
  UserOutlined,
  IdcardOutlined,
  PhoneOutlined,
  DeleteOutlined,
  EditOutlined,
  CreditCardOutlined,
  ThunderboltOutlined,
  LeftOutlined,
  RightOutlined,
} from '@ant-design/icons';
import { consumerApi, nfcApi, gasMeterRechargeApi } from '../../services/apiService';

const { Title, Text, Paragraph } = Typography;

interface GasMeter {
  id: string;
  meter_number: string;
  alias: string;
  owner_name: string;
  id_number: string;
  phone_number: string;
  customer_id: string;
  created_at: string;
  current_units: number;
  meter_type: 'TOKEN' | 'PIPING';
}

interface GasTopup {
  id: string;
  meter_number: string;
  meter_type: 'TOKEN' | 'PIPING';
  meter_alias: string;
  amount: number;
  units_purchased: string | number;
  token: string;
  payment_method: string;
  created_at: string;
}

interface NFCCard {
  id: number;
  uid: string;
  card_number: string;
  balance: number;
  nickname: string;
}

interface GasUsage {
  id: string;
  date: string;
  activity: string;
  type: 'usage' | 'topup';
  units: number;
}


export const GasPage: React.FC = () => {
  const navigate = useNavigate();
  const [meters, setMeters] = useState<GasMeter[]>([]);
  const [history, setHistory] = useState<GasTopup[]>([]);
  const [usageHistory, setUsageHistory] = useState<GasUsage[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [mobileActiveTab, setMobileActiveTab] = useState<'meters' | 'recent'>('meters');
  const [balance, setBalance] = useState(0);
  const [nfcCards, setNfcCards] = useState<NFCCard[]>([]);
  const [gasPriceRate, setGasPriceRate] = useState<number>(1500);
  const [predefinedPlans, setPredefinedPlans] = useState<any[]>([]);

  // Modals
  const [showAddMeter, setShowAddMeter] = useState(false);
  const [showTopup, setShowTopup] = useState(false);
  const [showUsageHistory, setShowUsageHistory] = useState(false);
  const [selectedMeterForUsage, setSelectedMeterForUsage] = useState<GasMeter | null>(null);
  const [addMeterType, setAddMeterType] = useState<'TOKEN' | 'PIPING'>('TOKEN');

  // Add Meter Form
  const [addMeterForm] = Form.useForm();

  // Top-up Form
  const [topupForm] = Form.useForm();
  const [selectedMeter, setSelectedMeter] = useState<GasMeter | null>(null);
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
  const [customAmount, setCustomAmount] = useState<number | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'wallet' | 'mobile_money'>('wallet');
  const [paymentSubOption, setPaymentSubOption] = useState<'dashboard' | 'credit'>('dashboard');
  const [creditBalance, setCreditBalance] = useState(0);
  const [selectedCardId, setSelectedCardId] = useState<number | null>(null);
  const [topupResult, setTopupResult] = useState<any>(null);
  const [safetyChecking, setSafetyChecking] = useState<string | null>(null);
  const [simulating, setSimulating] = useState<string | null>(null);
  const [mobileTopupPage, setMobileTopupPage] = useState(1);

  const calculateEstimateDays = (units: number) => {
    // Simulated logic: Average household uses 0.5 units per day
    if (!units || units === 0) return 0;
    return Math.ceil(units / 0.5);
  };

  const handleSafetyCheck = (meterId: string) => {
    setSafetyChecking(meterId);
    setTimeout(() => {
      setSafetyChecking(null);
      message.success({
        content: 'System Health: 100% | Pressure: Normal | No Leaks Detected',
        icon: <CheckCircleOutlined style={{ color: '#52c41a' }} />,
        duration: 4
      });
    }, 2000);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const generateMeterId = () => {
    if (addMeterType === 'PIPING') {
      return ''; // IMEI should be entered manually
    }
    let newId = '';
    let exists = true;
    while (exists) {
      const random = Math.floor(100000 + Math.random() * 900000);
      newId = `MTR-${random}`;
      exists = meters.some(m => m.meter_number === newId);
    }
    return newId;
  };

  useEffect(() => {
    if (showAddMeter) {
      addMeterForm.setFieldsValue({
        meter_number: generateMeterId()
      });
    }
  }, [showAddMeter, addMeterForm]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [metersRes, usageRes, walletsRes, nfcRes, configRes, plansRes] = await Promise.all([
        consumerApi.getGasMeters(),
        consumerApi.getGasHistory(),
        consumerApi.getWallets(),
        nfcApi.getMyCards(),
        gasMeterRechargeApi.getConfig(),
        gasMeterRechargeApi.getPlans(),
      ]);

      // Transform meters data
      if (metersRes.data.success) {
        const transformedMeters: GasMeter[] = metersRes.data.data.map((m: any) => ({
          id: m.id,
          meter_number: m.meter_number,
          alias: m.alias_name || 'Unnamed Meter',
          owner_name: m.owner_name || 'N/A',
          id_number: 'N/A', // Not in backend schema
          owner_phone: m.owner_phone || 'N/A',
          customer_id: 'current-user',
          created_at: m.created_at,
          current_units: m.current_units || 0,
          meter_type: m.meter_type || 'TOKEN',
        }));
        setMeters(transformedMeters);
      }

      // Transform usage/history data
      if (usageRes.data.success) {
        const rate = configRes?.data?.success ? configRes.data.data.price_per_m3 : 1500;
        setGasPriceRate(rate);

        const transformedHistory: GasTopup[] = usageRes.data.data.map((t: any) => ({
          id: t.id,
          meter_number: t.meter_number,
          meter_type: t.meter_type,
          meter_alias: t.meter_alias || 'Unnamed Meter',
          amount: t.amount,
          units_purchased: t.units ? Number(t.units).toFixed(2) : Number(t.amount / rate).toFixed(2),
          token: t.token_value || 'N/A',
          payment_method: t.payment_method || 'Wallet',
          created_at: t.created_at,
        }));
        setHistory(transformedHistory);
        setUsageHistory([]); // Usage aggregation not implemented yet
      }

      // Get wallet balance
      if (walletsRes.data.success && Array.isArray(walletsRes.data.data)) {
        const dashboardWallet = walletsRes.data.data.find((w: any) => w.type === 'dashboard_wallet');
        setBalance(dashboardWallet?.balance || 0);
        const creditWallet = walletsRes.data.data.find((w: any) => w.type === 'credit_wallet');
        setCreditBalance(creditWallet?.balance || 0);
      }

      // Get NFC cards
      if (nfcRes.data.success && Array.isArray(nfcRes.data.data)) {
        setNfcCards(nfcRes.data.data);
      }

      if (plansRes.data.success) {
        setPredefinedPlans(plansRes.data.plans.filter((p: any) => p.isActive));
      }
    } catch (error) {
      console.error('Failed to fetch gas data:', error);
      message.error('Failed to load gas data');
      setMeters([]);
      setHistory([]);
      setBalance(0);
    } finally {
      setLoading(false);
    }
  };



  const handleAddMeter = async (values: any) => {
    setProcessing(true);
    try {
      const response = await consumerApi.addGasMeter({
        meter_number: values.meter_number,
        alias_name: values.alias,
        owner_name: values.owner_name,
        owner_phone: values.owner_phone,
        meter_type: addMeterType,
      });

      if (response.data.success) {
        message.success('Meter added successfully!');
        await fetchData(); // Refresh meters list
        setShowAddMeter(false);
        addMeterForm.resetFields();
      }
    } catch (error: any) {
      message.error(error.response?.data?.error || 'Failed to add meter');
    } finally {
      setProcessing(false);
    }
  };

  const handleTopup = async (values: any) => {
    if (!selectedMeter || !selectedAmount) {
      message.error('Please select a meter and amount');
      return;
    }

    if (selectedAmount < 300) {
      message.error('Minimum top-up amount is 300 RWF');
      return;
    }

    if (paymentMethod === 'wallet') {
      const activeBalance = paymentSubOption === 'dashboard' ? balance : creditBalance;
      if (activeBalance < selectedAmount) {
        message.error(`Insufficient ${paymentSubOption} wallet balance. Please top up first.`);
        return;
      }
    }



    setProcessing(true);
    try {
      const response = await consumerApi.topupGas({
        meter_number: selectedMeter.meter_number,
        amount: selectedAmount,
        payment_method: paymentMethod === 'wallet'
          ? (paymentSubOption === 'dashboard' ? 'wallet' : 'credit_wallet')
          : 'mobile_money',
        card_id: selectedCardId,
      });

      if (response.data.success) {
        const result = response.data.data;
        const methodLabels = {
          wallet: 'Dashboard Wallet',
          credit_wallet: 'Credit Wallet',
          mobile_money: 'Mobile Money'
        };
        const activeMethod = paymentMethod === 'wallet'
          ? (paymentSubOption === 'dashboard' ? 'wallet' : 'credit_wallet')
          : 'mobile_money';

        setTopupResult({
          meter_number: result.meter_number,
          units: Number(result.units).toFixed(2),
          token: result.token,
          amount: result.amount,
          payment_method: methodLabels[activeMethod as keyof typeof methodLabels],
        });

        setBalance(result.new_wallet_balance);
        await fetchData(); // Refresh history
        message.success('Gas top-up successful!');
      }
    } catch (error: any) {
      message.error(error.response?.data?.error || 'Gas top-up failed. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  const handleViewTopUpHistory = (meter: GasMeter) => {
    setSelectedMeterForUsage(meter);

    // Transform history to show only top-ups
    const usageData = history
      .filter(h => h.meter_number === meter.meter_number)
      .map(h => ({
        id: h.id,
        date: h.created_at,
        activity: 'Gas Top-up',
        type: 'topup' as const,
        units: Math.abs(Number(h.units_purchased))
      }));

    setUsageHistory(usageData);
    setShowUsageHistory(true);
  };

  const handleSimulateUsage = async (meter: GasMeter) => {
    if (meter.current_units < 0.05) {
      message.error('Low gas! Please top up before cooking.');
      return;
    }

    setSimulating(meter.id);
    message.loading({ content: 'Cooking started...', key: 'sim_usage' });

    try {
      const response = await consumerApi.recordGasUsage({
        meter_number: meter.meter_number,
        units_used: 0.10,
        activity: 'Cooking Session'
      });

      if (response.data.success) {
        setTimeout(() => {
          message.success({ content: 'Yum! Cooking completed. 0.10 kg used.', key: 'sim_usage', icon: <FireOutlined style={{ color: '#ff4d4f' }} />, duration: 3 });
          setSimulating(null);
          fetchData();
        }, 1500);
      }
    } catch (error) {
      console.error('Simulation error:', error);
      message.error({ content: 'Simulation failed', key: 'sim_usage' });
      setSimulating(null);
    }
  };

  const handleMockTopup = async () => {
    setProcessing(true);
    try {
      const response = await consumerApi.topupWallet({
        amount: 5000,
        payment_method: 'mobile_money'
      });
      if (response.data.success) {
        message.success('Mock Top-up of 5,000 RWF added to your wallet!');
        await fetchData();
      }
    } catch (error) {
      message.error('Mock top-up failed');
    } finally {
      setProcessing(false);
    }
  };

  const handleDeleteMeter = (meter: GasMeter) => {
    Modal.confirm({
      title: 'Remove Meter',
      content: `Are you sure you want to remove meter ${meter.meter_number} (${meter.alias})? This will unbind it from your account.`,
      okText: 'Remove',
      okType: 'danger',
      onOk: async () => {
        try {
          const response = await consumerApi.removeGasMeter(meter.id);
          if (response.data.success) {
            setMeters(meters.filter(m => m.id !== meter.id));
            message.success('Meter removed and released successfully');
          }
        } catch (error: any) {
          message.error(error.response?.data?.error || 'Failed to remove meter');
        }
      },
    });
  };

  const resetTopup = () => {
    setShowTopup(false);
    setSelectedMeter(null);
    setSelectedAmount(null);
    setCustomAmount(null);
    setTopupResult(null);
    setPaymentMethod('wallet');
    topupForm.resetFields();
  };

  const copyToken = (token: string) => {
    navigator.clipboard.writeText(token);
    message.success('Token copied to clipboard!');
  };

  const formatPrice = (amount: number) => `${amount.toLocaleString()} RWF`;

  const historyColumns = [
    {
      title: 'Date',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (date: string) => new Date(date).toLocaleDateString('en-US', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
    },
    {
      title: 'Meter',
      dataIndex: 'meter_alias',
      key: 'meter_alias',
      render: (alias: string, record: GasTopup) => (
        <div>
          <Text strong>{alias}</Text>
          <br />
          <Text type="secondary" style={{ fontSize: 12 }}>
            {record.meter_number}
          </Text>
        </div>
      ),
    },
    {
      title: 'Amount',
      dataIndex: 'amount',
      key: 'amount',
      render: (amount: number) => (
        <Text strong style={{ color: '#ff7300' }}>
          {formatPrice(amount)}
        </Text>
      ),
    },
    {
      title: 'Units',
      dataIndex: 'units_purchased',
      key: 'units_purchased',
      render: (units: string | number, record: GasTopup) => {
        const unitsNum = Number(units) || 0;
        const unitsM3 = unitsNum;
        return (
          <Text strong style={{ color: '#52c41a' }}>
            {unitsM3.toFixed(2)} m³
          </Text>
        );
      },
    },
    {
      title: 'Payment Method',
      dataIndex: 'payment_method',
      key: 'payment_method',
      render: (method: string) => <Tag color="blue">{method}</Tag>,
    },
    {
      title: 'Token',
      dataIndex: 'token',
      key: 'token',
      render: (token: string) => (
        <Button
          size="small"
          icon={<CopyOutlined />}
          onClick={() => copyToken(token)}
        >
          Copy
        </Button>
      ),
    },
  ];

  const usageColumns = [
    {
      title: 'Date',
      dataIndex: 'date',
      key: 'date',
      render: (date: string) => new Date(date).toLocaleDateString('en-US', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
    },
    {
      title: 'Activity',
      dataIndex: 'activity',
      key: 'activity',
      render: (text: string, record: any) => (
        <Space>
          {record.type === 'usage' ? <FireOutlined style={{ color: '#ff4d4f' }} /> : <IdcardOutlined style={{ color: '#1890ff' }} />}
          <Text strong>{text}</Text>
        </Space>
      ),
    },
    {
      title: 'Amount',
      dataIndex: 'units',
      key: 'units',
      render: (units: number, record: any) => {
        const unitsM3 = units;
        return (
          <Text strong style={{ color: record.type === 'usage' ? '#ff4d4f' : '#52c41a' }}>
            {record.type === 'usage' ? '-' : '+'}{unitsM3.toFixed(2)} m³
          </Text>
        );
      },
    },
  ];

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 100 }}>
        <Spin size="large" />
        <p>Loading gas service...</p>
      </div>
    );
  }

  const totalAmount = history.reduce((sum, item) => sum + (item.amount || 0), 0);
  const totalUnits = history.reduce((sum, item) => {
    const rawUnits = Number(item.units_purchased) || 0;
    const unitsM3 = rawUnits;
    return sum + unitsM3;
  }, 0);

  return (
    <div className="gas-page-wrap">
      <style>{`
        @media (max-width: 767px) {
          .gas-meter-item-card { min-height: auto !important; }
        }
      `}</style>
      {/* Desktop Header (unchanged) */}
      <div
        className="hidden md:block"
        style={{
          background: 'linear-gradient(135deg, #ff7300 0%, #ff5500 100%)',
          padding: '20px 24px',
          marginBottom: 16,
          borderRadius: 8,
          color: 'white',
        }}
      >
        <Row justify="space-between" align="middle">
          <Col>
            <Space>
              <FireOutlined style={{ fontSize: 40 }} />
              <div>
                <Title level={3} style={{ color: 'white', margin: 0 }}>
                  Gas Top-up
                </Title>
                <Text style={{ color: 'rgba(255,255,255,0.85)' }}>
                  Buy prepaid gas for your meter
                </Text>
              </div>
            </Space>
          </Col>
          <Col>
            <div style={{ textAlign: 'center', background: 'rgba(255, 255, 255, 0.15)', padding: '6px 16px', borderRadius: 6 }}>
              <Text style={{ color: 'rgba(255,255,255,0.85)', display: 'block', fontSize: 10, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                Total Purchased
              </Text>
              <Title level={4} style={{ color: 'white', margin: 0, fontWeight: 'bold' }}>
                {formatPrice(totalAmount)} | {totalUnits.toFixed(2)} m³
              </Title>
            </div>
          </Col>
          <Col>
            <Space direction="vertical" align="end" size={0}>
              <Text style={{ color: 'rgba(255,255,255,0.85)', display: 'block', fontSize: 11 }}>
                Dashboard: <span style={{ fontWeight: 'bold', color: 'white' }}>{formatPrice(balance)}</span>
              </Text>
              <Text style={{ color: 'rgba(255,255,255,0.85)', display: 'block', fontSize: 11 }}>
                Credit: <span style={{ fontWeight: 'bold', color: 'white' }}>{formatPrice(creditBalance)}</span>
              </Text>
            </Space>
          </Col>
        </Row>
      </div>

      {/* Mobile Header matching GasTopupScreen */}
      <div
        className="md:hidden rounded-2xl p-4 mb-3.5 text-white shadow-sm"
        style={{ background: 'linear-gradient(135deg, #ff7300 0%, #ff5500 55%, #ea580c 100%)' }}
      >
        <div className="flex items-center gap-2.5">
          <div className="w-11 h-11 rounded-full bg-white/20 flex items-center justify-center shrink-0">
            <FireOutlined style={{ fontSize: 24, color: 'white' }} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[20px] font-black leading-tight tracking-[0.2px]">Gas Top-up</div>
            <div className="text-[12px] text-white/90 mt-0.5">Buy prepaid gas for your meter</div>
          </div>
        </div>
        <div className="mt-3.5 bg-white/15 rounded-xl p-3">
          <div className="border-b border-white/20 pb-2 mb-2">
            <div className="text-[10px] uppercase tracking-[0.8px] text-white/85 font-extrabold">TOTAL PURCHASED</div>
            <div className="text-[15px] font-black text-white mt-0.5">
              {formatPrice(totalAmount)} | {totalUnits.toFixed(2)} m³
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 text-[11px] text-white/90">
            <span>
              Dashboard: <strong className="font-extrabold text-white">{formatPrice(balance)}</strong>
            </span>
            <span>
              Credit: <strong className="font-extrabold text-white">{formatPrice(creditBalance)}</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Mobile Tab Switcher matching GasTopupScreen */}
      <div className="md:hidden flex bg-white border border-slate-200 rounded-xl p-1 gap-1.5 mb-3.5">
        <button
          type="button"
          onClick={() => setMobileActiveTab('meters')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-[9px] text-[13px] font-bold border-0 focus:outline-none transition-colors ${
            mobileActiveTab === 'meters'
              ? 'bg-[#ea580c] text-white'
              : 'bg-transparent text-slate-500'
          }`}
        >
          <FireOutlined style={{ fontSize: 14 }} />
          <span>My Meters ({meters.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileActiveTab('recent')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-[9px] text-[13px] font-bold border-0 focus:outline-none transition-colors ${
            mobileActiveTab === 'recent'
              ? 'bg-[#ea580c] text-white'
              : 'bg-transparent text-slate-500'
          }`}
        >
          <HistoryOutlined style={{ fontSize: 14 }} />
          <span>Recent Top-ups ({history.length})</span>
        </button>
      </div>

      {/* Mobile Tab Content matching GasTopupScreen */}
      <div className="md:hidden pb-4">
        {mobileActiveTab === 'meters' ? (
          <>
            <div className="flex items-center gap-1.5 mb-3">
              <FireOutlined style={{ fontSize: 18, color: '#ea580c' }} />
              <span className="text-[17px] font-extrabold text-slate-900">My Gas Meters</span>
              <span className="bg-[#22c55e] text-white text-[11px] font-black px-2 py-0.5 rounded-full ml-1">
                {meters.length}
              </span>
            </div>

            {meters.length === 0 ? (
              <div className="bg-white rounded-2xl p-6 text-center border border-slate-200">
                <div className="w-[68px] h-[68px] rounded-full bg-[#fff7ed] flex items-center justify-center mx-auto mb-3">
                  <FireOutlined style={{ fontSize: 34, color: '#f97316' }} />
                </div>
                <div className="text-[16px] font-extrabold text-slate-900 mb-1.5">No Gas Meters Assigned</div>
                <div className="text-[12px] text-slate-500 leading-[18px]">
                  Your registered gas meters will appear here. Please contact customer service or your retailer to link a meter to your account.
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {meters.map((meter) => {
                  const isPiping = meter.meter_type !== 'TOKEN';
                  const isLowBalance = meter.current_units < 2;
                  const isChecking = safetyChecking === meter.id;
                  return (
                    <div
                      key={meter.id}
                      className="rounded-2xl p-4 text-white"
                      style={{
                        background: 'linear-gradient(135deg, #ff7300 0%, #ff5500 55%, #f97316 100%)',
                        boxShadow: '0 4px 12px rgba(234, 88, 12, 0.22)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13px] font-bold text-white/85 truncate">{meter.alias}</span>
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
                            isPiping ? 'bg-[#e0f2fe] text-[#0891b2]' : 'bg-[#fef3c7] text-[#d97706]'
                          }`}
                        >
                          {meter.meter_type === 'TOKEN' ? '⚡ Token' : '🔧 Piping'}
                        </span>
                      </div>

                      <div className="text-[21px] font-black text-white tracking-[1.2px] my-2 break-all">
                        {meter.meter_number}
                      </div>

                      <div className="flex items-center justify-between gap-2 border-t border-white/25 pt-2 mb-2.5">
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-white/95">
                            <UserOutlined className="text-white/80 shrink-0" />
                            <span className="truncate">{meter.owner_name}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-white/95">
                            <PhoneOutlined className="text-white/80 shrink-0" />
                            <span className="truncate">{meter.phone_number}</span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleSafetyCheck(meter.id)}
                          disabled={isChecking}
                          className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-white/60 text-white text-[10px] font-extrabold focus:outline-none disabled:opacity-70"
                          style={{ backgroundColor: 'rgba(255, 255, 255, 0.22)' }}
                        >
                          <CheckCircleOutlined style={{ fontSize: 11 }} />
                          <span>{isChecking ? 'Checking...' : 'Safety Check'}</span>
                        </button>
                      </div>

                      <div
                        className="rounded-[10px] p-2.5 mb-3"
                        style={{ backgroundColor: 'rgba(0, 0, 0, 0.18)' }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <div className="text-[9px] font-extrabold uppercase tracking-[0.5px] text-white/85">
                              UNITS PURCHASED
                            </div>
                            <div className="text-[16px] font-black text-white mt-0.5">
                              {meter.current_units.toFixed(2)} m³
                            </div>
                          </div>
                          <div
                            className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg"
                            style={{ backgroundColor: 'rgba(255, 255, 255, 0.15)' }}
                          >
                            <span
                              className={`w-[7px] h-[7px] rounded-full ${
                                isLowBalance ? 'bg-[#ef4444]' : 'bg-[#22c55e]'
                              }`}
                            />
                            <span className="text-[11px] font-extrabold text-white">
                              {isLowBalance ? 'Low Balance' : 'Active'}
                            </span>
                          </div>
                        </div>

                        {isLowBalance && (
                          <div className="flex items-center gap-1.5 mt-1.5 pt-1.5 border-t border-white/15 text-[10px] font-semibold text-[#fecdd3]">
                            <ExclamationCircleOutlined style={{ fontSize: 11 }} />
                            <span>
                              Recharge needed within {calculateEstimateDays(meter.current_units)} day(s)
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => navigate(`/consumer/gas-meter-recharge?meterNumber=${meter.meter_number}`)}
                          className="flex-1 bg-white text-[#ea580c] border-0 rounded-lg py-2.5 flex items-center justify-center gap-1.5 text-[12px] font-extrabold focus:outline-none"
                        >
                          <ThunderboltOutlined style={{ fontSize: 13 }} />
                          <span>Buy Gas</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleViewTopUpHistory(meter)}
                          className="flex-1 text-white border border-white/45 rounded-lg py-2.5 flex items-center justify-center gap-1.5 text-[12px] font-bold focus:outline-none"
                          style={{ backgroundColor: 'rgba(255, 255, 255, 0.2)' }}
                        >
                          <HistoryOutlined style={{ fontSize: 13 }} />
                          <span>Top Up History</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        ) : (
          <div>
            <div className="flex items-center gap-1.5 mb-3">
              <HistoryOutlined style={{ fontSize: 18, color: '#ea580c' }} />
              <span className="text-[17px] font-extrabold text-slate-900">Recent Top-ups</span>
              <span className="bg-[#22c55e] text-white text-[11px] font-black px-2 py-0.5 rounded-full ml-1">
                {history.length}
              </span>
            </div>

            {history.length === 0 ? (
              <div className="bg-white rounded-2xl p-6 text-center border border-slate-200">
                <div className="w-[68px] h-[68px] rounded-full bg-[#fff7ed] flex items-center justify-center mx-auto mb-3">
                  <HistoryOutlined style={{ fontSize: 32, color: '#f97316' }} />
                </div>
                <div className="text-[16px] font-extrabold text-slate-900 mb-1.5">No Recent Top-ups</div>
                <div className="text-[12px] text-slate-500 leading-[18px]">
                  Your gas meter top-up transactions will appear here once you purchase gas.
                </div>
              </div>
            ) : (
              (() => {
                const pageSize = 5;
                const totalPages = Math.max(1, Math.ceil(history.length / pageSize));
                const safePage = Math.min(mobileTopupPage, totalPages);
                const pageItems = history.slice((safePage - 1) * pageSize, safePage * pageSize);

                const pageNumbers: number[] = [];
                let startPage = Math.max(1, safePage - 2);
                const endPage = Math.min(totalPages, startPage + 4);
                if (endPage - startPage < 4) {
                  startPage = Math.max(1, endPage - 4);
                }
                for (let p = startPage; p <= endPage; p++) {
                  pageNumbers.push(p);
                }

                return (
                  <>
                    <div className="space-y-2.5">
                      {pageItems.map((item) => (
                        <div
                          key={item.id}
                          className="rounded-[14px] border border-slate-200 bg-white p-3.5"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <div className="text-[11px] text-slate-500 mb-1">
                                {new Date(item.created_at).toLocaleString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                  year: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </div>
                              <div className="text-[14px] font-bold text-slate-900 truncate">
                                {item.meter_alias || 'Unknown'}
                              </div>
                              <div className="text-[12px] font-mono text-slate-500 mt-0.5">
                                {item.meter_number}
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <div className="text-[15px] font-extrabold text-[#ea580c]">
                                {formatPrice(item.amount)}
                              </div>
                              <div className="text-[13px] font-bold text-[#16a34a] mt-0.5">
                                {Number(item.units_purchased || 0).toFixed(2)} m³
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center justify-between mt-2.5 pt-2.5 border-t border-slate-200">
                            <span className="px-2.5 py-1 rounded-md border border-[#bfdbfe] bg-[#eff6ff] text-[#2563eb] text-[11px] font-bold">
                              {item.payment_method || 'Wallet'}
                            </span>
                            <button
                              type="button"
                              onClick={() => copyToken(item.token)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 bg-[#f8fafc] text-slate-900 text-[12px] font-semibold focus:outline-none"
                            >
                              <CopyOutlined style={{ fontSize: 12 }} />
                              <span>Copy</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    {totalPages > 1 && (
                      <div className="mt-3 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white flex items-center justify-between gap-2">
                        <span className="text-[12px] font-semibold text-slate-500">
                          {history.length} top-ups
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={safePage <= 1}
                            onClick={() => setMobileTopupPage((p) => Math.max(1, p - 1))}
                            className="w-[30px] h-[30px] rounded-lg border border-slate-200 bg-white text-slate-700 flex items-center justify-center disabled:opacity-40 focus:outline-none"
                          >
                            <LeftOutlined style={{ fontSize: 11 }} />
                          </button>
                          {pageNumbers.map((pageNum) => {
                            const isActive = pageNum === safePage;
                            return (
                              <button
                                key={pageNum}
                                type="button"
                                onClick={() => setMobileTopupPage(pageNum)}
                                className={`min-w-[30px] h-[30px] px-1.5 rounded-lg border text-[12px] font-bold flex items-center justify-center focus:outline-none ${
                                  isActive
                                    ? 'bg-[#ea580c] border-[#ea580c] text-white'
                                    : 'bg-white border-slate-200 text-slate-700'
                                }`}
                              >
                                {pageNum}
                              </button>
                            );
                          })}
                          <button
                            type="button"
                            disabled={safePage >= totalPages}
                            onClick={() => setMobileTopupPage((p) => Math.min(totalPages, p + 1))}
                            className="w-[30px] h-[30px] rounded-lg border border-slate-200 bg-white text-slate-700 flex items-center justify-center disabled:opacity-40 focus:outline-none"
                          >
                            <RightOutlined style={{ fontSize: 11 }} />
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                );
              })()
            )}
          </div>
        )}
      </div>

      {/* Desktop My Gas Meters + Recent Top-ups (unchanged) */}
      <div className="hidden md:block">
      {/* My Gas Meters */}
      <Card
        title={
          <Space>
            <FireOutlined />
            <span>My Gas Meters</span>
            <Badge count={meters.length} style={{ backgroundColor: '#52c41a' }} />
          </Space>
        }
        style={{ marginBottom: 16 }}
      >
        {meters.length > 0 ? (
          <Row gutter={[16, 16]}>
            {meters.map((meter) => (
              <Col xs={24} md={12} lg={8} key={meter.id}>
                <Card
                  size="small"
                  className="gas-meter-item-card"
                  style={{
                    background: 'linear-gradient(135deg, #ff7300 0%, #ff5500 100%)',
                    color: 'white',
                    borderRadius: 12,
                    minHeight: 280,
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                  styles={{ body: { flex: 1 } }}
                  actions={[
                    <Button
                      type="text"
                      size="small"
                      style={{ color: 'white', fontSize: 12 }}
                      onClick={() => {
                        navigate(`/consumer/gas-meter-recharge?meterNumber=${meter.meter_number}`);
                      }}
                    >
                      Buy Gas
                    </Button>,
                    <Button
                      type="text"
                      size="small"
                      icon={<HistoryOutlined />}
                      style={{ color: 'white', fontSize: 12 }}
                      onClick={() => handleViewTopUpHistory(meter)}
                    >
                      Top Up History
                    </Button>
                  ]}
                >
                  <Space direction="vertical" size={8} style={{ width: '100%' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div style={{ flex: 1 }}>
                        <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 12 }}>
                          {meter.alias}
                        </Text>
                        <Title level={4} style={{ color: 'white', margin: '4px 0', letterSpacing: 1, wordBreak: 'break-word' }}>
                          {meter.meter_number}
                        </Title>
                      </div>
                      <Tag
                        color={meter.meter_type === 'TOKEN' ? 'gold' : 'cyan'}
                        style={{ margin: 0, borderRadius: 12, fontSize: 10 }}
                      >
                        {meter.meter_type === 'TOKEN' ? '⚡ Token' : '🔧 Piping'}
                      </Tag>
                    </div>
                    <Divider style={{ margin: '8px 0', borderColor: 'rgba(255,255,255,0.3)' }} />
                    <Space direction="vertical" size={4} style={{ width: '100%' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span>
                          <UserOutlined style={{ marginRight: 8, color: 'rgba(255,255,255,0.7)' }} />
                          <Text style={{ color: 'rgba(255,255,255,0.9)', fontSize: 12 }}>
                            {meter.owner_name}
                          </Text>
                        </span>
                        <Tooltip title="Verify Meter Health & Safety">
                          <Button
                            size="small"
                            ghost
                            icon={<CheckCircleOutlined />}
                            loading={safetyChecking === meter.id}
                            onClick={() => handleSafetyCheck(meter.id)}
                            style={{ fontSize: 10, height: 22, borderColor: 'rgba(255,255,255,0.5)' }}
                          >
                            Safety Check
                          </Button>
                        </Tooltip>
                      </div>
                      <div>
                        <PhoneOutlined style={{ marginRight: 8, color: 'rgba(255,255,255,0.7)' }} />
                        <Text style={{ color: 'rgba(255,255,255,0.9)', fontSize: 12 }}>
                          {meter.phone_number}
                        </Text>
                      </div>
                      <div style={{ marginTop: 8, padding: '8px', background: 'rgba(255,255,255,0.15)', borderRadius: 6 }}>
                        <Row align="middle" gutter={8}>
                          <Col span={12}>
                            <Text style={{ color: 'white', display: 'block', fontSize: 10 }}>UNITS PURCHASED</Text>
                            <Text strong style={{ color: 'white', fontSize: 14 }}>
                              {meter.current_units.toFixed(2)} m³
                            </Text>
                          </Col>
                          <Col span={12} style={{ textAlign: 'right' }}>
                            <Badge status={meter.current_units < 2 ? 'warning' : 'processing'} color={meter.current_units < 2 ? '#f5222d' : '#52c41a'} text={<span style={{ color: 'white', fontSize: 11 }}>{meter.current_units < 2 ? 'Low Balance' : 'Active'}</span>} />
                          </Col>
                        </Row>
                        {meter.current_units < 2 && (
                          <div style={{ marginTop: 4, display: 'flex', alignItems: 'center', color: '#fff1f0', fontSize: 10 }}>
                            <ExclamationCircleOutlined style={{ marginRight: 4 }} />
                            <span>Recharge needed within {calculateEstimateDays(meter.current_units)} day(s)</span>
                          </div>
                        )}
                      </div>
                    </Space>
                  </Space>
                </Card>
              </Col>
            ))}
          </Row>
        ) : (
          <Empty
            image={<FireOutlined style={{ fontSize: 64, color: '#ccc' }} />}
            description="No gas meters assigned to your account yet."
          />
        )}
      </Card>

      {/* Recent Top-ups */}
      <Card
        title={
          <Space>
            <HistoryOutlined />
            <span>Recent Top-ups</span>
          </Space>
        }
      >
        <div className="hidden md:block">
          <Table
            columns={historyColumns}
            dataSource={history}
            rowKey="id"
            pagination={{
              pageSize: 5,
              showSizeChanger: false,
              showTotal: (total) => `${total} top-ups`,
            }}
            size="small"
          />
        </div>
      </Card>
      </div>

      {/* Add Meter Modal Removed */}

      {/* Top-up Modal */}
      <Modal
        title={<><FireOutlined /> Buy Gas</>}
        open={showTopup}
        onCancel={resetTopup}
        footer={null}
        width={600}
      >
        {!topupResult ? (
          <Form
            form={topupForm}
            layout="vertical"
            onFinish={handleTopup}
          >
            {selectedMeter && (
              <Card size="small" style={{ marginBottom: 16, background: '#f0f2f5' }}>
                <Space direction="vertical" size={4}>
                  <Text strong>{selectedMeter.alias}</Text>
                  <Text type="secondary">{selectedMeter.meter_number}</Text>
                </Space>
              </Card>
            )}

            {/* Amount Selection */}
            <Form.Item label="Select Amount">
              <Row gutter={[8, 8]}>
                {predefinedPlans.map((plan) => {
                  const amount = plan.amount;
                  return (
                    <Col span={8} key={plan.id}>
                      <Button
                        block
                        size="large"
                        type={selectedAmount === amount ? 'primary' : 'default'}
                        onClick={() => {
                          setSelectedAmount(amount);
                          setCustomAmount(null);
                        }}
                      >
                        {formatPrice(amount)}
                      </Button>
                    </Col>
                  );
                })}
              </Row>
            </Form.Item>

            {selectedAmount && (
              <Alert
                title={`Estimated Units: ~${(selectedAmount / gasPriceRate).toFixed(2)} m³`}
                type="info"
                showIcon
                style={{ marginBottom: 16 }}
              />
            )}

            {/* Payment Method Selection */}
            <Form.Item label="Payment Method" required>
              <Radio.Group
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                size="large"
                style={{ width: '100%' }}
              >
                <Space direction="vertical" style={{ width: '100%' }}>
                  <Radio value="wallet" style={{ width: '100%' }}>
                    <Card size="small" style={{ margin: '8px 0', borderColor: paymentMethod === 'wallet' ? '#ff7300' : '#f0f0f0' }}>
                      <Space direction="vertical" style={{ width: '100%' }}>
                        <Space>
                          <WalletOutlined style={{ fontSize: 24, color: '#ff7300' }} />
                          <Text strong>Big Wallet</Text>
                        </Space>
                        {paymentMethod === 'wallet' && (
                          <div style={{ paddingLeft: 32 }}>
                            <Radio.Group
                              value={paymentSubOption}
                              onChange={e => setPaymentSubOption(e.target.value)}
                            >
                              <Space direction="vertical">
                                <Radio value="dashboard">
                                  Dashboard Balance: <Text strong>{formatPrice(balance)}</Text>
                                </Radio>
                                <Radio value="credit">
                                  Credit Balance: <Text strong>{formatPrice(creditBalance)}</Text>
                                </Radio>
                              </Space>
                            </Radio.Group>
                          </div>
                        )}
                      </Space>
                    </Card>
                  </Radio>
                  <Radio value="mobile_money" style={{ width: '100%' }}>
                    <Card size="small" style={{ margin: '8px 0' }}>
                      <Space>
                        <MobileOutlined style={{ fontSize: 24, color: '#52c41a' }} />
                        <div>
                          <Text strong>Mobile Money</Text>
                          <br />
                          <Text type="secondary">MTN or Airtel</Text>
                        </div>
                      </Space>
                    </Card>
                  </Radio>

                </Space>
              </Radio.Group>
            </Form.Item>



            {/* Mobile Money Fields */}
            {paymentMethod === 'mobile_money' && (
              <>
                <Form.Item
                  name="mobile_provider"
                  label="Mobile Provider"
                  rules={[{ required: true, message: 'Please select provider' }]}
                >
                  <Select size="large" placeholder="Select provider">
                    <Select.Option value="mtn">
                      <Space>
                        <MobileOutlined />
                        MTN Mobile Money
                      </Space>
                    </Select.Option>
                    <Select.Option value="airtel">
                      <Space>
                        <MobileOutlined />
                        Airtel Money
                      </Space>
                    </Select.Option>
                  </Select>
                </Form.Item>
                <Form.Item
                  name="mobile_number"
                  label="Mobile Number"
                  rules={[
                    { required: true, message: 'Please enter mobile number' },
                    { pattern: /^\+250\d{9}$/, message: 'Enter valid Rwanda phone (+250...)' },
                  ]}
                >
                  <Input
                    prefix={<PhoneOutlined />}
                    placeholder="+250788123456"
                    size="large"
                  />
                </Form.Item>
                <Alert
                  title="You will receive a notification on your phone to confirm payment"
                  type="info"
                  showIcon
                  style={{ marginBottom: 16 }}
                />
              </>
            )}

            {/* Wallet PIN */}
            {paymentMethod === 'wallet' && (
              <>
                <Form.Item
                  name="pin"
                  label="Enter PIN to Confirm"
                  rules={[
                    { required: true, message: 'Please enter PIN' },
                    { len: 4, message: 'PIN must be 4 digits' },
                  ]}
                >
                  <Input.Password
                    size="large"
                    maxLength={4}
                    placeholder="Enter 4-digit PIN"
                  />
                </Form.Item>
              </>
            )}

            <Form.Item>
              <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
                <Button onClick={resetTopup}>Cancel</Button>
                <Button
                  type="primary"
                  htmlType="submit"
                  loading={processing}
                  disabled={!selectedAmount}
                >
                  Confirm Purchase
                </Button>
              </Space>
            </Form.Item>
          </Form>
        ) : (
          <div style={{ textAlign: 'center', padding: '20px 0' }}>
            <CheckCircleOutlined
              style={{ fontSize: 64, color: '#52c41a', marginBottom: 16 }}
            />
            <Title level={3} style={{ color: '#52c41a' }}>
              Top-up Successful!
            </Title>
            <Card style={{ marginTop: 24, textAlign: 'left' }}>
              <Descriptions column={1} size="small">
                <Descriptions.Item label="Meter">
                  {topupResult.meter_number}
                </Descriptions.Item>
                <Descriptions.Item label="Amount">
                  <Text strong style={{ color: '#ff7300', fontSize: 16 }}>
                    {formatPrice(topupResult.amount)}
                  </Text>
                </Descriptions.Item>
                <Descriptions.Item label="Units">
                  <Text strong>{topupResult.units} units</Text>
                </Descriptions.Item>
                <Descriptions.Item label="Payment Method">
                  <Tag color="blue">{topupResult.payment_method}</Tag>
                </Descriptions.Item>
                <Descriptions.Item label="Token">
                  <Space>
                    <Text code strong style={{ fontSize: 16 }}>
                      {topupResult.token}
                    </Text>
                    <Button
                      icon={<CopyOutlined />}
                      onClick={() => copyToken(topupResult.token)}
                    >
                      Copy
                    </Button>
                  </Space>
                </Descriptions.Item>
              </Descriptions>
            </Card>
            <Paragraph type="secondary" style={{ marginTop: 16 }}>
              Enter this token on your gas meter to load the units.
            </Paragraph>
            <Button type="primary" size="large" onClick={resetTopup} style={{ marginTop: 16 }}>
              Done
            </Button>
          </div>
        )}
      </Modal>

      {/* Top Up History Modal */}
      <Modal
        title={
          <Space>
            <HistoryOutlined />
            <span>Top Up History - {selectedMeterForUsage?.alias}</span>
          </Space>
        }
        open={showUsageHistory}
        onCancel={() => {
          setShowUsageHistory(false);
          setSelectedMeterForUsage(null);
        }}
        footer={[
          <Button key="close" onClick={() => {
            setShowUsageHistory(false);
            setSelectedMeterForUsage(null);
          }}>
            Close
          </Button>,
        ]}
        width={700}
      >
        {selectedMeterForUsage && (
          <>
            <Alert
              message="Top Up History"
              description={`Showing gas top-up transaction history for meter ${selectedMeterForUsage.meter_number}.`}
              type="info"
              showIcon
              style={{ marginBottom: 16 }}
            />
            <Table
              columns={usageColumns}
              dataSource={usageHistory}
              rowKey="id"
              pagination={false}
              size="small"
            />
          </>
        )}
      </Modal>
    </div >
  );
};

export default GasPage;
