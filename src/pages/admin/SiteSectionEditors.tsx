import React, { useState, useEffect } from 'react';
import {
  Tabs,
  Card,
  Form,
  Input,
  InputNumber,
  Select,
  Switch,
  Button,
  Space,
  Tag,
  Table,
  Modal,
  Popconfirm,
  Upload,
  Row,
  Col,
  Typography,
  Divider,
  Alert,
  message,
} from 'antd';
import {
  SaveOutlined,
  EyeOutlined,
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  ArrowUpOutlined,
  ArrowDownOutlined,
  UploadOutlined,
  UndoOutlined,
  CheckCircleOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  DASHBOARD_TAB_KEYS,
  DEFAULT_CTA_CONTENT,
  DEFAULT_DASHBOARD_TABS,
  resolveDashboardTabs,
  type DashboardTabConfig,
  type DashboardTabKey,
  type DashboardTabsMap,
} from '../../constants/siteDefaults';

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;
const { Option } = Select;

export interface SiteSectionRecord {
  id?: number;
  sectionKey: string;
  title: string;
  content: any;
  status: 'published' | 'draft' | 'hidden';
  updatedByName?: string | null;
  updatedAt?: string;
}

export interface SiteAuditLogRecord {
  id: number;
  sectionKey: string;
  action: string;
  previousJson?: any;
  newJson?: any;
  adminName?: string | null;
  createdAt: string;
}

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const fileToBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (err) => reject(err);
  });

const isValidImageUrlOrData = (val?: string) => {
  if (!val) return true;
  return (
    val.startsWith('http://') ||
    val.startsWith('https://') ||
    val.startsWith('/') ||
    val.startsWith('data:image/')
  );
};

interface ImageFieldProps {
  label: string;
  value?: string;
  onChange?: (val: string) => void;
}

export const ImageUrlOrUpload: React.FC<ImageFieldProps> = ({ label, value, onChange }) => {
  const [previewError, setPreviewError] = useState(false);

  useEffect(() => {
    setPreviewError(false);
  }, [value]);

  const handleBeforeUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      message.error('Only image files (PNG, JPG, WEBP, SVG, GIF) are allowed');
      return Upload.LIST_IGNORE;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      message.error('Image must be 5 MB or smaller');
      return Upload.LIST_IGNORE;
    }
    try {
      const b64 = await fileToBase64(file);
      onChange?.(b64);
      message.success(`${label} loaded`);
    } catch {
      message.error('Failed to read image file');
    }
    return false;
  };

  return (
    <div>
      <Space.Compact style={{ width: '100%' }}>
        <Input
          value={value || ''}
          onChange={(e) => onChange?.(e.target.value)}
          placeholder="Paste image URL (https://...) or upload a file"
        />
        <Upload accept="image/*" showUploadList={false} beforeUpload={handleBeforeUpload}>
          <Button icon={<UploadOutlined />}>Upload</Button>
        </Upload>
        {value && (
          <Button danger onClick={() => onChange?.('')}>
            Clear
          </Button>
        )}
      </Space.Compact>
      {value && isValidImageUrlOrData(value) && (
        <div style={{ marginTop: 8 }}>
          {previewError ? (
            <Alert
              type="warning"
              showIcon
              message="Image preview unavailable. Check the URL or S3 public read permissions."
            />
          ) : (
            <img
              src={value}
              alt="Preview"
              onError={() => setPreviewError(true)}
              style={{
                maxHeight: 90,
                maxWidth: '100%',
                objectFit: 'contain',
                borderRadius: 6,
                border: '1px solid #f0f0f0',
                padding: 4,
                background: '#fafafa',
              }}
            />
          )}
        </div>
      )}
    </div>
  );
};

const statusColor = (status?: string) => {
  if (status === 'published') return 'green';
  if (status === 'hidden') return 'red';
  return 'orange';
};

interface SectionHeaderBarProps {
  section?: SiteSectionRecord;
  title: string;
  status: 'published' | 'draft' | 'hidden';
  onStatusChange: (status: 'published' | 'draft' | 'hidden') => void;
  onPreview: () => void;
  onSave: (overrideStatus?: 'published' | 'draft' | 'hidden') => void;
  saving?: boolean;
}

const SectionHeaderBar: React.FC<SectionHeaderBarProps> = ({
  section,
  title,
  status,
  onStatusChange,
  onPreview,
  onSave,
  saving,
}) => (
  <Card size="small" style={{ marginBottom: 16, background: '#fafafa' }}>
    <Row align="middle" justify="space-between" gutter={[12, 12]}>
      <Col>
        <Space wrap>
          <Title level={5} style={{ margin: 0 }}>
            {title}
          </Title>
          <Tag color={statusColor(status)}>{status.toUpperCase()}</Tag>
          {section?.updatedAt && (
            <Text type="secondary" style={{ fontSize: 12 }}>
              Last updated: {dayjs(section.updatedAt).format('MMM DD, YYYY HH:mm')}
              {section.updatedByName ? ` by ${section.updatedByName}` : ''}
            </Text>
          )}
        </Space>
      </Col>
      <Col>
        <Space wrap>
          <Select
            value={status}
            onChange={(val) => onStatusChange(val)}
            style={{ width: 150 }}
          >
            <Option value="published">Published (Live)</Option>
            <Option value="draft">Draft (Not Live)</Option>
            <Option value="hidden">Hidden (Removed)</Option>
          </Select>
          <Button icon={<EyeOutlined />} onClick={onPreview}>
            Preview
          </Button>
          <Button onClick={() => onSave('draft')} loading={saving}>
            Save Draft
          </Button>
          <Button
            type="primary"
            icon={<SaveOutlined />}
            onClick={() => onSave(status)}
            loading={saving}
          >
            {status === 'hidden' ? 'Save Hidden' : status === 'draft' ? 'Save as Draft' : 'Save & Publish'}
          </Button>
        </Space>
      </Col>
    </Row>
  </Card>
);

interface SingletonEditorProps {
  sectionKey: 'hero' | 'about' | 'cta' | 'contact';
  section?: SiteSectionRecord;
  saving: boolean;
  onSave: (sectionKey: string, title: string, content: any, status: 'published' | 'draft' | 'hidden') => Promise<void>;
  onPreview: (title: string, content: any, status: string) => void;
}

