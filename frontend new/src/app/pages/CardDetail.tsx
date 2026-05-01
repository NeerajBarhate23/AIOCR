import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router';
import { useAppContext } from '../context/AppContext';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Label } from '../components/ui/Label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/Card';
import { 
  ArrowLeft, Edit2, Trash2, Mail, Phone, Globe, MapPin, 
  Building2, Linkedin, Download, Sparkles, AlertCircle, RefreshCw, Loader2 
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { EnrichmentStatus, Contact, EnrichedDataBlock } from '../types';
import { toast } from 'sonner';
import { cn } from '../components/ui/Button';
import { resolveMediaUrl } from '../lib/api';

export default function CardDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { contacts, updateContact, deleteContact, enrichContact } = useAppContext();
  
  const [contact, setContact] = useState<Contact | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isEnriching, setIsEnriching] = useState(false);
  const [formData, setFormData] = useState<Partial<Contact>>({});

  useEffect(() => {
    const found = contacts.find(c => c.id === id);
    if (found) {
      setContact(found);
      setFormData(found);
    } else {
      navigate('/');
      toast.error('Contact not found');
    }
  }, [id, contacts, navigate]);

  if (!contact) return null;

  const handleEditToggle = () => {
    setIsEditing(!isEditing);
    if (!isEditing) {
      setFormData(contact); // Reset form data on enter edit mode
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await updateContact(contact.id, formData);
      setIsEditing(false);
    } catch (err) {
      toast.error('Failed to update contact');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (window.confirm('Are you sure you want to delete this contact?')) {
      await deleteContact(contact.id);
      navigate('/');
    }
  };

  const handleEnrich = async () => {
    setIsEnriching(true);
    try {
      await enrichContact(contact.id, 'all');
    } catch (err) {
      toast.error('Enrichment failed');
    } finally {
      setIsEnriching(false);
    }
  };

  const handleExport = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(contact, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href",     dataStr);
    downloadAnchorNode.setAttribute("download", `${contact.name.replace(/\s+/g, '_')}_contact.json`);
    document.body.appendChild(downloadAnchorNode); // required for firefox
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
    toast.success('Contact exported as JSON');
  };

  const isEnrichmentPending = Object.values(contact.enriched_data || {}).some((block) => block?.status === 'pending');
  const enrichBlocks = getEnrichmentBlocks(contact.enriched_data);

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      {/* Header Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Link to="/">
          <Button variant="ghost" className="pl-0 text-slate-500 hover:text-slate-900 gap-2">
            <ArrowLeft className="h-4 w-4" /> Back to Dashboard
          </Button>
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleExport} className="gap-2">
            <Download className="h-4 w-4" /> Export
          </Button>
          {isEditing ? (
            <>
              <Button variant="ghost" size="sm" onClick={handleEditToggle} disabled={isSaving}>Cancel</Button>
              <Button size="sm" onClick={handleSave} isLoading={isSaving} className="bg-indigo-600 hover:bg-indigo-700">Save Changes</Button>
            </>
          ) : (
            <>
              <Button variant="outline" size="sm" onClick={handleEditToggle} className="gap-2">
                <Edit2 className="h-4 w-4" /> Edit
              </Button>
              <Button variant="destructive" size="sm" onClick={handleDelete} className="gap-2">
                <Trash2 className="h-4 w-4" /> Delete
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Left Column: Contact Info */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="overflow-hidden">
            <div className="bg-gradient-to-r from-indigo-500 to-purple-600 h-24 sm:h-32 relative">
               {contact.image_path && (
                  <div className="absolute right-6 -bottom-12 h-24 w-40 rounded-lg border-4 border-white shadow-lg overflow-hidden bg-white hidden sm:block">
                  <img src={resolveMediaUrl(contact.image_path)} alt="Scanned card" className="w-full h-full object-cover" />
                  </div>
               )}
            </div>
            
            <CardContent className="pt-6 sm:pt-8 px-6 pb-8">
              <AnimatePresence mode="wait">
                {isEditing ? (
                  <motion.div
                    key="edit"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="space-y-4"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="name">Full Name</Label>
                        <Input id="name" name="name" value={formData.name || ''} onChange={handleChange} />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="designation">Job Title</Label>
                        <Input id="designation" name="designation" value={formData.designation || ''} onChange={handleChange} />
                      </div>
                      <div className="space-y-2 sm:col-span-2">
                        <Label htmlFor="company">Company</Label>
                        <Input id="company" name="company" value={formData.company || ''} onChange={handleChange} />
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="view"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    <h1 className="text-3xl font-bold text-slate-900">{contact.name}</h1>
                    <div className="flex items-center gap-2 mt-2 text-lg text-slate-600">
                      <span>{contact.designation}</span>
                      {contact.designation && contact.company && <span>at</span>}
                      <span className="font-semibold text-slate-800">{contact.company}</span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-6 border-t border-slate-100 pt-8">
                <ContactField
                  icon={<Mail className="h-5 w-5 text-slate-400" />}
                  label="Email"
                  name="email"
                  value={contact.email}
                  isEditing={isEditing}
                  formData={formData}
                  onChange={handleChange}
                  type="email"
                />
                <ContactField
                  icon={<Phone className="h-5 w-5 text-slate-400" />}
                  label="Phone"
                  name="phone"
                  value={contact.phone}
                  isEditing={isEditing}
                  formData={formData}
                  onChange={handleChange}
                  type="tel"
                />
                <ContactField
                  icon={<Globe className="h-5 w-5 text-slate-400" />}
                  label="Website"
                  name="website"
                  value={contact.website}
                  isEditing={isEditing}
                  formData={formData}
                  onChange={handleChange}
                  type="url"
                />
                <ContactField
                  icon={<MapPin className="h-5 w-5 text-slate-400" />}
                  label="Address"
                  name="address"
                  value={contact.address}
                  isEditing={isEditing}
                  formData={formData}
                  onChange={handleChange}
                />
              </div>
            </CardContent>
          </Card>

          {/* Scanned Image (Mobile only if header version is hidden) */}
          {contact.image_path && (
            <Card className="sm:hidden">
               <CardHeader className="pb-3">
                  <CardTitle className="text-sm">Original Card</CardTitle>
               </CardHeader>
               <CardContent>
                <img src={resolveMediaUrl(contact.image_path)} alt="Scanned card" className="w-full rounded-md border border-slate-200" />
               </CardContent>
            </Card>
          )}
        </div>

        {/* Right Column: Enrichment Panel */}
        <div className="space-y-6">
          <Card className="border-indigo-100 shadow-sm bg-indigo-50/30">
            <CardHeader className="pb-4">
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2 text-indigo-900">
                    <Sparkles className="h-5 w-5 text-indigo-600" />
                    Data Enrichment
                  </CardTitle>
                  <CardDescription className="text-indigo-700/70 mt-1">
                    Automatically find missing details about {contact.company || 'this company'}.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button 
                onClick={handleEnrich} 
                disabled={isEnriching || isEnrichmentPending}
                className="w-full bg-indigo-600 hover:bg-indigo-700 gap-2 shadow-md shadow-indigo-200"
              >
                {isEnriching || isEnrichmentPending ? (
                  <><Loader2 className="h-4 w-4 animate-spin" /> Enriching Data...</>
                ) : (
                  <><RefreshCw className="h-4 w-4" /> Run Enrichment Analysis</>
                )}
              </Button>

              <div className="space-y-3 pt-4">
                {enrichBlocks.map((block) => (
                  <EnrichmentBlock
                    key={block.key}
                    title={block.title}
                    icon={block.icon}
                    data={block.data}
                    fields={block.fields}
                  />
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function ContactField({ 
  icon, label, name, value, isEditing, formData, onChange, type = "text" 
}: { 
  icon: React.ReactNode, label: string, name: string, value: string, 
  isEditing: boolean, formData: any, onChange: (e: any) => void, type?: string
}) {
  return (
    <div className="flex gap-4">
      <div className="mt-1">{icon}</div>
      <div className="flex-1">
        <p className="text-sm font-medium text-slate-500 mb-1">{label}</p>
        {isEditing ? (
          <Input 
            name={name} 
            type={type} 
            value={formData[name] || ''} 
            onChange={onChange} 
            className="h-8 text-sm" 
          />
        ) : (
          <p className="text-slate-900 break-all">{value || <span className="text-slate-400 italic">Not provided</span>}</p>
        )}
      </div>
    </div>
  );
}

function EnrichmentBlock({ 
  title, icon, data, fields 
}: { 
  title: string, icon: React.ReactNode, data?: EnrichedDataBlock, 
  fields: {key: string, label: string, isLink?: boolean}[]
}) {
  const status = data?.status || 'none';
  
  return (
    <div className="rounded-lg border border-white/60 bg-white shadow-sm overflow-hidden">
      <div className="flex items-center justify-between p-3 border-b border-slate-50 bg-slate-50/50">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
          <span className="text-indigo-500">{icon}</span>
          {title}
        </div>
        <StatusBadge status={status} />
      </div>
      
      <div className="p-3">
        {status === 'pending' && (
          <div className="flex items-center justify-center py-4 space-x-2 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-indigo-500" />
            <span>Searching databases...</span>
          </div>
        )}
        
        {status === 'failed' && (
          <div className="flex flex-col items-center justify-center py-3 text-center text-sm text-slate-500">
            <AlertCircle className="h-5 w-5 text-rose-400 mb-1" />
            <p>No matches found in our database.</p>
          </div>
        )}
        
        {(status === 'none' || status === 'skipped') && (
          <div className="py-3 text-center text-sm text-slate-400">
            <p>Not yet enriched. Run analysis to find data.</p>
          </div>
        )}
        
        {status === 'success' && data?.data && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="space-y-2 text-sm"
          >
            {fields.map(({ key, label, isLink }) => {
              const val = data.data?.[key];
              if (!val) return null;
              return (
                <div key={key} className="flex justify-between items-start gap-4 py-1 border-b border-slate-100 last:border-0 last:pb-0">
                  <span className="text-slate-500 shrink-0">{label}</span>
                  {isLink ? (
                    <a href={`https://${val}`} target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline text-right truncate">
                      {val}
                    </a>
                  ) : (
                    <span className="text-slate-900 text-right font-medium">{val}</span>
                  )}
                </div>
              );
            })}
            {Object.keys(data.data).length === 0 && (
              <span className="text-slate-400 italic">Partial data found, but fields missing.</span>
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: EnrichmentStatus }) {
  if (status === 'none') return <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">Idle</span>;
  
  return (
    <div className={cn(
      "text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full inline-flex items-center gap-1.5 shadow-sm",
      {
        'bg-emerald-100 text-emerald-700 border border-emerald-200': status === 'success',
        'bg-amber-100 text-amber-700 border border-amber-200': status === 'pending',
        'bg-rose-100 text-rose-700 border border-rose-200': status === 'failed',
        'bg-slate-100 text-slate-600 border border-slate-200': status === 'skipped',
      }
    )}>
      {status === 'pending' && <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />}
      {status === 'success' && <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
      {status === 'failed' && <div className="w-1.5 h-1.5 rounded-full bg-rose-500" />}
      {status}
    </div>
  );
}

function getEnrichmentBlocks(enrichedData: Record<string, EnrichedDataBlock> | undefined) {
  return [
    {
      key: 'company',
      title: 'Company Intelligence',
      icon: <Building2 className="h-4 w-4" />,
      data: enrichedData?.company,
      fields: [
        { key: 'title', label: 'Title' },
        { key: 'description', label: 'Description' },
      ],
    },
    {
      key: 'website_meta',
      title: 'Website Metadata',
      icon: <Globe className="h-4 w-4" />,
      data: enrichedData?.website_meta,
      fields: [
        { key: 'og_title', label: 'OG Title' },
        { key: 'og_description', label: 'OG Description' },
        { key: 'og_image', label: 'OG Image', isLink: true },
        { key: 'favicon', label: 'Favicon', isLink: true },
      ],
    },
    {
      key: 'email_analysis',
      title: 'Email Analysis',
      icon: <Mail className="h-4 w-4" />,
      data: enrichedData?.email_analysis,
      fields: [
        { key: 'domain', label: 'Domain' },
        { key: 'provider_type', label: 'Provider Type' },
      ],
    },
    {
      key: 'social',
      title: 'Social Profiles',
      icon: <Linkedin className="h-4 w-4" />,
      data: enrichedData?.social,
      fields: [
        { key: 'linkedin', label: 'LinkedIn', isLink: true },
        { key: 'twitter', label: 'Twitter', isLink: true },
        { key: 'facebook', label: 'Facebook', isLink: true },
        { key: 'instagram', label: 'Instagram', isLink: true },
      ],
    },
    {
      key: 'jobs',
      title: 'Career Signals',
      icon: <RefreshCw className="h-4 w-4" />,
      data: enrichedData?.jobs,
      fields: [
        { key: 'careers_url', label: 'Careers URL', isLink: true },
        { key: 'page_title', label: 'Page Title' },
      ],
    },
    {
      key: 'company_deep_profile',
      title: 'Deep Company Profile',
      icon: <Sparkles className="h-4 w-4" />,
      data: enrichedData?.company_deep_profile,
      fields: [
        { key: 'legal_name', label: 'Legal Name' },
        { key: 'jurisdiction', label: 'Jurisdiction' },
        { key: 'company_type', label: 'Company Type' },
        { key: 'ticker', label: 'Ticker' },
        { key: 'industry', label: 'Industry' },
      ],
    },
    {
      key: 'hiring_trends',
      title: 'Hiring Trends',
      icon: <Loader2 className="h-4 w-4" />,
      data: enrichedData?.hiring_trends,
      fields: [
        { key: 'open_roles_estimate', label: 'Open Roles' },
        { key: 'recent_30d_roles', label: 'Roles in 30 Days' },
        { key: 'hiring_trend', label: 'Trend' },
      ],
    },
    {
      key: 'market_events',
      title: 'Market Events',
      icon: <AlertCircle className="h-4 w-4" />,
      data: enrichedData?.market_events,
      fields: [
        { key: 'ipo', label: 'IPO' },
        { key: 'mna', label: 'M&A' },
        { key: 'layoffs', label: 'Layoffs' },
        { key: 'expansion', label: 'Expansion' },
      ],
    },
  ];
}
