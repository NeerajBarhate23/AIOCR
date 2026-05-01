import { useState, useRef } from 'react';
import { useNavigate } from 'react-router';
import { useAppContext } from '../context/AppContext';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Label } from '../components/ui/Label';
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from '../components/ui/Card';
import { UploadCloud, CheckCircle2, Loader2, RefreshCw, ScanLine } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';

export default function Scan() {
  const { simulateScan, addContact } = useAppContext();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  // Parsed data state
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    designation: '',
    website: '',
    address: ''
  });
  const [extractedText, setExtractedText] = useState('');

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const processFile = async (selectedFile: File) => {
    if (!selectedFile.type.startsWith('image/')) {
      toast.error('Please upload an image file');
      return;
    }
    
    setFile(selectedFile);
    setIsScanning(true);
    
    try {
      const result = await simulateScan(selectedFile);
      setFormData(prev => ({ ...prev, ...result }));
      setExtractedText(result.extracted_text || JSON.stringify(result, null, 2));
      toast.success('Card scanned successfully');
    } catch (err) {
      toast.error('Failed to parse card');
    } finally {
      setIsScanning(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFile(e.target.files[0]);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name && !formData.company) {
      toast.error('Name or Company is required');
      return;
    }

    setIsSaving(true);
    try {
      const newContact = await addContact({
        ...formData,
        image_path: file ? URL.createObjectURL(file) : undefined,
        extracted_text: extractedText,
        enriched_data: {
          company: { status: 'pending' },
        }
      });
      navigate(`/cards/${newContact.id}`);
    } catch (err) {
      toast.error('Failed to save contact');
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setFormData({
      name: '', email: '', phone: '', company: '', designation: '', website: '', address: ''
    });
    setExtractedText('');
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
         <h1 className="text-3xl font-bold tracking-tight text-slate-900">Scan Card</h1>
         {file && !isScanning && (
            <Button variant="outline" onClick={handleReset} size="sm">
              <RefreshCw className="mr-2 h-4 w-4" /> Scan Another
            </Button>
         )}
      </div>

      <AnimatePresence mode="wait">
        {!file && !isScanning && (
          <motion.div
            key="dropzone"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className={`
              relative border-2 border-dashed rounded-xl p-12 text-center transition-colors flex flex-col items-center justify-center min-h-[400px]
              ${isDragging ? 'border-indigo-500 bg-indigo-50/50' : 'border-slate-300 bg-white hover:border-slate-400 hover:bg-slate-50'}
            `}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              accept="image/png, image/jpeg, image/jpg" 
              onChange={handleFileInput}
            />
            <div className="rounded-full bg-indigo-100 p-4 mb-4">
              <UploadCloud className="h-8 w-8 text-indigo-600" />
            </div>
            <h3 className="text-xl font-semibold text-slate-900 mb-2">Upload a business card</h3>
            <p className="text-slate-500 mb-6 max-w-sm">
              Drag and drop an image of a business card here, or click to browse your files. Our AI will extract the contact details automatically.
            </p>
            <Button variant="secondary" className="pointer-events-none">Select File</Button>
            <p className="text-xs text-slate-400 mt-4">Supports PNG, JPG (Max 5MB)</p>
          </motion.div>
        )}

        {isScanning && (
          <motion.div
            key="scanning"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center min-h-[400px] border rounded-xl bg-white p-12 text-center"
          >
            <div className="relative mb-8">
              <div className="absolute inset-0 rounded-full border-4 border-slate-100"></div>
              <motion.div
                className="absolute inset-0 rounded-full border-4 border-indigo-600 border-t-transparent"
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
              />
              <div className="h-24 w-24 flex items-center justify-center rounded-full bg-white relative z-10">
                 <ScanLine className="h-8 w-8 text-indigo-600" />
              </div>
            </div>
            <h3 className="text-2xl font-semibold text-slate-900 mb-2">Analyzing Card...</h3>
            <p className="text-slate-500 max-w-sm">
              Our AI is extracting the contact details, company information, and structure from your image.
            </p>
          </motion.div>
        )}

        {file && !isScanning && (
          <motion.div
            key="form"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start"
          >
            {/* Image Preview */}
            <div className="sticky top-24 space-y-4">
              <div className="rounded-xl border border-slate-200 overflow-hidden bg-white shadow-sm aspect-video sm:aspect-auto">
                <img 
                  src={URL.createObjectURL(file)} 
                  alt="Scanned card" 
                  className="w-full h-full object-contain max-h-[400px]" 
                />
              </div>
              <div className="flex items-center gap-2 text-sm text-emerald-600 bg-emerald-50 p-3 rounded-lg border border-emerald-100">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <p>Card successfully parsed. Review and edit the details below.</p>
              </div>
            </div>

            {/* Edit Form */}
            <Card>
              <CardHeader className="border-b border-slate-100 pb-4">
                <CardTitle>Contact Details</CardTitle>
                <CardDescription>Verify the extracted information before saving.</CardDescription>
              </CardHeader>
              <form onSubmit={handleSave}>
                <CardContent className="space-y-4 pt-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">Full Name *</Label>
                      <Input id="name" name="name" value={formData.name} onChange={handleChange} required />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="designation">Job Title</Label>
                      <Input id="designation" name="designation" value={formData.designation} onChange={handleChange} />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="company">Company *</Label>
                    <Input id="company" name="company" value={formData.company} onChange={handleChange} required />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="email">Email</Label>
                      <Input id="email" name="email" type="email" value={formData.email} onChange={handleChange} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone</Label>
                      <Input id="phone" name="phone" type="tel" value={formData.phone} onChange={handleChange} />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="website">Website</Label>
                    <Input id="website" name="website" type="url" value={formData.website} onChange={handleChange} />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="address">Address</Label>
                    <Input id="address" name="address" value={formData.address} onChange={handleChange} />
                  </div>

                  {extractedText && (
                    <div className="space-y-2">
                      <Label>Raw extracted payload</Label>
                      <pre className="max-h-56 overflow-auto rounded-lg border border-slate-200 bg-slate-950 px-4 py-3 text-xs text-slate-100">
                        {extractedText}
                      </pre>
                    </div>
                  )}
                </CardContent>
                <CardFooter className="bg-slate-50 border-t border-slate-100 py-4 flex justify-end gap-3 rounded-b-xl">
                  <Button type="button" variant="outline" onClick={handleReset} disabled={isSaving}>
                    Cancel
                  </Button>
                  <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700" isLoading={isSaving}>
                    Save Contact
                  </Button>
                </CardFooter>
              </form>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
