import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
    Card,
    Row,
    Col,
    Typography,
    Button,
    Form,
    Input,
    Select,
    Radio,
    Space,
    Tag,
    Table,
    Modal,
    message,
    Spin,
    Alert,
    Divider,
    Badge,
    Tooltip,
    Steps,
} from 'antd';
import {
    FireOutlined,
    KeyOutlined,
    HistoryOutlined,
    CheckCircleOutlined,
    CloseCircleOutlined,
    CopyOutlined,
    PrinterOutlined,
    WalletOutlined,
    MobileOutlined,
    CreditCardOutlined,
    ThunderboltOutlined,
    InfoCircleOutlined,
    ReloadOutlined,
} from '@ant-design/icons';
import { gasMeterRechargeApi, consumerApi, nfcApi } from '../../services/apiService';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;

interface RechargeResult {
    transactionId: number;
    meterNumber: string;
    meterType: 'TOKEN' | 'PIPING';
    amount: number;
    units?: number;
    token?: string;
    apiReference?: string;
    message?: string;
    isPending?: boolean;
}

interface RechargeTransaction {
    id: number;
    meter_number: string;
    meter_type: string;
    amount: number;
    token_value: string | null;
    api_reference: string | null;
    status: string;
    payment_method: string;
    created_at: string;
}


