import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import {
  Card,
  Row,
  Col,
  Typography,
  Input,
  Button,
  Tag,
  Space,
  Badge,
  message,
  InputNumber,
  Spin,
  Empty,
  Modal,
  Drawer,
  Divider,
  Alert,
  Form,
  Select,
  Radio,
  Avatar,
  ConfigProvider,
  Tooltip,
} from 'antd';
import {
  ShoppingCartOutlined,
  SearchOutlined,
  EnvironmentOutlined,
  ShopOutlined,
  StarFilled,
  PlusOutlined,
  MinusOutlined,
  RightOutlined,
  WalletOutlined,
  CheckCircleOutlined,
  LockOutlined,
  DeleteOutlined,
  SendOutlined,
  PhoneOutlined,
  CloseOutlined,
} from '@ant-design/icons';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { consumerApi, gasMeterRechargeApi } from '../../services/apiService';
import { useCart, Retailer } from '../../contexts/CartContext';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;

interface Product {
  id: string;
  title?: string;
  name?: string; // Backend uses 'name' instead of 'title'
  description: string | null;
  thumbnail?: string;
  price?: number; // Backend simple price
  stock?: number; // Backend stock
  category?: string; // Backend category
  image?: string; // New Cloudinary image field
  variants?: Array<{
    id: string;
    title: string;
    prices: Array<{ amount: number; currency_code: string }>;
    inventory_quantity: number;
  }>;
  categories?: Array<{ id: string; name: string }>;
}

interface Category {
  id: string;
  name: string;
  handle: string;
}

interface CustomerLocation {
  district: string;
  sector: string;
  cell: string;
}

