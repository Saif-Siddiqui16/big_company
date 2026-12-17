import React, { useState, useEffect } from 'react';
import { jsPDF } from 'jspdf';
import {
  Card,
  Row,
  Col,
  Typography,
  Tag,
  Space,
  Spin,
  Empty,
  Steps,
  Divider,
  Button,
  Modal,
  Form,
  Select,
  Input,
  message,
  Alert,
  Descriptions,
  Timeline,
  Tabs,
  Pagination,
} from 'antd';
import {
  ShoppingOutlined,
  ClockCircleOutlined,
  CheckCircleOutlined,
  CarOutlined,
  ShopOutlined,
  EnvironmentOutlined,
  PhoneOutlined,
  ReloadOutlined,
  EyeOutlined,
  CloseCircleOutlined,
  DownloadOutlined,
  UserOutlined,
  TeamOutlined,
  FileTextOutlined,
  TruckOutlined,
  CloseOutlined,
} from '@ant-design/icons';
import { consumerApi } from '../../services/apiService';

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;

interface OrderItem {
  id: string;
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  total: number;
  image?: string;
}

interface Packager {
  name: string;
  phone: string;
  packed_at?: string;
}

interface Shipper {
  name: string;
  phone: string;
  plate_number?: string;
  shipped_at?: string;
}

interface Order {
  id: string;
  order_number: string;
  status: 'pending' | 'pending_payment' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'rejected' | 'failed';
  retailer: {
    id: string;
    name: string;
    location?: string;
    phone?: string;
  };
  items: OrderItem[];
  subtotal: number;
  delivery_fee?: number;
  total: number;
  delivery_address?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
  estimated_delivery?: string;
  packager?: Packager;
  cancellation_reason?: string;
  rejection_reason?: string;
  cancelled_by?: 'customer' | 'retailer';
  payment_method?: string;
  meter_id?: string;
  shipperName?: string;
  shipperPhone?: string;
  vehiclePlate?: string;
}

const statusColors: Record<string, string> = {
  pending_payment: 'gold',
  pending: 'gold',
  confirmed: 'cyan',
  processing: 'cyan',
  shipped: 'purple',
  delivered: 'green',
  cancelled: 'red',
  failed: 'red',
};

const statusLabels: Record<string, string> = {
  pending_payment: 'PENDING PAYMENT',
  pending: 'PENDING',
  confirmed: 'PROCEED',
  processing: 'PROCEED',
  shipped: 'SHIPPED',
  delivered: 'DELIVERED',
  cancelled: 'CANCELLED',
  failed: 'FAILED',
};

const statusSteps = ['pending', 'confirmed', 'shipped', 'delivered'];

const cancelReasons = [
  'Changed my mind',
  'Found a better price elsewhere',
  'Ordered by mistake',
  'Delivery taking too long',
  'Need to modify order',
  'Financial reasons',
  'Other',
];

type OrderFilter = 'all' | 'active' | 'completed' | 'credit_utilities';