export const SingletonSectionEditor: React.FC<SingletonEditorProps> = ({
  sectionKey,
  section,
  saving,
  onSave,
  onPreview,
}) => {
  const [form] = Form.useForm();
  const [status, setStatus] = useState<'published' | 'draft' | 'hidden'>('published');

  useEffect(() => {
    const c = section?.content || {};
    setStatus(section?.status || 'published');
    form.resetFields();
    if (sectionKey === 'hero') {
      form.setFieldsValue({
        badge: c.badge || '',
        companyName: c.companyName || '',
        slogan: c.slogan || '',
        introText: c.introText || '',
        primaryCtaLabel: c.primaryCtaLabel || '',
        secondaryCtaLabel: c.secondaryCtaLabel || '',
        backgroundImage: c.backgroundImage || '',
        logoAlt: c.logoAlt || '',
      });
    } else if (sectionKey === 'about') {
      form.setFieldsValue({
        badge: c.badge || '',
        headingPrefix: c.headingPrefix || '',
        headingHighlight: c.headingHighlight || '',
        paragraphs: Array.isArray(c.paragraphs) ? c.paragraphs : [],
        missionQuote: c.missionQuote || '',
        highlights: Array.isArray(c.highlights) ? c.highlights : [],
        imageUrl: c.imageUrl || '',
        imageAlt: c.imageAlt || '',
        badgeNumber: c.badgeNumber || '',
        badgeLabel: c.badgeLabel || '',
      });
    } else if (sectionKey === 'cta') {
      form.setFieldsValue({
        heading: c.heading ?? DEFAULT_CTA_CONTENT.heading,
        subheading: c.subheading ?? DEFAULT_CTA_CONTENT.subheading,
        buttonLabel: c.buttonLabel ?? DEFAULT_CTA_CONTENT.buttonLabel,
        buttonUrl: c.buttonUrl ?? DEFAULT_CTA_CONTENT.buttonUrl,
      });
    } else if (sectionKey === 'contact') {
      form.setFieldsValue({
        companyDescription: c.companyDescription || '',
        slogan: c.slogan || '',
        address: c.address || '',
        email: c.email || '',
        phone: c.phone || '',
        openingHours: c.openingHours || '',
        facebook: c.socialLinks?.facebook || '',
        twitter: c.socialLinks?.twitter || '',
        linkedin: c.socialLinks?.linkedin || '',
        instagram: c.socialLinks?.instagram || '',
        copyright: c.copyright || '',
        privacyPolicyUrl: c.privacyPolicyUrl || '',
        termsOfServiceUrl: c.termsOfServiceUrl || '',
        quickLinks: Array.isArray(c.quickLinks) ? c.quickLinks : [],
      });
    }
  }, [section, sectionKey, form]);

  const buildPayload = (vals: any) => {
    if (sectionKey === 'contact') {
      return {
        companyDescription: vals.companyDescription || '',
        slogan: vals.slogan || '',
        address: vals.address || '',
        email: vals.email || '',
        phone: vals.phone || '',
        openingHours: vals.openingHours || '',
        socialLinks: {
          facebook: vals.facebook || '',
          twitter: vals.twitter || '',
          linkedin: vals.linkedin || '',
          instagram: vals.instagram || '',
        },
        copyright: vals.copyright || '',
        privacyPolicyUrl: vals.privacyPolicyUrl || '',
        termsOfServiceUrl: vals.termsOfServiceUrl || '',
        quickLinks: Array.isArray(vals.quickLinks) ? vals.quickLinks : [],
      };
    }
    return vals;
  };

  const titleLabel =
    sectionKey === 'hero'
      ? 'Home / Hero Section'
      : sectionKey === 'about'
      ? 'About Section'
      : sectionKey === 'cta'
      ? 'Bottom CTA Section'
      : 'Contact & Footer';

  const validateCtaDestination = (
    rawUrl: unknown,
    rawLabel: unknown,
    nextStatus: 'published' | 'draft' | 'hidden'
  ): string | null => {
    const trimmedUrl = String(rawUrl || '').trim();
    const trimmedLabel = String(rawLabel || '').trim();
    if (!trimmedUrl) {
      if (nextStatus === 'published' && trimmedLabel) {
        return 'Button destination is required before publishing when Button Text is set.';
      }
      return null;
    }
    if (trimmedUrl.startsWith('/')) {
      return /\s/.test(trimmedUrl) ? 'Route destination cannot contain spaces.' : null;
    }
    if (trimmedUrl.startsWith('#')) {
      return trimmedUrl.length < 2 || /\s/.test(trimmedUrl)
        ? 'Anchor destination must look like #portals with no spaces.'
        : null;
    }
    if (trimmedUrl.startsWith('http://') || trimmedUrl.startsWith('https://')) {
      try {
        new URL(trimmedUrl);
        return null;
      } catch {
        return 'Enter a valid http:// or https:// URL.';
      }
    }
    return 'Destination must start with /, #, http://, or https://';
  };

  const validateSocialUrl = (rawUrl: unknown, platform: string): string | null => {
    const trimmed = String(rawUrl || '').trim();
    if (!trimmed) return null;
    if (!/^https?:\/\//i.test(trimmed)) {
      return `${platform} URL must start with http:// or https://`;
    }
    try {
      const parsed = new URL(trimmed);
      if (!parsed.hostname || !parsed.hostname.includes('.')) {
        return `Enter a valid ${platform} profile URL.`;
      }
      const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
      const isGenericSocialHost = [
        'facebook.com',
        'fb.com',
        'x.com',
        'twitter.com',
        'linkedin.com',
        'instagram.com',
      ].includes(host);
      const pathSlug = parsed.pathname.replace(/\//g, '').trim();
      if (isGenericSocialHost && !pathSlug) {
        return `Enter your full ${platform} profile/page URL (not just ${host}).`;
      }
      return null;
    } catch {
      return `Enter a valid ${platform} URL.`;
    }
  };

  const handleSave = async (overrideStatus?: 'published' | 'draft' | 'hidden') => {
    const vals = form.getFieldsValue(true);
    const nextStatus = overrideStatus || status;
    if (sectionKey === 'cta') {
      const destError = validateCtaDestination(vals.buttonUrl, vals.buttonLabel, nextStatus);
      if (destError) {
        form.setFields([{ name: 'buttonUrl', errors: [destError] }]);
        message.error(destError);
        return;
      }
      form.setFields([{ name: 'buttonUrl', errors: [] }]);
    }
    if (sectionKey === 'contact') {
      const socialChecks: Array<{ field: string; label: string }> = [
        { field: 'facebook', label: 'Facebook' },
        { field: 'twitter', label: 'X / Twitter' },
        { field: 'linkedin', label: 'LinkedIn' },
        { field: 'instagram', label: 'Instagram' },
      ];
      for (const item of socialChecks) {
        const err = validateSocialUrl(vals[item.field], item.label);
        if (err) {
          form.setFields([{ name: item.field, errors: [err] }]);
          message.error(err);
          return;
        }
        form.setFields([{ name: item.field, errors: [] }]);
      }
    }
    setStatus(nextStatus);
    await onSave(sectionKey, section?.title || titleLabel, buildPayload(vals), nextStatus);
  };

  return (
    <div>
      <SectionHeaderBar
        section={section}
        title={titleLabel}
        status={status}
        onStatusChange={setStatus}
        saving={saving}
        onPreview={() => onPreview(titleLabel, buildPayload(form.getFieldsValue(true)), status)}
        onSave={handleSave}
      />

      <Form form={form} layout="vertical">
        {sectionKey === 'hero' && (
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item name="badge" label="Top Badge Text">
                <Input placeholder="e.g. ADVANCING RWANDA THROUGH INNOVATION & TECHNOLOGY" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="companyName" label="Company Name / Headline">
                <Input placeholder="e.g. Big Innovation Group Ltd" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="slogan" label="Slogan">
                <Input placeholder='e.g. "Smart Living Simplified"' />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="logoAlt" label="Logo / Media Alt Text">
                <Input placeholder="Accessible alt text for logo or hero media" />
              </Form.Item>
            </Col>
            <Col xs={24}>
              <Form.Item name="introText" label="Introductory Text">
                <TextArea rows={3} placeholder="Hero introductory paragraph" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="primaryCtaLabel" label="Primary CTA Button Label">
                <Input placeholder="e.g. Explore Our Services" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="secondaryCtaLabel" label="Secondary CTA Button Label">
                <Input placeholder="e.g. Watch Company Vision" />
              </Form.Item>
            </Col>
            <Col xs={24}>
              <Form.Item name="backgroundImage" label="Hero Background Image (optional)">
                <ImageUrlOrUpload label="Hero Background" />
              </Form.Item>
            </Col>
          </Row>
        )}

        {sectionKey === 'about' && (
          <Row gutter={16}>
            <Col xs={24} md={8}>
              <Form.Item name="badge" label="Section Badge">
                <Input placeholder="e.g. ABOUT US" />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item name="headingPrefix" label="Heading Prefix">
                <Input placeholder="e.g. Empowering Growth Through" />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item name="headingHighlight" label="Heading Highlight">
                <Input placeholder="e.g. Smart Innovation" />
              </Form.Item>
            </Col>
            <Col xs={24}>
              <Form.Item name="missionQuote" label="Mission / Vision Quote">
                <TextArea rows={2} placeholder="Mission quote displayed in highlighted box" />
              </Form.Item>
            </Col>

            <Col xs={24}>
              <Divider titlePlacement="left">Overview Paragraphs</Divider>
              <Form.List name="paragraphs">
                {(fields, { add, remove }) => (
                  <>
                    {fields.map((field, index) => (
                      <div
                        key={field.key}
                        style={{ display: 'flex', alignItems: 'flex-start', gap: 8, marginBottom: 12, width: '100%' }}
                      >
                        <Form.Item
                          name={field.name}
                          style={{ flex: 1, marginBottom: 0 }}
                        >
                          <TextArea
                            autoSize={{ minRows: 3 }}
                            placeholder={`Paragraph ${index + 1}`}
                            style={{ width: '100%', resize: 'vertical' }}
                          />
                        </Form.Item>
                        <Popconfirm title="Remove paragraph?" onConfirm={() => remove(field.name)}>
                          <Button danger icon={<DeleteOutlined />} />
                        </Popconfirm>
                      </div>
                    ))}
                    <Button type="dashed" onClick={() => add('')} icon={<PlusOutlined />}>
                      Add Paragraph
                    </Button>
                  </>
                )}
              </Form.List>
            </Col>

            <Col xs={24}>
              <Divider titlePlacement="left">Key Highlights / Values</Divider>
              <Form.List name="highlights">
                {(fields, { add, remove }) => (
                  <>
                    {fields.map((field) => (
                      <Row key={field.key} gutter={8} align="middle" style={{ marginBottom: 8 }}>
                        <Col xs={8}>
                          <Form.Item name={[field.name, 'value']} style={{ marginBottom: 0 }}>
                            <Input placeholder="Value (e.g. 500+)" />
                          </Form.Item>
                        </Col>
                        <Col xs={13}>
                          <Form.Item name={[field.name, 'label']} style={{ marginBottom: 0 }}>
                            <Input placeholder="Label (e.g. Active Retail Partners)" />
                          </Form.Item>
                        </Col>
                        <Col xs={3}>
                          <Popconfirm title="Remove highlight?" onConfirm={() => remove(field.name)}>
                            <Button danger icon={<DeleteOutlined />} />
                          </Popconfirm>
                        </Col>
                      </Row>
                    ))}
                    <Button type="dashed" onClick={() => add({ value: '', label: '' })} icon={<PlusOutlined />}>
                      Add Highlight
                    </Button>
                  </>
                )}
              </Form.List>
            </Col>

            <Col xs={24} md={12} style={{ marginTop: 16 }}>
              <Form.Item name="imageUrl" label="About Section Image">
                <ImageUrlOrUpload label="About Image" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12} style={{ marginTop: 16 }}>
              <Form.Item name="imageAlt" label="Image Alt Text">
                <Input placeholder="Describe the About image for accessibility" />
              </Form.Item>
              <Row gutter={8}>
                <Col span={12}>
                  <Form.Item name="badgeNumber" label="Floating Badge Number">
                    <Input placeholder="e.g. 10+" />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item name="badgeLabel" label="Floating Badge Label">
                    <Input placeholder="e.g. Years of Impact" />
                  </Form.Item>
                </Col>
              </Row>
            </Col>
          </Row>
        )}

        {sectionKey === 'cta' && (
          <Row gutter={16}>
            <Col xs={24}>
              <Form.Item name="heading" label="CTA Heading">
                <Input placeholder="e.g. Ready to Transform Your Distribution?" />
              </Form.Item>
            </Col>
            <Col xs={24}>
              <Form.Item name="subheading" label="CTA Description">
                <TextArea rows={3} placeholder="Short call-to-action message shown below the heading" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="buttonLabel" label="Button Text">
                <Input placeholder="e.g. Get Started Today" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item
                name="buttonUrl"
                label="Button Target Link / Route"
                rules={[
                  {
                    validator: async (_, value) => {
                      const err = validateCtaDestination(
                        value,
                        form.getFieldValue('buttonLabel'),
                        status
                      );
                      if (err) throw new Error(err);
                    },
                  },
                ]}
              >
                <Input placeholder="e.g. /login?role=wholesaler, #portals, or https://..." />
              </Form.Item>
            </Col>
          </Row>
        )}

        {sectionKey === 'contact' && (
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item name="slogan" label="Footer Slogan">
                <Input placeholder="e.g. Smart Living Simplified" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="openingHours" label="Opening Hours">
                <Input placeholder="e.g. Mon - Fri: 8:00 AM - 6:00 PM" />
              </Form.Item>
            </Col>
            <Col xs={24}>
              <Form.Item name="companyDescription" label="Footer Company Description">
                <TextArea rows={2} />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item name="address" label="Address">
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item name="email" label="Public Email">
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item name="phone" label="Public Phone">
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} md={6}>
              <Form.Item
                name="facebook"
                label="Facebook URL"
                rules={[
                  {
                    validator: async (_, value) => {
                      const err = validateSocialUrl(value, 'Facebook');
                      if (err) throw new Error(err);
                    },
                  },
                ]}
              >
                <Input placeholder="https://facebook.com/yourpage" />
              </Form.Item>
            </Col>
            <Col xs={24} md={6}>
              <Form.Item
                name="twitter"
                label="X / Twitter URL"
                rules={[
                  {
                    validator: async (_, value) => {
                      const err = validateSocialUrl(value, 'X / Twitter');
                      if (err) throw new Error(err);
                    },
                  },
                ]}
              >
                <Input placeholder="https://x.com/yourhandle" />
              </Form.Item>
            </Col>
            <Col xs={24} md={6}>
              <Form.Item
                name="linkedin"
                label="LinkedIn URL"
                rules={[
                  {
                    validator: async (_, value) => {
                      const err = validateSocialUrl(value, 'LinkedIn');
                      if (err) throw new Error(err);
                    },
                  },
                ]}
              >
                <Input placeholder="https://linkedin.com/company/..." />
              </Form.Item>
            </Col>
            <Col xs={24} md={6}>
              <Form.Item
                name="instagram"
                label="Instagram URL"
                rules={[
                  {
                    validator: async (_, value) => {
                      const err = validateSocialUrl(value, 'Instagram');
                      if (err) throw new Error(err);
                    },
                  },
                ]}
              >
                <Input placeholder="https://instagram.com/yourhandle" />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item name="copyright" label="Copyright Text">
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item name="privacyPolicyUrl" label="Privacy Policy URL">
                <Input placeholder="/privacy-policy or https://..." />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item name="termsOfServiceUrl" label="Terms of Service URL">
                <Input placeholder="/terms or https://..." />
              </Form.Item>
            </Col>
            <Col xs={24}>
              <Divider titlePlacement="left">Footer Quick Links</Divider>
              <Form.List name="quickLinks">
                {(fields, { add, remove }) => (
                  <>
                    {fields.map((field) => (
                      <Row key={field.key} gutter={8} align="middle" style={{ marginBottom: 8 }}>
                        <Col xs={9}>
                          <Form.Item name={[field.name, 'label']} style={{ marginBottom: 0 }}>
                            <Input placeholder="Label (e.g. About Us)" />
                          </Form.Item>
                        </Col>
                        <Col xs={12}>
                          <Form.Item name={[field.name, 'href']} style={{ marginBottom: 0 }}>
                            <Input placeholder="Target (#about, /privacy-policy, or https://...)" />
                          </Form.Item>
                        </Col>
                        <Col xs={3}>
                          <Popconfirm title="Remove link?" onConfirm={() => remove(field.name)}>
                            <Button danger icon={<DeleteOutlined />} />
                          </Popconfirm>
                        </Col>
                      </Row>
                    ))}
                    <Button type="dashed" onClick={() => add({ label: '', href: '' })} icon={<PlusOutlined />}>
                      Add Quick Link
                    </Button>
                  </>
                )}
              </Form.List>
            </Col>
          </Row>
        )}
      </Form>
    </div>
  );
};

