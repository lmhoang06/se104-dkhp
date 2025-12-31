"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { 
  Search, 
  Loader2, 
  AlertCircle,
  Receipt,
} from "lucide-react"

import {
  setRouter,
  getClientAuthService,
  getAuthenticatedFetch,
} from "@/lib/auth/client"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"

// Types based on API responses
type PhieuThuHocPhi = {
  maPhieu: string
  maPhieuDangKyHocPhan: string
  maSinhVien: string
  ngayLap: string | null
  soTienThu: number
}

export default function TraCuuPhieuThuHocPhiPage() {
  const router = useRouter()

  // Auth state
  const [isAuthChecking, setIsAuthChecking] = React.useState(true)
  const [isAuthenticated, setIsAuthenticated] = React.useState(false)

  // Data state
  const [phieuThuList, setPhieuThuList] = React.useState<PhieuThuHocPhi[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  
  // Filter state
  const [filterMaPhieu, setFilterMaPhieu] = React.useState("")
  const [filterMaPhieuDangKyHocPhan, setFilterMaPhieuDangKyHocPhan] = React.useState("")
  const [filterMaSinhVien, setFilterMaSinhVien] = React.useState("")
  const [filterNgayLapFrom, setFilterNgayLapFrom] = React.useState("")
  const [filterNgayLapTo, setFilterNgayLapTo] = React.useState("")
  const [filterSoTienMin, setFilterSoTienMin] = React.useState("")
  const [filterSoTienMax, setFilterSoTienMax] = React.useState("")
  const [filterTrangThai, setFilterTrangThai] = React.useState("")

  // Initialize router and check auth
  React.useEffect(() => {
    setRouter(router)
    const checkAuth = async () => {
      try {
        const authService = getClientAuthService()
        const result = await authService.ensureAuthenticated()
        if (result.ok) {
          setIsAuthenticated(true)
        }
      } catch {
        // Handled by auth service
      } finally {
        setIsAuthChecking(false)
      }
    }
    checkAuth()
  }, [router])

  // Fetch data
  const fetchPhieuThuList = React.useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      // Build query params
      const params = new URLSearchParams()
      if (filterMaPhieuDangKyHocPhan) params.append('maPhieuDangKyHocPhan', filterMaPhieuDangKyHocPhan)
      if (filterNgayLapFrom) params.append('ngayLapFrom', filterNgayLapFrom)
      if (filterNgayLapTo) params.append('ngayLapTo', filterNgayLapTo)
      if (filterSoTienMin) params.append('soTienMin', filterSoTienMin)
      if (filterSoTienMax) params.append('soTienMax', filterSoTienMax)
      
      const queryString = params.toString()
      const url = `/api/lay-phieu-thu-hoc-phi${queryString ? `?${queryString}` : ''}`
      
      const response = await authenticatedFetch(url)
      
      if (!response.ok) {
        const data = await response.json().catch(() => null)
        setError(data?.message ?? "Không thể tải danh sách phiếu thu")
        return
      }

      const data = await response.json()
      setPhieuThuList(data)
    } catch {
      setError("Không thể kết nối máy chủ")
    } finally {
      setIsLoading(false)
    }
  }, [filterMaPhieuDangKyHocPhan, filterNgayLapFrom, filterNgayLapTo, filterSoTienMin, filterSoTienMax])

  React.useEffect(() => {
    if (isAuthenticated) {
      fetchPhieuThuList()
    }
  }, [isAuthenticated, fetchPhieuThuList])

  // Filtering logic (client-side for additional fields)
  const filteredPhieuThu = React.useMemo(() => {
    let result = phieuThuList
    
    // Client-side filters
    if (filterMaPhieu.trim()) {
      result = result.filter(item => 
        item.maPhieu.toLowerCase().includes(filterMaPhieu.toLowerCase())
      )
    }
    if (filterMaSinhVien.trim()) {
      result = result.filter(item => 
        item.maSinhVien.toLowerCase().includes(filterMaSinhVien.toLowerCase())
      )
    }
    
    // TrangThai filter (client-side only)
    if (filterTrangThai && filterTrangThai !== "") {
      // Currently all records are "Thành công", so filter accordingly
      if (filterTrangThai === "Thành công") {
        // All records pass (they're all "Thành công" for now)
        // In the future, this would filter based on actual TrangThai field
      } else {
        // For other statuses, no records would match (since all are "Thành công")
        result = []
      }
    }
    
    return result
  }, [phieuThuList, filterMaPhieu, filterMaSinhVien, filterTrangThai])

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount)
  }

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "Chưa xác định"
    return new Date(dateString).toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  if (isAuthChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!isAuthenticated) return null

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Tra cứu phiếu thu học phí
          </h1>
          <p className="text-muted-foreground mt-1">
            Xem và tra cứu tất cả các phiếu thu học phí trong hệ thống
          </p>
        </div>

        <Card className="shadow-sm border-primary/10 overflow-hidden">
          <CardHeader className="pb-3 border-b border-border bg-accent/5">
            <div className="flex flex-col gap-4">
              <div>
                <CardTitle className="text-xl flex items-center gap-2">
                  <Receipt className="size-5 text-primary" />
                  Danh sách phiếu thu học phí
                </CardTitle>
                <CardDescription>
                  Tất cả các phiếu thu học phí đã được ghi nhận trong hệ thống
                </CardDescription>
              </div>
              
              {/* Filter Section */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                  <Input
                    placeholder="Mã phiếu thu..."
                    className="pl-9 border-primary/20 focus-visible:ring-primary/30"
                    value={filterMaPhieu}
                    onChange={(e) => setFilterMaPhieu(e.target.value)}
                  />
                </div>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                  <Input
                    placeholder="Mã phiếu ĐKHP..."
                    className="pl-9 border-primary/20 focus-visible:ring-primary/30"
                    value={filterMaPhieuDangKyHocPhan}
                    onChange={(e) => setFilterMaPhieuDangKyHocPhan(e.target.value)}
                  />
                </div>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                  <Input
                    placeholder="Mã sinh viên..."
                    className="pl-9 border-primary/20 focus-visible:ring-primary/30"
                    value={filterMaSinhVien}
                    onChange={(e) => setFilterMaSinhVien(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">Từ ngày</label>
                  <Input
                    type="date"
                    className="border-primary/20 focus-visible:ring-primary/30"
                    value={filterNgayLapFrom}
                    onChange={(e) => setFilterNgayLapFrom(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">Đến ngày</label>
                  <Input
                    type="date"
                    className="border-primary/20 focus-visible:ring-primary/30"
                    value={filterNgayLapTo}
                    onChange={(e) => setFilterNgayLapTo(e.target.value)}
                    min={filterNgayLapFrom || undefined}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">Số tiền tối thiểu</label>
                  <Input
                    type="number"
                    placeholder="0"
                    className="border-primary/20 focus-visible:ring-primary/30"
                    value={filterSoTienMin}
                    onChange={(e) => setFilterSoTienMin(e.target.value)}
                    min="0"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">Số tiền tối đa</label>
                  <Input
                    type="number"
                    placeholder="Không giới hạn"
                    className="border-primary/20 focus-visible:ring-primary/30"
                    value={filterSoTienMax}
                    onChange={(e) => setFilterSoTienMax(e.target.value)}
                    min={filterSoTienMin || "0"}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">Trạng thái</label>
                  <select
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring border-primary/20 focus-visible:ring-primary/30"
                    value={filterTrangThai}
                    onChange={(e) => setFilterTrangThai(e.target.value)}
                  >
                    <option value="">Tất cả</option>
                    <option value="Thành công">Thành công</option>
                  </select>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="py-20 flex justify-center">
                <Loader2 className="size-8 animate-spin text-primary/60" />
              </div>
            ) : error ? (
              <div className="py-20 text-center space-y-3">
                <AlertCircle className="size-10 text-destructive mx-auto" />
                <p className="text-destructive font-medium">{error}</p>
                <Button variant="outline" size="sm" onClick={fetchPhieuThuList}>
                  Thử lại
                </Button>
              </div>
            ) : filteredPhieuThu.length === 0 ? (
              <div className="py-20 text-center">
                <p className="text-muted-foreground italic">
                  {filterMaPhieu || filterMaPhieuDangKyHocPhan || filterMaSinhVien || filterNgayLapFrom || filterNgayLapTo || filterSoTienMin || filterSoTienMax || filterTrangThai
                    ? "Không tìm thấy phiếu thu nào phù hợp" 
                    : "Chưa có phiếu thu học phí nào"}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-muted-foreground uppercase bg-accent/10 border-b border-border">
                    <tr>
                      <th className="px-6 py-4 font-bold">Mã phiếu thu</th>
                      <th className="px-6 py-4 font-bold">Mã phiếu ĐKHP</th>
                      <th className="px-6 py-4 font-bold">Mã sinh viên</th>
                      <th className="px-6 py-4 font-bold">Ngày lập</th>
                      <th className="px-6 py-4 font-bold text-right">Số tiền thu</th>
                      <th className="px-6 py-4 font-bold text-center">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredPhieuThu.map((receipt) => (
                      <tr key={receipt.maPhieu} className="bg-card hover:bg-accent/20 transition-colors group">
                        <td className="px-6 py-4 font-mono font-bold text-primary">{receipt.maPhieu}</td>
                        <td className="px-6 py-4 text-muted-foreground group-hover:text-foreground font-mono">{receipt.maPhieuDangKyHocPhan}</td>
                        <td className="px-6 py-4 text-muted-foreground group-hover:text-foreground font-mono">{receipt.maSinhVien}</td>
                        <td className="px-6 py-4 text-muted-foreground group-hover:text-foreground">{formatDate(receipt.ngayLap)}</td>
                        <td className="px-6 py-4 text-right font-bold text-foreground">{formatCurrency(receipt.soTienThu)}</td>
                        <td className="px-6 py-4 text-center">
                          <Badge className="bg-green-100 text-green-700 hover:bg-green-200 border-none">Thành công</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