export const ShopPage = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const urlRetailerId = searchParams.get('retailerId');

  const {
    items: cartItems,
    selectedRetailer,
    total: cartTotal,
    itemCount: cartItemCount,
    addItem,
    updateQuantity,
    clearCart,
    selectRetailer,
    getItemQuantity,
    removeItem,
  } = useCart();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [retailers, setRetailers] = useState<Retailer[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [, setLoading] = useState(true);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [showRetailerModal, setShowRetailerModal] = useState(false);
  const [showCartDrawer, setShowCartDrawer] = useState(false);
  const [isMobileView, setIsMobileView] = useState(() => typeof window !== 'undefined' && window.innerWidth < 768);

  useEffect(() => {
    const onResize = () => setIsMobileView(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Open cart drawer when mobile header cart button triggers navigation or event
  useEffect(() => {
    if (searchParams.get('openCart') === '1') {
      setShowCartDrawer(true);
    }
    const handleOpenCartEvent = () => setShowCartDrawer(true);
    window.addEventListener('big-open-shop-cart', handleOpenCartEvent);
    return () => window.removeEventListener('big-open-shop-cart', handleOpenCartEvent);
  }, [searchParams]);


  // NEW: Track if user can buy (linked to this retailer)
  const [canBuy, setCanBuy] = useState(false);
  const [, setIsLinked] = useState(false);
  const [viewingRetailerInfo, setViewingRetailerInfo] = useState<{ id: number, shopName: string, address: string } | null>(null);

  const [customerLocation, setCustomerLocation] = useState<CustomerLocation | null>(() => {
    try {
      const saved = localStorage.getItem('bigcompany_location');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [showLocationModal, setShowLocationModal] = useState(!customerLocation);
  const [locationForm] = Form.useForm();
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  // Payment Selection State
  const [paymentCategory, setPaymentCategory] = useState<'big_wallet' | 'mobile_money' | null>('big_wallet');
  const [paymentSubOption, setPaymentSubOption] = useState<'dashboard' | 'credit' | 'mtn' | 'airtel'>('dashboard');

  const [gasRewardWalletId, setGasRewardWalletId] = useState<string | null>(null);
  const [gasRewardShare, setGasRewardShare] = useState<number>(12);
  const [checkoutForm] = Form.useForm();
  const [processingPayment, setProcessingPayment] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);

  const formatPrice = (amount: number) => `${amount.toLocaleString()} RWF`;

  const handleProceedToCheckout = () => {
    if (!canBuy) {
      message.error('You must be approved by this retailer before placing orders. Please send a link request and wait for approval.');
      return;
    }
    for (const item of cartItems) {
      const prod = products.find(p => p.id === item.productId || String(p.id) === String(item.productId));
      if (prod) {
        const availableStock = prod.stock !== undefined ? prod.stock : (prod.variants?.[0]?.inventory_quantity || 0);
        if (item.quantity > availableStock) {
          message.error(`Cannot proceed. ${item.name} quantity in cart (${item.quantity}) exceeds available stock (${availableStock}).`);
          return;
        }
      }
    }
    setShowCartDrawer(false);
    setShowCheckoutModal(true);
  };

  // FIXED: Always re-fetch the latest profile when checkout modal opens
  // This ensures we always show the current reward ID, not a stale cached value
  useEffect(() => {
    if (showCheckoutModal) {
      const fetchFreshRewardId = async () => {
        try {
          const [profileRes, configRes] = await Promise.all([
            consumerApi.getProfile(),
            gasMeterRechargeApi.getConfig()
          ]);

          if (profileRes.data.success) {
            const freshRewardId = profileRes.data.data.gas_reward_wallet_id || null;
            setGasRewardWalletId(freshRewardId);
            // Always pre-fill with the fresh ID from the server (read-only display)
            checkoutForm.setFieldsValue({ gasRewardWalletId: freshRewardId || '' });
          }
          if (configRes.data.success && configRes.data.data.gas_reward_share !== undefined) {
            setGasRewardShare(configRes.data.data.gas_reward_share);
          }
        } catch (err) {
          console.error('Failed to fetch fresh reward wallet ID:', err);
          // Fall back to the state value if fetch fails
          checkoutForm.setFieldsValue({ gasRewardWalletId: gasRewardWalletId || '' });
        }
      };
      fetchFreshRewardId();
    }
  }, [showCheckoutModal]); // Only depends on modal open state — intentionally NOT on stale state vars


  useEffect(() => {
    const init = async () => {
      try {
        const [c, profileRes] = await Promise.all([
          consumerApi.getCategories(),
          consumerApi.getProfile()
        ]);
        setCategories(c.data.categories || []);

        let currentLocation = customerLocation;

        // If no location in localStorage, try loading from profile
        if (!currentLocation && profileRes.data.success && profileRes.data.data.address) {
          const addr = profileRes.data.data.address;
          const parts = addr.split(',').map((p: string) => p.trim());
          if (parts.length >= 2) {
            const loc = {
              cell: parts.length === 3 ? parts[0] : '',
              sector: parts.length === 3 ? parts[1] : parts[0],
              district: parts.length === 3 ? parts[2] : parts[1]
            };
            currentLocation = loc;
            setCustomerLocation(loc);
            localStorage.setItem('bigcompany_location', JSON.stringify(loc));
            setShowLocationModal(false);
          }
        }

        // NEW: Load linked retailers from profile
        if (profileRes.data.success && profileRes.data.data.linkedRetailers) {
          const linked = profileRes.data.data.linkedRetailers.map((r: { id: number; shopName: string; address: string; image?: string }) => ({
            id: String(r.id),
            name: r.shopName,
            location: r.address,
            image: r.image,
            isLinked: true,
            rating: 0,
            is_open: true,
          }));
          setRetailers(linked);

          if (profileRes.data.success) {
            setGasRewardWalletId(profileRes.data.data.gas_reward_wallet_id);
          }

          // Auto-show modal if not already viewing a specific retailer
          if (!selectedRetailer && !urlRetailerId && linked.length > 0) {
            setShowRetailerModal(true);
          }
        }

        // Auto-fetch nearby stores if location exists (will append to linked ones)
        if (currentLocation) {
          const response = await consumerApi.getRetailers({
            district: currentLocation.district,
            sector: currentLocation.sector,
            cell: currentLocation.cell
          });

          const nearby = response.data.retailers?.map((r: { id: number; shopName: string; address: string; image?: string; requestStatus?: string }) => ({
            id: String(r.id),
            name: r.shopName,
            location: r.address,
            image: r.image,
            isLinked: r.requestStatus === 'approved',
            rating: 0,
            is_open: true,
          })) || [];

          setRetailers(prev => {
            // Merge lists, avoiding duplicates
            const ids = new Set(prev.map(p => p.id));
            const combined = [...prev];
            nearby.forEach((n: Retailer & { isLinked: boolean }) => {
              if (!ids.has(n.id)) {
                combined.push(n);
              }
            });
            return combined;
          });
        }
      } catch (error) {
        console.error("Error fetching shop data:", error);
        setCategories([]);
      } finally { setLoading(false); }
    };
    init();
  }, [customerLocation, selectedRetailer, urlRetailerId]);

  const fetchProducts = useCallback(async () => {
    // Use URL retailerId if available, otherwise use selected retailer
    const retailerIdToFetch = urlRetailerId || selectedRetailer?.id;
    if (!retailerIdToFetch) return;

    setLoadingProducts(true);
    try {
      const res = await consumerApi.getProducts({ retailerId: retailerIdToFetch });
      setProducts(res.data.products || []);
      setCanBuy(res.data.canBuy || false);
      setIsLinked(res.data.isLinked || false);
      if (res.data.retailerInfo) {
        setViewingRetailerInfo(res.data.retailerInfo);
      }
    } catch (error) {
      console.error("Error fetching products:", error);
      message.error("Failed to load products");
      setProducts([]);
    }
    finally { setLoadingProducts(false); }
  }, [selectedRetailer, urlRetailerId]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const productName = p.title || p.name || '';
      const productDesc = p.description || '';
      const ms = (productName + productDesc).toLowerCase().includes(searchQuery.toLowerCase());
      const mc = !selectedCategory ||
        p.categories?.some(c => c.id === selectedCategory) ||
        p.category === selectedCategory;
      return ms && mc;
    });
  }, [products, searchQuery, selectedCategory]);

  const handleLocationSubmit = async (v: CustomerLocation) => {
    setCustomerLocation(v);
    localStorage.setItem('bigcompany_location', JSON.stringify(v));

    setLoading(true);
    try {
      // Formatted address for database
      const addressString = `${v.cell}, ${v.sector}, ${v.district}`;

      // Save to database
      await consumerApi.updateProfile({ address: addressString });

      const response = await consumerApi.getRetailers({
        district: v.district,
        sector: v.sector,
        cell: v.cell
      });
      setRetailers(response.data.retailers || []);
      if (response.data.retailers?.length === 0) {
        message.info("No stores found in this location");
      } else {
        message.success(`Location saved and ${response.data.retailers.length} stores found`);
      }
    } catch (error) {
      console.error("Error updating location:", error);
      message.error("Failed to save location to profile");
    } finally {
      setLoading(false);
      setShowLocationModal(false);
      setShowRetailerModal(true);
    }
  };

  const handleSelectRetailer = (r: Retailer) => {
    selectRetailer(r);
    setShowRetailerModal(false);
  };

  const handleAddToCart = (p: Product) => {
    // Block if not allowed to buy
    if (!canBuy) {
      message.warning('You must be linked to this retailer to add items to cart. Send a link request first.');
      return;
    }

    // Determine stock
    let stock = 0;
    if (p.price !== undefined) {
      stock = p.stock || 0;
    } else if (p.variants && p.variants.length > 0) {
      stock = p.variants[0].inventory_quantity;
    }

    if (stock <= 0) {
      message.warning('This product is out of stock.');
      return;
    }

    const currentQty = getItemQuantity(p.id);
    if (currentQty >= stock) {
      message.warning(`Only ${stock} units available in stock.`);
      return;
    }

    // Handle backend simple format
    if (p.price !== undefined) {
      addItem({
        id: p.id,
        productId: p.id,
        name: p.name || p.title || 'Product',
        price: p.price,
        image: p.image || p.thumbnail
      });
      message.success('Added!');
      return;
    }

    // Handle Medusa variant format
    if (p.variants && p.variants.length > 0) {
      const v = p.variants[0];
      const price = v.prices.find(pr => pr.currency_code.toLowerCase() === 'rwf')?.amount || v.prices[0].amount;
      addItem({ id: p.id, productId: p.id, name: p.title || p.name || 'Product', price, image: p.image || p.thumbnail });
      message.success('Added!');
    }
  };

  const handlePaymentSubmit = async (values: Record<string, string>) => {
    if (!selectedRetailer) return;
    setProcessingPayment(true);
    try {
      // Map UI selection to Backend Payment Method
      let backendPaymentMethod = 'wallet'; // Default
      if (paymentCategory === 'big_wallet') {
        if (paymentSubOption === 'dashboard') backendPaymentMethod = 'wallet';
        if (paymentSubOption === 'credit') backendPaymentMethod = 'credit_wallet';
      } else if (paymentCategory === 'mobile_money') {
        backendPaymentMethod = 'mobile_money';
      }

      // FIXED: Always use the server-fetched gasRewardWalletId state (not form value)
      // The form field is read-only, but using state directly ensures correctness
      const rewardIdToSend = (paymentCategory === 'big_wallet' && paymentSubOption === 'credit')
        ? null // No rewards for credit wallet
        : (gasRewardWalletId || null); // Use the fresh ID from server

      const payload = {
        retailerId: selectedRetailer.id,
        items: cartItems.map(item => ({
          productId: item.productId,
          quantity: item.quantity,
          price: item.price
        })),
        paymentMethod: backendPaymentMethod,
        phone: backendPaymentMethod === 'mobile_money' ? values.mobileNumber : undefined,
        gasRewardWalletId: rewardIdToSend, // Always the server-verified ID
        total: cartTotal,
        metadata: {
          provider: paymentCategory === 'mobile_money' ? paymentSubOption : undefined
        }
      };

      const response = await consumerApi.createOrder(payload);

      if (response.data.success) {
        // MoMo payments are PENDING until customer enters PIN on phone
        const orderStatus = response.data.order?.status;
        if (orderStatus === 'pending_payment' || orderStatus === 'pending') {
          message.info('Payment request sent! Please ask the customer to approve the prompt on their phone. The order will be confirmed automatically once payment is completed.');
          fetchProducts();
          setTimeout(() => {
            clearCart();
            setShowCheckoutModal(false);
            setPaymentSuccess(false);
          }, 2000);
        } else {
          setPaymentSuccess(true);
          message.success("Order placed successfully!");
          fetchProducts();
          setTimeout(() => {
            clearCart();
            setShowCheckoutModal(false);
            setPaymentSuccess(false);
          }, 2000);
        }
      }
    } catch (error: unknown) {
      console.error("Payment failed:", error);
      const axiosError = error as { response?: { data?: { error?: string } } };
      message.error(axiosError.response?.data?.error || "Payment failed. Please try again.");
    } finally {
      setProcessingPayment(false);
    }
  };

  return (
    <ConfigProvider theme={{ token: { colorPrimary: '#10b981', borderRadius: 16 } }}>
      <div className="shop-container" style={{ minHeight: '100vh', background: '#fdfdfd', padding: 24, paddingBottom: 120, margin: -24 }}>
        <style>{`
          .hero-section { background: linear-gradient(135deg, #059669 0%, #10b981 100%); border-radius: 28px; padding: 48px; margin-bottom: 32px; color: white; position: relative; overflow: hidden; box-shadow: 0 15px 35px rgba(16, 185, 129, 0.15); }
          .category-tag { padding: 10px 20px; border-radius: 12px; border: 1px solid #f1f5f9; cursor: pointer; transition: 0.3s; background: white; color: #64748b; font-weight: 600; display: inline-flex; align-items: center; gap: 8px; }
          .category-tag-active { background: #059669 !important; color: white !important; border-color: #059669 !important; box-shadow: 0 8px 20px rgba(5, 150, 105, 0.2); }
          .product-card { border-radius: 20px; overflow: hidden; border: 1px solid #f1f5f9; transition: 0.3s; background: white; }
          .product-card:hover { transform: translateY(-6px); box-shadow: 0 20px 40px rgba(0,0,0,0.06); }
          .floating-cart { position: fixed; bottom: 40px; right: 40px; z-index: 1000; width: 70px; height: 70px; border-radius: 24px; background: #059669; display: flex; align-items: center; justify-content: center; cursor: pointer; box-shadow: 0 15px 40px rgba(5, 150, 105, 0.4); transition: 0.3s; }
          .floating-cart:hover { transform: scale(1.1) rotate(-5deg); }
          .mobile-cart-modal .ant-modal-content { border-radius: 20px !important; padding: 20px !important; }
          @media (max-width: 767px) {
            .shop-container { margin: 0 !important; padding: 0 0 84px 0 !important; background: #f8fafc !important; min-height: auto !important; }
            .hero-section { border-radius: 18px !important; padding: 14px !important; margin-bottom: 12px !important; box-shadow: 0 6px 18px rgba(16, 185, 129, 0.16) !important; }
            .category-bar-wrap { margin-bottom: 12px !important; scrollbar-width: none; }
            .category-bar-wrap::-webkit-scrollbar { display: none; }
            .category-tag { padding: 6px 14px !important; border-radius: 9999px !important; font-size: 12px !important; border-color: #e2e8f0 !important; }
            .category-tag-active { background: #0f172a !important; border-color: #0f172a !important; box-shadow: none !important; }
            .shop-retailer-card { margin-bottom: 12px !important; border-radius: 14px !important; }
            .shop-retailer-card .ant-card-body { padding: 10px 12px !important; }
            .shop-section-title { font-size: 16px !important; margin-bottom: 10px !important; }
            .shop-products-row { row-gap: 10px !important; margin-left: -5px !important; margin-right: -5px !important; }
            .shop-products-row > .ant-col { padding-left: 5px !important; padding-right: 5px !important; }
            .product-card { border-radius: 14px !important; }
            .product-card .ant-card-body { padding: 10px !important; }
            .product-card-cover { height: 110px !important; padding: 8px !important; background: #f1f5f9; }
            .product-card-title { font-size: 12.5px !important; line-height: 1.3 !important; height: 33px !important; margin: 4px 0 8px !important; }
            .product-card-price { font-size: 13px !important; }
            .product-card-add-btn { width: 30px !important; height: 30px !important; min-width: 30px !important; background: #2563eb !important; border-color: #2563eb !important; }
            .floating-cart { bottom: 76px !important; right: 16px !important; width: 52px !important; height: 52px !important; border-radius: 9999px !important; box-shadow: 0 8px 20px rgba(5, 150, 105, 0.35) !important; }
            .floating-cart .anticon { font-size: 22px !important; }
          }
        `}</style>

        <Modal open={showLocationModal} footer={null} closable={false} className="premium-modal" centered>
          <div style={{ textAlign: 'center', padding: 24 }}>
            <EnvironmentOutlined style={{ fontSize: 48, color: '#10b981', marginBottom: 16 }} />
            <Title level={4}>Find Nearby Stores</Title>
            <Form form={locationForm} layout="vertical" onFinish={handleLocationSubmit}>
              <Form.Item name="district" rules={[{ required: true }]}><Select placeholder="District"><Option value="Gasabo">Gasabo</Option><Option value="Nyarugenge">Nyarugenge</Option></Select></Form.Item>
              <Form.Item name="sector" rules={[{ required: true }]}><Input placeholder="Sector" /></Form.Item>
              <Form.Item name="cell" rules={[{ required: true }]}><Input placeholder="Cell" /></Form.Item>
              <Button type="primary" htmlType="submit" block size="large">Locate Stores</Button>
            </Form>
          </div>
        </Modal>

        <Modal open={showRetailerModal} title="Select a Store" footer={null} onCancel={() => setShowRetailerModal(false)} width={500}>
          <Space direction="vertical" style={{ width: '100%' }}>
            {retailers.map(r => (
              <Card key={r.id} hoverable onClick={() => handleSelectRetailer(r)} bodyStyle={{ padding: 16 }}>
                <Row align="middle" gutter={16}>
                  <Col><Avatar src={r.image} shape="square" size={64} /></Col>
                  <Col flex={1}><Title level={5} style={{ margin: 0 }}>{r.name}</Title><Text type="secondary">{r.location}</Text></Col>
                  <Col><RightOutlined /></Col>
                </Row>
              </Card>
            ))}
          </Space>
        </Modal>

        <div className="hero-section">
          {/* Desktop Hero (unchanged) */}
          <div className="hidden md:block">
            <Row justify="space-between" align="middle">
              <Col md={16}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
                  <Text style={{ opacity: 0.8, fontWeight: 700 }}>WELCOME BACK, {user?.name?.toUpperCase() || 'USER'}</Text>
                  {customerLocation && (
                    <Button
                      size="small"
                      icon={<EnvironmentOutlined />}
                      onClick={() => setShowLocationModal(true)}
                      style={{ background: 'rgba(255,255,255,0.15)', color: 'white', border: 'none', borderRadius: 8 }}
                    >
                      {customerLocation.sector}, {customerLocation.district} (Change)
                    </Button>
                  )}
                </div>
                <Title level={1} style={{ color: 'white', margin: '8px 0', fontSize: 42 }}>Freshness at your doorstep.</Title>
                <Input size="large" placeholder="Search products..." prefix={<SearchOutlined style={{ color: '#10b981' }} />} value={searchQuery} onChange={e => setSearchQuery(e.target.value)} style={{ height: 56, borderRadius: 16, marginTop: 16 }} />
              </Col>
              <Col md={8} style={{ textAlign: 'right' }}>
                <Badge count={cartItemCount} color="#fbbf24"><Button onClick={() => setShowCartDrawer(true)} style={{ height: 60, borderRadius: 16, background: 'rgba(255,255,255,0.1)', color: 'white', border: '1px solid rgba(255,255,255,0.2)' }}><ShoppingCartOutlined /> {formatPrice(cartTotal)}</Button></Badge>
              </Col>
            </Row>
          </div>

          {/* Mobile App-matched Hero */}
          <div className="md:hidden">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="text-[10px] font-bold tracking-wider uppercase text-white/90 truncate">
                  WELCOME TO BIG SHOP
                </div>
                {customerLocation && (
                  <button
                    type="button"
                    onClick={() => setShowLocationModal(true)}
                    className="mt-1 inline-flex items-center gap-1 bg-black/15 text-white text-[11px] font-medium px-2.5 py-1 rounded-full max-w-full"
                  >
                    <EnvironmentOutlined style={{ fontSize: 11 }} />
                    <span className="truncate">{customerLocation.sector}, {customerLocation.district} (Change)</span>
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowCartDrawer(true)}
                className="shrink-0 inline-flex items-center gap-1.5 bg-white text-[#059669] text-xs font-bold px-3 py-1.5 rounded-full shadow-sm"
              >
                <ShoppingCartOutlined style={{ fontSize: 14 }} />
                <span>{formatPrice(cartTotal)}</span>
              </button>
            </div>

            <h2 className="text-white text-[20px] font-extrabold leading-tight mt-2.5 mb-2.5">
              Freshness at your doorstep.
            </h2>

            <Input
              placeholder="Search products..."
              prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              style={{ height: 40, borderRadius: 12, border: 'none' }}
            />
          </div>
        </div>

        <div className="floating-cart" onClick={() => setShowCartDrawer(true)}>
          <Badge count={cartItemCount} color="#fbbf24"><ShoppingCartOutlined style={{ fontSize: 32, color: 'white' }} /></Badge>
        </div>

        <div className="category-bar-wrap" style={{ marginBottom: 32, overflowX: 'auto', whiteSpace: 'nowrap' }}>
          <Space>
            <div className={`category-tag ${!selectedCategory ? 'category-tag-active' : ''}`} onClick={() => setSelectedCategory('')}>All Items</div>
            {categories.map(c => <div key={c.id} className={`category-tag ${selectedCategory === c.id ? 'category-tag-active' : ''}`} onClick={() => setSelectedCategory(c.id)}>{c.name}</div>)}
          </Space>
        </div>

        {(selectedRetailer || urlRetailerId) ? (
          <div>
            {/* Read-Only Banner for unlinked retailers - with Send Link Request button */}
            {!canBuy && urlRetailerId && (
              <Alert
                message={<Text strong><LockOutlined /> Read-Only Mode - Link Required to Order</Text>}
                description={
                  <Space direction="vertical" style={{ width: '100%' }}>
                    <Text>You are viewing {viewingRetailerInfo?.shopName || 'this retailer'}'s products. To place orders, you must first send a link request and wait for approval.</Text>
                    <Space>
                      <Button
                        type="primary"
                        size="small"
                        icon={<SendOutlined />}
                        style={{ backgroundColor: '#52c41a', borderColor: '#52c41a' }}
                        onClick={() => navigate('/consumer/discover-retailers')}
                      >
                        Send Link Request
                      </Button>
                      <Button size="small" onClick={() => navigate('/consumer/discover-retailers')}>
                        View All Retailers
                      </Button>
                    </Space>
                  </Space>
                }
                type="warning"
                showIcon
                style={{ marginBottom: 16 }}
              />
            )}

            {/* Retailer Info Card */}
            <Card className="shop-retailer-card" style={{ marginBottom: 32, border: canBuy ? '1px solid #10b981' : '1px solid #faad14', background: canBuy ? '#f0fdf4' : '#fffbe6' }}>
              <Row justify="space-between" align="middle" gutter={[8, 8]} wrap={false}>
                <Col flex="1" style={{ minWidth: 0 }}>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar
                      src={selectedRetailer?.image}
                      size={40}
                      icon={<ShopOutlined />}
                      style={{ backgroundColor: canBuy ? '#10b981' : '#faad14', flexShrink: 0 }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-[10px] font-bold uppercase tracking-wide" style={{ color: canBuy ? '#059669' : '#d97706' }}>
                        {canBuy ? 'Linked - Can Order' : 'Not Linked - View Only'}
                      </div>
                      <Text strong className="block truncate text-[13px] md:text-sm">
                        {viewingRetailerInfo?.shopName || selectedRetailer?.name || 'Retailer'}
                      </Text>
                      <div className="text-[11px] text-gray-500 truncate">
                        {viewingRetailerInfo?.address || selectedRetailer?.location}
                      </div>
                    </div>
                  </div>
                </Col>
                <Col style={{ flexShrink: 0 }}>
                  <Space size={4}>
                    {!canBuy && urlRetailerId && (
                      <Button
                        type="primary"
                        size="small"
                        icon={<SendOutlined />}
                        style={{ backgroundColor: '#52c41a', borderColor: '#52c41a' }}
                        onClick={() => navigate('/consumer/discover-retailers')}
                      >
                        Send Link Request
                      </Button>
                    )}
                    {urlRetailerId && (
                      <Button size="small" shape="round" onClick={() => navigate('/consumer/discover-retailers')}>Back to Retailers</Button>
                    )}
                    {!urlRetailerId && (
                      <Button size="small" shape="round" onClick={() => setShowRetailerModal(true)}>Change Store</Button>
                    )}
                  </Space>
                </Col>
              </Row>
            </Card>

            <Title level={3} className="shop-section-title hidden md:block" style={{ marginBottom: 24 }}>{selectedCategory ? categories.find(c => c.id === selectedCategory)?.name : 'Top Picks'}</Title>

            {loadingProducts ? <div style={{ textAlign: 'center', padding: 80 }}><Spin size="large" /></div> : filteredProducts.length === 0 ? <Empty description="No products found" /> : (
              <Row gutter={[24, 24]} className="shop-products-row">
                {filteredProducts.map(p => {
                  // Handle both backend simple format and Medusa variant format
                  let pr: number;
                  let stock: number;

                  if (p.price !== undefined) {
                    // Backend simple format
                    pr = p.price;
                    stock = p.stock || 0;
                  } else if (p.variants && p.variants.length > 0) {
                    // Medusa variant format
                    const v = p.variants[0];
                    pr = v.prices.find(x => x.currency_code.toLowerCase() === 'rwf')?.amount || v.prices[0].amount;
                    stock = v.inventory_quantity;
                  } else {
                    return null; // Skip invalid products
                  }

                  const productName = p.title || p.name || 'Product';
                  const categoryName = p.categories?.[0]?.name || p.category || 'GENERAL';
                  const q = getItemQuantity(p.id);

                  return (
                    <Col xs={12} md={8} lg={6} key={p.id}>
                      <Card
                        className="product-card"
                        cover={
                          <div className="product-card-cover" style={{ height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
                            <img
                              src={p.image || p.thumbnail || 'https://placehold.co/200x200?text=Product'}
                              alt={productName}
                              style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = 'https://placehold.co/200x200?text=No+Image';
                              }}
                            />
                          </div>
                        }
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4, gap: 4 }}>
                          <Text type="secondary" className="truncate" style={{ fontSize: 10, fontWeight: 700 }}>{categoryName}</Text>
                          {stock === 0 ? (
                            <Tag color="red" style={{ margin: 0, fontSize: 9, lineHeight: '16px', padding: '0 4px' }}>OUT OF STOCK</Tag>
                          ) : stock <= 5 ? (
                            <Tag color="orange" style={{ margin: 0, fontSize: 9, lineHeight: '16px', padding: '0 4px' }}>{stock} LEFT</Tag>
                          ) : (
                            <Tag color="default" style={{ margin: 0, fontSize: 9, lineHeight: '16px', padding: '0 4px' }}>{stock} in stock</Tag>
                          )}
                        </div>
                        <Title level={5} className="product-card-title" style={{ margin: '4px 0 12px', height: 44, overflow: 'hidden' }}>{productName}</Title>
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <Text strong className="product-card-price whitespace-nowrap text-base sm:text-lg" style={{ color: '#059669' }}>{formatPrice(pr)}</Text>
                          {canBuy ? (
                            q > 0 ? (
                              <Space size={2} style={{ background: '#f0fdf4', borderRadius: 10, padding: 2 }}>
                                <Button size="small" type="text" icon={<MinusOutlined />} onClick={() => updateQuantity(p.id, q - 1)} />
                                <InputNumber
                                  size="small"
                                  min={0.01}
                                  max={stock}
                                  step={0.25}
                                  value={q}
                                  onChange={(val) => {
                                    if (val !== null) updateQuantity(p.id, val);
                                  }}
                                  style={{ width: 44 }}
                                  precision={2}
                                />
                                <Button size="small" type="text" icon={<PlusOutlined />} onClick={() => {
                                  if (q >= stock) {
                                    message.warning(`Only ${stock} units available in stock.`);
                                    return;
                                  }
                                  updateQuantity(p.id, q + 1);
                                }} disabled={q >= stock} />
                              </Space>
                            ) : (
                              <Button className="product-card-add-btn" type="primary" shape="circle" icon={<PlusOutlined />} onClick={() => handleAddToCart(p)} disabled={stock === 0} />
                            )
                          ) : (
                            <Tooltip title="Link with this retailer to order">
                              <Button shape="circle" size="small" icon={<LockOutlined />} disabled />
                            </Tooltip>
                          )}
                        </div>
                      </Card>
                    </Col>
                  );
                })}
              </Row>
            )}
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: 100, background: 'white', borderRadius: 28 }}>
            <ShopOutlined style={{ fontSize: 64, color: '#10b981', opacity: 0.2, marginBottom: 24 }} />
            <Title level={3}>Choose a Store to Begin</Title>
            <Text type="secondary" style={{ display: 'block', marginBottom: 24 }}>
              Browse available retailers or go to "Find & Link Retailer" to send a link request.
            </Text>
            <Space>
              <Button type="primary" size="large" onClick={() => setShowRetailerModal(true)}>Browse Retailers</Button>
              <Button size="large" onClick={() => navigate('/consumer/discover-retailers')}>Link a Retailer</Button>
            </Space>
          </div>
        )}

        <Modal open={showCheckoutModal} title="Checkout" onCancel={() => !processingPayment && setShowCheckoutModal(false)} footer={null}>
          {paymentSuccess ? <div style={{ textAlign: 'center', padding: 40 }}><CheckCircleOutlined style={{ fontSize: 64, color: '#10b981' }} /><Title level={3}>Success!</Title></div> : (
            <Form layout="vertical" onFinish={handlePaymentSubmit} form={checkoutForm}>
              <Card style={{ marginBottom: 24, background: '#f0fdf4', border: 'none' }}><Text type="secondary">Total</Text><Title level={2} style={{ margin: 0, color: '#10b981' }}>{formatPrice(cartTotal)}</Title></Card>
              <Form.Item label="Payment Method" style={{ marginBottom: 0 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 24 }}>
                  {/* BIG Wallet Group */}
                  <Card
                    size="small"
                    style={{
                      borderColor: paymentCategory === 'big_wallet' ? '#10b981' : '#f0f0f0',
                      background: paymentCategory === 'big_wallet' ? '#f6ffed' : '#ffffff',
                      cursor: 'pointer'
                    }}
                    onClick={() => { setPaymentCategory('big_wallet'); setPaymentSubOption('dashboard'); }}
                  >
                    <Radio checked={paymentCategory === 'big_wallet'}>
                      <Text strong>BIG Wallet</Text>
                    </Radio>
                    {paymentCategory === 'big_wallet' && (
                      <div style={{ paddingLeft: 28, marginTop: 12 }}>
                        <Radio.Group value={paymentSubOption} onChange={e => setPaymentSubOption(e.target.value)}>
                          <Space direction="vertical">
                            <Radio value="dashboard">Dashboard Wallet</Radio>
                            <Radio value="credit">Credit Wallet</Radio>
                          </Space>
                        </Radio.Group>
                      </div>
                    )}
                  </Card>

                  {/* Mobile Money Group */}
                  <Card
                    size="small"
                    style={{
                      borderColor: paymentCategory === 'mobile_money' ? '#10b981' : '#f0f0f0',
                      background: paymentCategory === 'mobile_money' ? '#f6ffed' : '#ffffff',
                      cursor: 'pointer'
                    }}
                    onClick={() => { setPaymentCategory('mobile_money'); setPaymentSubOption('mtn'); }}
                  >
                    <Radio checked={paymentCategory === 'mobile_money'}>
                      <Text strong>Mobile Money</Text>
                    </Radio>
                    {paymentCategory === 'mobile_money' && (
                      <div style={{ paddingLeft: 28, marginTop: 12 }}>
                        <Radio.Group value={paymentSubOption} onChange={e => setPaymentSubOption(e.target.value)}>
                          <Space direction="vertical">
                            <Radio value="mtn">MTN Mobile Money</Radio>
                            <Radio value="airtel">Airtel Money</Radio>
                          </Space>
                        </Radio.Group>
                      </div>
                    )}
                  </Card>
                </div>
              </Form.Item>

              {/* Mobile Money Phone Number Field */}
              {paymentCategory === 'mobile_money' && paymentSubOption && (
                <Form.Item
                  name="mobileNumber"
                  label="Mobile Number"
                  rules={[
                    { required: true, message: 'Please enter your mobile number' },
                    { pattern: /^[0-9]{10}$/, message: 'Please enter a valid 10-digit mobile number' }
                  ]}
                >
                  <Input
                    placeholder="e.g., 0788123456"
                    prefix={<PhoneOutlined />}
                    maxLength={10}
                  />
                </Form.Item>
              )}

              {/* Logic Check: Hide Rewards for Credit Wallet */}
              {!(paymentCategory === 'big_wallet' && paymentSubOption === 'credit') && (
                <div style={{ marginBottom: 24, padding: 16, background: '#f6ffed', borderRadius: 8, border: '1px solid #b7eb8f' }}>
                  <Text type="success" strong><StarFilled /> Earn Gas Rewards!</Text>
                  <Paragraph style={{ margin: '8px 0', fontSize: 13 }}>
                    Earn gas rewards with your eligible purchases. Your rewards will be credited directly to your Gas Reward Wallet.
                  </Paragraph>
                  {gasRewardWalletId ? (
                    <Form.Item
                      name="gasRewardWalletId"
                      label="Gas Reward Wallet ID"
                      style={{ marginBottom: 0 }}
                      extra={<span style={{ fontSize: 12, color: '#6b7280' }}>Auto-filled from your account. This cannot be changed at checkout.</span>}
                    >
                      <Input
                        prefix={<WalletOutlined />}
                        suffix={<LockOutlined style={{ color: '#9ca3af' }} />}
                        readOnly
                        style={{ cursor: 'not-allowed', background: '#f9fafb', color: '#374151', fontWeight: 600 }}
                      />
                    </Form.Item>
                  ) : (
                    <Alert
                      type="warning"
                      showIcon
                      message="No Reward ID Found"
                      description="Your account has no Gas Reward Wallet ID linked. Rewards cannot be credited. Please contact support."
                      style={{ marginTop: 8 }}
                    />
                  )}
                </div>
              )}

              {(paymentCategory === 'big_wallet' && paymentSubOption === 'credit') && (
                <Alert
                  message="No Rewards"
                  description="Purchases made with Credit Wallet are not eligible for gas rewards."
                  type="info"
                  showIcon
                  style={{ marginBottom: 24 }}
                />
              )}

              <Button type="primary" htmlType="submit" block size="large" loading={processingPayment}>Pay Now</Button>
            </Form>
          )}
        </Modal>

        {isMobileView ? (
          <Modal
            open={showCartDrawer}
            onCancel={() => setShowCartDrawer(false)}
            footer={null}
            closable={false}
            centered
            width={360}
            className="mobile-cart-modal"
            styles={{ body: { padding: 0 } }}
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-[18px] font-extrabold text-[#0f172a]">Your Cart</span>
              <button
                type="button"
                onClick={() => setShowCartDrawer(false)}
                aria-label="Close cart"
                className="p-1 rounded-lg bg-transparent border-0 text-[#64748b] hover:text-[#0f172a]"
              >
                <CloseOutlined style={{ fontSize: 18 }} />
              </button>
            </div>

            {cartItems.length === 0 ? (
              <div className="py-8 flex flex-col items-center text-center text-[#94a3b8]">
                <ShoppingCartOutlined style={{ fontSize: 40, color: '#cbd5e1', marginBottom: 8 }} />
                <div className="text-sm">Cart is empty</div>
              </div>
            ) : (
              <>
                <div className="max-h-[340px] overflow-y-auto divide-y divide-[#f1f5f9]">
                  {cartItems.map((item) => {
                    const prod = products.find((p) => p.id === item.productId || String(p.id) === String(item.productId));
                    const availableStock = prod ? (prod.stock !== undefined ? prod.stock : (prod.variants?.[0]?.inventory_quantity || 0)) : 999;
                    return (
                      <div key={item.id} className="flex items-center gap-2.5 py-2.5">
                        {item.image ? (
                          <img src={item.image} alt={item.name} className="w-11 h-11 rounded-md object-cover bg-[#f1f5f9] shrink-0" />
                        ) : (
                          <div className="w-11 h-11 rounded-md bg-[#f1f5f9] flex items-center justify-center shrink-0 text-[#94a3b8]">
                            <ShoppingCartOutlined style={{ fontSize: 18 }} />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="text-[13px] font-bold text-[#0f172a] truncate">{item.name}</div>
                          <div className="text-xs font-bold text-[#059669] mt-0.5">{formatPrice(item.price)}</div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                            className="w-6 h-6 rounded flex items-center justify-center bg-transparent border-0 text-[#0f172a]"
                          >
                            <MinusOutlined style={{ fontSize: 12 }} />
                          </button>
                          <span className="min-w-[18px] text-center text-[13px] font-bold text-[#0f172a]">{item.quantity}</span>
                          <button
                            type="button"
                            disabled={item.quantity >= availableStock}
                            onClick={() => {
                              if (item.quantity >= availableStock) {
                                message.warning(`Only ${availableStock} units available in stock.`);
                                return;
                              }
                              updateQuantity(item.productId, item.quantity + 1);
                            }}
                            className={`w-6 h-6 rounded flex items-center justify-center bg-transparent border-0 text-[#0f172a] ${item.quantity >= availableStock ? 'opacity-35' : ''}`}
                          >
                            <PlusOutlined style={{ fontSize: 12 }} />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeItem(item.productId)}
                            aria-label="Remove item"
                            className="w-7 h-7 rounded-md bg-[#fff1f0] border-0 flex items-center justify-center ml-1"
                          >
                            <DeleteOutlined style={{ fontSize: 14, color: '#ff4d4f' }} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="border-t border-[#f1f5f9] pt-3 mt-1.5">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-medium text-[#64748b]">Total</span>
                    <span className="text-[18px] font-extrabold text-[#0f172a]">{formatPrice(cartTotal)}</span>
                  </div>
                  <button
                    type="button"
                    disabled={!canBuy}
                    onClick={handleProceedToCheckout}
                    className={`w-full py-3 rounded-[10px] border-0 text-white text-sm font-bold ${
                      !canBuy ? 'bg-[#94a3b8] cursor-not-allowed' : 'bg-[#1677ff]'
                    }`}
                  >
                    Checkout
                  </button>
                </div>
              </>
            )}
          </Modal>
        ) : (
          <Drawer title="Your Cart" onClose={() => setShowCartDrawer(false)} open={showCartDrawer} width={380}>
            {cartItems.length === 0 ? <Empty description="Cart is empty" /> : (
              <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                <Space direction="vertical" style={{ flex: 1, overflow: 'auto', width: '100%' }}>
                  {cartItems.map(item => (
                    <Card key={item.id} size="small">
                      <Row align="middle" gutter={12}>
                        <Col span={4}><Avatar src={item.image} shape="square" /></Col>
                        <Col span={9}><Text strong>{item.name}</Text><div>{formatPrice(item.price)}</div></Col>
                        <Col span={8} style={{ textAlign: 'right' }}>
                          <Space align="center" size={2}>
                            <Button
                              size="small"
                              type="text"
                              icon={<MinusOutlined />}
                              onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                              style={{ padding: 0, width: 20, height: 20 }}
                            />
                            <InputNumber
                              size="small"
                              min={1}
                              value={item.quantity}
                              onChange={(val) => {
                                if (val === null || val === undefined || isNaN(val)) return;
                                const rounded = Math.round(val);
                                const prod = products.find(p => p.id === item.productId || String(p.id) === String(item.productId));
                                const availableStock = prod ? (prod.stock !== undefined ? prod.stock : (prod.variants?.[0]?.inventory_quantity || 0)) : 999;
                                if (rounded <= 0) {
                                  removeItem(item.productId);
                                } else if (rounded > availableStock) {
                                  message.warning(`Only ${availableStock} units available in stock.`);
                                  updateQuantity(item.productId, availableStock);
                                } else {
                                  updateQuantity(item.productId, rounded);
                                }
                              }}
                              style={{ width: 40, textAlign: 'center' }}
                              bordered={false}
                              controls={false}
                            />
                            <Button
                              size="small"
                              type="text"
                              icon={<PlusOutlined />}
                              onClick={() => {
                                const prod = products.find(p => p.id === item.productId || String(p.id) === String(item.productId));
                                const availableStock = prod ? (prod.stock !== undefined ? prod.stock : (prod.variants?.[0]?.inventory_quantity || 0)) : 999;
                                if (item.quantity >= availableStock) {
                                  message.warning(`Only ${availableStock} units available in stock.`);
                                  return;
                                }
                                updateQuantity(item.productId, item.quantity + 1);
                              }}
                              style={{ padding: 0, width: 20, height: 20 }}
                            />
                          </Space>
                        </Col>
                        <Col span={3} style={{ textAlign: 'right' }}>
                          <Button
                            type="text"
                            danger
                            icon={<DeleteOutlined />}
                            onClick={() => removeItem(item.productId)}
                          />
                        </Col>
                      </Row>
                    </Card>
                  ))}
                </Space>
                <Divider />
                <div style={{ padding: 16 }}>
                  <Row justify="space-between" style={{ marginBottom: 16 }}><Text>Total</Text><Title level={4} style={{ margin: 0 }}>{formatPrice(cartTotal)}</Title></Row>
                  <Button
                    type="primary"
                    block
                    size="large"
                    onClick={handleProceedToCheckout}
                    disabled={!canBuy}
                  >
                    Checkout
                  </Button>
                </div>
              </div>
            )}
          </Drawer>
        )}
      </div>
    </ConfigProvider>
  );
};
