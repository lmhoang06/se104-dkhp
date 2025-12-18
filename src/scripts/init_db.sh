#!/bin/bash

# init_db.sh - Initialize Drizzle and Supabase database from PostgreSQL schema
# This script sets up the database schema without adding any data

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Get the project root directory (assuming script is in src/scripts/)
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
DB_DIR="$PROJECT_ROOT/src/db"

echo -e "${GREEN}Starting database initialization...${NC}"

# Check if .env file exists
if [ ! -f "$PROJECT_ROOT/.env" ]; then
    echo -e "${RED}Error: .env file not found in project root${NC}"
    exit 1
fi

# Load DATABASE_URL from .env
export $(grep -v '^#' "$PROJECT_ROOT/.env" | grep DATABASE_URL | xargs)

if [ -z "$DATABASE_URL" ]; then
    echo -e "${RED}Error: DATABASE_URL not found in .env file${NC}"
    exit 1
fi

echo -e "${GREEN}✓ DATABASE_URL found${NC}"

# Check if Drizzle schema.ts exists
if [ ! -f "$DB_DIR/schema.ts" ]; then
    echo -e "${RED}Error: schema.ts not found at $DB_DIR/schema.ts${NC}"
    exit 1
fi

echo -e "${GREEN}✓ Drizzle schema.ts found${NC}"

# Check if database is empty (for Supabase)
echo -e "${YELLOW}Checking if database is empty...${NC}"

# Extract connection details from DATABASE_URL
# Format: postgresql://user:password@host:port/database
DB_CONNECTION_STRING="$DATABASE_URL"

# Check if any of the application's tables already exist
# We intentionally ignore Supabase/system tables and only care about our schema tables
APP_TABLE_COUNT=$(psql "$DB_CONNECTION_STRING" -t -A -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE' AND table_name IN ('VAITRO','QUYENHAN','QUYENHAN_VAITRO','NGUOIDUNG','TINHTHANH','XAPHUONG','KHOA','NGANH','DOITUONG','SINHVIEN','LOAIMONHOC','MONHOC','CHUONGTRINHHOC','HOCKYTRONGNAM','MONHOCMO','PHIEUDANGKYHOCPHAN','CT_PHIEUDANGKYHOCPHAN','HANDONGHOCPHI','PHIEUTHUHOCPHI','BAOCAO_KQ_DKHP','CT_BAOCAO_KQ_DKHP','BAOCAO_THUHOCPHI','CT_BAOCAO_THUHOCPHI');" 2>/dev/null || echo "0")

# Trim whitespace just in case
APP_TABLE_COUNT=$(echo "$APP_TABLE_COUNT" | tr -d '[:space:]')

if [ -z "$APP_TABLE_COUNT" ]; then
    APP_TABLE_COUNT="0"
fi

if [ "$APP_TABLE_COUNT" != "0" ]; then
    echo -e "${RED}Error: Database already contains $APP_TABLE_COUNT application table(s).${NC}"
    echo -e "${RED}This script only initializes when none of the app tables exist. Please use an empty database or drop existing app tables.${NC}"
    exit 1
fi

echo -e "${GREEN}✓ Database is empty${NC}"

# Apply schema files in order
echo -e "${YELLOW}Applying schema files to Supabase...${NC}"

# Function to apply SQL file
apply_sql_file() {
    local file=$1
    if [ ! -f "$file" ]; then
        echo -e "${RED}Error: SQL file not found: $file${NC}"
        exit 1
    fi
    
    echo -e "${YELLOW}  Applying $(basename $file)...${NC}"
    
    # Remove delimiter lines (====================) and execute SQL
    # Create a temporary file with cleaned SQL
    local temp_file=$(mktemp)
    grep -v "^====================" "$file" > "$temp_file"
    
    # Execute the cleaned SQL file
    psql "$DB_CONNECTION_STRING" -f "$temp_file" > /dev/null 2>&1
    local exit_code=$?
    
    # Clean up temp file
    rm -f "$temp_file"
    
    if [ $exit_code -eq 0 ]; then
        echo -e "${GREEN}  ✓ $(basename $file) applied successfully${NC}"
    else
        echo -e "${RED}  ✗ Failed to apply $(basename $file)${NC}"
        echo -e "${RED}  Check your DATABASE_URL and database connection${NC}"
        exit 1
    fi
}

# Apply schema files in correct order
apply_sql_file "$DB_DIR/schema_types_roles.sql"
apply_sql_file "$DB_DIR/schema_geo.sql"
apply_sql_file "$DB_DIR/schema_academics.sql"
apply_sql_file "$DB_DIR/schema_terms_finance.sql"
apply_sql_file "$DB_DIR/schema_constraints.sql"

echo -e "${GREEN}✓ All schema files applied successfully${NC}"

# Verify application tables were created
FINAL_TABLE_COUNT=$(psql "$DB_CONNECTION_STRING" -t -A -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE' AND table_name IN ('VAITRO','QUYENHAN','QUYENHAN_VAITRO','NGUOIDUNG','TINHTHANH','XAPHUONG','KHOA','NGANH','DOITUONG','SINHVIEN','LOAIMONHOC','MONHOC','CHUONGTRINHHOC','HOCKYTRONGNAM','MONHOCMO','PHIEUDANGKYHOCPHAN','CT_PHIEUDANGKYHOCPHAN','HANDONGHOCPHI','PHIEUTHUHOCPHI','BAOCAO_KQ_DKHP','CT_BAOCAO_KQ_DKHP','BAOCAO_THUHOCPHI','CT_BAOCAO_THUHOCPHI');" 2>/dev/null | tr -d '[:space:]')

echo -e "${GREEN}✓ Database initialization complete!${NC}"
echo -e "${GREEN}  Created $FINAL_TABLE_COUNT table(s)${NC}"
echo ""
echo -e "${GREEN}Next steps:${NC}"
echo -e "  1. Verify Drizzle schema.ts matches your database structure"
echo -e "  2. Run 'drizzle-kit generate' to create migrations if needed"
echo -e "  3. Use 'drizzle-kit push' to sync schema changes"