interface DashboardPreviewEditorProps {
  tabs: DashboardTabsMap;
  onChange: (next: DashboardTabsMap) => void;
}

const DashboardPreviewEditor: React.FC<DashboardPreviewEditorProps> = ({ tabs, onChange }) => {
  const [activeRole, setActiveRole] = useState<DashboardTabKey>('wholesaler');

  const updateTab = (role: DashboardTabKey, patch: Partial<DashboardTabConfig>) => {
    onChange({
      ...tabs,
      [role]: {
        ...tabs[role],
        ...patch,
      },
    });
  };

  const updateArrayRow = <K extends 'salesData' | 'categoryData' | 'activityMetrics' | 'districtData' | 'realtimeData'>(
    role: DashboardTabKey,
    field: K,
    index: number,
    patch: Record<string, any>
  ) => {
    const list = [...(tabs[role][field] as any[])];
    list[index] = { ...list[index], ...patch };
    updateTab(role, { [field]: list } as Partial<DashboardTabConfig>);
  };

  const addArrayRow = (
    role: DashboardTabKey,
    field: 'salesData' | 'categoryData' | 'activityMetrics' | 'districtData' | 'realtimeData',
    newRow: Record<string, any>
  ) => {
    const list = [...(tabs[role][field] as any[]), newRow];
    updateTab(role, { [field]: list } as Partial<DashboardTabConfig>);
  };

  const removeArrayRow = (
    role: DashboardTabKey,
    field: 'salesData' | 'categoryData' | 'activityMetrics' | 'districtData' | 'realtimeData',
    index: number
  ) => {
    const list = (tabs[role][field] as any[]).filter((_, i) => i !== index);
    updateTab(role, { [field]: list } as Partial<DashboardTabConfig>);
  };

  const tab = tabs[activeRole];

  return (
    <Card
      size="small"
      style={{ marginTop: 24, borderColor: '#d9d9d9' }}
      title={
        <Space>
          <span>Dashboard Preview Tabs & Chart Data</span>
          <Tag color="purple">Wholesaler / Retailer / Consumer</Tag>
          <Tag color="gold">Illustrative Data</Tag>
        </Space>
      }
      extra={
        <Popconfirm
          title={`Reset ${tab.label} preview data to defaults?`}
          onConfirm={() => updateTab(activeRole, DEFAULT_DASHBOARD_TABS[activeRole])}
        >
          <Button size="small" icon={<UndoOutlined />}>
            Reset Tab Defaults
          </Button>
        </Popconfirm>
      }
    >
      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 16 }}
        message="Illustrative Preview Data: Edit the illustrative chart values and activity metrics separately for Wholesaler, Retailer, and Consumer (no live customer or business data is exposed). Click 'Save & Publish' above when finished."
      />

      <Tabs
        activeKey={activeRole}
        onChange={(k) => setActiveRole(k as DashboardTabKey)}
        items={DASHBOARD_TAB_KEYS.map((roleKey) => ({
          key: roleKey,
          label: tabs[roleKey].label || roleKey,
          children: (
            <div>
              <Row gutter={12} style={{ marginBottom: 12 }}>
                <Col xs={24} md={6}>
                  <Text strong>Tab Button Label</Text>
                  <Input
                    value={tab.label}
                    onChange={(e) => updateTab(activeRole, { label: e.target.value })}
                    style={{ marginTop: 4 }}
                  />
                </Col>
                <Col xs={24} md={6}>
                  <Text strong>Revenue Card Title</Text>
                  <Input
                    value={tab.revenueTitle}
                    onChange={(e) => updateTab(activeRole, { revenueTitle: e.target.value })}
                    style={{ marginTop: 4 }}
                  />
                </Col>
                <Col xs={24} md={6}>
                  <Text strong>Revenue Subtitle</Text>
                  <Input
                    value={tab.revenueSubtitle}
                    onChange={(e) => updateTab(activeRole, { revenueSubtitle: e.target.value })}
                    style={{ marginTop: 4 }}
                  />
                </Col>
                <Col xs={24} md={6}>
                  <Text strong>Growth Badge</Text>
                  <Input
                    value={tab.growthText}
                    onChange={(e) => updateTab(activeRole, { growthText: e.target.value })}
                    placeholder="e.g. +24.5%"
                    style={{ marginTop: 4 }}
                  />
                </Col>
              </Row>

              <Row gutter={16}>
                {/* 1. Monthly Revenue Chart */}
                <Col xs={24} lg={12} style={{ marginBottom: 16 }}>
                  <Card
                    size="small"
                    title="Monthly Revenue Chart"
                    extra={
                      <Button
                        size="small"
                        icon={<PlusOutlined />}
                        onClick={() => addArrayRow(activeRole, 'salesData', { name: 'Aug', sales: 5000 })}
                      >
                        Add Month
                      </Button>
                    }
                  >
                    {tab.salesData.map((row, idx) => (
                      <Row key={idx} gutter={8} style={{ marginBottom: 6 }} align="middle">
                        <Col span={10}>
                          <Input
                            value={row.name}
                            placeholder="Label (Jan)"
                            onChange={(e) => updateArrayRow(activeRole, 'salesData', idx, { name: e.target.value })}
                          />
                        </Col>
                        <Col span={10}>
                          <InputNumber
                            value={row.sales}
                            style={{ width: '100%' }}
                            onChange={(v) => updateArrayRow(activeRole, 'salesData', idx, { sales: Number(v) || 0 })}
                          />
                        </Col>
                        <Col span={4}>
                          <Button
                            danger
                            size="small"
                            icon={<DeleteOutlined />}
                            disabled={tab.salesData.length <= 1}
                            onClick={() => removeArrayRow(activeRole, 'salesData', idx)}
                          />
                        </Col>
                      </Row>
                    ))}
                  </Card>
                </Col>

                {/* 2. Today's Activity Metrics */}
                <Col xs={24} lg={12} style={{ marginBottom: 16 }}>
                  <Card
                    size="small"
                    title="Activity Card Metrics"
                    extra={
                      <Button
                        size="small"
                        icon={<PlusOutlined />}
                        onClick={() =>
                          addArrayRow(activeRole, 'activityMetrics', { label: 'Metric', value: '0', tone: 'white' })
                        }
                      >
                        Add Metric
                      </Button>
                    }
                  >
                    <div style={{ marginBottom: 8 }}>
                      <Input
                        value={tab.activityTitle}
                        addonBefore="Card Title"
                        onChange={(e) => updateTab(activeRole, { activityTitle: e.target.value })}
                      />
                    </div>
                    {tab.activityMetrics.map((m, idx) => (
                      <Row key={idx} gutter={6} style={{ marginBottom: 6 }} align="middle">
                        <Col span={8}>
                          <Input
                            value={m.label}
                            placeholder="Label"
                            onChange={(e) => updateArrayRow(activeRole, 'activityMetrics', idx, { label: e.target.value })}
                          />
                        </Col>
                        <Col span={7}>
                          <Input
                            value={m.value}
                            placeholder="Value"
                            onChange={(e) => updateArrayRow(activeRole, 'activityMetrics', idx, { value: e.target.value })}
                          />
                        </Col>
                        <Col span={6}>
                          <Select
                            value={m.tone || 'white'}
                            style={{ width: '100%' }}
                            onChange={(val) => updateArrayRow(activeRole, 'activityMetrics', idx, { tone: val })}
                          >
                            <Option value="white">White</Option>
                            <Option value="emerald">Green</Option>
                            <Option value="blue">Blue</Option>
                            <Option value="purple">Purple</Option>
                          </Select>
                        </Col>
                        <Col span={3}>
                          <Button
                            danger
                            size="small"
                            icon={<DeleteOutlined />}
                            disabled={tab.activityMetrics.length <= 1}
                            onClick={() => removeArrayRow(activeRole, 'activityMetrics', idx)}
                          />
                        </Col>
                      </Row>
                    ))}
                  </Card>
                </Col>

                {/* 3. Categories Pie Chart */}
                <Col xs={24} lg={12} style={{ marginBottom: 16 }}>
                  <Card
                    size="small"
                    title="Categories Pie Chart"
                    extra={
                      <Button
                        size="small"
                        icon={<PlusOutlined />}
                        onClick={() =>
                          addArrayRow(activeRole, 'categoryData', { name: 'Other', value: 15, color: '#667eea' })
                        }
                      >
                        Add Category
                      </Button>
                    }
                  >
                    <div style={{ marginBottom: 8 }}>
                      <Input
                        value={tab.categoriesTitle}
                        addonBefore="Card Title"
                        onChange={(e) => updateTab(activeRole, { categoriesTitle: e.target.value })}
                      />
                    </div>
                    {tab.categoryData.map((c, idx) => (
                      <Row key={idx} gutter={6} style={{ marginBottom: 6 }} align="middle">
                        <Col span={9}>
                          <Input
                            value={c.name}
                            placeholder="Category"
                            onChange={(e) => updateArrayRow(activeRole, 'categoryData', idx, { name: e.target.value })}
                          />
                        </Col>
                        <Col span={6}>
                          <InputNumber
                            value={c.value}
                            style={{ width: '100%' }}
                            onChange={(v) => updateArrayRow(activeRole, 'categoryData', idx, { value: Number(v) || 0 })}
                          />
                        </Col>
                        <Col span={6}>
                          <Input
                            value={c.color}
                            placeholder="#667eea"
                            onChange={(e) => updateArrayRow(activeRole, 'categoryData', idx, { color: e.target.value })}
                          />
                        </Col>
                        <Col span={3}>
                          <Button
                            danger
                            size="small"
                            icon={<DeleteOutlined />}
                            disabled={tab.categoryData.length <= 1}
                            onClick={() => removeArrayRow(activeRole, 'categoryData', idx)}
                          />
                        </Col>
                      </Row>
                    ))}
                  </Card>
                </Col>

                {/* 4. Top Districts Bar Chart */}
                <Col xs={24} lg={12} style={{ marginBottom: 16 }}>
                  <Card
                    size="small"
                    title="Top Districts Bar Chart"
                    extra={
                      <Button
                        size="small"
                        icon={<PlusOutlined />}
                        onClick={() => addArrayRow(activeRole, 'districtData', { name: 'District', value: 1000 })}
                      >
                        Add District
                      </Button>
                    }
                  >
                    <div style={{ marginBottom: 8 }}>
                      <Input
                        value={tab.districtsTitle}
                        addonBefore="Card Title"
                        onChange={(e) => updateTab(activeRole, { districtsTitle: e.target.value })}
                      />
                    </div>
                    {tab.districtData.map((d, idx) => (
                      <Row key={idx} gutter={8} style={{ marginBottom: 6 }} align="middle">
                        <Col span={10}>
                          <Input
                            value={d.name}
                            placeholder="District"
                            onChange={(e) => updateArrayRow(activeRole, 'districtData', idx, { name: e.target.value })}
                          />
                        </Col>
                        <Col span={10}>
                          <InputNumber
                            value={d.value}
                            style={{ width: '100%' }}
                            onChange={(v) => updateArrayRow(activeRole, 'districtData', idx, { value: Number(v) || 0 })}
                          />
                        </Col>
                        <Col span={4}>
                          <Button
                            danger
                            size="small"
                            icon={<DeleteOutlined />}
                            disabled={tab.districtData.length <= 1}
                            onClick={() => removeArrayRow(activeRole, 'districtData', idx)}
                          />
                        </Col>
                      </Row>
                    ))}
                  </Card>
                </Col>

                {/* 5. Real-time Transactions Line Chart */}
                <Col xs={24}>
                  <Card
                    size="small"
                    title="Real-time Transactions Line Chart"
                    extra={
                      <Button
                        size="small"
                        icon={<PlusOutlined />}
                        onClick={() => addArrayRow(activeRole, 'realtimeData', { time: '12:00', transactions: 250 })}
                      >
                        Add Point
                      </Button>
                    }
                  >
                    <div style={{ marginBottom: 8, maxWidth: 420 }}>
                      <Input
                        value={tab.realtimeTitle}
                        addonBefore="Card Title"
                        onChange={(e) => updateTab(activeRole, { realtimeTitle: e.target.value })}
                      />
                    </div>
                    <Row gutter={12}>
                      {tab.realtimeData.map((pt, idx) => (
                        <Col xs={24} sm={12} md={8} key={idx} style={{ marginBottom: 6 }}>
                          <Space.Compact style={{ width: '100%' }}>
                            <Input
                              value={pt.time}
                              placeholder="08:00"
                              style={{ width: '42%' }}
                              onChange={(e) => updateArrayRow(activeRole, 'realtimeData', idx, { time: e.target.value })}
                            />
                            <InputNumber
                              value={pt.transactions}
                              style={{ width: '42%' }}
                              onChange={(v) =>
                                updateArrayRow(activeRole, 'realtimeData', idx, { transactions: Number(v) || 0 })
                              }
                            />
                            <Button
                              danger
                              icon={<DeleteOutlined />}
                              disabled={tab.realtimeData.length <= 1}
                              onClick={() => removeArrayRow(activeRole, 'realtimeData', idx)}
                            />
                          </Space.Compact>
                        </Col>
                      ))}
                    </Row>
                  </Card>
                </Col>
              </Row>
            </div>
          ),
        }))}
      />
    </Card>
  );
};

