export type EnrichmentStatus = 'success' | 'pending' | 'failed' | 'skipped' | 'none';

export interface EnrichedDataBlock {
  status: EnrichmentStatus;
  data?: Record<string, any>;
  reason?: string;
  lastAttempt?: string;
}

export type EnrichedData = Record<string, EnrichedDataBlock>;

export interface Contact {
  id: string;
  user_id?: string;
  name: string;
  email: string;
  phone: string;
  website: string;
  company: string;
  designation: string;
  address: string;
  image_path?: string;
  extracted_text?: string;
  enriched_data: EnrichedData;
  createdAt: string;
  updatedAt: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
}
