// js/supabase-config.js

const SUPABASE_URL = "https://dpyrbjwxmshcpjrefabe.supabase.co"; 
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRweXJiand4bXNoY3BqcmVmYWJlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk3NjYzOTAsImV4cCI6MjA5NTM0MjM5MH0.TrOt71o9wu8-aGnAYhDMBxNZrTheAG3_MO-lQWq9eRw";

// Cambiamos el nombre de la variable para evitar colisiones con el CDN
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
