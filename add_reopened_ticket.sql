-- SQL para agregar columna de ticket de reapertura
-- Ejecuta en Supabase SQL Editor

ALTER TABLE tests 
ADD COLUMN IF NOT EXISTS reopened_ticket text;

ALTER TABLE recurrent_cases 
ADD COLUMN IF NOT EXISTS reopened_ticket text;
