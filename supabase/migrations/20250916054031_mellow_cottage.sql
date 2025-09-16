/*
  # Complete ERP Database Schema

  1. New Tables
    - `ledgers`
      - `id` (uuid, primary key)
      - `name` (text, unique per user)
      - `type` (enum: asset, liability, income, expense, equity)
      - `opening_balance` (decimal)
      - `current_balance` (decimal, computed)
      - `user_id` (uuid, foreign key)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    
    - `vouchers`
      - `id` (uuid, primary key) 
      - `voucher_number` (text, unique per user)
      - `date` (date)
      - `reference` (text)
      - `total` (decimal)
      - `status` (enum: draft, posted, cancelled)
      - `user_id` (uuid, foreign key)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    
    - `voucher_lines`
      - `id` (uuid, primary key)
      - `voucher_id` (uuid, foreign key)
      - `ledger_id` (uuid, foreign key)
      - `debit` (decimal, default 0)
      - `credit` (decimal, default 0)
      - `narration` (text)
      - `created_at` (timestamp)
    
    - `workflows`
      - `id` (uuid, primary key)
      - `name` (text)
      - `description` (text)
      - `actions` (jsonb)
      - `is_active` (boolean, default true)
      - `user_id` (uuid, foreign key)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users to manage their own data
    - Add proper indexes for performance
    
  3. Functions
    - Update ledger balances automatically
    - Generate voucher numbers
    - Validate voucher balance
</*/

-- Create custom types
CREATE TYPE ledger_type AS ENUM ('asset', 'liability', 'income', 'expense', 'equity');
CREATE TYPE voucher_status AS ENUM ('draft', 'posted', 'cancelled');

-- Create ledgers table
CREATE TABLE IF NOT EXISTS ledgers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  type ledger_type NOT NULL,
  opening_balance decimal(15,2) DEFAULT 0,
  current_balance decimal(15,2) DEFAULT 0,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(name, user_id)
);

-- Create vouchers table
CREATE TABLE IF NOT EXISTS vouchers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  voucher_number text NOT NULL,
  date date DEFAULT CURRENT_DATE,
  reference text DEFAULT '',
  total decimal(15,2) DEFAULT 0,
  status voucher_status DEFAULT 'draft',
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(voucher_number, user_id)
);

-- Create voucher_lines table
CREATE TABLE IF NOT EXISTS voucher_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  voucher_id uuid REFERENCES vouchers(id) ON DELETE CASCADE NOT NULL,
  ledger_id uuid REFERENCES ledgers(id) ON DELETE RESTRICT NOT NULL,
  debit decimal(15,2) DEFAULT 0,
  credit decimal(15,2) DEFAULT 0,
  narration text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  CONSTRAINT positive_amounts CHECK (debit >= 0 AND credit >= 0),
  CONSTRAINT exclusive_debit_credit CHECK (
    (debit > 0 AND credit = 0) OR (credit > 0 AND debit = 0)
  )
);

-- Create workflows table
CREATE TABLE IF NOT EXISTS workflows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text DEFAULT '',
  actions jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_active boolean DEFAULT true,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE ledgers ENABLE ROW LEVEL SECURITY;
ALTER TABLE vouchers ENABLE ROW LEVEL SECURITY;
ALTER TABLE voucher_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflows ENABLE ROW LEVEL SECURITY;

-- Create RLS Policies for ledgers
CREATE POLICY "Users can read own ledgers"
  ON ledgers
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own ledgers"
  ON ledgers
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own ledgers"
  ON ledgers
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own ledgers"
  ON ledgers
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create RLS Policies for vouchers
CREATE POLICY "Users can read own vouchers"
  ON vouchers
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own vouchers"
  ON vouchers
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own vouchers"
  ON vouchers
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own vouchers"
  ON vouchers
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create RLS Policies for voucher_lines
CREATE POLICY "Users can read own voucher lines"
  ON voucher_lines
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM vouchers v 
      WHERE v.id = voucher_lines.voucher_id 
      AND v.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create own voucher lines"
  ON voucher_lines
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM vouchers v 
      WHERE v.id = voucher_lines.voucher_id 
      AND v.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update own voucher lines"
  ON voucher_lines
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM vouchers v 
      WHERE v.id = voucher_lines.voucher_id 
      AND v.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete own voucher lines"
  ON voucher_lines
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM vouchers v 
      WHERE v.id = voucher_lines.voucher_id 
      AND v.user_id = auth.uid()
    )
  );

