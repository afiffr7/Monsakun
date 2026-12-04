-- 1. Buat tabel users
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    level INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Aktifkan Row Level Security (RLS) pada tabel users
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- 3. Kebijakan RLS: Pengguna hanya dapat membaca (SELECT) data mereka sendiri
CREATE POLICY "Izinkan user membaca data sendiri" 
ON users 
FOR SELECT 
USING (auth.uid() = id);

-- 4. Kebijakan RLS: Pengguna hanya dapat memperbarui (UPDATE) data mereka sendiri
CREATE POLICY "Izinkan user mengupdate data sendiri" 
ON users 
FOR UPDATE 
USING (auth.uid() = id);

-- 5. Kebijakan RLS: Mengizinkan sistem/pendaftaran untuk memasukkan (INSERT) data baru
CREATE POLICY "Izinkan insert data user baru" 
ON users 
FOR INSERT 
WITH CHECK (true);