const GasMeterRechargePage: React.FC = () => {
    const [form] = Form.useForm();
    const [searchParams] = useSearchParams();
    const printRef = useRef<HTMLDivElement>(null);

    // State
    const [currentStep, setCurrentStep] = useState(0);
    const [mobileTab, setMobileTab] = useState<'recharge' | 'history'>('recharge');
    const watchedMeterNumber = Form.useWatch('meterNumber', form);
    const [processing, setProcessing] = useState(false);
    const [historyLoading, setHistoryLoading] = useState(false);
    const [result, setResult] = useState<RechargeResult | null>(null);
    const [history, setHistory] = useState<RechargeTransaction[]>([]);
    const [mobileHistoryPage, setMobileHistoryPage] = useState(1);
    const [walletBalance, setWalletBalance] = useState(0);
    const [creditBalance, setCreditBalance] = useState(0);
    const [nfcCards, setNfcCards] = useState<any[]>([]);
    const [registeredMeters, setRegisteredMeters] = useState<any[]>([]);
    const [metersLoading, setMetersLoading] = useState(false);
    const [predefinedPlans, setPredefinedPlans] = useState<any[]>([]);

    // Form values
    const [meterType, setMeterType] = useState<'LORA_NB' | 'GPRS'>('LORA_NB');
    const [paymentMethod, setPaymentMethod] = useState<'wallet' | 'credit_wallet' | 'mobile_money'>('wallet');
    const [mobileNetwork, setMobileNetwork] = useState<'mtn' | 'airtel' | null>(null);
    const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
    const [customAmount, setCustomAmount] = useState<string>('');
    const [pipingMode, setPipingMode] = useState<'ORDINARY' | 'TOKEN_PUSH'>('ORDINARY');
    const [selectionMode, setSelectionMode] = useState<'money' | 'units'>('money');
    const [unitAmount, setUnitAmount] = useState<string>('');
    const [gasPriceRate, setGasPriceRate] = useState<number>(1500); // Default, updated from API
    const [minRechargeVolume, setMinRechargeVolume] = useState<number>(0.1); // Default 0.1 m3 per req

    useEffect(() => {
        loadInitialData();
        loadHistory();

        // Handle pre-filled meter number from query params
        const queryMeter = searchParams.get('meterNumber');
        if (queryMeter) {
            form.setFieldsValue({ meterNumber: queryMeter });
            message.info(`Ready to recharge meter ${queryMeter}`);
        }
    }, [searchParams]);

    const loadInitialData = async () => {
        setMetersLoading(true);
        try {
            const [walletsRes, nfcRes, metersRes, getConfigRes, getPlansRes] = await Promise.all([
                consumerApi.getWallets(),
                nfcApi.getMyCards(),
                consumerApi.getGasMeters(),
                gasMeterRechargeApi.getConfig(),
                gasMeterRechargeApi.getPlans(),
            ]);

            if (walletsRes.data.success && Array.isArray(walletsRes.data.data)) {
                const dashWallet = walletsRes.data.data.find((w: any) => w.type === 'dashboard_wallet');
                setWalletBalance(dashWallet?.balance || 0);
                const credWallet = walletsRes.data.data.find((w: any) => w.type === 'credit_wallet');
                setCreditBalance(credWallet?.balance || 0);
            }

            if (nfcRes.data.success && Array.isArray(nfcRes.data.data)) {
                setNfcCards(nfcRes.data.data);
            }

            if (metersRes.data.success && Array.isArray(metersRes.data.data)) {
                setRegisteredMeters(metersRes.data.data);
            }

            if (getConfigRes.data.success) {
                setGasPriceRate(getConfigRes.data.data.price_per_m3 || 1500);
                setMinRechargeVolume(getConfigRes.data.data.min_recharge_volume || 0.1);
            }

            if (getPlansRes.data.success) {
                setPredefinedPlans(getPlansRes.data.plans.filter((p: any) => p.isActive));
            }
        } catch (err) {
            console.error('Failed to load initial data:', err);
        } finally {
            setMetersLoading(false);
        }
    };

    const loadHistory = async () => {
        setHistoryLoading(true);
        try {
            const res = await gasMeterRechargeApi.getHistory({ limit: 20 });
            if (res.data.success) {
                setHistory(res.data.data || []);
            }
        } catch (err) {
            console.error('Failed to load recharge history:', err);
        } finally {
            setHistoryLoading(false);
        }
    };

    // LoRaWAN-based recharge function removed per requirement to completely disable LoRaWAN recharge logic from frontend.

    const getEffectiveAmount = (): number => {
        if (selectionMode === 'units') return Number(unitAmount) || 0;
        return selectedAmount ?? (Number(customAmount) || 0);
    };

    const calculateCost = (): number => {
        const amt = getEffectiveAmount();
        return selectionMode === 'units' ? amt * gasPriceRate : amt;
    };

    const handleSubmit = async (values: any) => {
        const amount = getEffectiveAmount();
        const isPushToken = meterType === 'GPRS' && !!values.pipingToken;

        const rawVolume = selectionMode === 'units' ? amount : amount / gasPriceRate;
        const volume = isPushToken ? 0 : Math.floor(rawVolume * 10) / 10;
        const cost = isPushToken ? 0 : volume * gasPriceRate;

        if (!isPushToken && amount <= 0) {
            message.error(`Please enter a valid ${selectionMode === 'units' ? 'quantity' : 'amount'}.`);
            return;
        }

        // MIN VOLUME VALIDATION
        if (!isPushToken) {
            if (volume < 0.1) {
                message.error(`Minimum recharge volume is 0.1 m³. Please increase your amount.`);
                return;
            }

            // Decimal precision validation
            const decimals = volume.toString().split('.')[1];
            if (decimals && decimals.length > 1) {
                message.error(`Only one decimal precision allowed. Value ${volume} is invalid (e.g. 0.1, 0.4 are valid).`);
                return;
            }
        }

        if (!isPushToken && paymentMethod === 'wallet' && walletBalance < cost) {
            message.error(`Insufficient wallet balance. Available: ${walletBalance.toLocaleString()} RWF. Required: ${cost.toLocaleString()} RWF`);
            return;
        }

        if (!isPushToken && paymentMethod === 'credit_wallet' && creditBalance < cost) {
            message.error(`Insufficient credit wallet balance. Available: ${creditBalance.toLocaleString()} RWF. Required: ${cost.toLocaleString()} RWF`);
            return;
        }

        if (paymentMethod === 'mobile_money') {
            if (!mobileNetwork) {
                message.error('Please select MTN or Airtel for mobile money payment.');
                return;
            }
            if (!values.phone) {
                message.error('Please enter a phone number for mobile money payment.');
                return;
            }
        }

        if ((paymentMethod === 'wallet' || paymentMethod === 'credit_wallet') && !values.smsPhone) {
            message.error('Please enter a phone number to receive the token SMS.');
            return;
        }

        setProcessing(true);
        try {
            // Direct client-side Piping meter API call has been disabled. All recharges strictly flow through the backend gasMeterRechargeApi.initiate now.

            const payload: any = {
                meterNumber: values.meterNumber?.trim(),
                meterType: 'TOKEN',
                amount: selectionMode === 'units' ? volume : cost,
                isVendByUnit: selectionMode === 'units',
                paymentMethod,
                phone: paymentMethod === 'mobile_money' ? values.phone : values.smsPhone,
                cardId: values.cardId,
                token: values.pipingToken?.replace(/\s/g, ''),
                provider: meterType === 'LORA_NB' ? 'stronpower' : 'zhongyi',
            };

            if (paymentMethod === 'mobile_money') {
                payload.mobileNetwork = mobileNetwork;
            }

            const response = await gasMeterRechargeApi.initiate(payload);

            if (response.data.success) {
                if (response.data.status === 'PENDING_PAYMENT') {
                    setResult({
                        transactionId: response.data.transactionId,
                        meterNumber: payload.meterNumber,
                        meterType: 'TOKEN',
                        amount: cost,
                        units: volume,
                        token: undefined,
                        apiReference: response.data.apiReference,
                        message: response.data.message || 'Payment initiated. Please approve the prompt on your phone to complete the recharge.',
                        isPending: true
                    });
                    setCurrentStep(1);
                    message.info('Payment initiated. Please check your phone for the mobile money prompt.');
                    await loadHistory();
                    return;
                }

                const data = response.data.data;
                setResult({
                    transactionId: data.transactionId,
                    meterNumber: data.meterNumber,
                    meterType: data.meterType as 'TOKEN' | 'PIPING',
                    amount: data.amount,
                    units: data.units,
                    token: data.token,
                    apiReference: data.apiReference,
                    message: data.message,
                });
                setCurrentStep(1);
                message.success('Gas meter recharged successfully!');
                await loadHistory();
                if (paymentMethod === 'wallet') {
                    setWalletBalance((prev) => prev - cost);
                } else if (paymentMethod === 'credit_wallet') {
                    setCreditBalance((prev) => prev - cost);
                }
            }
        } catch (err: any) {
            const msg = err.response?.data?.error || 'Recharge failed. Please try again.';
            message.error(msg);
        } finally {
            setProcessing(false);
        }
    };

    const handleReset = () => {
        setResult(null);
        setCurrentStep(0);
        setSelectedAmount(null);
        setCustomAmount('');
        setUnitAmount('');
        form.resetFields();
    };

    const copyToken = (token: string) => {
        navigator.clipboard.writeText(token);
        message.success('Token copied to clipboard!');
    };

    const handlePrint = () => {
        const printContent = printRef.current;
        if (!printContent || !result) return;

        const printWindow = window.open('', '_blank', 'width=600,height=500');
        if (!printWindow) return;

        printWindow.document.write(`
      <html>
        <head>
          <title>Gas Meter Recharge Receipt</title>
          <style>
            body { font-family: 'Courier New', monospace; padding: 20px; background: #fff; }
            .header { text-align: center; border-bottom: 2px dashed #333; padding-bottom: 10px; margin-bottom: 16px; }
            .row { display: flex; justify-content: space-between; margin: 6px 0; font-size: 14px; }
            .label { color: #666; }
            .value { font-weight: bold; }
            .token-block { 
              background: #f0f5ff; border: 2px solid #1890ff; border-radius: 8px; 
              padding: 16px; text-align: center; margin: 16px 0; 
            }
            .token-label { font-size: 12px; text-transform: uppercase; color: #666; }
            .token-value { font-size: 28px; font-weight: 900; letter-spacing: 4px; color: #1890ff; margin: 8px 0; }
            .footer { text-align: center; margin-top: 16px; border-top: 2px dashed #333; padding-top: 10px; font-size: 11px; color: #888; }
          </style>
        </head>
        <body>
          <div class="header">
            <div style="font-size:20px;font-weight:bold;">🔥 GAS METER RECHARGE</div>
            <div style="font-size:12px;color:#888;">Big Innovation Group Ltd • ${new Date().toLocaleString()}</div>
          </div>
          <div class="row"><span class="label">Transaction ID:</span><span class="value">#${result.transactionId}</span></div>
          <div class="row"><span class="label">Meter Number:</span><span class="value">${result.meterNumber}</span></div>
          <div class="row"><span class="label">Meter Type:</span><span class="value">${result.meterType === 'TOKEN' ? 'Token-Based Prepaid' : 'Piping Gas Meter'}</span></div>
          <div class="row"><span class="label">Amount Paid:</span><span class="value">${result.amount.toLocaleString()} RWF</span></div>
          ${result.units ? `<div class="row"><span class="label">Gas Units:</span><span class="value">${result.units} ${result.meterType === 'TOKEN' ? 'kg' : 'm³'}</span></div>` : ''}
          ${result.apiReference ? `<div class="row"><span class="label">API Reference:</span><span class="value">${result.apiReference}</span></div>` : ''}
          ${result.token ? `
            <div class="token-block" style="${result.message?.includes('(Pushed to Meter)') ? 'background:#f6ffed;border-color:#52c41a;' : ''}">
              <div class="token-label" style="${result.message?.includes('(Pushed to Meter)') ? 'color:#52c41a;' : ''}">
                ${result.message?.includes('(Pushed to Meter)') ? '🛰️ TOKEN PUSHED TO METER' : '⚡ ENTER THIS TOKEN INTO YOUR METER'}
              </div>
              <div class="token-value" style="${result.message?.includes('(Pushed to Meter)') ? 'color:#1d39c4;' : ''}">${result.token}</div>
              <div style="font-size:11px;color:#666;">
                ${result.message?.includes('(Pushed to Meter)')
                    ? 'This token was transferred automatically via GPRS.<br/>Manual entry is NOT required.'
                    : 'Type these digits into your gas meter keypad'}
              </div>
            </div>
          ` : `
            <div class="token-block" style="background:#f6ffed;border-color:#52c41a;">
              <div class="token-label" style="color:#52c41a;">✅ PIPING METER RECHARGED</div>
              <div style="margin-top:8px;font-size:14px;">Your meter has been credited automatically.<br/>No token entry required.</div>
            </div>
          `}
          <div class="footer">Thank you for using Big Innovation Group Ltd Gas Service<br/>Keep this receipt for your records</div>
        </body>
      </html>
    `);
        printWindow.document.close();
        printWindow.print();
    };

    // =============================================================
    // HISTORY TABLE COLUMNS
    // =============================================================
    const historyColumns = [
        {
            title: 'Date',
            dataIndex: 'created_at',
            key: 'created_at',
            render: (date: string) =>
                new Date(date).toLocaleDateString('en-US', {
                    day: 'numeric', month: 'short', year: 'numeric',
                    hour: '2-digit', minute: '2-digit',
                }),
        },
        {
            title: 'Meter',
            dataIndex: 'meter_number',
            key: 'meter_number',
            render: (num: string, rec: RechargeTransaction) => (
                <div>
                    <Text strong>{num}</Text>
                    <br />
                    <Tag color={rec.meter_type === 'TOKEN' ? 'blue' : 'green'} style={{ fontSize: 11 }}>
                        {rec.meter_type === 'TOKEN' ? '⚡ Token' : '🔧 Piping'}
                    </Tag>
                </div>
            ),
        },
        {
            title: 'Amount',
            dataIndex: 'amount',
            key: 'amount',
            render: (amt: number) => (
                <Text strong style={{ color: '#ff6b35' }}>{amt.toLocaleString()} RWF</Text>
            ),
        },
        {
            title: 'Token',
            dataIndex: 'token_value',
            key: 'token_value',
            render: (token: string | null, rec: RechargeTransaction) => {
                // if token not yet available, show pending state
                if (!token) {
                    if (rec.status === 'PENDING' || rec.status === 'PENDING_PAYMENT') {
                        return <Tag color="orange">Awaiting Token</Tag>;
                    }
                    if (rec.status === 'FAILED') {
                        return <Tag color="red">Failed</Tag>;
                    }
                    // Heuristic: Check if this was a GPRS meter (remote-pushed, no token returned)
                    const meterInfo = registeredMeters.find(m => m.meter_number === rec.meter_number);
                    if (meterInfo?.isGprs) {
                        return <Tag color="cyan">Remote-Pushed</Tag>;
                    }
                    return <Tag color="default">No Token</Tag>;
                }

                // Heuristic: Check if this was a GPRS meter from local state
                const meterInfo = registeredMeters.find(m => m.meter_number === rec.meter_number);
                if (meterInfo?.isGprs) {
                    return <Tag color="cyan">Remote-Pushed</Tag>;
                }

                return (
                    <Space>
                        <Text code style={{ fontSize: 11 }}>{token.substring(0, 10)}...</Text>
                        <Tooltip title="Copy full token">
                            <Button size="small" icon={<CopyOutlined />} onClick={() => copyToken(token)} />
                        </Tooltip>
                    </Space>
                );
            },
        },
        {
            title: 'Status',
            dataIndex: 'status',
            key: 'status',
            render: (status: string) => {
                const cfg = {
                    SUCCESS: { color: 'green', icon: <CheckCircleOutlined /> },
                    FAILED: { color: 'red', icon: <CloseCircleOutlined /> },
                    PENDING: { color: 'orange', icon: <ReloadOutlined spin /> },
                }[status] || { color: 'default', icon: null };
                return <Tag color={cfg.color} icon={cfg.icon}>{status}</Tag>;
            },
        },
    ];

    // =============================================================
    // RENDER
    // =============================================================
    return (
        <div className="gas-recharge-wrap" style={{ maxWidth: 1100, margin: '0 auto', padding: '0 8px' }}>
            <style>{`
              @media (max-width: 767px) {
                .gas-recharge-wrap { padding: 0 !important; }
                .gas-form-card .ant-card-body { padding: 14px !important; }
                .gas-steps-desktop { display: none !important; }
              }
            `}</style>
            {/* ── DESKTOP HERO HEADER (unchanged) ───────────────── */}
            <div
                className="hidden md:block"
                style={{
                    background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)',
                    borderRadius: 16,
                    padding: '28px 32px',
                    marginBottom: 24,
                    position: 'relative',
                    overflow: 'hidden',
                }}
            >
                <div
                    style={{
                        position: 'absolute', top: -30, right: -30,
                        width: 120, height: 120,
                        background: 'rgba(255,107,53,0.15)',
                        borderRadius: '50%',
                    }}
                />
                <Row justify="space-between" align="middle">
                    <Col>
                        <Space align="center">
                            <div
                                style={{
                                    width: 56, height: 56, borderRadius: 14,
                                    background: 'linear-gradient(135deg, #ff6b35, #f7931e)',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    fontSize: 28, boxShadow: '0 4px 16px rgba(255,107,53,0.4)',
                                }}
                            >
                                🔥
                            </div>
                            <div>
                                <Title level={3} style={{ color: '#fff', margin: 0, fontWeight: 800 }}>
                                    Piped Gas Meter Recharge
                                </Title>
                                <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 13 }}>
                                    Recharge LoRa / NB-IoT & GPRS Piped Gas Meters instantly
                                </Text>
                            </div>
                        </Space>
                    </Col>
                    <Col>
                        <div
                            style={{
                                background: 'rgba(255,255,255,0.08)',
                                borderRadius: 12, padding: '12px 20px',
                                backdropFilter: 'blur(8px)',
                                border: '1px solid rgba(255,255,255,0.12)',
                            }}
                        >
                            <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 11, display: 'block' }}>
                                Wallet Balance
                            </Text>
                            <Text style={{ color: '#fff', fontSize: 20, fontWeight: 700 }}>
                                {walletBalance.toLocaleString()} <span style={{ fontSize: 12, opacity: 0.7 }}>RWF</span>
                            </Text>
                        </div>
                    </Col>
                </Row>
            </div>

            {/* ── MOBILE HERO BANNER (matching mobile app) ─────── */}
            <div
                className="md:hidden rounded-[14px] px-3.5 py-3 mb-3 flex items-center justify-between gap-2.5 text-white relative overflow-hidden"
                style={{ background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 55%, #0f3460 100%)' }}
            >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div
                        className="w-10 h-10 rounded-xl shrink-0 flex items-center justify-center text-lg"
                        style={{ background: 'linear-gradient(135deg, #ff6b35, #f7931e)' }}
                    >
                        🔥
                    </div>
                    <div className="min-w-0 flex-1">
                        <div className="text-[14px] font-extrabold leading-tight text-white">
                            Piped Gas Meter Recharge
                        </div>
                        <div className="text-[10.5px] text-white/70 leading-snug mt-0.5 line-clamp-2">
                            Recharge LoRa / NB-IoT & GPRS Piped Gas Meters instantly
                        </div>
                    </div>
                </div>
                <div className="shrink-0 bg-white/10 border border-white/15 rounded-[10px] px-2.5 py-1.5 text-right">
                    <div className="text-[9.5px] text-white/65 leading-none">Wallet Balance</div>
                    <div className="text-[12.5px] font-extrabold text-white mt-0.5 leading-none whitespace-nowrap">
                        {walletBalance.toLocaleString()} <span className="text-[10px] font-semibold opacity-80">RWF</span>
                    </div>
                </div>
            </div>

            {/* ── MOBILE SEGMENT TABS (matching mobile app) ────── */}
            <div className="md:hidden flex items-center bg-[#e2e8f0] p-1 rounded-xl mb-3.5">
                <button
                    type="button"
                    onClick={() => setMobileTab('recharge')}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-[9px] border-0 text-xs font-bold focus:outline-none transition-all ${
                        mobileTab === 'recharge'
                            ? 'bg-white text-[#ea580c] shadow-sm'
                            : 'bg-transparent text-[#64748b]'
                    }`}
                >
                    <ThunderboltOutlined style={{ fontSize: 14 }} />
                    <span>Recharge Meter</span>
                </button>
                <button
                    type="button"
                    onClick={() => setMobileTab('history')}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-[9px] border-0 text-xs font-bold focus:outline-none transition-all ${
                        mobileTab === 'history'
                            ? 'bg-white text-[#ea580c] shadow-sm'
                            : 'bg-transparent text-[#64748b]'
                    }`}
                >
                    <HistoryOutlined style={{ fontSize: 14 }} />
                    <span>Recent Recharges ({history.length})</span>
                </button>
            </div>

            <Row gutter={[20, 20]}>
                {/* ── LEFT PANEL: FORM ──────────────────────────────── */}
                <Col xs={24} lg={14} className={mobileTab === 'history' ? 'hidden md:block' : ''}>
                    <Card
                        className="gas-form-card"
                        style={{
                            borderRadius: 16,
                            border: '1px solid #f0f0f0',
                            boxShadow: '0 4px 24px rgba(0,0,0,0.06)',
                        }}
                        styles={{ body: { padding: 28 } }}
                    >
                        {/* Steps Indicator (Desktop only) */}
                        <Steps
                            className="gas-steps-desktop"
                            current={currentStep}
                            size="small"
                            style={{ marginBottom: 28 }}
                            items={[
                                { title: 'Enter Details', icon: <FireOutlined /> },
                                { title: 'Recharge Result', icon: <CheckCircleOutlined /> },
                            ]}
                        />

                        {/* ── STEP 0: FORM ─────────────────────────────── */}
                        {currentStep === 0 && (
                            <Form form={form} layout="vertical" onFinish={handleSubmit} preserve={true}>

                                {/* Registered Meter Selection */}
                                {registeredMeters.length > 0 && (
                                    <Form.Item label={<Text strong>Select Registered Meter</Text>}>
                                        <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', paddingBottom: '12px', scrollbarWidth: 'none' }}>
                                            {registeredMeters.map((meter) => {
                                                const isMeterSelected = watchedMeterNumber === meter.meter_number;
                                                return (
                                                <div
                                                    key={meter.id}
                                                    onClick={() => {
                                                        form.setFieldsValue({ meterNumber: meter.meter_number });
                                                        // Heuristic: if it looks like STS it's TOKEN, otherwise check if we store type
                                                        // For now just set number, user can toggle type if needed
                                                        message.success(`Selected meter ${meter.meter_number}`);
                                                    }}
                                                    style={{
                                                        minWidth: '148px',
                                                        padding: '12px',
                                                        borderRadius: '12px',
                                                        background: isMeterSelected ? '#fff7ed' : '#f8f9fb',
                                                        border: isMeterSelected ? '1.5px solid #ea580c' : '1px solid #e8e8e8',
                                                        cursor: 'pointer',
                                                        transition: 'all 0.2s',
                                                        textAlign: 'center'
                                                    }}
                                                >
                                                    <div style={{ fontSize: '18px', marginBottom: '4px' }}>🔥</div>
                                                    <Text strong style={{ fontSize: '13px', display: 'block', color: isMeterSelected ? '#c2410c' : undefined }}>{meter.alias_name || 'My Meter'}</Text>
                                                    <Text type="secondary" style={{ fontSize: '12px' }}>{meter.meter_number}</Text>
                                                </div>
                                                );
                                            })}
                                        </div>
                                        <Text type="secondary" style={{ fontSize: '11px' }}>Click a card to auto-fill the meter number below.</Text>
                                    </Form.Item>
                                )}

                                {/* Meter Type (Desktop: Select dropdown | Mobile: 2-column selector cards matching app) */}
                                <Form.Item label={<Text strong>Meter Type</Text>}>
                                    <div className="hidden md:block">
                                        <Select
                                            size="large"
                                            value={meterType}
                                            onChange={(val) => setMeterType(val as any)}
                                            style={{ borderRadius: 8 }}
                                        >
                                            <Option value="LORA_NB">Zamuka Gas Meter</Option>
                                            <Option value="GPRS">Tekana Gas Meter</Option>
                                        </Select>
                                    </div>
                                    <div className="md:hidden grid grid-cols-2 gap-2.5">
                                        <button
                                            type="button"
                                            onClick={() => setMeterType('LORA_NB')}
                                            className={`p-2.5 rounded-[10px] border text-left focus:outline-none transition-all ${
                                                meterType === 'LORA_NB'
                                                    ? 'border-[#ea580c] bg-[#fff7ed]'
                                                    : 'border-[#e2e8f0] bg-[#f8fafc]'
                                            }`}
                                        >
                                            <div className={`text-xs font-extrabold leading-tight flex items-center gap-1 ${meterType === 'LORA_NB' ? 'text-[#ea580c]' : 'text-[#1e293b]'}`}>
                                                <ThunderboltOutlined style={{ fontSize: 13 }} />
                                                <span>Zamuka Gas Meter</span>
                                            </div>
                                            <div className="text-[10px] text-[#64748b] mt-0.5">LoRa / NB-IoT Keypad</div>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setMeterType('GPRS')}
                                            className={`p-2.5 rounded-[10px] border text-left focus:outline-none transition-all ${
                                                meterType === 'GPRS'
                                                    ? 'border-[#ea580c] bg-[#fff7ed]'
                                                    : 'border-[#e2e8f0] bg-[#f8fafc]'
                                            }`}
                                        >
                                            <div className={`text-xs font-extrabold leading-tight flex items-center gap-1 ${meterType === 'GPRS' ? 'text-[#ea580c]' : 'text-[#1e293b]'}`}>
                                                <MobileOutlined style={{ fontSize: 13 }} />
                                                <span>Tekana Gas Meter</span>
                                            </div>
                                            <div className="text-[10px] text-[#64748b] mt-0.5">GPRS Remote Piped</div>
                                        </button>
                                    </div>
                                </Form.Item>

                                {/* Meter Number / IMEI Input (Always Rendered or dynamic label) */}
                                <Form.Item
                                    name="meterNumber"
                                    label={<Text strong>{meterType === 'GPRS' ? 'Gas Meter Number (IMEI)' : 'Meter Number'}</Text>}
                                    rules={[
                                        { required: true, message: 'Please enter the Meter Number.' },
                                        { min: 4, message: 'Meter number must be at least 4 characters.' },
                                    ]}
                                >
                                    <Input
                                        prefix={<FireOutlined style={{ color: '#ff6b35' }} />}
                                        placeholder={meterType === 'GPRS' ? "Enter IMEI number" : "e.g. 12345678 or MTR-00123"}
                                        size="large"
                                        style={{ borderRadius: 8 }}
                                    />
                                </Form.Item>

                                {meterType === 'LORA_NB' && !form.getFieldValue('meterNumber') && registeredMeters.length > 0 && (
                                    <div style={{ marginBottom: 16 }}>
                                        <Alert
                                            type="info"
                                            showIcon
                                            title="Please select a registered meter from the list above."
                                        />
                                    </div>
                                )}

                                {/* Recharge Mode Selection Removed - Only Money allowed per client req */}
                                <div style={{ display: 'none' }}>
                                    <Form.Item label={<Text strong>Choose Recharge Mode</Text>}>
                                        <Radio.Group
                                            value={selectionMode}
                                            onChange={(e) => {
                                                setSelectionMode(e.target.value);
                                                setSelectedAmount(null);
                                                setCustomAmount('');
                                                setUnitAmount('');
                                            }}
                                            optionType="button"
                                            buttonStyle="solid"
                                        >
                                            <Radio.Button value="money">Money (RWF)</Radio.Button>
                                            <Radio.Button value="units">Volume (m³)</Radio.Button>
                                        </Radio.Group>
                                    </Form.Item>
                                </div>

                                {selectionMode === 'money' ? (
                                    <Form.Item
                                        label={<Text strong>Recharge Amount (RWF)</Text>}
                                        help={selectedAmount ? (
                                            <Text type="success" style={{ fontSize: 13, fontWeight: 600 }}>
                                                ≈ {Math.floor((selectedAmount / gasPriceRate) * 10) / 10} m³ of Gas
                                            </Text>
                                        ) : <Text type="secondary" style={{ fontSize: 11 }}>Please select one of the allowed amounts</Text>}
                                    >
                                        <Row gutter={[8, 8]}>
                                            {predefinedPlans.map((plan) => {
                                                const amt = plan.amount;
                                                const volume = Math.floor((amt / gasPriceRate) * 10) / 10;
                                                const isTooSmall = volume < minRechargeVolume;
                                                
                                                return (
                                                    <Col span={8} key={plan.id}>
                                                        <Tooltip title={isTooSmall ? `Amount below minimum ${minRechargeVolume} m³` : ''}>
                                                            <div
                                                                onClick={() => {
                                                                    if (isTooSmall) return;
                                                                    setSelectedAmount(amt);
                                                                    setCustomAmount('');
                                                                }}
                                                                style={{
                                                                    border: `2px solid ${selectedAmount === amt ? '#ff6b35' : '#e8e8e8'}`,
                                                                    borderRadius: 8,
                                                                    padding: '10px 4px',
                                                                    cursor: isTooSmall ? 'not-allowed' : 'pointer',
                                                                    textAlign: 'center',
                                                                    transition: 'all 0.2s',
                                                                    background: selectedAmount === amt 
                                                                        ? 'linear-gradient(135deg, #fff2e8, #fff)' 
                                                                        : isTooSmall ? '#f5f5f5' : '#fff',
                                                                    opacity: isTooSmall ? 0.6 : 1,
                                                                    position: 'relative'
                                                                }}
                                                            >
                                                                <Text strong style={{ 
                                                                    fontSize: 14, 
                                                                    color: isTooSmall ? '#bfbfbf' : (selectedAmount === amt ? '#ff6b35' : '#444') 
                                                                }}>
                                                                    {amt.toLocaleString()} RWF
                                                                </Text>
                                                                {isTooSmall && (
                                                                    <div style={{ fontSize: 9, color: '#ff4d4f', fontWeight: 600 }}>Too Low</div>
                                                                )}
                                                            </div>
                                                        </Tooltip>
                                                    </Col>
                                                );
                                            })}
                                        </Row>
                                    </Form.Item>
                                ) : (
                                    <Form.Item
                                        label={<Text strong>Gas Quantity (m³)</Text>}
                                        help={unitAmount ? (
                                            <Text type="success" style={{ fontSize: 13, fontWeight: 600 }}>
                                                Cost: {(Number(unitAmount) * gasPriceRate).toLocaleString()} RWF
                                            </Text>
                                        ) : <Text type="secondary" style={{ fontSize: 11 }}>Enter exactly how much Gas you want to buy</Text>}
                                    >
                                        <Input
                                            prefix={<ThunderboltOutlined style={{ color: '#52c41a' }} />}
                                            suffix={<Text strong type="secondary">Cubic Meters (m³)</Text>}
                                            placeholder="e.g. 0.2 or 1.5"
                                            value={unitAmount}
                                            size="large"
                                            style={{ borderRadius: 8 }}
                                            onChange={(e) => setUnitAmount(e.target.value)}
                                            type="number"
                                            step="0.1"
                                            min={0.1}
                                        />
                                    </Form.Item>
                                )}



                                <Divider style={{ margin: '16px 0' }} />

                                {/* Payment Method */}
                                <Form.Item label={<Text strong>Payment Method</Text>}>
                                    <div className="hidden md:block">
                                        <Radio.Group
                                            value={paymentMethod}
                                            onChange={(e) => setPaymentMethod(e.target.value)}
                                        >
                                            <Space direction="vertical" style={{ width: '100%' }}>
                                                <Radio value="wallet">
                                                    <Space>
                                                        <WalletOutlined style={{ color: '#1890ff' }} />
                                                        <span>Wallet Balance</span>
                                                        <Tag color="blue">{walletBalance.toLocaleString()} RWF</Tag>
                                                    </Space>
                                                </Radio>
                                                <Radio value="credit_wallet">
                                                    <Space>
                                                        <WalletOutlined style={{ color: '#eb2f96' }} />
                                                        <span>Credit Balance</span>
                                                        <Tag color="magenta">{creditBalance.toLocaleString()} RWF</Tag>
                                                    </Space>
                                                </Radio>
                                                <Radio value="mobile_money">
                                                    <Space>
                                                        <MobileOutlined style={{ color: '#52c41a' }} />
                                                        <span>Mobile Money</span>
                                                    </Space>
                                                </Radio>
                                            </Space>
                                        </Radio.Group>
                                    </div>
                                    <div className="md:hidden space-y-2">
                                        <button
                                            type="button"
                                            onClick={() => setPaymentMethod('wallet')}
                                            className={`w-full flex items-center justify-between p-2.5 rounded-lg border text-left focus:outline-none ${
                                                paymentMethod === 'wallet'
                                                    ? 'border-[#ea580c] bg-[#fff7ed]'
                                                    : 'border-[#e2e8f0] bg-white'
                                            }`}
                                        >
                                            <div className="flex items-center gap-2 min-w-0">
                                                <WalletOutlined style={{ fontSize: 18, color: paymentMethod === 'wallet' ? '#1d4ed8' : '#64748b' }} />
                                                <span className="text-xs font-bold text-[#0f172a]">Wallet Balance</span>
                                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-[#eff6ff] border border-[#bfdbfe] text-[#1d4ed8]">
                                                    {walletBalance.toLocaleString()} RWF
                                                </span>
                                            </div>
                                            <span
                                                className={`w-4 h-4 rounded-full border-[1.5px] shrink-0 ${
                                                    paymentMethod === 'wallet'
                                                        ? 'border-[#ea580c] bg-[#ea580c]'
                                                        : 'border-[#cbd5e1] bg-transparent'
                                                }`}
                                            />
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => setPaymentMethod('credit_wallet')}
                                            className={`w-full flex items-center justify-between p-2.5 rounded-lg border text-left focus:outline-none ${
                                                paymentMethod === 'credit_wallet'
                                                    ? 'border-[#ea580c] bg-[#fff7ed]'
                                                    : 'border-[#e2e8f0] bg-white'
                                            }`}
                                        >
                                            <div className="flex items-center gap-2 min-w-0">
                                                <CreditCardOutlined style={{ fontSize: 18, color: paymentMethod === 'credit_wallet' ? '#be185d' : '#64748b' }} />
                                                <span className="text-xs font-bold text-[#0f172a]">Credit Balance</span>
                                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-[#fdf2f8] border border-[#fbcfe8] text-[#be185d]">
                                                    {creditBalance.toLocaleString()} RWF
                                                </span>
                                            </div>
                                            <span
                                                className={`w-4 h-4 rounded-full border-[1.5px] shrink-0 ${
                                                    paymentMethod === 'credit_wallet'
                                                        ? 'border-[#ea580c] bg-[#ea580c]'
                                                        : 'border-[#cbd5e1] bg-transparent'
                                                }`}
                                            />
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => setPaymentMethod('mobile_money')}
                                            className={`w-full flex items-center justify-between p-2.5 rounded-lg border text-left focus:outline-none ${
                                                paymentMethod === 'mobile_money'
                                                    ? 'border-[#ea580c] bg-[#fff7ed]'
                                                    : 'border-[#e2e8f0] bg-white'
                                            }`}
                                        >
                                            <div className="flex items-center gap-2 min-w-0">
                                                <MobileOutlined style={{ fontSize: 18, color: paymentMethod === 'mobile_money' ? '#15803d' : '#64748b' }} />
                                                <span className="text-xs font-bold text-[#0f172a]">Mobile Money</span>
                                            </div>
                                            <span
                                                className={`w-4 h-4 rounded-full border-[1.5px] shrink-0 ${
                                                    paymentMethod === 'mobile_money'
                                                        ? 'border-[#ea580c] bg-[#ea580c]'
                                                        : 'border-[#cbd5e1] bg-transparent'
                                                }`}
                                            />
                                        </button>
                                    </div>
                                </Form.Item>

                                {/* Mobile Network Selection */}
                                {paymentMethod === 'mobile_money' && (
                                    <Form.Item
                                        label="Select Network"
                                        required
                                        style={{ marginTop: 0 }}
                                    >
                                        <div className="hidden md:block">
                                            <Radio.Group
                                                value={mobileNetwork}
                                                onChange={(e) => setMobileNetwork(e.target.value)}
                                            >
                                                <Space direction="vertical">
                                                    <Radio value="mtn">MTN Mobile Money</Radio>
                                                    <Radio value="airtel">Airtel Money</Radio>
                                                </Space>
                                            </Radio.Group>
                                        </div>
                                        <div className="md:hidden grid grid-cols-2 gap-2">
                                            <button
                                                type="button"
                                                onClick={() => setMobileNetwork('mtn')}
                                                className={`py-2 px-2 rounded-md border text-[11px] font-semibold text-center focus:outline-none ${
                                                    mobileNetwork === 'mtn'
                                                        ? 'border-[#ea580c] bg-[#fff7ed] text-[#ea580c] font-extrabold'
                                                        : 'border-[#e2e8f0] bg-[#f8fafc] text-[#475569]'
                                                }`}
                                            >
                                                MTN Mobile Money
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setMobileNetwork('airtel')}
                                                className={`py-2 px-2 rounded-md border text-[11px] font-semibold text-center focus:outline-none ${
                                                    mobileNetwork === 'airtel'
                                                        ? 'border-[#ea580c] bg-[#fff7ed] text-[#ea580c] font-extrabold'
                                                        : 'border-[#e2e8f0] bg-[#f8fafc] text-[#475569]'
                                                }`}
                                            >
                                                Airtel Money
                                            </button>
                                        </div>
                                    </Form.Item>
                                )}

                                {/* SMS Phone Number for Wallet or Credit Balance */}
                                {(paymentMethod === 'wallet' || paymentMethod === 'credit_wallet') && (
                                    <Form.Item
                                        name="smsPhone"
                                        label="SMS Phone Number"
                                        rules={[{ required: true, message: 'Please enter a phone number to receive the token SMS.' }]}
                                    >
                                        <Input
                                            prefix={<MobileOutlined />}
                                            placeholder="e.g. 07XXXXXXXX"
                                            size="large"
                                            style={{ borderRadius: 8 }}
                                        />
                                    </Form.Item>
                                )}

                                {/* Mobile Money Phone */}
                                {paymentMethod === 'mobile_money' && mobileNetwork && (
                                    <Form.Item
                                        name="phone"
                                        label={`${mobileNetwork === 'mtn' ? 'MTN' : 'Airtel'} Phone Number`}
                                        rules={[
                                            { required: true, message: `Enter ${mobileNetwork === 'mtn' ? 'MTN' : 'Airtel'} phone number.` },
                                            { pattern: /^[0-9]{10}$/, message: 'Please enter a valid 10-digit mobile number' }
                                        ]}
                                    >
                                        <Input
                                            prefix={<MobileOutlined />}
                                            placeholder="e.g. 07XXXXXXXX"
                                            maxLength={10}
                                            size="large"
                                            style={{ borderRadius: 8 }}
                                        />
                                    </Form.Item>
                                )}

                                {/* Summary Preview */}
                                {getEffectiveAmount() > 0 && (
                                    <Alert
                                        type="info"
                                        showIcon
                                        icon={<InfoCircleOutlined />}
                                        style={{ borderRadius: 8, marginBottom: 16 }}
                                        title={
                                            <span>
                                                Recharging <strong>{meterType === 'LORA_NB' ? 'Zamuka Gas' : 'Tekana Gas'} Meter</strong> with{' '}
                                                <strong>{getEffectiveAmount().toLocaleString()} RWF</strong>
                                            </span>
                                        }
                                    />
                                )}

                                {/* Submit Button */}
                                <Button
                                    type="primary"
                                    htmlType="submit"
                                    block
                                    size="large"
                                    loading={processing}
                                    icon={<ThunderboltOutlined />}
                                    style={{
                                        background: 'linear-gradient(135deg, #ff6b35, #f7931e)',
                                        border: 'none',
                                        borderRadius: 10,
                                        height: 48,
                                        fontSize: 15,
                                        fontWeight: 700,
                                        boxShadow: '0 4px 16px rgba(255,107,53,0.4)',
                                    }}
                                >
                                    {processing ? 'Processing Recharge...' : '⚡ Recharge Gas Meter'}
                                </Button>
                            </Form>
                        )}

                        {/* ── STEP 1: RESULT ────────────────────────────── */}
                        {currentStep === 1 && result && (
                            <div ref={printRef}>
                                {/* Success Banner */}
                                <div
                                    style={{
                                        background: 'linear-gradient(135deg, #52c41a, #389e0d)',
                                        borderRadius: 12,
                                        padding: '20px 24px',
                                        marginBottom: 20,
                                        textAlign: 'center',
                                        color: '#fff',
                                    }}
                                >
                                    <CheckCircleOutlined style={{ fontSize: 40, marginBottom: 4 }} />
                                    <div style={{ fontSize: 18, fontWeight: 700, marginTop: 6 }}>
                                        Recharge Successful!
                                    </div>
                                    <div style={{ opacity: 0.85, fontSize: 13 }}>
                                        Transaction #{result.transactionId}
                                    </div>
                                </div>

                                {/* Details */}
                                <Row gutter={[12, 12]} style={{ marginBottom: 20 }}>
                                    {[
                                        { label: 'Meter Number', value: result.meterNumber },
                                        { label: 'Meter Type', value: result.meterType === 'TOKEN' ? '⚡ Token-Based' : '🔧 Piping Gas' },
                                        { label: 'Amount Paid', value: `${result.amount.toLocaleString()} RWF` },
                                        { label: 'Gas Units', value: result.units ? `${result.units} m³` : 'N/A' },
                                        ...(result.apiReference ? [{ label: 'API Reference', value: result.apiReference }] : []),
                                    ].map((item) => (
                                        <Col span={12} key={item.label}>
                                            <div
                                                style={{
                                                    background: '#f8f9fb',
                                                    borderRadius: 10,
                                                    padding: '12px 14px',
                                                }}
                                            >
                                                <Text style={{ fontSize: 11, color: '#888', display: 'block' }}>{item.label}</Text>
                                                <Text strong style={{ fontSize: 14 }}>{item.value}</Text>
                                            </div>
                                        </Col>
                                    ))}
                                </Row>

                                {/* PENDING/MOBILE MONEY Display */}
                                {result.isPending && (
                                    <div
                                        style={{
                                            background: 'linear-gradient(135deg, #fffbe6, #ffe58f)',
                                            border: '2px solid #d4b106',
                                            borderRadius: 14,
                                            padding: '20px 24px',
                                            marginBottom: 20,
                                            textAlign: 'center',
                                        }}
                                    >
                                        <InfoCircleOutlined style={{ fontSize: 24, color: '#d4b106', marginBottom: 8 }} />
                                        <div style={{ fontSize: 15, fontWeight: 700, color: '#b78103', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>
                                            Payment Pending Approval
                                        </div>
                                        <div style={{ fontSize: 13, color: '#595959', marginTop: 6, fontWeight: 500 }}>
                                            {result.message}
                                        </div>
                                        <div style={{ fontSize: 12, color: '#888', marginTop: 10, fontStyle: 'italic', borderTop: '1px solid rgba(0,0,0,0.06)', paddingTop: 10 }}>
                                            Note: Once the payment is authorized on your mobile phone, the recharge token will be automatically generated. You can copy the token from the History tab.
                                        </div>
                                    </div>
                                )}

                                {/* TOKEN Display */}
                                {result.meterType === 'TOKEN' && result.token && (
                                    <div
                                        style={{
                                            background: result.message?.includes('(Pushed to Meter)')
                                                ? 'linear-gradient(135deg, #f6ffed, #d9f7be)' // Success green for pushed
                                                : 'linear-gradient(135deg, #e6f4ff, #bae0ff)', // Original blue for manual
                                            border: `2px solid ${result.message?.includes('(Pushed to Meter)') ? '#52c41a' : '#1890ff'}`,
                                            borderRadius: 14,
                                            padding: '20px 24px',
                                            marginBottom: 20,
                                            textAlign: 'center',
                                        }}
                                    >
                                        {result.message?.includes('(Pushed to Meter)') ? (
                                            <CheckCircleOutlined style={{ fontSize: 24, color: '#52c41a', marginBottom: 8 }} />
                                        ) : (
                                            <KeyOutlined style={{ fontSize: 24, color: '#1890ff', marginBottom: 8 }} />
                                        )}

                                        <div style={{
                                            fontSize: 12,
                                            color: result.message?.includes('(Pushed to Meter)') ? '#389e0d' : '#1890ff',
                                            fontWeight: 600,
                                            textTransform: 'uppercase',
                                            letterSpacing: 1,
                                            marginBottom: 8
                                        }}>
                                            {result.message?.includes('(Pushed to Meter)')
                                                ? '🛰️ Token Transferred Successfully'
                                                : '⚡ Enter This Token Into Your Meter'}
                                        </div>
                                        <div
                                            style={{
                                                fontSize: 28,
                                                fontWeight: 900,
                                                letterSpacing: 6,
                                                color: result.message?.includes('(Pushed to Meter)') ? '#1d39c4' : '#003a8c',
                                                fontFamily: 'Courier New, monospace',
                                                margin: '12px 0',
                                                background: '#fff',
                                                padding: '12px 16px',
                                                borderRadius: 8,
                                                border: `1px dashed ${result.message?.includes('(Pushed to Meter)') ? '#52c41a' : '#1890ff'}`,
                                            }}
                                        >
                                            {result.token}
                                        </div>
                                        <Button
                                            icon={<CopyOutlined />}
                                            onClick={() => copyToken(result.token!)}
                                            style={{
                                                borderRadius: 6,
                                                borderColor: result.message?.includes('(Pushed to Meter)') ? '#52c41a' : '#1890ff',
                                                color: result.message?.includes('(Pushed to Meter)') ? '#52c41a' : '#1890ff'
                                            }}
                                        >
                                            Copy Token
                                        </Button>
                                        <div style={{ marginTop: 10, fontSize: 13, color: '#444', fontWeight: 500 }}>
                                            {result.message?.includes('(Pushed to Meter)')
                                                ? 'This token has been sent directly to your GPRS meter. No manual entry is required.'
                                                : 'Enter the digits above into your gas meter keypad to activate the credit.'}
                                        </div>
                                    </div>
                                )}

                                {/* PIPING: auto-credit message */}
                                {result.meterType === 'PIPING' && (
                                    <div
                                        style={{
                                            background: 'linear-gradient(135deg, #f6ffed, #d9f7be)',
                                            border: '2px solid #52c41a',
                                            borderRadius: 14,
                                            padding: '20px 24px',
                                            marginBottom: 20,
                                            textAlign: 'center',
                                        }}
                                    >
                                        <CheckCircleOutlined style={{ fontSize: 28, color: '#52c41a', marginBottom: 8 }} />
                                        <div style={{ fontSize: 15, fontWeight: 700, color: '#389e0d' }}>
                                            Meter Credited Automatically
                                        </div>
                                        <div style={{ fontSize: 13, color: '#595959', marginTop: 6 }}>
                                            Your piping gas meter has been recharged directly via our network.
                                            No token entry is required — the meter will display the updated balance shortly.
                                        </div>
                                    </div>
                                )}

                                {/* Action Buttons */}
                                <Row gutter={12}>
                                    <Col span={12}>
                                        <Button
                                            block
                                            icon={<PrinterOutlined />}
                                            onClick={handlePrint}
                                            style={{ borderRadius: 8, height: 42 }}
                                        >
                                            Print Receipt
                                        </Button>
                                    </Col>
                                    <Col span={12}>
                                        <Button
                                            block
                                            type="primary"
                                            icon={<ReloadOutlined />}
                                            onClick={handleReset}
                                            style={{ borderRadius: 8, height: 42, background: '#ff6b35', border: 'none' }}
                                        >
                                            New Recharge
                                        </Button>
                                    </Col>
                                </Row>
                            </div>
                        )}
                    </Card>

                    {/* Mobile How It Works Card (shown under Recharge tab matching app) */}
                    {currentStep === 0 && (
                        <div className="md:hidden mt-4 bg-white rounded-2xl p-4 border border-[#e2e8f0] space-y-3">
                            <div className="flex items-center gap-1.5 text-[14px] font-extrabold text-[#0f172a]">
                                <InfoCircleOutlined style={{ color: '#0f172a', fontSize: 16 }} />
                                <span>How It Works</span>
                            </div>
                            <div className="border-b border-[#f1f5f9] pb-2.5">
                                <div className="text-xs font-bold text-[#0f172a]">⚡ Token-Based Prepaid</div>
                                <div className="text-[11px] text-[#64748b] mt-1 leading-relaxed">
                                    The system generates a 20-digit STS token after payment. Enter the token into your meter keypad to load gas credit.
                                </div>
                            </div>
                            <div>
                                <div className="text-xs font-bold text-[#0f172a]">🔧 Piping Gas Meter</div>
                                <div className="text-[11px] text-[#64748b] mt-1 leading-relaxed">
                                    The system credits your piping meter directly via the Stronpower network. No token is required — credit appears on your meter automatically.
                                </div>
                            </div>
                        </div>
                    )}
                </Col>

                {/* ── RIGHT PANEL: INFO + HISTORY ────────────────────── */}
                <Col xs={24} lg={10} className={mobileTab === 'recharge' ? 'hidden md:block' : ''}>
                    {/* Meter Type Info Card (Desktop) */}
                    <Card
                        className="hidden md:block"
                        title={
                            <Space>
                                <InfoCircleOutlined style={{ color: '#1890ff' }} />
                                <span>How It Works</span>
                            </Space>
                        }
                        style={{ borderRadius: 14, marginBottom: 16, border: '1px solid #e8f4fd' }}
                        styles={{ body: { padding: 16 } }}
                    >
                        <div style={{ marginBottom: 14 }}>
                            <Badge color="#1890ff" text={<Text strong>⚡ Token-Based Prepaid</Text>} />
                            <Paragraph style={{ margin: '6px 0 0 16px', fontSize: 12, color: '#666' }}>
                                The system generates a 20-digit STS token after payment. Enter the token into
                                your meter keypad to load gas credit.
                            </Paragraph>
                        </div>
                        <Divider style={{ margin: '12px 0' }} />
                        <div>
                            <Badge color="#52c41a" text={<Text strong>🔧 Piping Gas Meter</Text>} />
                            <Paragraph style={{ margin: '6px 0 0 16px', fontSize: 12, color: '#666' }}>
                                The system credits your piping meter directly via the Stronpower network.
                                No token is required — credit appears on your meter automatically.
                            </Paragraph>
                        </div>
                    </Card>

                    {/* Recent History Desktop */}
                    <div className="hidden md:block">
                    <Card
                        title={
                            <Space>
                                <HistoryOutlined />
                                <span>Recent Recharges</span>
                            </Space>
                        }
                        extra={
                            <Button size="small" icon={<ReloadOutlined />} onClick={loadHistory} loading={historyLoading}>
                                Refresh
                            </Button>
                        }
                        style={{ borderRadius: 14, border: '1px solid #f0f0f0' }}
                        styles={{ body: { padding: 0 } }}
                    >
                        {historyLoading ? (
                            <div style={{ textAlign: 'center', padding: 40 }}>
                                <Spin />
                            </div>
                        ) : (
                            <Table
                                columns={historyColumns}
                                dataSource={history}
                                rowKey="id"
                                size="small"
                                pagination={{ pageSize: 5, showSizeChanger: false }}
                                scroll={{ x: 400 }}
                                locale={{ emptyText: 'No recharges yet' }}
                            />
                        )}
                    </Card>
                    </div>

                    {/* Recent Recharges Mobile Card List (matching 6_GasMeterRechargeScreen) */}
                    <div className="md:hidden bg-white rounded-2xl p-4 border border-[#e2e8f0]">
                        <div className="flex items-center justify-between border-b border-[#f1f5f9] pb-2.5 mb-2.5">
                            <div className="flex items-center gap-1.5 text-[14px] font-extrabold text-[#0f172a]">
                                <HistoryOutlined style={{ fontSize: 16 }} />
                                <span>Recent Recharges ({history.length})</span>
                            </div>
                            <button
                                type="button"
                                onClick={loadHistory}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#f8fafc] border border-[#e2e8f0] text-[#ea580c] text-[11px] font-bold focus:outline-none"
                            >
                                <ReloadOutlined spin={historyLoading} style={{ fontSize: 12 }} />
                                <span>Refresh</span>
                            </button>
                        </div>

                        {historyLoading ? (
                            <div className="text-center py-8">
                                <Spin />
                            </div>
                        ) : history.length === 0 ? (
                            <div className="py-8 text-center text-[#94a3b8] text-xs">
                                No recharge transactions yet.
                            </div>
                        ) : (
                            (() => {
                                const pageSize = 5;
                                const totalPages = Math.max(1, Math.ceil(history.length / pageSize));
                                const safePage = Math.min(mobileHistoryPage, totalPages);
                                const pageItems = history.slice((safePage - 1) * pageSize, safePage * pageSize);

                                return (
                                    <>
                                        <div className="divide-y divide-[#f1f5f9]">
                                            {pageItems.map((rec) => {
                                                const st = String(rec.status || '').toUpperCase();
                                                const isFailed = st === 'FAILED' || st === 'CANCELLED';
                                                const isPending = st === 'PENDING' || st === 'PENDING_PAYMENT';
                                                const badgeBg = isFailed
                                                    ? 'bg-[#fef2f2] text-[#dc2626]'
                                                    : isPending
                                                      ? 'bg-[#fff7ed] text-[#d97706]'
                                                      : 'bg-[#f0fdf4] text-[#16a34a]';

                                                return (
                                                    <div key={rec.id} className="py-2.5 flex items-center gap-2">
                                                        <div className="flex-[1.2] min-w-0">
                                                            <div className="text-[10px] text-[#64748b]">
                                                                {new Date(rec.created_at).toLocaleDateString('en-US', {
                                                                    month: 'short',
                                                                    day: 'numeric',
                                                                    year: 'numeric',
                                                                    hour: '2-digit',
                                                                    minute: '2-digit',
                                                                })}
                                                            </div>
                                                            <div className="text-[11px] font-bold text-[#0f172a] mt-0.5 truncate">
                                                                {rec.meter_number}
                                                            </div>
                                                            <span
                                                                className={`inline-block mt-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                                                    rec.meter_type === 'TOKEN'
                                                                        ? 'bg-[#eff6ff] text-[#2563eb]'
                                                                        : 'bg-[#f0fdf4] text-[#16a34a]'
                                                                }`}
                                                            >
                                                                {rec.meter_type === 'TOKEN' ? '⚡ Token' : '🔧 Piping'}
                                                            </span>
                                                        </div>

                                                        <div className="flex-1 flex flex-col items-center text-center min-w-0">
                                                            <div className="text-xs font-extrabold text-[#ea580c] whitespace-nowrap">
                                                                {Number(rec.amount).toLocaleString()} RWF
                                                            </div>
                                                            {rec.token_value && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => copyToken(rec.token_value!)}
                                                                    className="mt-0.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#fff7ed] border border-[#fed7aa] text-[#ea580c] text-[9px] font-bold focus:outline-none"
                                                                >
                                                                    <span>{rec.token_value.slice(0, 8)}...</span>
                                                                    <CopyOutlined style={{ fontSize: 10 }} />
                                                                </button>
                                                            )}
                                                        </div>

                                                        <div className="flex-[0.9] flex justify-end shrink-0">
                                                            <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9px] font-extrabold whitespace-nowrap ${badgeBg}`}>
                                                                {st === 'PENDING_PAYMENT' ? 'PENDING' : st}
                                                            </span>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>

                                        {totalPages > 1 && (
                                            <div className="flex items-center justify-between pt-3 mt-1 border-t border-[#f1f5f9]">
                                                <span className="text-[11px] text-[#64748b]">
                                                    Page {safePage} of {totalPages}
                                                </span>
                                                <div className="flex items-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        disabled={safePage <= 1}
                                                        onClick={() => setMobileHistoryPage((p) => Math.max(1, p - 1))}
                                                        className="px-2.5 py-1 rounded-md border border-[#e2e8f0] bg-white text-[11px] font-semibold text-[#334155] disabled:opacity-40 focus:outline-none"
                                                    >
                                                        Prev
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={safePage >= totalPages}
                                                        onClick={() => setMobileHistoryPage((p) => Math.min(totalPages, p + 1))}
                                                        className="px-2.5 py-1 rounded-md border border-[#e2e8f0] bg-white text-[11px] font-semibold text-[#334155] disabled:opacity-40 focus:outline-none"
                                                    >
                                                        Next
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </>
                                );
                            })()
                        )}
                    </div>
                </Col>
            </Row>
        </div>
    );
};


export default GasMeterRechargePage;
