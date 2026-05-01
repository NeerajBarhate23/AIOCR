import { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAppContext } from '../context/AppContext';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from '../components/ui/Card';
import { Search, Plus, Filter, MoreVertical, Building2, Phone, Mail, FileWarning } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { EnrichmentStatus } from '../types';
import { cn } from '../components/ui/Button';

export default function Dashboard() {
  const { contacts, deleteContact } = useAppContext();
  const [searchTerm, setSearchTerm] = useState('');
  const [companyFilter, setCompanyFilter] = useState('');
  const navigate = useNavigate();

  const filteredContacts = useMemo(() => {
    return contacts.filter(contact => {
      const matchesSearch = contact.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                            contact.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            contact.company.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            contact.phone.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            contact.designation.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCompany = companyFilter ? contact.company.toLowerCase().includes(companyFilter.toLowerCase()) : true;
      return matchesSearch && matchesCompany;
    });
  }, [contacts, searchTerm, companyFilter]);

  const uniqueCompanies = useMemo(() => {
    return Array.from(new Set(contacts.map(c => c.company))).filter(Boolean);
  }, [contacts]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Dashboard</h1>
          <p className="text-slate-500">Manage and enrich your scanned business contacts.</p>
        </div>
        <Link to="/scan">
          <Button className="bg-indigo-600 hover:bg-indigo-700 w-full sm:w-auto">
            <Plus className="mr-2 h-4 w-4" /> Scan New Card
          </Button>
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
          <Input
            placeholder="Search by name, email, or company..."
            className="pl-9 w-full bg-white"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-slate-500" />
          <select 
            className="h-9 rounded-md border border-slate-200 bg-white px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950"
            value={companyFilter}
            onChange={(e) => setCompanyFilter(e.target.value)}
          >
            <option value="">All Companies</option>
            {uniqueCompanies.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      {filteredContacts.length === 0 ? (
        <Card className="flex flex-col items-center justify-center p-12 border-dashed bg-slate-50">
          <FileWarning className="h-12 w-12 text-slate-400 mb-4" />
          <h3 className="text-lg font-medium text-slate-900">No contacts found</h3>
          <p className="text-sm text-slate-500 max-w-sm text-center mb-6">
            {searchTerm || companyFilter 
              ? "Try adjusting your search filters to find what you're looking for."
              : "You haven't added any contacts yet. Start by scanning a business card."}
          </p>
          {!(searchTerm || companyFilter) && (
            <Link to="/scan">
              <Button variant="outline">Scan First Card</Button>
            </Link>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence>
            {filteredContacts.map((contact) => (
              <motion.div
                key={contact.id}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.2 }}
                onClick={() => navigate(`/cards/${String(contact.id)}`)}
                className="cursor-pointer group"
              >
                <Card className="h-full hover:border-indigo-200 hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col">
                  {contact.image_path && (
                    <div className="h-32 w-full overflow-hidden border-b border-slate-100">
                      <img 
                        src={contact.image_path} 
                        alt="Card" 
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        onError={(e) => {
                           (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1624351137776-d12d2166e344?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxidXNpbmVzcyUyMGNhcmQlMjBjbG9zZSUyMHVwfGVufDF8fHx8MTc3NzIwMTQwOHww&ixlib=rb-4.1.0&q=80&w=1080'
                        }}
                      />
                    </div>
                  )}
                  <CardHeader className="p-4 pb-2">
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-lg group-hover:text-indigo-600 transition-colors line-clamp-1">{contact.name}</CardTitle>
                        <CardDescription className="line-clamp-1">{contact.designation}</CardDescription>
                      </div>
                      <EnrichmentStatusBadge status={getPrimaryEnrichmentStatus(contact.enriched_data)} />
                    </div>
                  </CardHeader>
                  <CardContent className="p-4 pt-2 text-sm text-slate-600 space-y-2 flex-1">
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-slate-400 shrink-0" />
                      <span className="truncate">{contact.company || 'No company'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4 text-slate-400 shrink-0" />
                      <span className="truncate">{contact.email || 'No email'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-slate-400 shrink-0" />
                      <span className="truncate">{contact.phone || 'No phone'}</span>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}

function EnrichmentStatusBadge({ status }: { status: EnrichmentStatus }) {
  if (status === 'none' || status === 'skipped') return null;
  
  return (
    <div className={cn(
      "text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full inline-flex items-center gap-1",
      {
        'bg-emerald-100 text-emerald-700': status === 'success',
        'bg-amber-100 text-amber-700': status === 'pending',
        'bg-rose-100 text-rose-700': status === 'failed',
      }
    )}>
      {status === 'pending' && <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />}
      {status}
    </div>
  );
}

function getPrimaryEnrichmentStatus(enrichedData: Record<string, { status?: EnrichmentStatus }> | undefined) {
  if (!enrichedData) return 'none';

  const preferredOrder = [
    'company',
    'company_deep_profile',
    'website_meta',
    'email_analysis',
    'social',
    'jobs',
    'hiring_trends',
    'market_events',
  ];

  for (const key of preferredOrder) {
    const status = enrichedData[key]?.status;
    if (status && status !== 'skipped') {
      return status;
    }
  }

  return 'none';
}
