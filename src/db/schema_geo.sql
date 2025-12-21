-- schema_geo.sql - Geographic reference tables
-- Stores provinces/cities and wards/communes; data seeding deferred.
--====================--
CREATE TABLE IF NOT EXISTS "TINHTHANH" (
	"MaTinhThanh" VARCHAR(255) NOT NULL UNIQUE,
	"TenTinhThanh" VARCHAR(255) NOT NULL,
	PRIMARY KEY("MaTinhThanh")
);
--====================--
CREATE TABLE IF NOT EXISTS "XAPHUONG" (
	"MaXaPhuong" VARCHAR(255) NOT NULL UNIQUE,
	"MaTinhThanh" VARCHAR(255) NOT NULL,
	"TenXaPhuong" VARCHAR(255) NOT NULL,
	"VungSauVungXa" BOOLEAN NOT NULL DEFAULT false,
	PRIMARY KEY("MaXaPhuong")
);