interface ListEditorProps {
  sectionKey: 'services' | 'analytics' | 'projects' | 'partners';
  section?: SiteSectionRecord;
  saving: boolean;
  onSave: (sectionKey: string, title: string, content: any, status: 'published' | 'draft' | 'hidden') => Promise<void>;
  onPreview: (title: string, content: any, status: string) => void;
}

export const ListSectionEditor: React.FC<ListEditorProps> = ({
  sectionKey,
  section,
  saving,
  onSave,
  onPreview,
}) => {
  const [metaForm] = Form.useForm();
  const [itemForm] = Form.useForm();
  const [status, setStatus] = useState<'published' | 'draft' | 'hidden'>('published');
  const [items, setItems] = useState<any[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [dashboardTabs, setDashboardTabs] = useState<DashboardTabsMap>(DEFAULT_DASHBOARD_TABS);

  const listKey = sectionKey === 'analytics' ? 'stats' : 'items';

  useEffect(() => {
    const c = section?.content || {};
    setStatus(section?.status || 'published');
    setItems(Array.isArray(c[listKey]) ? c[listKey] : []);
    if (sectionKey === 'analytics') {
      setDashboardTabs(resolveDashboardTabs(c.dashboardTabs));
    }
    metaForm.setFieldsValue({
      eyebrow: c.eyebrow || '',
      heading: c.heading || '',
      subheading: c.subheading || '',
      showDashboardPreview: c.showDashboardPreview ?? true,
    });
  }, [section, sectionKey, listKey, metaForm]);

  const sectionLabel =
    sectionKey === 'services'
      ? 'Services & Business Solutions'
      : sectionKey === 'analytics'
      ? 'Analytics & Public Stats'
      : sectionKey === 'projects'
      ? 'Projects'
      : 'Partners';

  const buildPayload = (nextItems = items) => {
    const meta = metaForm.getFieldsValue(true);
    return {
      ...(sectionKey === 'projects' || sectionKey === 'partners' ? { eyebrow: meta.eyebrow || '' } : {}),
      heading: meta.heading || '',
      subheading: meta.subheading || '',
      ...(sectionKey === 'analytics'
        ? {
            showDashboardPreview: Boolean(meta.showDashboardPreview),
            dashboardTabs,
          }
        : {}),
      [listKey]: nextItems,
    };
  };

  const persist = async (nextItems = items, overrideStatus?: 'published' | 'draft' | 'hidden') => {
    const nextStatus = overrideStatus || status;
    setStatus(nextStatus);
    await onSave(sectionKey, section?.title || sectionLabel, buildPayload(nextItems), nextStatus);
  };

  const moveItem = async (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= items.length) return;
    const copy = [...items];
    const [removed] = copy.splice(index, 1);
    copy.splice(target, 0, removed);
    const reordered = copy.map((it, idx) => ({ ...it, order: idx + 1 }));
    setItems(reordered);
    await persist(reordered);
  };

  const deleteItem = async (index: number) => {
    const next = items.filter((_, i) => i !== index).map((it, idx) => ({ ...it, order: idx + 1 }));
    setItems(next);
    await persist(next);
  };

  const openItemModal = (item: any = null, index: number | null = null) => {
    setEditingIndex(index);
    itemForm.resetFields();
    if (item) {
      itemForm.setFieldsValue(item);
    } else if (sectionKey === 'services') {
      itemForm.setFieldsValue({ icon: 'fire', gradient: 'linear-gradient(135deg, #2563eb, #1d4ed8)' });
    } else if (sectionKey === 'analytics') {
      itemForm.setFieldsValue({ visible: true, value: 0 });
    } else if (sectionKey === 'projects') {
      itemForm.setFieldsValue({ status: 'Active' });
    }
    setModalOpen(true);
  };

  const saveItem = async (vals: any) => {
    const next = [...items];
    if (editingIndex !== null) {
      next[editingIndex] = { ...next[editingIndex], ...vals };
    } else {
      next.push({
        id: `${sectionKey}-${Date.now()}`,
        ...vals,
        order: next.length + 1,
      });
    }
    setItems(next);
    setModalOpen(false);
    await persist(next);
  };

  const columns: any[] = [
    {
      title: '#',
      width: 60,
      render: (_: any, __: any, idx: number) => idx + 1,
    },
  ];

  if (sectionKey === 'services') {
    columns.push(
      { title: 'Title', dataIndex: 'title', render: (t: string) => <strong>{t}</strong> },
      { title: 'Icon', dataIndex: 'icon', width: 100, render: (v: string) => <Tag>{v}</Tag> },
      { title: 'Description', dataIndex: 'description', ellipsis: true },
      { title: 'Link', dataIndex: 'link', width: 150, ellipsis: true }
    );
  } else if (sectionKey === 'analytics') {
    columns.push(
      { title: 'Label', dataIndex: 'label', render: (t: string) => <strong>{t}</strong> },
      {
        title: 'Display Value',
        render: (_: any, r: any) => `${r.prefix || ''}${r.value ?? 0}${r.suffix || ''}`,
      },
      {
        title: 'Visible',
        dataIndex: 'visible',
        width: 100,
        render: (v: boolean) => <Tag color={v !== false ? 'green' : 'default'}>{v !== false ? 'YES' : 'HIDDEN'}</Tag>,
      }
    );
  } else if (sectionKey === 'projects') {
    columns.push(
      {
        title: 'Image',
        dataIndex: 'image',
        width: 75,
        render: (url: string, r: any) =>
          url ? <img src={url} alt={r.imageAlt || r.title} style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 4 }} /> : '-',
      },
      { title: 'Title', dataIndex: 'title', render: (t: string) => <strong>{t}</strong> },
      { title: 'Status', dataIndex: 'status', width: 110, render: (s: string) => <Tag color="blue">{s}</Tag> },
      { title: 'Date', dataIndex: 'date', width: 110 }
    );
  } else if (sectionKey === 'partners') {
    columns.push(
      {
        title: 'Logo',
        dataIndex: 'logo',
        width: 75,
        render: (url: string, r: any) =>
          url ? <img src={url} alt={r.logoAlt || r.name} style={{ width: 48, height: 48, objectFit: 'contain', borderRadius: 4 }} /> : '-',
      },
      { title: 'Name', dataIndex: 'name', render: (t: string) => <strong>{t}</strong> },
      { title: 'Category', dataIndex: 'category', width: 160 },
      { title: 'Website', dataIndex: 'website', ellipsis: true }
    );
  }

  columns.push({
    title: 'Actions',
    width: 180,
    render: (_: any, record: any, index: number) => (
      <Space size="small">
        <Button size="small" icon={<ArrowUpOutlined />} disabled={index === 0} onClick={() => moveItem(index, -1)} />
        <Button size="small" icon={<ArrowDownOutlined />} disabled={index === items.length - 1} onClick={() => moveItem(index, 1)} />
        <Button size="small" icon={<EditOutlined />} onClick={() => openItemModal(record, index)} />
        <Popconfirm title="Delete this item?" onConfirm={() => deleteItem(index)}>
          <Button size="small" danger icon={<DeleteOutlined />} />
        </Popconfirm>
      </Space>
    ),
  });

  return (
    <div>
      <SectionHeaderBar
        section={section}
        title={sectionLabel}
        status={status}
        onStatusChange={setStatus}
        saving={saving}
        onPreview={() => onPreview(sectionLabel, buildPayload(items), status)}
        onSave={(st) => persist(items, st)}
      />

      <Form form={metaForm} layout="vertical">
        <Row gutter={16}>
          {(sectionKey === 'projects' || sectionKey === 'partners') && (
            <Col xs={24} md={8}>
              <Form.Item name="eyebrow" label="Section Eyebrow">
                <Input placeholder="e.g. OUR PROJECTS" />
              </Form.Item>
            </Col>
          )}
          <Col xs={24} md={sectionKey === 'projects' || sectionKey === 'partners' ? 8 : 12}>
            <Form.Item name="heading" label="Section Heading">
              <Input />
            </Form.Item>
          </Col>
          <Col xs={24} md={sectionKey === 'projects' || sectionKey === 'partners' ? 8 : 12}>
            <Form.Item name="subheading" label="Section Subheading">
              <Input />
            </Form.Item>
          </Col>
          {sectionKey === 'analytics' && (
            <Col xs={24}>
              <Form.Item name="showDashboardPreview" label="Show Platform Dashboard Preview Card" valuePropName="checked">
                <Switch />
              </Form.Item>
            </Col>
          )}
        </Row>
      </Form>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <Text strong>Items ({items.length})</Text>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => openItemModal(null, null)}>
          Add {sectionKey === 'analytics' ? 'Stat' : sectionKey.slice(0, -1)}
        </Button>
      </div>

      <Table
        columns={columns}
        dataSource={items}
        rowKey={(r, idx) => r.id || `${sectionKey}-${idx}`}
        pagination={false}
        size="small"
      />

      {sectionKey === 'analytics' && (
        <DashboardPreviewEditor tabs={dashboardTabs} onChange={setDashboardTabs} />
      )}

      <Modal
        title={editingIndex !== null ? 'Edit Item' : 'Add Item'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        footer={null}
        width={640}
      >
        <Form form={itemForm} layout="vertical" onFinish={saveItem}>
          {sectionKey === 'services' && (
            <>
              <Form.Item name="title" label="Service Title" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
              <Form.Item name="description" label="Description" rules={[{ required: true }]}>
                <TextArea rows={3} />
              </Form.Item>
              <Row gutter={12}>
                <Col span={12}>
                  <Form.Item name="icon" label="Icon">
                    <Select>
                      <Option value="fire">Fire / LPG</Option>
                      <Option value="gift">Gift / Rewards</Option>
                      <Option value="team">Team / Network</Option>
                      <Option value="chart">Chart / Analytics</Option>
                      <Option value="wallet">Wallet / Payments</Option>
                      <Option value="shield">Shield / Security</Option>
                    </Select>
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item name="link" label="Optional Link">
                    <Input placeholder="/services/... or https://..." />
                  </Form.Item>
                </Col>
              </Row>
              <Form.Item name="gradient" label="Icon Gradient CSS">
                <Input placeholder="linear-gradient(135deg, #2563eb, #1d4ed8)" />
              </Form.Item>
            </>
          )}

          {sectionKey === 'analytics' && (
            <>
              <Form.Item name="label" label="Statistic Label" rules={[{ required: true }]}>
                <Input placeholder="e.g. Active Consumers" />
              </Form.Item>
              <Row gutter={12}>
                <Col span={8}>
                  <Form.Item name="prefix" label="Prefix">
                    <Input placeholder="e.g. $" />
                  </Form.Item>
                </Col>
                <Col span={8}>
                  <Form.Item name="value" label="Numeric Value" rules={[{ required: true }]}>
                    <InputNumber style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
                <Col span={8}>
                  <Form.Item name="suffix" label="Suffix">
                    <Input placeholder="e.g. +" />
                  </Form.Item>
                </Col>
              </Row>
              <Form.Item name="visible" label="Visible on Public Homepage" valuePropName="checked">
                <Switch />
              </Form.Item>
            </>
          )}

          {sectionKey === 'projects' && (
            <>
              <Form.Item name="title" label="Project Title" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
              <Form.Item name="summary" label="Short Summary" rules={[{ required: true }]}>
                <TextArea rows={2} />
              </Form.Item>
              <Form.Item name="description" label="Detailed Description">
                <TextArea rows={3} />
              </Form.Item>
              <Row gutter={12}>
                <Col span={12}>
                  <Form.Item name="status" label="Project Status">
                    <Select>
                      <Option value="Active">Active</Option>
                      <Option value="Ongoing">Ongoing</Option>
                      <Option value="Completed">Completed</Option>
                      <Option value="Planned">Planned</Option>
                    </Select>
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item name="date" label="Date / Year">
                    <Input placeholder="e.g. 2026" />
                  </Form.Item>
                </Col>
              </Row>
              <Form.Item name="image" label="Project Image">
                <ImageUrlOrUpload label="Project Image" />
              </Form.Item>
              <Row gutter={12}>
                <Col span={12}>
                  <Form.Item name="imageAlt" label="Image Alt Text">
                    <Input />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item name="link" label="Optional External Link">
                    <Input placeholder="https://..." />
                  </Form.Item>
                </Col>
              </Row>
            </>
          )}

          {sectionKey === 'partners' && (
            <>
              <Form.Item name="name" label="Partner Name" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
              <Form.Item name="category" label="Category / Role">
                <Input placeholder="e.g. Energy & LPG Infrastructure" />
              </Form.Item>
              <Form.Item name="description" label="Description">
                <TextArea rows={2} />
              </Form.Item>
              <Form.Item name="logo" label="Partner Logo">
                <ImageUrlOrUpload label="Partner Logo" />
              </Form.Item>
              <Row gutter={12}>
                <Col span={12}>
                  <Form.Item name="logoAlt" label="Logo Alt Text">
                    <Input />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item
                    name="website"
                    label="Website Link"
                    rules={[
                      {
                        validator: async (_, value) => {
                          const trimmed = String(value || '').trim();
                          if (!trimmed) return;
                          if (!/^https?:\/\//i.test(trimmed)) {
                            throw new Error('Website URL must start with http:// or https://');
                          }
                          try {
                            const parsed = new URL(trimmed);
                            if (!parsed.hostname || !parsed.hostname.includes('.')) {
                              throw new Error('Enter a valid website domain (e.g. https://example.com)');
                            }
                          } catch {
                            throw new Error('Enter a valid URL (e.g. https://example.com)');
                          }
                        },
                      },
                    ]}
                  >
                    <Input placeholder="https://..." />
                  </Form.Item>
                </Col>
              </Row>
            </>
          )}

          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Space>
              <Button onClick={() => setModalOpen(false)}>Cancel</Button>
              <Button type="primary" htmlType="submit" icon={<CheckCircleOutlined />}>
                Save Item
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export const SectionPreviewModal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  status: string;
  content: any;
}> = ({ open, onClose, title, status, content }) => (
  <Modal
    title={
      <Space>
        <span>Preview: {title}</span>
        <Tag color={statusColor(status)}>{status.toUpperCase()}</Tag>
      </Space>
    }
    open={open}
    onCancel={onClose}
    footer={<Button onClick={onClose}>Close Preview</Button>}
    width={720}
  >
    {status !== 'published' && (
      <Alert
        type="warning"
        showIcon
        message={`This section is currently ${status.toUpperCase()} and will NOT be visible on the public website until published.`}
        style={{ marginBottom: 16 }}
      />
    )}
    <Card size="small" style={{ background: '#f8fafc' }}>
      {content?.badge && <Tag color="blue">{content.badge}</Tag>}
      {content?.eyebrow && <Tag color="purple">{content.eyebrow}</Tag>}
      {(content?.companyName || content?.heading) && (
        <Title level={4} style={{ marginTop: 8 }}>
          {content.companyName || content.heading}
        </Title>
      )}
      {content?.headingPrefix && (
        <Title level={4} style={{ marginTop: 8 }}>
          {content.headingPrefix} <span style={{ color: '#2563eb' }}>{content.headingHighlight}</span>
        </Title>
      )}
      {(content?.slogan || content?.subheading) && (
        <Paragraph italic>{content.slogan || content.subheading}</Paragraph>
      )}
      {content?.introText && <Paragraph>{content.introText}</Paragraph>}
      {Array.isArray(content?.paragraphs) &&
        content.paragraphs.map((p: string, idx: number) => <Paragraph key={idx}>{p}</Paragraph>)}
      {Array.isArray(content?.items) && (
        <Row gutter={[12, 12]}>
          {content.items.map((item: any, idx: number) => (
            <Col span={12} key={idx}>
              <Card size="small">
                <strong>{item.title || item.name}</strong>
                {(item.description || item.summary) && (
                  <Paragraph type="secondary" ellipsis={{ rows: 2 }} style={{ marginBottom: 0 }}>
                    {item.description || item.summary}
                  </Paragraph>
                )}
              </Card>
            </Col>
          ))}
        </Row>
      )}
      {Array.isArray(content?.stats) && (
        <Row gutter={[12, 12]}>
          {content.stats
            .filter((s: any) => s.visible !== false)
            .map((s: any, idx: number) => (
              <Col span={8} key={idx}>
                <Card size="small">
                  <Title level={4} style={{ margin: 0 }}>
                    {s.prefix}
                    {s.value}
                    {s.suffix}
                  </Title>
                  <Text type="secondary">{s.label}</Text>
                </Card>
              </Col>
            ))}
        </Row>
      )}
      {content?.buttonLabel && (
        <div style={{ marginTop: 8 }}>
          <Tag color="blue">Button: {content.buttonLabel}</Tag>
          {content.buttonUrl && <Text type="secondary">→ {content.buttonUrl}</Text>}
        </div>
      )}
      {content?.dashboardTabs && (
        <div style={{ marginTop: 12 }}>
          <Text strong>Dashboard Preview Tabs: </Text>
          {DASHBOARD_TAB_KEYS.map((k) => (
            <Tag key={k} color="purple">
              {content.dashboardTabs[k]?.label || k} ({content.dashboardTabs[k]?.growthText || ''})
            </Tag>
          ))}
        </div>
      )}
      {content?.address && (
        <div style={{ marginTop: 12 }}>
          <Text>Address: {content.address}</Text> | <Text>Email: {content.email}</Text> |{' '}
          <Text>Phone: {content.phone}</Text>
        </div>
      )}
    </Card>
  </Modal>
);