-- Create RLS Policies for workflows
CREATE POLICY "Users can read own workflows"
  ON workflows
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own workflows"
  ON workflows
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own workflows"
  ON workflows
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own workflows"
  ON workflows
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create indexes for performance
CREATE INDEX idx_ledgers_user_id ON ledgers(user_id);
CREATE INDEX idx_ledgers_type ON ledgers(type);
CREATE INDEX idx_vouchers_user_id ON vouchers(user_id);
CREATE INDEX idx_vouchers_date ON vouchers(date);
CREATE INDEX idx_vouchers_status ON vouchers(status);
CREATE INDEX idx_voucher_lines_voucher_id ON voucher_lines(voucher_id);
CREATE INDEX idx_voucher_lines_ledger_id ON voucher_lines(ledger_id);
CREATE INDEX idx_workflows_user_id ON workflows(user_id);

-- Function to update ledger current balance
CREATE OR REPLACE FUNCTION update_ledger_balance()
RETURNS TRIGGER AS $$
BEGIN
  -- Update current balance for all affected ledgers
  UPDATE ledgers SET 
    current_balance = opening_balance + COALESCE((
      SELECT 
        CASE 
          WHEN ledgers.type IN ('asset', 'expense') THEN SUM(vl.debit - vl.credit)
          ELSE SUM(vl.credit - vl.debit)
        END
      FROM voucher_lines vl
      JOIN vouchers v ON v.id = vl.voucher_id
      WHERE vl.ledger_id = ledgers.id AND v.status = 'posted'
    ), 0),
    updated_at = now()
  WHERE id IN (
    SELECT DISTINCT ledger_id 
    FROM voucher_lines 
    WHERE voucher_id = COALESCE(NEW.voucher_id, OLD.voucher_id)
  );
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Create trigger to update ledger balances
CREATE TRIGGER trigger_update_ledger_balance
  AFTER INSERT OR UPDATE OR DELETE ON voucher_lines
  FOR EACH ROW
  EXECUTE FUNCTION update_ledger_balance();

-- Function to generate voucher number
CREATE OR REPLACE FUNCTION generate_voucher_number(user_uuid uuid)
RETURNS text AS $$
DECLARE
  next_number integer;
BEGIN
  SELECT COALESCE(MAX(CAST(SUBSTRING(voucher_number FROM '^V(\d+)$') AS integer)), 0) + 1
  INTO next_number
  FROM vouchers
  WHERE user_id = user_uuid AND voucher_number ~ '^V\d+$';
  
  RETURN 'V' || next_number;
END;
$$ LANGUAGE plpgsql;

-- Function to validate voucher balance
CREATE OR REPLACE FUNCTION validate_voucher_balance()
RETURNS TRIGGER AS $$
DECLARE
  total_debit decimal(15,2);
  total_credit decimal(15,2);
BEGIN
  SELECT COALESCE(SUM(debit), 0), COALESCE(SUM(credit), 0)
  INTO total_debit, total_credit
  FROM voucher_lines
  WHERE voucher_id = NEW.id;
  
  IF ABS(total_debit - total_credit) > 0.01 THEN
    RAISE EXCEPTION 'Voucher is not balanced. Debit: %, Credit: %', total_debit, total_credit;
  END IF;
  
  -- Update voucher total
  NEW.total := GREATEST(total_debit, total_credit);
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to validate voucher balance before posting
CREATE TRIGGER trigger_validate_voucher_balance
  BEFORE UPDATE ON vouchers
  FOR EACH ROW
  WHEN (NEW.status = 'posted' AND OLD.status != 'posted')
  EXECUTE FUNCTION validate_voucher_balance();

-- Insert default ledgers for new users
CREATE OR REPLACE FUNCTION create_default_ledgers_for_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO ledgers (name, type, opening_balance, user_id) VALUES
    ('Cash', 'asset', 0, NEW.id),
    ('Bank Account', 'asset', 0, NEW.id),
    ('Accounts Receivable', 'asset', 0, NEW.id),
    ('Accounts Payable', 'liability', 0, NEW.id),
    ('Sales Revenue', 'income', 0, NEW.id),
    ('Office Expenses', 'expense', 0, NEW.id),
    ('Capital', 'equity', 0, NEW.id);
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to create default ledgers for new users
CREATE TRIGGER trigger_create_default_ledgers
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION create_default_ledgers_for_user();