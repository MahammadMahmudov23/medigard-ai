export interface User {
  id: number;
  name: string;
  date_of_birth?: string;
  emergency_contact?: string;
  created_at: string;
}

export interface Medication {
  id: number;
  user_id: number;
  name: string;
  generic_name?: string;
  dosage: string;
  form: 'tablet' | 'capsule' | 'liquid' | 'injection' | 'other';
  color?: string;
  shape?: string;
  instructions?: string;
  start_date: string;
  end_date?: string;
  is_active: number;
  image_url?: string;
  created_at: string;
}

export interface Schedule {
  id: number;
  medication_id: number;
  time_of_day: string;
  days_of_week: string;
  with_food: number;
  is_active: number;
}

export interface DoseLog {
  id: number;
  medication_id: number;
  schedule_id: number;
  scheduled_time: string;
  taken_time?: string;
  status: 'pending' | 'taken' | 'skipped' | 'missed';
  notes?: string;
  created_at: string;
}

export interface Interaction {
  drug1: string;
  drug2: string;
  severity: 'none' | 'mild' | 'moderate' | 'severe' | 'contraindicated';
  mechanism: string;
  effect: string;
  recommendation: string;
}

export interface InteractionReport {
  interactions: Interaction[];
  summary: string;
  urgentAction?: string;
}

export interface Prescription {
  id: number;
  user_id: number;
  image_path: string;
  ocr_text?: string;
  parsed_medications?: string;
  status: 'pending' | 'processed' | 'reviewed';
  created_at: string;
}

export interface ParsedMedication {
  name: string;
  genericName?: string;
  dosage: string;
  frequency: string;
  times: string[];
  duration: string;
  instructions?: string;
  prescribedBy?: string;
}

export interface TodayScheduleItem {
  schedule_id: number;
  medication_id: number;
  medication_name: string;
  dosage: string;
  form: string;
  color?: string;
  instructions?: string;
  time_of_day: string;
  with_food: number;
  dose_log_id?: number;
  status: 'pending' | 'taken' | 'skipped' | 'missed';
  taken_time?: string;
}

export interface AdherenceStats {
  overall_rate: number;
  by_medication: Array<{
    medication_id: number;
    name: string;
    rate: number;
    taken: number;
    total: number;
  }>;
  current_streak: number;
  longest_streak: number;
}
