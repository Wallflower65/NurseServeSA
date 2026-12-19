// src/lib/ui/provinces.ts
// One accent colour per province. It is decoration only: the province NAME is always
// written out next to it, so nothing depends on seeing colour.
import type { Province } from '../domain';

export const PROVINCE_COLORS: Record<Province, string> = {
  'Western Cape': '#1f78c8',   // Atlantic blue
  'Gauteng': '#e3a008',        // gold
  'Eastern Cape': '#c65d3b',   // terracotta
  'KwaZulu-Natal': '#0f9d6b',  // emerald coast
  'Limpopo': '#6b8e23',        // baobab olive
  'Mpumalanga': '#f26b21',     // where the sun rises
  'Free State': '#a88b4a',     // wheat
  'North West': '#7e57c2',     // bushveld violet
  'Northern Cape': '#d6336c',  // Namaqualand bloom
};