export const OrdersPage: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [cancelForm] = Form.useForm();
  const [cancelling, setCancelling] = useState(false);
  const [filter, setFilter] = useState<OrderFilter>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [isMobileView, setIsMobileView] = useState(() => typeof window !== 'undefined' && window.innerWidth < 768);
  const pageSize = 10;

  useEffect(() => {
    const onResize = () => setIsMobileView(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(() => fetchOrders(true), 15000);
    return () => clearInterval(interval);
  }, []);

  const fetchOrders = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const response = await consumerApi.getOrders();
      // Filter out null/invalid orders and ensure all required fields exist
      const validOrders = (response.data.orders || []).filter((order: Order | null) =>
        order &&
        order.id &&
        order.order_number &&
        order.status &&
        order.retailer &&
        order.items &&
        Array.isArray(order.items)
      );
      setOrders(validOrders);
    } catch (error) {
      console.error('Error fetching orders:', error);
      message.error('Failed to load orders');
      setOrders([]);
    } finally {
      if (!silent) setLoading(false);
    }
  };



  const formatPrice = (amount: number) => `${amount.toLocaleString()} RWF`;

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusStep = (status: string) => {
    if (status === 'cancelled' || status === 'failed') return -1;
    // Map processing to confirmed step
    const currentStatus = status === 'processing' ? 'confirmed' : status;
    return statusSteps.indexOf(currentStatus);
  };

  const canCancelOrder = (order: Order | null) => {
    if (!order || !order.status) return false;
    return order.status === 'pending' || order.status === 'confirmed' || order.status === 'processing';
  };

  const handleViewDetails = (order: Order) => {
    setSelectedOrder(order);
    setShowDetailsModal(true);
  };

  const handleCancelOrder = (order: Order) => {
    setSelectedOrder(order);
    setShowCancelModal(true);
    cancelForm.resetFields();
  };

  const handleConfirmCancel = async (values: any) => {
    setCancelling(true);
    try {
      if (!selectedOrder) return;

      const response = await consumerApi.cancelOrder(selectedOrder.id, values.reason);

      if (response.data.success) {
        message.success('Order cancelled successfully');
        setShowCancelModal(false);
        fetchOrders();
      }
    } catch (error: any) {
      message.error(error.response?.data?.error || 'Failed to cancel order');
    } finally {
      setCancelling(false);
    }
  };

  const handleConfirmDelivery = async (order: Order) => {
    Modal.confirm({
      title: 'Confirm Delivery',
      content: `Have you received your order ${order.order_number}?`,
      okText: 'Yes, Received',
      cancelText: 'Not Yet',
      onOk: async () => {
        try {
          const response = await consumerApi.confirmDelivery(order.id);
          if (response.data.success) {
            message.success('Delivery confirmed successfully!');
            fetchOrders();
          }
        } catch (error: any) {
          message.error(error.response?.data?.error || 'Failed to confirm delivery');
        }
      },
    });
  };

  const handleViewReceipt = (order: Order) => {
    setSelectedOrder(order);
    setShowReceiptModal(true);
  };

  const handleDownloadReceipt = () => {
    if (!selectedOrder) return;

    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const img = new Image();

    const generate = (imgData?: string, imgWidth?: number, imgHeight?: number) => {
      try {
        const pageWidth = doc.internal.pageSize.getWidth();
        let y = 20;

        // Draw logo
        if (imgData && imgWidth && imgHeight) {
          const targetWidth = 45;
          const targetHeight = targetWidth * (imgHeight / imgWidth);
          // Changed to JPEG to match dataURL format, avoids black background
          doc.addImage(imgData, 'JPEG', 20, y, targetWidth, targetHeight);
          y += targetHeight + 6;
        } else {
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(20);
          doc.text('BIG', 20, y);
          y += 10;
        }

        // Company Details
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(16);
        doc.setTextColor(24, 144, 255); // #1890ff
        doc.text('Big Innovation Group Ltd', 20, y);
        y += 6;

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(100, 100, 100);
        doc.text('Kigali, Rwanda | +250788541239 | info@big.co.rw', 20, y);
        y += 8;

        // Border line
        doc.setDrawColor(24, 144, 255);
        doc.setLineWidth(0.5);
        doc.line(20, y, pageWidth - 20, y);
        y += 10;

        // Receipt title
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(14);
        doc.setTextColor(0, 0, 0);
        doc.text('Official Receipt', 20, y);
        y += 8;

        // Info details
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);
        doc.text(`Receipt #: ${selectedOrder.order_number}`, 20, y);
        doc.text(`Date: ${formatDate(selectedOrder.created_at)}`, pageWidth - 80, y);
        y += 6;

        doc.text(`Status: ${(selectedOrder.status || '').toUpperCase()}`, 20, y);
        doc.text(`Payment: ${selectedOrder.payment_method || 'N/A'}`, pageWidth - 80, y);
        y += 10;

        // Store details
        doc.setFont('helvetica', 'bold');
        doc.text('Store Details:', 20, y);
        y += 5;
        doc.setFont('helvetica', 'normal');
        doc.text(`Store Name: ${selectedOrder.retailer?.name || 'N/A'}`, 20, y);
        y += 5;
        doc.text(`Location: ${selectedOrder.retailer?.location || 'N/A'}`, 20, y);
        y += 10;

        // Table Header
        doc.setFont('helvetica', 'bold');
        doc.text('Item Description', 20, y);
        doc.text('Qty', 110, y, { align: 'center' });
        doc.text('Price (RWF)', 140, y, { align: 'right' });
        doc.text('Total (RWF)', pageWidth - 20, y, { align: 'right' });
        y += 4;

        doc.setDrawColor(0, 0, 0);
        doc.setLineWidth(0.3);
        doc.line(20, y, pageWidth - 20, y);
        y += 6;

        // Table Items
        doc.setFont('helvetica', 'normal');
        selectedOrder.items.forEach((item) => {
          if (y > doc.internal.pageSize.getHeight() - 30) {
            doc.addPage();
            y = 20;
          }
          doc.text(item.product_name || 'Product', 20, y);
          doc.text(String(item.quantity), 110, y, { align: 'center' });
          doc.text((item.unit_price || 0).toLocaleString(), 140, y, { align: 'right' });
          doc.text((item.total || 0).toLocaleString(), pageWidth - 20, y, { align: 'right' });
          y += 7;
        });

        // Totals
        y += 3;
        doc.setDrawColor(0, 0, 0);
        doc.line(20, y, pageWidth - 20, y);
        y += 8;

        doc.text('Subtotal:', 130, y);
        doc.text((selectedOrder.subtotal || 0).toLocaleString() + ' RWF', pageWidth - 20, y, { align: 'right' });
        y += 6;

        if (selectedOrder.delivery_fee && selectedOrder.delivery_fee > 0) {
          doc.text('Delivery Fee:', 130, y);
          doc.text((selectedOrder.delivery_fee).toLocaleString() + ' RWF', pageWidth - 20, y, { align: 'right' });
          y += 6;
        }

        // Tax row (18% VAT included)
        const taxAmount = Math.round((selectedOrder.total || 0) - (selectedOrder.total || 0) / 1.18);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);
        doc.text('Tax (18% VAT included):', 130, y);
        doc.text(taxAmount.toLocaleString() + ' RWF', pageWidth - 20, y, { align: 'right' });
        y += 6;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.text('TOTAL:', 130, y);
        doc.text((selectedOrder.total || 0).toLocaleString() + ' RWF', pageWidth - 20, y, { align: 'right' });
        y += 15;

        // Footer
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(150, 150, 150);
        doc.text('Thank you for shopping with Big Innovation Group Ltd!', pageWidth / 2, y, { align: 'center' });
        y += 5;
        doc.text('For support: +250788541239 | info@big.co.rw', pageWidth / 2, y, { align: 'center' });

        doc.save(`receipt_${selectedOrder.order_number}.pdf`);
        message.success(`Receipt for ${selectedOrder.order_number} downloaded`);
      } catch (err) {
        console.error(err);
        message.error('Failed to generate PDF download');
      }
    };

    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        // Fill white background to prevent transparent PNGs from rendering as black in PDF
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        try {
          const dataURL = canvas.toDataURL('image/jpeg', 1.0); // Use JPEG to avoid PNG transparency issues
          generate(dataURL, img.naturalWidth, img.naturalHeight);
        } catch (e) {
          generate();
        }
      } else {
        generate();
      }
    };

    img.onerror = () => {
      generate();
    };

    // Set src AFTER attaching onload/onerror handlers to prevent cache race conditions
    img.src = '/logo-big.png';
  };

  const getPaymentMethodBadge = (paymentMethod: string | undefined) => {
    if (!paymentMethod) return null;

    if (paymentMethod === 'card_credit') {
      return <Tag color="purple">Paid on Credit (Card)</Tag>;
    } else if (paymentMethod === 'food_loan') {
      return <Tag color="purple">Paid on Credit (Loan)</Tag>;
    }
    return <Tag color="blue">{paymentMethod}</Tag>;
  };

  const getFilteredOrders = () => {
    let filtered = orders;

    switch (filter) {
      case 'active':
        filtered = orders.filter(o => ['pending', 'pending_payment', 'confirmed', 'processing', 'shipped'].includes(o.status));
        break;
      case 'completed':
        filtered = orders.filter(o => o.status === 'delivered');
        break;
      case 'credit_utilities':
        filtered = orders.filter(o => o.payment_method === 'credit_wallet');
        break;
      default:
        filtered = orders;
    }

    return filtered;
  };

  const filteredOrders = getFilteredOrders();
  const paginatedOrders = filteredOrders.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 100 }}>
        <Spin size="large" />
        <p>Loading orders...</p>
      </div>
    );
  }

  return (
    <div className="pb-4 md:pb-0">
      <style>{`
        .mobile-order-details-modal .ant-modal-content { border-radius: 16px !important; padding: 16px !important; }
      `}</style>
      {/* Desktop Header (unchanged) */}
      <div
        className="hidden md:block"
        style={{
          background: 'linear-gradient(135deg, #52c41a 0%, #389e0d 100%)',
          padding: '20px 24px',
          marginBottom: 24,
          borderRadius: 8,
          color: 'white',
        }}
      >
        <Row justify="space-between" align="middle">
          <Col>
            <Title level={3} style={{ color: 'white', margin: 0 }}>
              My Orders
            </Title>
            <Text style={{ color: 'rgba(255,255,255,0.85)' }}>
              Track and manage your orders
            </Text>
          </Col>
          <Col>
            <Button
              icon={<ReloadOutlined />}
              onClick={() => fetchOrders()}
              style={{ borderRadius: 8 }}
            >
              Refresh
            </Button>
          </Col>
        </Row>
      </div>

      {/* Mobile Header matching app reference */}
      <div
        className="md:hidden rounded-xl px-4 py-3.5 mb-2 flex items-center justify-between text-white shadow-sm"
        style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)' }}
      >
        <div>
          <div className="text-[18px] font-extrabold leading-tight">My Orders</div>
          <div className="text-[11px] text-white/85 mt-0.5">Track and manage your orders</div>
        </div>
        <button
          type="button"
          onClick={() => fetchOrders()}
          className="bg-white border-0 focus:outline-none text-[#0f172a] text-xs font-semibold px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5 shadow-sm shrink-0"
        >
          <ReloadOutlined style={{ fontSize: 12 }} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <Tabs
        activeKey={filter}
        onChange={(key) => {
          setFilter(key as OrderFilter);
          setCurrentPage(1);
        }}
        style={{ marginBottom: 16 }}
        items={[
          {
            key: 'all',
            label: `All Orders (${orders.length})`,
          },
          {
            key: 'active',
            label: `Active (${orders.filter(o => ['pending', 'confirmed', 'processing', 'shipped'].includes(o.status)).length})`,
          },
          {
            key: 'completed',
            label: `Completed (${orders.filter(o => o.status === 'delivered').length})`,
          },
          {
            key: 'credit_utilities',
            label: `Credit Orders (${orders.filter(o => o.payment_method === 'credit_wallet').length})`,
          },
        ]}
      />

      {/* Orders List */}
      {filteredOrders.length === 0 ? (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="No orders yet"
          style={{ marginTop: 60 }}
        >
          <Button type="primary" href="/consumer/shop">
            Start Shopping
          </Button>
        </Empty>
      ) : (
        <Space direction="vertical" style={{ width: '100%' }} size={16}>
          {paginatedOrders.filter(order => order && order.status).map((order, index) => (
            <Card
              key={`${order.id}-${index}`}
              hoverable
              onClick={() => handleViewDetails(order)}
              className="rounded-2xl md:rounded-lg"
              styles={{ body: { padding: undefined } }}
            >
              {/* Desktop Card Layout (unchanged) */}
              <div className="hidden md:block">
                <Row gutter={[16, 12]} align="middle">
                  <Col xs={24} md={6}>
                    <Space direction="vertical" size={4}>
                      <Text type="secondary">Order</Text>
                      <Text strong style={{ fontSize: 16 }}>{order.order_number}</Text>
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        {formatDate(order.created_at)}
                      </Text>
                    </Space>
                  </Col>

                  <Col xs={24} md={6}>
                    <Space direction="vertical" size={4}>
                      <Space>
                        <ShopOutlined style={{ color: '#722ed1' }} />
                        <Text strong>{order.retailer?.name || 'Unknown Retailer'}</Text>
                      </Space>
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        {order.items?.length || 0} item(s)
                      </Text>
                    </Space>
                  </Col>

                  <Col xs={24} md={6}>
                    <Space direction="vertical" size={4}>
                      <Space>
                        <Tag color={statusColors[order.status] || 'default'} style={{ marginRight: 0 }}>
                          {statusLabels[order.status] || order.status?.toUpperCase() || 'Unknown'}
                        </Tag>
                        {getPaymentMethodBadge(order.payment_method)}
                      </Space>
                      {order.status === 'shipped' && order.estimated_delivery && (
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          Est. delivery: {formatDate(order.estimated_delivery)}
                        </Text>
                      )}
                    </Space>
                  </Col>

                  <Col xs={24} md={6}>
                    <div className="flex items-center justify-between pt-2 border-t border-gray-100 md:border-t-0 md:pt-0 md:flex-col md:items-end md:gap-1">
                      <Text strong style={{ fontSize: 18, color: '#52c41a' }}>
                        {formatPrice(order.total)}
                      </Text>
                      <Space>
                        <Button
                          type="link"
                          icon={<EyeOutlined />}
                          size="small"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleViewDetails(order);
                          }}
                        >
                          View
                        </Button>
                        {canCancelOrder(order) && (
                          <Button
                            type="link"
                            danger
                            icon={<CloseCircleOutlined />}
                            size="small"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCancelOrder(order);
                            }}
                          >
                            Cancel
                          </Button>
                        )}
                      </Space>
                    </div>
                  </Col>
                </Row>

                {/* Cancellation/Rejection/Failure reason */}
                {(order.status === 'cancelled' || order.status === 'rejected' || order.status === 'failed') && (order.cancellation_reason || order.rejection_reason) && (
                  <>
                    <Divider style={{ margin: '16px 0' }} />
                    <Alert
                      type="error"
                      title={order.status === 'failed' ? 'Payment Failed' : `Cancelled ${order.rejection_reason ? 'by Retailer' : 'by You'}`}
                      description={order.rejection_reason || order.cancellation_reason}
                      showIcon
                    />
                  </>
                )}

                {/* Progress for active orders */}
                {order.status !== 'cancelled' && order.status !== 'failed' && order.status !== 'delivered' && (
                  <>
                    <Divider style={{ margin: '16px 0' }} />
                    <Steps
                      current={getStatusStep(order.status)}
                      size="small"
                      items={[
                        { title: 'Pending', icon: <ClockCircleOutlined /> },
                        { title: 'Proceed', icon: <CheckCircleOutlined /> },
                        { title: 'Shipped', icon: <CarOutlined /> },
                        { title: 'Delivered', icon: <CheckCircleOutlined /> },
                      ]}
                    />
                  </>
                )}
              </div>

              {/* Mobile Card Layout matching app reference */}
              <div className="md:hidden -m-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] font-bold uppercase tracking-wide text-[#94a3b8]">ORDER</div>
                    <div className="text-[15px] font-extrabold text-[#0f172a] leading-snug">{order.order_number}</div>
                    <div className="text-[11px] text-[#64748b] mt-0.5">{formatDate(order.created_at)}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[15px] font-extrabold text-[#0f172a]">{formatPrice(order.total)}</div>
                    <div className="mt-1">
                      <Tag
                        color={statusColors[order.status] || 'default'}
                        style={{ margin: 0, fontSize: 10, fontWeight: 700, borderRadius: 6 }}
                      >
                        {statusLabels[order.status] || order.status?.toUpperCase() || 'UNKNOWN'}
                      </Tag>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 mt-2.5 pt-2 border-t border-[#f1f5f9]">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <ShopOutlined style={{ color: '#722ed1', fontSize: 13 }} />
                      <span className="text-xs font-bold text-[#0f172a] truncate">
                        {order.retailer?.name || 'Unknown Retailer'}
                      </span>
                      <span className="text-[11px] text-[#64748b] shrink-0">• {order.items?.length || 0} item(s)</span>
                    </div>
                    {order.payment_method && (
                      <div className="mt-1">
                        <span className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded bg-[#eff6ff] text-[#2563eb] border border-[#dbeafe]">
                          {order.payment_method === 'card_credit'
                            ? 'Paid on Credit (Card)'
                            : order.payment_method === 'food_loan'
                              ? 'Paid on Credit (Loan)'
                              : order.payment_method}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleViewDetails(order);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border-0 focus:outline-none bg-[#eff6ff] text-[#2563eb] text-xs font-semibold"
                    >
                      <EyeOutlined style={{ fontSize: 12 }} />
                      <span>View</span>
                    </button>
                    {canCancelOrder(order) && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCancelOrder(order);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border-0 focus:outline-none bg-[#fef2f2] text-[#dc2626] text-xs font-semibold"
                      >
                        <CloseCircleOutlined style={{ fontSize: 12 }} />
                        <span>Cancel</span>
                      </button>
                    )}
                  </div>
                </div>

                {(order.status === 'cancelled' || order.status === 'rejected') && (order.cancellation_reason || order.rejection_reason) && (
                  <div className="mt-2.5 p-2 rounded-lg bg-[#fef2f2] border border-[#fecaca] text-xs text-[#dc2626]">
                    <strong>Cancelled {order.rejection_reason ? 'by Retailer' : 'by You'}:</strong>{' '}
                    {order.rejection_reason || order.cancellation_reason}
                  </div>
                )}

                {order.status !== 'cancelled' && order.status !== 'rejected' && order.status !== 'delivered' && (() => {
                  const activeIdx = getStatusStep(order.status);
                  const stepItems = [
                    { label: 'Pending', icon: <ClockCircleOutlined style={{ fontSize: 10 }} /> },
                    { label: 'Proceed', icon: <CheckCircleOutlined style={{ fontSize: 10 }} /> },
                    { label: 'Shipped', icon: <CarOutlined style={{ fontSize: 10 }} /> },
                    { label: 'Delivered', icon: <CheckCircleOutlined style={{ fontSize: 10 }} /> },
                  ];
                  return (
                    <div className="relative flex items-start justify-between mt-3 pt-2.5 border-t border-[#f1f5f9]">
                      <div className="absolute top-[20px] left-6 right-6 h-[2px] bg-[#e2e8f0]" />
                      {stepItems.map((st, idx) => {
                        const done = idx <= activeIdx;
                        return (
                          <div key={st.label} className="relative z-10 flex flex-col items-center flex-1">
                            <div
                              className={`w-[22px] h-[22px] rounded-full flex items-center justify-center border ${
                                done
                                  ? 'bg-[#10b981] border-[#10b981] text-white'
                                  : 'bg-white border-[#cbd5e1] text-[#94a3b8]'
                              }`}
                            >
                              {st.icon}
                            </div>
                            <span
                              className={`text-[10px] mt-1 ${
                                done ? 'font-bold text-[#059669]' : 'font-medium text-[#94a3b8]'
                              }`}
                            >
                              {st.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>
            </Card>
          ))}
          {filteredOrders.length > pageSize && (
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: 24, marginBottom: 24 }}>
              <Pagination
                current={currentPage}
                pageSize={pageSize}
                total={filteredOrders.length}
                onChange={(page) => setCurrentPage(page)}
                showSizeChanger={false}
              />
            </div>
          )}
        </Space>
      )}

      {/* Order Details Modal */}
      {isMobileView ? (
        <Modal
          open={showDetailsModal}
          onCancel={() => setShowDetailsModal(false)}
          footer={null}
          closable={false}
          centered
          width={360}
          className="mobile-order-details-modal"
          styles={{ body: { padding: 0 } }}
        >
          {selectedOrder && (
            <div>
              {/* Header */}
              <div className="flex items-center justify-between pb-3 mb-2.5 border-b border-[#f1f5f9]">
                <div className="flex items-center gap-2 min-w-0 flex-1 pr-2">
                  <ShoppingOutlined style={{ fontSize: 18, color: '#059669' }} />
                  <span className="text-[15px] font-extrabold text-[#0f172a] truncate">
                    Order Details - {selectedOrder.order_number}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDetailsModal(false)}
                  aria-label="Close order details"
                  className="p-1 rounded-lg bg-transparent border-0 focus:outline-none text-[#64748b]"
                >
                  <CloseOutlined style={{ fontSize: 17 }} />
                </button>
              </div>

              {/* Scrollable Sections */}
              <div className="max-h-[62vh] overflow-y-auto space-y-2.5 pr-0.5">
                {/* Status & Payment */}
                <div className="flex gap-3 rounded-[10px] bg-[#f8fafc] border border-[#e2e8f0] p-3">
                  <div className="flex-1 min-w-0">
                    <div className="text-[10px] font-bold uppercase text-[#64748b] mb-1">Order Status</div>
                    <Tag color={statusColors[selectedOrder.status] || 'default'} style={{ margin: 0, fontWeight: 700, fontSize: 11 }}>
                      {statusLabels[selectedOrder.status] || selectedOrder.status.toUpperCase()}
                    </Tag>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[10px] font-bold uppercase text-[#64748b] mb-1">Payment Method</div>
                    <div className="text-[13px] font-bold text-[#0f172a]">{selectedOrder.payment_method || 'N/A'}</div>
                    {selectedOrder.meter_id && selectedOrder.meter_id !== 'N/A' && (
                      <div className="text-[11px] text-[#64748b] mt-0.5">Meter: {selectedOrder.meter_id}</div>
                    )}
                  </div>
                </div>

                {(selectedOrder.status === 'cancelled' || selectedOrder.status === 'rejected' || selectedOrder.status === 'failed') &&
                  (selectedOrder.cancellation_reason || selectedOrder.rejection_reason) && (
                    <div className="rounded-[10px] bg-[#fef2f2] border border-[#fecaca] p-2.5 text-xs text-[#991b1b]">
                      <div className="font-bold">
                        {selectedOrder.status === 'failed'
                          ? 'Payment Failed'
                          : `Cancelled ${selectedOrder.rejection_reason ? 'by Retailer' : 'by You'}`}
                      </div>
                      <div className="text-[11px] text-[#b91c1c] mt-0.5">
                        {selectedOrder.rejection_reason || selectedOrder.cancellation_reason}
                      </div>
                    </div>
                  )}

                {/* Order Timeline */}
                <div className="rounded-[10px] bg-[#f8fafc] border border-[#e2e8f0] p-3">
                  <div className="text-xs font-extrabold text-[#0f172a] mb-2">Order Timeline</div>
                  <div className="space-y-2.5 pl-1">
                    <div className="flex items-start gap-2.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#10b981] mt-1 shrink-0" />
                      <div>
                        <div className="text-xs font-bold text-[#0f172a]">Order Placed</div>
                        <div className="text-[11px] text-[#64748b]">{formatDate(selectedOrder.created_at)}</div>
                      </div>
                    </div>
                    {selectedOrder.packager && (
                      <div className="flex items-start gap-2.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#3b82f6] mt-1 shrink-0" />
                        <div>
                          <div className="text-xs font-bold text-[#0f172a]">Order Packed</div>
                          <div className="text-[11px] text-[#64748b]">
                            {selectedOrder.packager.packed_at ? formatDate(selectedOrder.packager.packed_at) : 'Processing'}
                          </div>
                        </div>
                      </div>
                    )}
                    {selectedOrder.shipperName && (
                      <div className="flex items-start gap-2.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#8b5cf6] mt-1 shrink-0" />
                        <div>
                          <div className="text-xs font-bold text-[#0f172a]">Order Shipped</div>
                          <div className="text-[11px] text-[#64748b]">In transit</div>
                          <div className="text-[11px] text-[#64748b]">
                            Shipper: {selectedOrder.shipperName} • {selectedOrder.shipperPhone || 'N/A'}
                          </div>
                          <div className="text-[11px] text-[#64748b]">Plate No.: {selectedOrder.vehiclePlate || 'N/A'}</div>
                        </div>
                      </div>
                    )}
                    {selectedOrder.status === 'delivered' && (
                      <div className="flex items-start gap-2.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#10b981] mt-1 shrink-0" />
                        <div>
                          <div className="text-xs font-bold text-[#0f172a]">Delivered</div>
                          <div className="text-[11px] text-[#64748b]">{formatDate(selectedOrder.updated_at)}</div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Store Information */}
                <div className="rounded-[10px] bg-[#f8fafc] border border-[#e2e8f0] p-3">
                  <div className="flex items-center gap-1.5 mb-2">
                    <ShopOutlined style={{ color: '#722ed1', fontSize: 14 }} />
                    <span className="text-xs font-extrabold text-[#0f172a]">Store Information</span>
                  </div>
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between gap-2">
                      <span className="text-[#64748b]">Store Name:</span>
                      <span className="font-semibold text-[#0f172a] text-right">{selectedOrder.retailer.name}</span>
                    </div>
                    {selectedOrder.retailer.location && (
                      <div className="flex justify-between gap-2">
                        <span className="text-[#64748b] shrink-0">Location:</span>
                        <span className="text-[#0f172a] text-right">{selectedOrder.retailer.location}</span>
                      </div>
                    )}
                    {selectedOrder.retailer.phone && (
                      <div className="flex justify-between gap-2">
                        <span className="text-[#64748b]">Phone:</span>
                        <span className="text-[#0f172a] text-right">{selectedOrder.retailer.phone}</span>
                      </div>
                    )}
                  </div>
                </div>

                {selectedOrder.packager && (
                  <div className="rounded-[10px] bg-[#f8fafc] border border-[#e2e8f0] p-3">
                    <div className="flex items-center gap-1.5 mb-2">
                      <TeamOutlined style={{ color: '#3b82f6', fontSize: 14 }} />
                      <span className="text-xs font-extrabold text-[#0f172a]">Packager Information</span>
                    </div>
                    <div className="space-y-1 text-xs">
                      <div className="flex justify-between gap-2">
                        <span className="text-[#64748b]">Name:</span>
                        <span className="font-semibold text-[#0f172a]">{selectedOrder.packager.name}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-[#64748b]">Phone:</span>
                        <span className="text-[#0f172a]">{selectedOrder.packager.phone}</span>
                      </div>
                    </div>
                  </div>
                )}

                {selectedOrder.shipperName && (
                  <div className="rounded-[10px] bg-[#f8fafc] border border-[#e2e8f0] p-3">
                    <div className="flex items-center gap-1.5 mb-2">
                      <TruckOutlined style={{ color: '#8b5cf6', fontSize: 14 }} />
                      <span className="text-xs font-extrabold text-[#0f172a]">Shipper Information</span>
                    </div>
                    <div className="space-y-1 text-xs">
                      <div className="flex justify-between gap-2">
                        <span className="text-[#64748b]">Name:</span>
                        <span className="font-semibold text-[#0f172a]">{selectedOrder.shipperName}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-[#64748b]">Phone:</span>
                        <span className="text-[#0f172a]">{selectedOrder.shipperPhone || 'N/A'}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-[#64748b]">Vehicle:</span>
                        <span className="text-[#0f172a]">{selectedOrder.vehiclePlate || 'N/A'}</span>
                      </div>
                    </div>
                  </div>
                )}

                {selectedOrder.notes && (
                  <div className="rounded-[10px] bg-[#fffbe6] border border-[#ffe58f] p-3">
                    <div className="text-xs font-extrabold text-[#d48806] mb-1">Retailer Notes</div>
                    <div className="text-xs italic text-[#874d00]">{selectedOrder.notes}</div>
                  </div>
                )}

                {selectedOrder.delivery_address && (
                  <div className="rounded-[10px] bg-[#f8fafc] border border-[#e2e8f0] p-3">
                    <div className="flex items-center gap-1.5 mb-1">
                      <EnvironmentOutlined style={{ color: '#ef4444', fontSize: 14 }} />
                      <span className="text-xs font-extrabold text-[#0f172a]">Delivery Address</span>
                    </div>
                    <div className="text-xs text-[#0f172a]">{selectedOrder.delivery_address}</div>
                  </div>
                )}

                {/* Items */}
                <div className="rounded-[10px] bg-[#f8fafc] border border-[#e2e8f0] p-3">
                  <div className="text-xs font-extrabold text-[#0f172a] mb-2">
                    Items ({selectedOrder.items.length})
                  </div>
                  <div className="divide-y divide-[#e2e8f0]">
                    {selectedOrder.items.map((item) => (
                      <div key={item.id} className="flex items-center gap-2.5 py-2">
                        {item.image ? (
                          <img src={item.image} alt={item.product_name} className="w-10 h-10 rounded object-cover shrink-0" />
                        ) : (
                          <div className="w-10 h-10 rounded bg-white border border-[#e2e8f0] flex items-center justify-center shrink-0 text-[#94a3b8]">
                            <ShoppingOutlined style={{ fontSize: 16 }} />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-[#0f172a] truncate">{item.product_name}</div>
                          <div className="text-[11px] text-[#64748b]">{formatPrice(item.unit_price)} × {item.quantity}</div>
                        </div>
                        <div className="text-xs font-bold text-[#0f172a] shrink-0">{formatPrice(item.total)}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Summary */}
                <div className="rounded-[10px] bg-[#f8fafc] border border-[#e2e8f0] p-3 space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#64748b]">Subtotal</span>
                    <span className="text-[#0f172a] font-medium">{formatPrice(selectedOrder.subtotal)}</span>
                  </div>
                  {selectedOrder.delivery_fee && selectedOrder.delivery_fee > 0 && (
                    <div className="flex justify-between">
                      <span className="text-[#64748b]">Delivery Fee</span>
                      <span className="text-[#0f172a] font-medium">{formatPrice(selectedOrder.delivery_fee)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-[#94a3b8]">Tax (18% VAT included)</span>
                    <span className="text-[#94a3b8]">{formatPrice(Math.round((selectedOrder.total || 0) - (selectedOrder.total || 0) / 1.18))}</span>
                  </div>
                  <div className="flex justify-between pt-2 mt-1 border-t border-[#e2e8f0] text-sm font-extrabold">
                    <span className="text-[#0f172a]">Total</span>
                    <span className="text-[#059669]">{formatPrice(selectedOrder.total)}</span>
                  </div>
                </div>
              </div>

              {/* Sticky Footer Buttons */}
              <div className="flex flex-wrap items-center justify-end gap-2 pt-3 mt-2.5 border-t border-[#f1f5f9]">
                <button
                  type="button"
                  onClick={() => handleViewReceipt(selectedOrder)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#e2e8f0] bg-white text-[#0f172a] text-xs font-semibold"
                >
                  <FileTextOutlined style={{ fontSize: 13 }} />
                  <span>View Receipt</span>
                </button>
                {selectedOrder.status === 'shipped' && (
                  <button
                    type="button"
                    onClick={() => handleConfirmDelivery(selectedOrder)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border-0 bg-[#1677ff] text-white text-xs font-semibold"
                  >
                    <CheckCircleOutlined style={{ fontSize: 13 }} />
                    <span>Confirm Delivery</span>
                  </button>
                )}
                {canCancelOrder(selectedOrder) && (
                  <button
                    type="button"
                    onClick={() => handleCancelOrder(selectedOrder)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#fecaca] bg-[#fef2f2] text-[#dc2626] text-xs font-semibold"
                  >
                    <CloseCircleOutlined style={{ fontSize: 13 }} />
                    <span>Cancel Order</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowDetailsModal(false)}
                  className="px-3.5 py-1.5 rounded-lg border-0 bg-[#f1f5f9] text-[#0f172a] text-xs font-semibold"
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </Modal>
      ) : (
        <Modal
          title={
            <Space>
              <ShoppingOutlined />
              <span>Order Details - {selectedOrder?.order_number}</span>
            </Space>
          }
          open={showDetailsModal}
          onCancel={() => setShowDetailsModal(false)}
          footer={[
            <Button
              key="receipt"
              icon={<FileTextOutlined />}
              onClick={() => handleViewReceipt(selectedOrder!)}
            >
              View Receipt
            </Button>,
            selectedOrder?.status === 'shipped' && (
              <Button
                key="confirm"
                type="primary"
                icon={<CheckCircleOutlined />}
                onClick={() => handleConfirmDelivery(selectedOrder!)}
              >
                Confirm Delivery
              </Button>
            ),
            canCancelOrder(selectedOrder!) && (
              <Button
                key="cancel"
                danger
                icon={<CloseCircleOutlined />}
                onClick={() => handleCancelOrder(selectedOrder!)}
              >
                Cancel Order
              </Button>
            ),
            <Button key="close" onClick={() => setShowDetailsModal(false)}>
              Close
            </Button>,
          ]}
          width={700}
        >
          {selectedOrder && (
            <div>
              {/* Order Status */}
              <Card size="small" style={{ marginBottom: 16, background: '#f0f2f5' }} styles={{ body: { padding: 12 } }}>
                <Row gutter={16}>
                  <Col span={12}>
                    <Text type="secondary">Order Status</Text>
                    <br />
                    <Tag color={statusColors[selectedOrder.status]} style={{ marginTop: 4 }}>
                      {statusLabels[selectedOrder.status] || selectedOrder.status.toUpperCase()}
                    </Tag>
                  </Col>
                  <Col span={12}>
                    <Text type="secondary">Payment Method</Text>
                    <br />
                    <Text strong>{selectedOrder.payment_method || 'N/A'}</Text>
                    {selectedOrder.meter_id && selectedOrder.meter_id !== 'N/A' && (
                      <>
                        <br />
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          Meter: {selectedOrder.meter_id}
                        </Text>
                      </>
                    )}
                  </Col>
                </Row>
              </Card>

              {/* Cancellation/Rejection/Failure Alert */}
              {(selectedOrder.status === 'cancelled' || selectedOrder.status === 'rejected' || selectedOrder.status === 'failed') && (selectedOrder.cancellation_reason || selectedOrder.rejection_reason) && (
                <Alert
                  type="error"
                  title={selectedOrder.status === 'failed' ? 'Payment Failed' : `Cancelled ${selectedOrder.rejection_reason ? 'by Retailer' : 'by You'}`}
                  description={selectedOrder.rejection_reason || selectedOrder.cancellation_reason}
                  showIcon
                  style={{ marginBottom: 16 }}
                />
              )}

              {/* Timeline */}
              <Card title="Order Timeline" size="small" style={{ marginBottom: 16 }}>
                <Timeline>
                  <Timeline.Item color="green">
                    <Text strong>Order Placed</Text>
                    <br />
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      {formatDate(selectedOrder.created_at)}
                    </Text>
                  </Timeline.Item>
                  {selectedOrder.packager && (
                    <Timeline.Item color="blue">
                      <Text strong>Order Packed</Text>
                      <br />
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        {selectedOrder.packager.packed_at
                          ? formatDate(selectedOrder.packager.packed_at)
                          : 'Processing'}
                      </Text>
                    </Timeline.Item>
                  )}
                  {selectedOrder.shipperName && (
                    <Timeline.Item color="purple">
                      <Text strong>Order Shipped</Text>
                      <br />
                      <Space direction="vertical" size={2}>
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          {'In transit'}
                        </Text>
                        <Descriptions size="small" column={1} bordered={false}>
                          <Descriptions.Item label="Shipper">{selectedOrder.shipperName}</Descriptions.Item>
                          <Descriptions.Item label="Phone">{selectedOrder.shipperPhone}</Descriptions.Item>
                          <Descriptions.Item label="Plate No.">{selectedOrder.vehiclePlate || 'N/A'}</Descriptions.Item>
                        </Descriptions>
                      </Space>
                    </Timeline.Item>
                  )}
                  {selectedOrder.status === 'delivered' && (
                    <Timeline.Item color="green">
                      <Text strong>Delivered</Text>
                      <br />
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        {formatDate(selectedOrder.updated_at)}
                      </Text>
                    </Timeline.Item>
                  )}
                </Timeline>
              </Card>

              {/* Retailer Info */}
              <Card
                title={
                  <>
                    <ShopOutlined style={{ marginRight: 8 }} />
                    Store Information
                  </>
                }
                size="small"
                style={{ marginBottom: 16 }}
              >
                <Descriptions size="small" column={1}>
                  <Descriptions.Item label="Store Name">
                    <Text strong>{selectedOrder.retailer.name}</Text>
                  </Descriptions.Item>
                  {selectedOrder.retailer.location && (
                    <Descriptions.Item label="Location">
                      <Space size={4}>
                        <EnvironmentOutlined style={{ color: '#999' }} />
                        <Text>{selectedOrder.retailer.location}</Text>
                      </Space>
                    </Descriptions.Item>
                  )}
                  {selectedOrder.retailer.phone && (
                    <Descriptions.Item label="Phone">
                      <Space size={4}>
                        <PhoneOutlined style={{ color: '#999' }} />
                        <Text>{selectedOrder.retailer.phone}</Text>
                      </Space>
                    </Descriptions.Item>
                  )}
                </Descriptions>
              </Card>

              {/* Packager Info */}
              {selectedOrder.packager && (
                <Card
                  title={
                    <>
                      <TeamOutlined style={{ marginRight: 8 }} />
                      Packager Information
                    </>
                  }
                  size="small"
                  style={{ marginBottom: 16 }}
                >
                  <Descriptions size="small" column={1}>
                    <Descriptions.Item label="Name">
                      <Text strong>{selectedOrder.packager.name}</Text>
                    </Descriptions.Item>
                    <Descriptions.Item label="Phone">
                      <Space size={4}>
                        <PhoneOutlined style={{ color: '#999' }} />
                        <Text>{selectedOrder.packager.phone}</Text>
                      </Space>
                    </Descriptions.Item>
                  </Descriptions>
                </Card>
              )}

              {/* Shipper Info */}
              {selectedOrder.shipperName && (
                <Card
                  title={
                    <>
                      <TruckOutlined style={{ marginRight: 8 }} />
                      Shipper Information
                    </>
                  }
                  size="small"
                  style={{ marginBottom: 16 }}
                >
                  <Descriptions size="small" column={1}>
                    <Descriptions.Item label="Name">
                      <Text strong>{selectedOrder.shipperName}</Text>
                    </Descriptions.Item>
                    <Descriptions.Item label="Phone">
                      <Space size={4}>
                        <PhoneOutlined style={{ color: '#999' }} />
                        <Text>{selectedOrder.shipperPhone}</Text>
                      </Space>
                    </Descriptions.Item>
                    <Descriptions.Item label="Vehicle">
                      <Space size={4}>
                        <CarOutlined style={{ color: '#999' }} />
                        <Text>{selectedOrder.vehiclePlate}</Text>
                      </Space>
                    </Descriptions.Item>
                  </Descriptions>
                </Card>
              )}

              {/* Retailer Notes */}
              {selectedOrder.notes && (
                <Card
                  title={
                    <>
                      <FileTextOutlined style={{ marginRight: 8 }} />
                      Retailer Notes
                    </>
                  }
                  size="small"
                  style={{ marginBottom: 16, background: '#fffbe6' }}
                >
                  <Text italic>{selectedOrder.notes}</Text>
                </Card>
              )}

              {/* Delivery Address */}
              {selectedOrder.delivery_address && (
                <Card
                  title={
                    <>
                      <EnvironmentOutlined style={{ marginRight: 8 }} />
                      Delivery Address
                    </>
                  }
                  size="small"
                  style={{ marginBottom: 16 }}
                >
                  <Text>{selectedOrder.delivery_address}</Text>
                </Card>
              )}

              <Divider />

              {/* Order Items */}
              <Title level={5}>
                <ShoppingOutlined style={{ marginRight: 8 }} />
                Items ({selectedOrder.items.length})
              </Title>
              <Space direction="vertical" style={{ width: '100%' }} size={8}>
                {selectedOrder.items.map((item) => (
                  <Row key={item.id} justify="space-between" align="middle" style={{ padding: '8px 0', borderBottom: '1px solid #f0f0f0' }}>
                    <Col>
                      <Space align="start">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={item.product_name}
                            style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 4, marginRight: 8 }}
                          />
                        ) : (
                          <div style={{ width: 48, height: 48, background: '#f5f5f5', borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', marginRight: 8 }}>
                            <ShoppingOutlined style={{ fontSize: 24, color: '#ccc' }} />
                          </div>
                        )}
                        <div>
                          <Text strong>{item.product_name}</Text>
                          <br />
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            {formatPrice(item.unit_price)} x {item.quantity}
                          </Text>
                        </div>
                      </Space>
                    </Col>
                    <Col>
                      <Text strong>{formatPrice(item.total)}</Text>
                    </Col>
                  </Row>
                ))}
              </Space>

              <Divider />

              {/* Order Summary */}
              <Row justify="space-between" style={{ marginBottom: 8 }}>
                <Col>
                  <Text>Subtotal</Text>
                </Col>
                <Col>
                  <Text>{formatPrice(selectedOrder.subtotal)}</Text>
                </Col>
              </Row>
              {selectedOrder.delivery_fee && selectedOrder.delivery_fee > 0 && (
                <Row justify="space-between" style={{ marginBottom: 8 }}>
                  <Col>
                    <Text>Delivery Fee</Text>
                  </Col>
                  <Col>
                    <Text>{formatPrice(selectedOrder.delivery_fee)}</Text>
                  </Col>
                </Row>
              )}
              <Row justify="space-between" style={{ marginBottom: 8 }}>
                <Col>
                  <Text type="secondary">Tax (18% VAT included)</Text>
                </Col>
                <Col>
                  <Text type="secondary">{formatPrice(Math.round((selectedOrder.total || 0) - (selectedOrder.total || 0) / 1.18))}</Text>
                </Col>
              </Row>
              <Row justify="space-between">
                <Col>
                  <Text strong style={{ fontSize: 16 }}>Total</Text>
                </Col>
                <Col>
                  <Text strong style={{ fontSize: 18, color: '#52c41a' }}>
                    {formatPrice(selectedOrder.total)}
                  </Text>
                </Col>
              </Row>


            </div>
          )}
        </Modal>
      )}

      {/* Cancel Order Modal */}
      <Modal
        title={
          <Space>
            <CloseCircleOutlined style={{ color: '#ff4d4f' }} />
            <span>Cancel Order</span>
          </Space>
        }
        open={showCancelModal}
        onCancel={() => setShowCancelModal(false)}
        footer={null}
        width={500}
      >
        <Alert
          type="warning"
          title="Are you sure you want to cancel this order?"
          description={`Order: ${selectedOrder?.order_number} - Total: ${formatPrice(selectedOrder?.total || 0)}`}
          showIcon
          style={{ marginBottom: 16 }}
        />
        <Form
          form={cancelForm}
          layout="vertical"
          onFinish={handleConfirmCancel}
        >
          <Form.Item
            name="reason"
            label="Reason for Cancellation"
            rules={[{ required: true, message: 'Please select a reason' }]}
          >
            <Select placeholder="Select a reason" size="large">
              {cancelReasons.map((reason) => (
                <Select.Option key={reason} value={reason}>
                  {reason}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item
            name="additional_notes"
            label="Additional Notes (Optional)"
          >
            <TextArea
              rows={3}
              placeholder="Any additional information..."
            />
          </Form.Item>
          <Form.Item>
            <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
              <Button onClick={() => setShowCancelModal(false)}>
                Keep Order
              </Button>
              <Button
                type="primary"
                danger
                htmlType="submit"
                loading={cancelling}
              >
                Confirm Cancellation
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* Receipt Modal */}
      <Modal
        title={
          <Space>
            <FileTextOutlined />
            <span>Order Receipt</span>
          </Space>
        }
        open={showReceiptModal}
        onCancel={() => setShowReceiptModal(false)}
        footer={[
          <Button
            key="download"
            type="primary"
            icon={<DownloadOutlined />}
            onClick={handleDownloadReceipt}
          >
            Download PDF
          </Button>,
          <Button key="close" onClick={() => setShowReceiptModal(false)}>
            Close
          </Button>,
        ]}
        width={600}
      >
        {selectedOrder && (
          <div style={{ padding: '20px', background: 'white' }}>
            {/* Receipt Header */}
            <div style={{ textAlign: 'center', marginBottom: 12, borderBottom: '2px solid #1890ff', paddingBottom: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80px', width: '100%', marginBottom: '12px' }}>
                <img
                  src="/logo-big.png"
                  alt="BIG"
                  style={{
                    maxHeight: '100%',
                    maxWidth: '100%',
                    objectFit: 'contain'
                  }}
                />
              </div>
              <div style={{ fontWeight: 900, fontSize: '16px', letterSpacing: '1px', color: '#1890ff', marginBottom: 2 }}>Big Innovation Group Ltd</div>
              <Text type="secondary" style={{ fontSize: 12 }}>Kigali, Rwanda | +250788541239 | info@big.co.rw</Text>
            </div>

            {/* Receipt Info */}
            <Descriptions bordered size="small" column={2} style={{ marginBottom: 16 }}>
              <Descriptions.Item label="Receipt #" span={2}>
                <Text strong>{selectedOrder.order_number}</Text>
              </Descriptions.Item>
              <Descriptions.Item label="Date">
                {formatDate(selectedOrder.created_at)}
              </Descriptions.Item>
              <Descriptions.Item label="Status">
                <Tag color={statusColors[selectedOrder.status]}>
                  {(statusLabels[selectedOrder.status] || selectedOrder.status).toUpperCase()}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Payment Method" span={2}>
                {selectedOrder.payment_method}
                {selectedOrder.meter_id && selectedOrder.meter_id !== 'N/A' && (
                  <> (Meter: {selectedOrder.meter_id})</>
                )}
              </Descriptions.Item>
            </Descriptions>

            {/* Store Info */}
            <div style={{ marginBottom: 16 }}>
              <Text strong>Store: </Text>
              <Text>{selectedOrder.retailer.name}</Text>
              <br />
              <Text strong>Location: </Text>
              <Text>{selectedOrder.retailer.location}</Text>
            </div>

            {/* Items */}
            <table style={{ width: '100%', marginBottom: 16, borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #000' }}>
                  <th style={{ textAlign: 'left', padding: '8px' }}>Item</th>
                  <th style={{ textAlign: 'center', padding: '8px' }}>Qty</th>
                  <th style={{ textAlign: 'right', padding: '8px' }}>Price</th>
                  <th style={{ textAlign: 'right', padding: '8px' }}>Total</th>
                </tr>
              </thead>
              <tbody>
                {selectedOrder.items.map((item, index) => (
                  <tr key={item.id} style={{ borderBottom: '1px solid #eee' }}>
                    <td style={{ padding: '8px' }}>{item.product_name}</td>
                    <td style={{ textAlign: 'center', padding: '8px' }}>{item.quantity}</td>
                    <td style={{ textAlign: 'right', padding: '8px' }}>{formatPrice(item.unit_price)}</td>
                    <td style={{ textAlign: 'right', padding: '8px' }}>{formatPrice(item.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Totals */}
            <div style={{ borderTop: '2px solid #000', paddingTop: 8 }}>
              <Row justify="space-between" style={{ marginBottom: 4 }}>
                <Col><Text>Subtotal:</Text></Col>
                <Col><Text>{formatPrice(selectedOrder.subtotal)}</Text></Col>
              </Row>
              {(selectedOrder.delivery_fee || 0) > 0 && (
                <Row justify="space-between" style={{ marginBottom: 4 }}>
                  <Col><Text>Delivery Fee:</Text></Col>
                  <Col><Text>{formatPrice(selectedOrder.delivery_fee || 0)}</Text></Col>
                </Row>
              )}
              <Row justify="space-between" style={{ marginBottom: 4 }}>
                <Col><Text type="secondary">Tax (18% VAT included):</Text></Col>
                <Col><Text type="secondary">{formatPrice(Math.round((selectedOrder.total || 0) - (selectedOrder.total || 0) / 1.18))}</Text></Col>
              </Row>
              <Row justify="space-between" style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid #000' }}>
                <Col><Text strong style={{ fontSize: 16 }}>TOTAL:</Text></Col>
                <Col><Text strong style={{ fontSize: 16 }}>{formatPrice(selectedOrder.total)}</Text></Col>
              </Row>
            </div>

            {/* Footer */}
            <div style={{ marginTop: 24, textAlign: 'center', fontSize: 12, color: '#999' }}>
              <Text type="secondary">Thank you for shopping with Big Innovation Group Ltd!</Text>
              <br />
              <Text type="secondary">For support: +250788541239 | info@big.co.rw</Text>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
