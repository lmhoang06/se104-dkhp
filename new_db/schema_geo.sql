-- schema_geo.sql - Geographic reference tables
-- Stores provinces/cities and wards/communes; data seeding deferred.
CREATE TABLE IF NOT EXISTS "TINHTHANH" (
	"MaTinhThanh" TEXT NOT NULL PRIMARY KEY,
	"TenTinhThanh" TEXT NOT NULL
);



CREATE TABLE IF NOT EXISTS "XAPHUONG" (
	"MaXaPhuong" TEXT NOT NULL PRIMARY KEY,
	"MaTinhThanh" TEXT NOT NULL,
	"TenXaPhuong" TEXT NOT NULL,
	"VungSauVungXa" BOOLEAN NOT NULL DEFAULT FALSE
);

