import React, { useState, useEffect, useCallback } from 'react';
import {
  Card,
  Row,
  Col,
  Typography,
  Button,
  Space,
  Tag,
  Modal,
  Form,
  Input,
  InputNumber,
  Select,
  Table,
  Statistic,
  message,
  Tabs,
  Alert,
  Empty,
} from 'antd';
import {
  WalletOutlined,
  CreditCardOutlined,
  HistoryOutlined,
  PlusOutlined,
  MobileOutlined,
  FileTextOutlined,
  ArrowUpOutlined,
  ArrowDownOutlined,
  DollarOutlined,
  CheckOutlined,
  FireOutlined,
  ShoppingOutlined,
  ReloadOutlined,
  CheckCircleOutlined,
  LeftOutlined,
  RightOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { consumerApi, nfcApi } from '../../services/apiService';

const { Title, Text } = Typography;

// Updated Types for 3-balance structure
interface WalletBalance {
  dashboardBalance: number;
  creditBalance: number;
  availableBalance: number; // dashboardBalance + creditBalance
  currency: string;
}

interface Transaction {
  id: string;
  type: 'top_up' | 'gas_payment' | 'order_payment' | 'refund' | 'credit_payment' | 'loan_disbursement';
  amount: number;
  balance_type: 'dashboard' | 'credit';
  description: string;
  status: 'completed' | 'pending' | 'failed';
  created_at: string;
  merchant_name?: string;
  meter_id?: string;
  order_id?: string;
  reference_number?: string;
}

interface CreditInfo {
  credit_limit: number;
  available_credit: number;
  used_credit: number;
  outstanding_balance: number;
  payment_status: 'current' | 'overdue' | 'pending';
  next_payment_date?: string;
  next_payment_amount?: number;
}

interface CreditOrder {
  id: string;
  order_number: string;
  amount: number;
  date: string;
  status: string;
}

interface CreditApproval {
  id: string;
  amount_requested: number;
  status: 'submitted' | 'reviewing' | 'approved' | 'rejected';
  submitted_at: string;
  reviewed_at?: string;
  reason?: string;
}

const ConsumerWalletPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [balance, setBalance] = useState<WalletBalance | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [creditInfo, setCreditInfo] = useState<CreditInfo | null>(null);
  const [creditOrders, setCreditOrders] = useState<CreditOrder[]>([]);
  const [creditApprovals, setCreditApprovals] = useState<CreditApproval[]>([]);
  const [nfcCards, setNfcCards] = useState<any[]>([]);
  const [activeLoans, setActiveLoans] = useState<any[]>([]);
  
  // Modals
  const [topUpModalVisible, setTopUpModalVisible] = useState(false);
  const [refundModalVisible, setRefundModalVisible] = useState(false);
  const [loanModalVisible, setLoanModalVisible] = useState(false);
  const [repayModalVisible, setRepayModalVisible] = useState(false);
  const [linkCardModalVisible, setLinkCardModalVisible] = useState(false);
  const [selectedLoan, setSelectedLoan] = useState<any>(null);
  const [selectedCard, setSelectedCard] = useState<any>(null);
  
  const [activeTab, setActiveTab] = useState('transactions');
  const [mobileTxPage, setMobileTxPage] = useState(1);

  const handleMobileTabChange = (tab: string) => {
    setActiveTab(tab);
    setMobileTxPage(1);
  };

  const [topUpForm] = Form.useForm();
  const selectedPaymentMethod = Form.useWatch('payment_method', topUpForm);
  const [refundForm] = Form.useForm();
  const [loanForm] = Form.useForm();

  const loadData = useCallback(async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    try {
      const [walletsRes, transactionsRes, loansRes, nfcRes] = await Promise.all([
        consumerApi.getWallets(),
        consumerApi.getWalletTransactions({ limit: 50 }),
        consumerApi.getLoans(),
        nfcApi.getMyCards(),
      ]);

      if (walletsRes.data.success) {
        const wallets = walletsRes.data.data;
        const dashboardWallet = wallets.find((w: any) => w.type === 'dashboard_wallet');
        const creditWallet = wallets.find((w: any) => w.type === 'credit_wallet');

        const dashboardBalance = dashboardWallet?.balance || 0;
        const creditBalance = creditWallet?.balance || 0;

        setBalance({
          dashboardBalance,
          creditBalance,
          availableBalance: dashboardBalance + creditBalance,
          currency: 'RWF',
        });
      }

      if (transactionsRes.data.success) {
        const transformedTransactions: Transaction[] = transactionsRes.data.data.map((t: any) => ({
          id: t.id,
          type: t.type as any,
          amount: t.amount,
          balance_type: t.wallet_type === 'dashboard_wallet' ? 'dashboard' : 'credit',
          description: t.description,
          status: t.status,
          created_at: t.created_at,
          reference_number: t.reference,
        }));
        setTransactions(transformedTransactions);
      }

      // Process Loans
      if (loansRes.data.loans) {
            const loans = loansRes.data.loans;
            setActiveLoans(loans);
            setCreditApprovals(loans.map((l: any) => ({
              id: l.id,
              amount_requested: l.amount,
              status: l.status,
              submitted_at: l.createdAt,
              reason: 'Loan Request'
            })));

            const usedCredit = loans.reduce((sum: number, l: any) => sum + l.amount, 0);
            const creditLimit = 50000;

            setCreditInfo({
              credit_limit: creditLimit,
              available_credit: creditLimit - usedCredit,
              used_credit: usedCredit,
              outstanding_balance: usedCredit,
              payment_status: 'current',
              next_payment_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
            });
      }

      // Process NFC Cards
      if (nfcRes.data.success) {
        setNfcCards(nfcRes.data.data || []);
      }

    } catch (error) {
      console.error('Failed to load wallet data:', error);
      message.error('Failed to load wallet data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    // Auto-refresh in background every 8 seconds (silent)
    const interval = setInterval(() => loadData(true), 8000);
    return () => clearInterval(interval);
  }, [loadData]);


  const handleTopUp = async (values: any) => {
      try {
          setLoading(true);
          const response = await consumerApi.topupWallet({
              amount: values.amount,
              payment_method: values.payment_method || 'mobile_money',
              phone: values.phone,
          });
          if (response.data.success) {
              // MoMo payments are pending until user enters PIN on phone
              if (response.data.status === 'pending') {
                  message.info('Payment initiated! Please approve the prompt on your phone. Your balance will update automatically once confirmed.');
              } else {
                  message.success('Top-up successful! Your balance has been updated.');
              }
              setTopUpModalVisible(false);
              topUpForm.resetFields();
              loadData();
          }
      } catch (error: any) {
          message.error(error.response?.data?.error || 'Top-up failed');
      } finally {
          setLoading(false);
      }
  };

  const handleRefundRequest = async (values: any) => {
      try {
           setLoading(true);
           await consumerApi.requestRefund(values);
           message.success('Refund request submitted');
           setRefundModalVisible(false);
           refundForm.resetFields();
      } catch (error: any) {
           message.error('Failed to submit refund');
      } finally {
           setLoading(false);
      }
  };

  const handleLoanRequest = async (values: any) => {
       try {
           setLoading(true);
           const loanProduct = await consumerApi.getLoanProducts();
           let product = loanProduct.data.products?.find((p: any) => p.loan_type === 'cash');
           await consumerApi.applyForLoan({
               loan_product_id: product?.id || 'lp_2',
               amount: values.amount,
               purpose: values.purpose
           });
           message.success('Loan application submitted');
           setLoanModalVisible(false);
           loanForm.resetFields();
           loadData();
       } catch (error: any) {
           message.error('Failed to submit loan');
       } finally {
           setLoading(false);
       }
  };

   const handleRepayLoan = async (values: any) => {
        try {
            setLoading(true);
            const targetLoanId = values.loanId || selectedLoan?.id;
            
            if (!targetLoanId) {
                message.error('Please select a loan to repay');
                setLoading(false);
                return;
            }

            await consumerApi.repayLoan(targetLoanId, {
                amount: values.amount,
                payment_method: values.payment_method || 'wallet'
            });
            message.success('Repayment successful');
            setRepayModalVisible(false);
            setSelectedLoan(null);
            loadData();
        } catch (error: any) {
            const errorMsg = error.response?.data?.error || error.message || 'Repayment failed';
            message.error(errorMsg);
        } finally {
            setLoading(false);
        }
   };

   const handleLinkCard = async (values: any) => {
        try {
            setLoading(true);
            await nfcApi.linkCard(values.uid, values.pin, values.nickname);
            message.success('Card linked successfully');
            setLinkCardModalVisible(false);
            loadData();
        } catch (error: any) {
            message.error('Failed to link card');
        } finally {
            setLoading(false);
        }
   };


   const handleUnlinkCard = async (cardId: string) => {
        try {
            setLoading(true);
            await nfcApi.unlinkCard(cardId);
            message.success('Card unlinked successfully');
            loadData();
        } catch (error: any) {
            message.error('Failed to unlink card');
        } finally {
            setLoading(false);
        }
   };

  const transactionColumns: ColumnsType<Transaction> = [
      {
        title: 'Date',
        dataIndex: 'created_at',
        key: 'created_at',
        render: (date) => new Date(date).toLocaleDateString(),
        width: 100,
      },
      {
        title: 'Description',
        key: 'description',
        render: (_, record) => (
          <Space direction="vertical" size={0}>
            <Text>{record.description}</Text>
            {record.merchant_name && (
              <Text type="secondary" style={{ fontSize: 12 }}>{record.merchant_name}</Text>
            )}
            <Text type="secondary" style={{ fontSize: 11 }}>
              {record.balance_type === 'dashboard' ? 'Dashboard' : 'Credit'}
            </Text>
          </Space>
        ),
      },
      {
        title: 'Type',
        dataIndex: 'type',
        key: 'type',
        render: (type) => {
          const config: Record<string, { color: string; label: string }> = {
            order_payment: { color: 'red', label: 'Purchase' },
            gas_payment: { color: 'orange', label: 'Gas' },
            top_up: { color: 'green', label: 'Top-up' },
            refund: { color: 'cyan', label: 'Refund' },
            loan_disbursement: { color: 'purple', label: 'Loan' },
            credit_payment: { color: 'blue', label: 'Credit' },
          };
          const { color, label } = config[type] || { color: 'default', label: type };
          return <Tag color={color}>{label}</Tag>;
        },
        width: 100,
      },
      {
        title: 'Amount',
        dataIndex: 'amount',
        key: 'amount',
        render: (amount) => (
          <Text strong style={{ color: amount > 0 ? '#52c41a' : '#ff4d4f' }}>
            {amount > 0 ? '+' : ''}{amount.toLocaleString()} RWF
          </Text>
        ),
        align: 'right',
        width: 120,
      },
      {
        title: 'Status',
        dataIndex: 'status',
        key: 'status',
        render: (status) => {
          const color = status === 'completed' ? 'success' : status === 'pending' ? 'warning' : 'error';
          return <Tag color={color}>{status}</Tag>;
        },
        width: 100,
      },
  ];

  return (
      <div style={{ padding: '24px' }} className="wallet-page">
          <style>{`
            .no-scrollbar::-webkit-scrollbar { display: none; }
            .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
            @media (max-width: 767px) {
              .wallet-page { padding: 0 !important; }
              .wallet-header { margin-bottom: 14px !important; }
              .wallet-header-title { font-size: 20px !important; }
              .wallet-header-sub { font-size: 12px !important; }
              .wallet-cards-row { row-gap: 10px !important; margin-bottom: 12px !important; margin-left: -5px !important; margin-right: -5px !important; }
              .wallet-cards-row > .ant-col { padding-left: 5px !important; padding-right: 5px !important; }
              .wallet-hero-card { min-height: auto !important; border-radius: 14px !important; }
              .wallet-hero-card .ant-card-body { padding: 14px 16px !important; }
              .wallet-hero-amount { font-size: 26px !important; margin: 4px 0 !important; }
              .wallet-sub-card { border-radius: 14px !important; }
              .wallet-sub-card .ant-card-body { padding: 12px !important; }
              .wallet-sub-value { font-size: 15px !important; }
              .wallet-sub-card .ant-btn { height: 34px !important; font-size: 12px !important; padding: 0 8px !important; }
              .wallet-ussd-alert { margin-bottom: 12px !important; border-radius: 12px !important; padding: 10px 12px !important; }
              .wallet-tabs-card { border-radius: 14px !important; overflow: hidden; }
              .wallet-tabs-card .ant-card-body { padding: 0 !important; }
            }
          `}</style>
          <div className="wallet-header" style={{ marginBottom: 32 }}>
              <Title level={2} className="wallet-header-title" style={{ margin: 0, display: 'flex', alignItems: 'center' }}>
                  <WalletOutlined style={{ marginRight: 10, color: '#333' }} />
                  Wallet &amp; Cards
              </Title>
              <Text type="secondary" className="wallet-header-sub" style={{ fontSize: 16 }}>Manage your balances and NFC payment cards</Text>
          </div>

          <Row gutter={[24, 24]} className="wallet-cards-row" style={{ marginBottom: 32 }}>
               {/* Available Balance Summary Card */}
               <Col xs={24} lg={8}>
                   <Card 
                       className="wallet-hero-card"
                       style={{ 
                           height: '100%', 
                           background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                           borderRadius: 16,
                           border: 'none',
                           color: 'white',
                           display: 'flex',
                           flexDirection: 'column',
                           justifyContent: 'center',
                           minHeight: 180
                       }}
                       bodyStyle={{ padding: '24px' }}
                   >
                       <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 13 }}>Available Linked Wallet Balance</Text>
                       <Title level={1} className="wallet-hero-amount" style={{ color: 'white', margin: '8px 0', fontSize: 36 }}>
                           {(balance?.availableBalance || 0).toLocaleString()} RWF
                       </Title>
                       <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 12 }}>Dashboard + Credit Balance</Text>
                   </Card>
               </Col>

               {/* Dashboard Balance Card */}
               <Col xs={12} sm={12} lg={8}>
                   <Card 
                       className="wallet-sub-card"
                       style={{ borderRadius: 16, height: '100%' }}
                       bodyStyle={{ padding: '24px' }}
                   >
                       <div className="flex items-start gap-2 mb-3 md:mb-5">
                           <div style={{ background: '#e6f7ff', padding: 8, borderRadius: 8, flexShrink: 0 }}>
                               <WalletOutlined style={{ fontSize: 20, color: '#1890ff' }} />
                           </div>
                           <div className="min-w-0 flex-1">
                               <Text type="secondary" style={{ fontSize: 11, display: 'block' }}>Dashboard Balance</Text>
                               <Title level={3} className="wallet-sub-value" style={{ margin: 0 }}>{(balance?.dashboardBalance || 0).toLocaleString()} RWF</Title>
                               <Text style={{ fontSize: 10, color: '#8c8c8c' }}>Main wallet</Text>
                           </div>
                       </div>
                       
                       <Space direction="vertical" style={{ width: '100%' }} size={8}>
                           <Button 
                               type="primary" 
                               icon={<PlusOutlined />} 
                               block 
                               size="large"
                               style={{ borderRadius: 8 }}
                               onClick={() => setTopUpModalVisible(true)}
                           >
                               Top Up
                           </Button>
                           <Button 
                               icon={<ArrowUpOutlined />} 
                               block 
                               size="large"
                               style={{ borderRadius: 8 }}
                               onClick={() => setRefundModalVisible(true)}
                           >
                               Request Refund
                           </Button>
                       </Space>
                   </Card>
               </Col>

               {/* Credit Balance Card */}
               <Col xs={12} sm={12} lg={8}>
                   <Card 
                       className="wallet-sub-card"
                       style={{ borderRadius: 16, height: '100%' }}
                       bodyStyle={{ padding: '24px' }}
                   >
                       <div className="flex items-start gap-2 mb-3 md:mb-5">
                           <div style={{ background: '#f6ffed', padding: 8, borderRadius: 8, flexShrink: 0 }}>
                               <CreditCardOutlined style={{ fontSize: 20, color: '#52c41a' }} />
                           </div>
                           <div className="min-w-0 flex-1">
                               <Text type="secondary" style={{ fontSize: 11, display: 'block' }}>Credit Balance</Text>
                               <Title level={3} className="wallet-sub-value" style={{ margin: 0 }}>{(balance?.creditBalance || 0).toLocaleString()} RWF</Title>
                               <Text style={{ fontSize: 10, color: '#8c8c8c' }}>Credit Balance</Text>
                           </div>
                       </div>

                       <Space direction="vertical" style={{ width: '100%' }} size={8}>
                            <Button 
                                type="primary" 
                                icon={<PlusOutlined />} 
                                block 
                                size="large"
                                style={{ borderRadius: 8, background: '#1890ff' }}
                                onClick={() => setLoanModalVisible(true)}
                            >
                                Request Loan
                            </Button>
                            <Button 
                                type="default"
                                danger
                                icon={<DollarOutlined />} 
                                block 
                                size="large"
                                style={{ borderRadius: 8 }}
                                disabled={activeLoans.filter(l => l.status?.toLowerCase() === 'active' || l.status?.toLowerCase() === 'approved').length === 0}
                                onClick={() => {
                                    setSelectedLoan(null); // Clear previous selection
                                    setRepayModalVisible(true);
                                }}
                            >
                                Repay Loan
                            </Button>
                            <Button 
                                icon={<FileTextOutlined />} 
                                block 
                                size="large"
                                style={{ borderRadius: 8 }}
                                onClick={() => window.location.href = '/consumer/loans/ledger'}
                            >
                                View Details
                            </Button>
                        </Space>
                   </Card>
               </Col>
          </Row>

          <Alert
            className="wallet-ussd-alert"
            message="Access your wallet via USSD"
            description={
              <span>Dial <Text strong code>*939#</Text> from your registered phone to check balance without internet.</span>
            }
            type="info"
            showIcon
            icon={<MobileOutlined />}
            style={{ marginBottom: 24 }}
          />

          <Card className="wallet-tabs-card">
              {/* Desktop Tabs + Tables (unchanged) */}
              <div className="hidden md:block">
                <Tabs
                    activeKey={activeTab}
                    onChange={setActiveTab}
                    items={[
                        {
                            key: 'transactions',
                            label: <span><HistoryOutlined /> Transactions</span>,
                            children: (
                                <Table
                                    columns={transactionColumns}
                                    dataSource={transactions}
                                    rowKey="id"
                                    loading={loading}
                                    pagination={{ pageSize: 10 }}
                                />
                            )
                        },
                        {
                          key: 'active_loans',
                          label: <span><DollarOutlined /> Active Loans</span>,
                          children: (
                              <div className="py-6">
                                  <Table 
                                      dataSource={activeLoans.filter(l => l.status?.toLowerCase() === 'active' || l.status?.toLowerCase() === 'approved')}
                                      rowKey="id"
                                      pagination={{ pageSize: 10 }}
                                      columns={[
                                          {
                                              title: 'Loan ID',
                                              dataIndex: 'id',
                                              key: 'id',
                                              render: (id) => <Text code>LOAN-{id}</Text>
                                          },
                                          {
                                              title: 'Principal',
                                              dataIndex: 'amount',
                                              key: 'amount',
                                              render: (amount) => <Text>{amount.toLocaleString()} RWF</Text>
                                          },
                                          {
                                              title: 'Interest (10%)',
                                              dataIndex: 'interestAmount',
                                              key: 'interestAmount',
                                              render: (interest) => <Text type="secondary">{interest?.toLocaleString()} RWF</Text>
                                          },
                                          {
                                              title: 'Total Repayable',
                                              dataIndex: 'totalRepayable',
                                              key: 'totalRepayable',
                                              render: (total) => <Text strong>{total?.toLocaleString()} RWF</Text>
                                          },
                                          {
                                              title: 'Remaining Balance',
                                              dataIndex: 'remainingBalance',
                                              key: 'remainingBalance',
                                              render: (balance) => <Text strong style={{ color: '#722ed1' }}>{balance?.toLocaleString()} RWF</Text>
                                          },
                                          {
                                              title: 'Due Date',
                                              dataIndex: 'dueDate',
                                              key: 'dueDate',
                                              render: (date) => <Text type="danger">{new Date(date).toLocaleDateString()}</Text>
                                          },
                                          {
                                              title: 'Action',
                                              key: 'action',
                                              render: (_, record) => (
                                                  <Button 
                                                      type="primary" 
                                                      danger 
                                                      size="small" 
                                                      onClick={() => {
                                                          setSelectedLoan(record);
                                                          setRepayModalVisible(true);
                                                      }}
                                                  >
                                                      Repay Now
                                                  </Button>
                                              )
                                          }
                                      ]}
                                  />
                              </div>
                          )
                        },
                         {
                             key: 'cards',
                             label: <span><CreditCardOutlined /> My NFC Cards ({nfcCards.length}/3)</span>,
                             children: (
                                 <div style={{ padding: '24px 0' }}>
                                     <Row gutter={[24, 24]}>
                                         {nfcCards.map(card => (
                                             <Col xs={24} sm={12} md={8} key={card.id}>
                                                 <Card 
                                                     style={{ 
                                                         borderRadius: 16,
                                                         background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                                                         color: 'white',
                                                         border: 'none',
                                                         position: 'relative',
                                                         overflow: 'hidden',
                                                         minHeight: 180
                                                     }}
                                                     bodyStyle={{ padding: '24px' }}
                                                 >
                                                     <div style={{ position: 'absolute', top: 20, right: 20 }}>
                                                         <Tag color="#1890ff" style={{ border: 'none', borderRadius: 4, fontWeight: 'bold' }}>Primary</Tag>
                                                     </div>
                                                     <CreditCardOutlined style={{ fontSize: 32, marginBottom: 20, opacity: 0.8 }} />
                                                     <div>
                                                         <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 12, display: 'block' }}>NFC Card ({card.uid.slice(-4)})</Text>
                                                         <Title level={4} style={{ color: 'white', margin: '4px 0' }}>{card.nickname || `NFC-${card.uid.slice(-4)}`}</Title>
                                                     </div>
                                                     <div style={{ marginTop: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                                         <div style={{ flex: 1 }}>
                                                             <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 11 }}>Dashboard Balance</Text>
                                                             <div style={{ fontSize: 16, fontWeight: 'bold' }}>{(balance?.dashboardBalance || 0).toLocaleString()} RWF</div>
                                                         </div>
                                                         <div style={{ flex: 1, textAlign: 'right' }}>
                                                             <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 11 }}>Credit Balance</Text>
                                                             <div style={{ fontSize: 16, fontWeight: 'bold' }}>{(balance?.creditBalance || 0).toLocaleString()} RWF</div>
                                                         </div>
                                                     </div>
                                                     <div style={{ marginTop: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                                                         <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: 10 }}>UID: {card.uid}</Text>
                                                         {card.card_number && <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: 10 }}>Card No: {card.card_number}</Text>}
                                                     </div>
                                                 </Card>
                                             </Col>
                                         ))}
                                     </Row>
                                 </div>
                             )
                         },
                         {
                             key: 'dashboard_ledger',
                             label: <span><FileTextOutlined /> Dashboard Ledger</span>,
                             children: (
                                 <div className="py-6">
                                     <Table columns={transactionColumns} dataSource={transactions.filter(t => t.balance_type === 'dashboard')} rowKey="id" pagination={{ pageSize: 10 }} />
                                 </div>
                             )
                         },
                         {
                             key: 'credit_ledger',
                             label: <span><DollarOutlined /> Credit Ledger</span>,
                             children: (
                                 <div className="py-6">
                                     <Table columns={transactionColumns} dataSource={transactions.filter(t => t.balance_type === 'credit')} rowKey="id" pagination={{ pageSize: 10 }} />
                                 </div>
                             )
                         }
                    ]}
                />
              </div>

              {/* Mobile Tabs & Content matching 4_WalletCardsScreen */}
              <div className="md:hidden">
                <div className="flex overflow-x-auto no-scrollbar border-b border-[#e2e8f0]">
                  {[
                    { key: 'transactions', label: 'Transactions', icon: <HistoryOutlined style={{ fontSize: 13 }} /> },
                    { key: 'active_loans', label: 'Active Loans', icon: <DollarOutlined style={{ fontSize: 13 }} /> },
                    { key: 'cards', label: `My NFC Cards (${nfcCards.length}/3)`, icon: <CreditCardOutlined style={{ fontSize: 13 }} /> },
                    { key: 'dashboard_ledger', label: 'Dashboard Ledger', icon: <FileTextOutlined style={{ fontSize: 13 }} /> },
                    { key: 'credit_ledger', label: 'Credit Ledger', icon: <DollarOutlined style={{ fontSize: 13 }} /> },
                  ].map((tab) => {
                    const isActive = activeTab === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => handleMobileTabChange(tab.key)}
                        className={`shrink-0 whitespace-nowrap flex items-center gap-1.5 px-3 py-3 border-0 border-b-2 bg-transparent focus:outline-none text-xs transition-colors ${
                          isActive
                            ? 'border-[#1677ff] text-[#1677ff] font-bold'
                            : 'border-transparent text-[#64748b] font-semibold'
                        }`}
                      >
                        {tab.icon}
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                {(activeTab === 'transactions' || activeTab === 'dashboard_ledger' || activeTab === 'credit_ledger') && (() => {
                  const list = activeTab === 'dashboard_ledger'
                    ? transactions.filter(t => t.balance_type === 'dashboard')
                    : activeTab === 'credit_ledger'
                      ? transactions.filter(t => t.balance_type === 'credit')
                      : transactions;
                  const perPage = 10;
                  const totalPages = Math.max(1, Math.ceil(list.length / perPage));
                  const safePage = Math.min(mobileTxPage, totalPages);
                  const pagedList = list.slice((safePage - 1) * perPage, safePage * perPage);

                  return (
                    <div>
                      {list.length === 0 ? (
                        <div className="py-8 text-center text-xs text-[#94a3b8]">No transactions found.</div>
                      ) : (
                        <>
                          <div className="flex items-center justify-between px-3.5 py-2.5 bg-[#f8fafc] border-b border-[#e2e8f0] text-[10.5px] font-bold uppercase tracking-wide text-[#64748b]">
                            <span>Transaction</span>
                            <span>Amount / Status</span>
                          </div>
                          <div className="divide-y divide-[#f1f5f9]">
                            {pagedList.map((rec) => {
                              const tLower = String(rec.type || '').toLowerCase();
                              const isGas = tLower.includes('gas');
                              const isTopup = tLower.includes('top_up');
                              const isRefund = tLower.includes('refund');
                              const isLoanOrCredit = tLower.includes('loan') || tLower.includes('credit');
                              const typeStyle = isGas
                                ? { bg: '#fff7e6', border: '#ffd591', text: '#d46b08', label: tLower.includes('recharge') ? 'Gas Recharge' : 'Gas', icon: <FireOutlined style={{ fontSize: 16 }} /> }
                                : isTopup
                                  ? { bg: '#f6ffed', border: '#b7eb8f', text: '#389e0d', label: 'Top-up', icon: <ArrowDownOutlined style={{ fontSize: 16 }} /> }
                                  : isRefund
                                    ? { bg: '#e6fffb', border: '#87e8de', text: '#08979c', label: 'Refund', icon: <ReloadOutlined style={{ fontSize: 16 }} /> }
                                    : isLoanOrCredit
                                      ? { bg: '#f9f0ff', border: '#d3adf7', text: '#531dab', label: tLower.includes('loan') ? 'Loan' : 'Credit', icon: <CreditCardOutlined style={{ fontSize: 16 }} /> }
                                      : { bg: '#fff1f0', border: '#ffa39e', text: '#cf1322', label: 'Purchase', icon: <ShoppingOutlined style={{ fontSize: 16 }} /> };

                              const sLower = String(rec.status || '').toLowerCase();
                              const statusColor = (sLower === 'completed' || sLower === 'approved' || sLower === 'active' || sLower === 'paid')
                                ? '#389e0d'
                                : (sLower === 'pending' || sLower === 'submitted' || sLower === 'reviewing')
                                  ? '#d48806'
                                  : '#cf1322';

                              const dateStr = rec.created_at
                                ? new Date(rec.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: '2-digit' })
                                : 'Recent';

                              return (
                                <div key={rec.id} className="flex items-center gap-3 px-3.5 py-3">
                                  <div
                                    className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
                                    style={{ backgroundColor: typeStyle.bg, border: `1px solid ${typeStyle.border}`, color: typeStyle.text }}
                                  >
                                    {typeStyle.icon}
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <div className="text-[13px] font-semibold text-[#0f172a] truncate">{rec.description}</div>
                                    <div className="text-[11px] text-[#94a3b8] mt-0.5 truncate">
                                      {dateStr} • {rec.balance_type === 'dashboard' ? 'Dashboard' : 'Credit'} • {typeStyle.label}
                                    </div>
                                  </div>
                                  <div className="text-right shrink-0">
                                    <div className={`text-[13px] font-bold ${rec.amount > 0 ? 'text-[#16a34a]' : 'text-[#dc2626]'}`}>
                                      {rec.amount > 0 ? '+' : ''}{rec.amount.toLocaleString()} RWF
                                    </div>
                                    <div className="inline-flex items-center justify-end gap-1.5 mt-0.5">
                                      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: statusColor }} />
                                      <span className="text-[10.5px] font-semibold capitalize" style={{ color: statusColor }}>
                                        {rec.status}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                          {list.length > perPage && (
                            <div className="flex items-center justify-center gap-3 py-3 border-t border-[#f1f5f9]">
                              <button
                                type="button"
                                disabled={safePage === 1}
                                onClick={() => setMobileTxPage((p) => Math.max(1, p - 1))}
                                className={`w-7 h-7 rounded-md border border-[#d9d9d9] bg-white flex items-center justify-center text-[#0f172a] ${safePage === 1 ? 'opacity-40' : ''}`}
                              >
                                <LeftOutlined style={{ fontSize: 11 }} />
                              </button>
                              <span className="text-xs font-semibold text-[#64748b]">
                                Page {safePage} of {totalPages}
                              </span>
                              <button
                                type="button"
                                disabled={safePage === totalPages}
                                onClick={() => setMobileTxPage((p) => Math.min(totalPages, p + 1))}
                                className={`w-7 h-7 rounded-md border border-[#d9d9d9] bg-white flex items-center justify-center text-[#0f172a] ${safePage === totalPages ? 'opacity-40' : ''}`}
                              >
                                <RightOutlined style={{ fontSize: 11 }} />
                              </button>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  );
                })()}

                {activeTab === 'active_loans' && (() => {
                  const loansList = activeLoans.filter(l => l.status?.toLowerCase() === 'active' || l.status?.toLowerCase() === 'approved');
                  return (
                    <div className="p-3.5">
                      {loansList.length === 0 ? (
                        <div className="py-6 flex flex-col items-center text-center">
                          <CheckCircleOutlined style={{ fontSize: 40, color: '#10b981' }} />
                          <div className="text-sm font-bold text-[#0f172a] mt-2">No Active Loans</div>
                          <div className="text-xs text-[#94a3b8] mt-1">
                            You have no active or approved loans at the moment.
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {loansList.map((loan: any) => (
                            <div key={loan.id} className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3.5">
                              <div className="flex items-center justify-between">
                                <span className="text-sm font-extrabold text-[#0f172a]">LOAN-{loan.id}</span>
                                <span className="px-2 py-0.5 rounded-md bg-[#dcfce7] text-[#166534] text-[10px] font-extrabold uppercase">
                                  {(loan.status || 'ACTIVE').toUpperCase()}
                                </span>
                              </div>
                              <div className="grid grid-cols-2 gap-3 mt-3">
                                <div>
                                  <div className="text-[11px] text-[#64748b]">Principal</div>
                                  <div className="text-xs font-bold text-[#0f172a]">{(Number(loan.amount) || 0).toLocaleString()} RWF</div>
                                </div>
                                <div>
                                  <div className="text-[11px] text-[#64748b]">Interest (10%)</div>
                                  <div className="text-xs font-bold text-[#0f172a]">{(Number(loan.interestAmount) || 0).toLocaleString()} RWF</div>
                                </div>
                                <div>
                                  <div className="text-[11px] text-[#64748b]">Total Repayable</div>
                                  <div className="text-xs font-bold text-[#0f172a]">{(Number(loan.totalRepayable) || 0).toLocaleString()} RWF</div>
                                </div>
                                <div>
                                  <div className="text-[11px] text-[#64748b]">Remaining Balance</div>
                                  <div className="text-xs font-bold text-[#722ed1]">{(Number(loan.remainingBalance) || 0).toLocaleString()} RWF</div>
                                </div>
                                <div>
                                  <div className="text-[11px] text-[#64748b]">Due Date</div>
                                  <div className="text-xs font-bold text-[#ef4444]">
                                    {loan.dueDate ? new Date(loan.dueDate).toLocaleDateString() : '-'}
                                  </div>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedLoan(loan);
                                  setRepayModalVisible(true);
                                }}
                                className="w-full mt-3 py-2.5 rounded-lg border-0 bg-[#1677ff] text-white text-xs font-bold"
                              >
                                Repay Now
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })()}

                {activeTab === 'cards' && (
                  <div className="p-3.5 space-y-3">
                    {nfcCards.length === 0 ? (
                      <div className="py-6 text-center text-xs text-[#94a3b8]">No NFC cards linked.</div>
                    ) : (
                      nfcCards.map((card) => (
                        <div
                          key={card.id}
                          className="rounded-2xl p-4 text-white relative overflow-hidden"
                          style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}
                        >
                          <div className="flex items-center justify-between mb-3">
                            <CreditCardOutlined style={{ fontSize: 26, opacity: 0.85 }} />
                            <span className="px-2 py-0.5 rounded bg-[#1890ff] text-white text-[10px] font-bold">Primary</span>
                          </div>
                          <div className="text-[11px] text-white/75">NFC Card ({card.uid.slice(-4)})</div>
                          <div className="text-base font-extrabold mt-0.5">{card.nickname || `NFC-${card.uid.slice(-4)}`}</div>
                          <div className="flex items-start justify-between gap-2 mt-3">
                            <div>
                              <div className="text-[10.5px] text-white/70">Dashboard Balance</div>
                              <div className="text-sm font-bold">{(balance?.dashboardBalance || 0).toLocaleString()} RWF</div>
                            </div>
                            <div className="text-right">
                              <div className="text-[10.5px] text-white/70">Credit Balance</div>
                              <div className="text-sm font-bold">{(balance?.creditBalance || 0).toLocaleString()} RWF</div>
                            </div>
                          </div>
                          <div className="flex items-center justify-between mt-2.5 text-[10px] text-white/60">
                            <span>UID: {card.uid}</span>
                            {card.card_number && <span>Card No: {card.card_number}</span>}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
          </Card>

          <Modal title="Top Up Wallet" open={topUpModalVisible} onCancel={() => setTopUpModalVisible(false)} footer={null}>
              <Form form={topUpForm} onFinish={handleTopUp} layout="vertical">
                  <Form.Item name="amount" label="Amount (RWF)" rules={[{ required: true }]}>
                      <InputNumber style={{ width: '100%' }} min={100} />
                  </Form.Item>
                   <Form.Item name="payment_method" label="Payment Method" initialValue="momo">
                      <Select>
                          <Select.Option value="momo">MTN Mobile Money</Select.Option>
                          <Select.Option value="airtel">Airtel Money</Select.Option>
                      </Select>
                  </Form.Item>
                  {(selectedPaymentMethod === 'momo' || selectedPaymentMethod === 'airtel') && (
                      <Form.Item
                          name="phone"
                          label="Mobile Money Phone Number"
                          rules={[
                              { required: true, message: 'Please enter phone number' },
                              { pattern: /^[0-9]+$/, message: 'Please enter a valid phone number' }
                          ]}
                      >
                          <Input
                              placeholder="Enter MoMo number (e.g. 078XXXXXXX)"
                              prefix={<MobileOutlined />}
                          />
                      </Form.Item>
                  )}
                  <Button type="primary" htmlType="submit" loading={loading} block>Top Up</Button>
              </Form>
          </Modal>

          <Modal title="Request Refund" open={refundModalVisible} onCancel={() => setRefundModalVisible(false)} footer={null}>
              <Form form={refundForm} onFinish={handleRefundRequest} layout="vertical">
                  <Form.Item name="amount" label="Amount" rules={[{ required: true }]}>
                      <InputNumber style={{ width: '100%' }} min={100} max={balance?.dashboardBalance} />
                  </Form.Item>
                  <Form.Item name="reason" label="Reason" rules={[{ required: true }]}>
                      <Input.TextArea />
                  </Form.Item>
                  <Button type="primary" htmlType="submit" loading={loading} block>Submit Request</Button>
              </Form>
          </Modal>

          <Modal title="Request Loan" open={loanModalVisible} onCancel={() => setLoanModalVisible(false)} footer={null}>
               <Form form={loanForm} onFinish={handleLoanRequest} layout="vertical">
                  <Form.Item name="amount" label="Amount" rules={[{ required: true }]}>
                      <InputNumber style={{ width: '100%' }} min={1000} max={creditInfo?.available_credit} />
                  </Form.Item>
                  <Form.Item name="purpose" label="Purpose">
                      <Input />
                  </Form.Item>
                  <Button type="primary" htmlType="submit" loading={loading} block>Apply</Button>
               </Form>
          </Modal>

          <Modal title="Repay Loan" open={repayModalVisible} onCancel={() => {
              setRepayModalVisible(false);
              setSelectedLoan(null);
          }} footer={null}>
               <Form onFinish={handleRepayLoan} layout="vertical">
                   <Form.Item name="loanId" label="Select Loan to Repay" rules={[{ required: true, message: 'Please select a loan' }]} initialValue={selectedLoan?.id}>
                       <Select 
                           placeholder="Choose a loan" 
                           onChange={(val) => {
                               const loan = activeLoans.find(l => l.id === val);
                               setSelectedLoan(loan);
                           }}
                       >
                           {activeLoans.filter(l => l.status?.toLowerCase() === 'active' || l.status?.toLowerCase() === 'approved').map(loan => (
                               <Select.Option key={loan.id} value={loan.id}>
                                   Loan #{loan.id} - Balance: {loan.remainingBalance?.toLocaleString()} RWF
                               </Select.Option>
                           ))}
                       </Select>
                   </Form.Item>

                   {selectedLoan && (
                       <Alert 
                           message={
                               <div>
                                   <strong>Outstanding Balance:</strong> {selectedLoan.remainingBalance?.toLocaleString()} RWF<br/>
                                   <strong>Interest Rate:</strong> {selectedLoan.interest_rate || 0}%<br/>
                                   <strong>Due Date:</strong> {selectedLoan.dueDate ? new Date(selectedLoan.dueDate).toLocaleDateString() : 'N/A'}
                               </div>
                           } 
                           description={
                               selectedLoan.schedule && selectedLoan.schedule.length > 0 ? (
                                   <div style={{ marginTop: 8 }}>
                                       <strong>Repayment Schedule:</strong>
                                       <ul style={{ paddingLeft: 20, margin: 0 }}>
                                           {selectedLoan.schedule.map((s: any, idx: number) => (
                                               <li key={idx}>
                                                   {new Date(s.date).toLocaleDateString()}: {s.amount?.toLocaleString()} RWF 
                                                   <Tag color={s.status === 'paid' ? 'green' : s.status === 'overdue' ? 'red' : 'default'} style={{ marginLeft: 8 }}>{s.status}</Tag>
                                               </li>
                                           ))}
                                       </ul>
                                   </div>
                               ) : null
                           }
                           type="info" 
                           showIcon 
                           style={{ marginBottom: '16px' }} 
                       />
                   )}

                   <Form.Item name="amount" label="Repayment Amount (RWF)" rules={[
                            { required: true, message: 'Please enter an amount' },
                            {
                                validator: (_, value) => {
                                    if (!selectedLoan) return Promise.resolve();
                                    if (value > selectedLoan.remainingBalance) {
                                        return Promise.reject(new Error(`Amount cannot exceed the balance of ${selectedLoan.remainingBalance.toLocaleString()} RWF`));
                                    }
                                    return Promise.resolve();
                                }
                            }
                        ]}>
                       <InputNumber 
                           style={{ width: '100%' }} 
                           placeholder="Enter amount to repay" 
                           min={1 as number} 
                           disabled={!selectedLoan} 
                           formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                           parser={(value) => (value ? value.replace(/,/g, '') : '') as any}
                       />
                   </Form.Item>
                  <Form.Item name="payment_method" label="Payment Source" initialValue="wallet">
                      <Select>
                          <Select.Option value="wallet">Main Wallet ({balance?.dashboardBalance?.toLocaleString()} RWF)</Select.Option>
                          <Select.Option value="momo">MTN Mobile Money</Select.Option>
                          <Select.Option value="airtel">Airtel Money</Select.Option>
                      </Select>
                  </Form.Item>
                  <Button type="primary" htmlType="submit" loading={loading} block disabled={!selectedLoan}>Submit Repayment</Button>
               </Form>
          </Modal>

          <Modal title="Link NFC Card" open={linkCardModalVisible} onCancel={() => setLinkCardModalVisible(false)} footer={null}>
               <Form onFinish={handleLinkCard} layout="vertical">
                  <Form.Item name="uid" label="Card UID" rules={[{ required: true }]}>
                      <Input placeholder="Enter 8 or 14 digit UID" />
                  </Form.Item>
                  <Form.Item name="pin" label="Card PIN" rules={[{ required: true }]}>
                      <Input.Password maxLength={4} placeholder="4 digit PIN" />
                  </Form.Item>
                  <Form.Item name="nickname" label="Card Nickname">
                      <Input placeholder="e.g. My Main Card" />
                  </Form.Item>
                  <Button type="primary" htmlType="submit" loading={loading} block>Link Card</Button>
               </Form>
          </Modal>

      </div>
  );
};

export default ConsumerWalletPage;