export const AuditHistoryTab: React.FC<{
  logs: SiteAuditLogRecord[];
  onRestore: (sectionKey: string, logId: number) => Promise<void>;
}> = ({ logs, onRestore }) => {
  const columns = [
    {
      title: 'Date & Time',
      dataIndex: 'createdAt',
      width: 180,
      render: (d: string) => dayjs(d).format('MMM DD, YYYY HH:mm:ss'),
    },
    {
      title: 'Section',
      dataIndex: 'sectionKey',
      width: 120,
      render: (k: string) => <Tag color="blue">{k.toUpperCase()}</Tag>,
    },
    {
      title: 'Action',
      dataIndex: 'action',
      width: 110,
      render: (a: string) => <Tag color={a === 'restore' ? 'purple' : 'green'}>{a.toUpperCase()}</Tag>,
    },
    {
      title: 'Administrator',
      dataIndex: 'adminName',
      render: (name: string) => name || 'Admin',
    },
    {
      title: 'Restore',
      width: 140,
      render: (_: any, record: SiteAuditLogRecord) =>
        record.previousJson ? (
          <Popconfirm
            title={`Restore ${record.sectionKey} to state before this change?`}
            onConfirm={() => onRestore(record.sectionKey, record.id)}
            okText="Restore"
          >
            <Button size="small" icon={<UndoOutlined />}>
              Restore
            </Button>
          </Popconfirm>
        ) : (
          <Text type="secondary">Initial</Text>
        ),
    },
  ];

  return (
    <Table
      columns={columns}
      dataSource={logs}
      rowKey="id"
      pagination={{ pageSize: 12 }}
      size="small"
    />
  );
};
