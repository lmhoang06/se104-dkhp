"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { 
  Search, 
  FileText, 
  Loader2, 
  AlertCircle,
  Calendar,
  ChevronRight,
  Info,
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
import { cn } from "@/lib/utils"

// Types based on API responses
type ThongTinHocPhi = {
  maPhieu: string
  ngayLap: string | null
  maHocKy: string
  namHoc: number
  maSinhVien: string
  ctPhieuDangKyHocPhan: Array<{
    maMonHoc: string
    soTinChi: number
    monHoc?: {
      tenMonHoc: string
      maLoaiMonHoc: string
    }
  }>
  SoTienDangKy: number
  SoTienPhaiDong: number
  SoTienConLai: number
}

type PhieuThuHocPhi = {
  maPhieu: string
  maPhieuDangKyHocPhan: string
  maSinhVien: string
  ngayLap: string | null
  soTienThu: number
}

type ViewType = "thong-tin-hoc-phi" | "phieu-thu-hoc-phi"

type HanDongHocPhi = {
  maThoiHan: string
  maHocKy: string
  namHoc: number
  thoiHanDong: string | null
  hocKy: {
    maHocKy: string
    tenHocKy: string
  } | null
}

export default function ThongTinHocPhiPage() {
  const router = useRouter()

  // Auth state
  const [isAuthChecking, setIsAuthChecking] = React.useState(true)
  const [isAuthenticated, setIsAuthenticated] = React.useState(false)

  // View state
  const [activeView, setActiveView] = React.useState<ViewType>("thong-tin-hoc-phi")

  // Data state
  const [thongTinList, setThongTinList] = React.useState<ThongTinHocPhi[]>([])
  const [phieuThuList, setPhieuThuList] = React.useState<PhieuThuHocPhi[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  
  // Deadline state
  const [deadlines, setDeadlines] = React.useState<HanDongHocPhi[]>([])
  const [, setIsLoadingDeadlines] = React.useState(false)
  
  // Selection state for ThongTinHocPhi view
  const [selectedPhieuId, setSelectedPhieuId] = React.useState<string | null>(null)
  const [selectedReceipts, setSelectedReceipts] = React.useState<PhieuThuHocPhi[]>([])
  const [isLoadingReceipts, setIsLoadingReceipts] = React.useState(false)
  
  // Search/Filter state
  const [searchQuery, setSearchQuery] = React.useState("")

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

  // Fetch data based on active view
  const fetchData = React.useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const endpoint = activeView === "thong-tin-hoc-phi" 
        ? "/api/thong-tin-hoc-phi" 
        : "/api/lay-phieu-thu-hoc-phi"
      
      const response = await authenticatedFetch(endpoint)
      
      if (!response.ok) {
        const data = await response.json().catch(() => null)
        setError(data?.message ?? "Không thể tải dữ liệu")
        return
      }

      const data = await response.json()
      if (activeView === "thong-tin-hoc-phi") {
        setThongTinList(data)
        // Auto-select first if none selected
        if (data.length > 0 && !selectedPhieuId) {
          setSelectedPhieuId(data[0].maPhieu)
        }
      } else {
        setPhieuThuList(data)
      }
    } catch {
      setError("Không thể kết nối máy chủ")
    } finally {
      setIsLoading(false)
    }
  }, [activeView, selectedPhieuId])

  React.useEffect(() => {
    if (isAuthenticated) {
      fetchData()
    }
  }, [isAuthenticated, activeView, fetchData])

  // Fetch receipts for selected phieu
  const fetchReceiptsForPhieu = React.useCallback(async (maPhieu: string) => {
    setIsLoadingReceipts(true)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch(`/api/lay-phieu-thu-hoc-phi?maPhieuDangKyHocPhan=${maPhieu}`)
      
      if (!response.ok) {
        setSelectedReceipts([])
        return
      }

      const data = await response.json()
      setSelectedReceipts(data)
    } catch {
      setSelectedReceipts([])
    } finally {
      setIsLoadingReceipts(false)
    }
  }, [])

  React.useEffect(() => {
    if (isAuthenticated && activeView === "thong-tin-hoc-phi" && selectedPhieuId) {
      fetchReceiptsForPhieu(selectedPhieuId)
    }
  }, [isAuthenticated, activeView, selectedPhieuId, fetchReceiptsForPhieu])

  // Fetch deadline data
  const fetchDeadlines = React.useCallback(async () => {
    setIsLoadingDeadlines(true)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch("/api/lay-han-dong-hoc-phi")

      if (!response.ok) {
        // Silently fail - deadline is not critical
        return
      }

      const data = await response.json()
      if (data.data && Array.isArray(data.data)) {
        setDeadlines(data.data)
      }
    } catch {
      // Silently fail - deadline is not critical
    } finally {
      setIsLoadingDeadlines(false)
    }
  }, [])

  React.useEffect(() => {
    if (isAuthenticated) {
      fetchDeadlines()
    }
  }, [isAuthenticated, fetchDeadlines])

  // Filtering logic
  const filteredThongTin = React.useMemo(() => {
    return thongTinList.filter(item => 
      item.maPhieu.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.maHocKy.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.namHoc.toString().includes(searchQuery)
    )
  }, [thongTinList, searchQuery])

  const filteredPhieuThu = React.useMemo(() => {
    return phieuThuList.filter(item => 
      item.maPhieu.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.maPhieuDangKyHocPhan.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.maSinhVien.toLowerCase().includes(searchQuery.toLowerCase())
    )
  }, [phieuThuList, searchQuery])

  const selectedThongTin = React.useMemo(() => {
    return thongTinList.find(p => p.maPhieu === selectedPhieuId) || null
  }, [thongTinList, selectedPhieuId])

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

  const calculateTotalCredits = (item: ThongTinHocPhi) => {
    return item.ctPhieuDangKyHocPhan.reduce((sum, ct) => sum + ct.soTinChi, 0)
  }

  // Deadline helpers
  const isDeadlinePassed = (deadlineDate: string | null): boolean => {
    if (!deadlineDate) return false
    const deadline = new Date(deadlineDate)
    const now = new Date()
    // Set time to start of day for comparison
    deadline.setHours(0, 0, 0, 0)
    now.setHours(0, 0, 0, 0)
    return deadline < now
  }

  const formatDeadlineDate = (date: string | null): string => {
    if (!date) return "Chưa có thông tin"
    return new Date(date).toLocaleDateString("vi-VN", {
      year: "numeric",
      month: "long",
      day: "numeric",
    })
  }

  // Get relevant deadline for selected item or current HocKy deadline
  // Note: API always returns the current HocKy's deadline (HanDongHocPhi)
  const relevantDeadline = React.useMemo(() => {
    if (deadlines.length === 0) return null
    
    // If there's a selected item, try to find matching deadline by HocKy
    if (selectedThongTin) {
      const matching = deadlines.find(
        (d) => d.maHocKy === selectedThongTin.maHocKy && d.namHoc === selectedThongTin.namHoc
      )
      if (matching) return matching
    }
    
    // Otherwise return current HocKy's deadline (first/only item from API)
    return deadlines[0]
  }, [deadlines, selectedThongTin])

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
        {/* Deadline Notification - Only show if there's remaining tuition */}
        {relevantDeadline && thongTinList.some(item => item.SoTienConLai > 0) && (
          <div
            className={cn(
              "flex items-start gap-3 p-4 rounded-lg border",
              isDeadlinePassed(relevantDeadline.thoiHanDong)
                ? "bg-destructive/5 border-destructive/30 dark:bg-destructive/10"
                : "bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800"
            )}
          >
            {isDeadlinePassed(relevantDeadline.thoiHanDong) ? (
              <AlertCircle className="size-5 text-destructive shrink-0 mt-0.5" />
            ) : (
              <Calendar className="size-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
            )}
            <div className="flex-1">
              <p
                className={cn(
                  "font-semibold text-sm",
                  isDeadlinePassed(relevantDeadline.thoiHanDong)
                    ? "text-destructive"
                    : "text-blue-800 dark:text-blue-200"
                )}
              >
                {isDeadlinePassed(relevantDeadline.thoiHanDong)
                  ? "Hạn đóng học phí đã qua"
                  : "Hạn đóng học phí"}
              </p>
              <p
                className={cn(
                  "text-xs mt-1",
                  isDeadlinePassed(relevantDeadline.thoiHanDong)
                    ? "text-destructive/80"
                    : "text-blue-700 dark:text-blue-300"
                )}
              >
                {relevantDeadline.hocKy && (
                  <>
                    {relevantDeadline.hocKy.tenHocKy} ({relevantDeadline.maHocKy}) - Năm học{" "}
                    {relevantDeadline.namHoc}:{" "}
                  </>
                )}
                <span className="font-medium">
                  {formatDeadlineDate(relevantDeadline.thoiHanDong)}
                </span>
                {isDeadlinePassed(relevantDeadline.thoiHanDong) && (
                  <span className="ml-2 text-destructive font-semibold">
                    (Đã quá hạn)
                  </span>
                )}
              </p>
            </div>
          </div>
        )}

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Thông tin học phí
            </h1>
            <p className="text-muted-foreground mt-1">
              Quản lý và tra cứu thông tin học phí, phiếu thu của bạn
            </p>
          </div>

          <div className="flex bg-muted p-1 rounded-lg self-start">
            <Button 
              variant={activeView === "thong-tin-hoc-phi" ? "secondary" : "ghost"}
              size="sm"
              className={cn(
                "rounded-md px-4",
                activeView === "thong-tin-hoc-phi" && "bg-background shadow-sm text-primary font-semibold"
              )}
              onClick={() => {
                setActiveView("thong-tin-hoc-phi")
                setSearchQuery("")
              }}
            >
              Học phí theo phiếu
            </Button>
            <Button 
              variant={activeView === "phieu-thu-hoc-phi" ? "secondary" : "ghost"}
              size="sm"
              className={cn(
                "rounded-md px-4",
                activeView === "phieu-thu-hoc-phi" && "bg-background shadow-sm text-primary font-semibold"
              )}
              onClick={() => {
                setActiveView("phieu-thu-hoc-phi")
                setSearchQuery("")
              }}
            >
              Danh sách phiếu thu
            </Button>
          </div>
        </div>

        {activeView === "thong-tin-hoc-phi" ? (
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_450px] gap-6 items-start">
            {/* Left Column: ThongTinHocPhi List */}
            <div className="space-y-4">
              <Card className="shadow-sm border-primary/10">
                <CardHeader className="pb-3">
                  <CardTitle className="text-xl flex items-center gap-2">
                    <FileText className="size-5 text-primary" />
                    Danh sách học phí
                  </CardTitle>
                  <CardDescription>
                    Thông tin tài chính cho từng phiếu đăng ký học phần
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <Input
                      placeholder="Tìm theo mã phiếu, học kỳ hoặc năm học..."
                      className="pl-9 border-primary/20 focus-visible:ring-primary/30"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>

                  {isLoading ? (
                    <div className="py-12 flex justify-center">
                      <Loader2 className="size-8 animate-spin text-primary/60" />
                    </div>
                  ) : error ? (
                    <div className="py-12 text-center space-y-3">
                      <AlertCircle className="size-10 text-destructive mx-auto" />
                      <p className="text-destructive font-medium">{error}</p>
                      <Button variant="outline" size="sm" onClick={fetchData}>
                        Thử lại
                      </Button>
                    </div>
                  ) : filteredThongTin.length === 0 ? (
                    <div className="py-12 text-center">
                      <p className="text-muted-foreground italic">
                        {searchQuery ? "Không tìm thấy thông tin phù hợp" : "Bạn chưa có thông tin học phí nào"}
                      </p>
                    </div>
                  ) : (
                    <div className="grid gap-3">
                      {filteredThongTin.map((item) => {
                        const isSelected = selectedPhieuId === item.maPhieu
                        const totalCredits = calculateTotalCredits(item)
                        
                        return (
                          <div 
                            key={item.maPhieu}
                            className={cn(
                              "group relative overflow-hidden flex flex-col p-4 rounded-xl border transition-all duration-200 cursor-pointer",
                              isSelected 
                                ? "bg-primary/5 border-primary shadow-sm" 
                                : "bg-card hover:bg-accent/40 border-border hover:border-primary/30"
                            )}
                            onClick={() => setSelectedPhieuId(item.maPhieu)}
                          >
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-sm font-bold px-2 py-0.5 rounded text-primary bg-primary/10">
                                  {item.maPhieu}
                                </span>
                                <Badge variant="secondary" className="text-[10px] uppercase">
                                  {item.maHocKy}
                                </Badge>
                              </div>
                              <ChevronRight className={cn(
                                "size-5 transition-transform duration-200",
                                isSelected ? "text-primary translate-x-1" : "text-muted-foreground"
                              )} />
                            </div>
                            
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                              <div className="space-y-1">
                                <p className="text-[10px] text-muted-foreground uppercase font-semibold">Tín chỉ</p>
                                <p className="text-sm font-bold">{totalCredits}</p>
                              </div>
                              <div className="space-y-1">
                                <p className="text-[10px] text-muted-foreground uppercase font-semibold">Đăng ký</p>
                                <p className="text-sm font-bold">{formatCurrency(item.SoTienDangKy)}</p>
                              </div>
                              <div className="space-y-1">
                                <p className="text-[10px] text-muted-foreground uppercase font-semibold">Phải đóng</p>
                                <p className="text-sm font-bold text-primary">{formatCurrency(item.SoTienPhaiDong)}</p>
                              </div>
                              <div className="space-y-1">
                                <p className="text-[10px] text-muted-foreground uppercase font-semibold">Còn lại</p>
                                <p className={cn(
                                  "text-sm font-bold",
                                  item.SoTienConLai > 0 ? "text-destructive" : "text-green-600 dark:text-green-500"
                                )}>
                                  {formatCurrency(item.SoTienConLai)}
                                </p>
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Right Column: Details View */}
            <div className="lg:sticky lg:top-8 space-y-4">
              <Card className="shadow-lg border-primary/20 overflow-hidden">
                <div className="bg-primary/5 border-b border-primary/10 p-5">
                  <CardTitle className="text-xl flex items-center gap-2">
                    <Receipt className="size-5 text-primary" />
                    Chi tiết thanh toán
                  </CardTitle>
                  <CardDescription className="text-primary/70">
                    {selectedThongTin ? `Mã phiếu ĐKHP: ${selectedThongTin.maPhieu}` : "Chọn một phiếu để xem chi tiết"}
                  </CardDescription>
                </div>
                <CardContent className="p-0">
                  {selectedThongTin ? (
                    <div className="flex flex-col">
                      <div className="p-5 border-b border-border bg-accent/20 space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-1">
                            <span className="text-xs text-muted-foreground">Tổng số tín chỉ</span>
                            <p className="text-lg font-bold">{calculateTotalCredits(selectedThongTin)}</p>
                          </div>
                          <div className="space-y-1">
                            <span className="text-xs text-muted-foreground">Số tiền đăng ký</span>
                            <p className="text-lg font-bold">{formatCurrency(selectedThongTin.SoTienDangKy)}</p>
                          </div>
                          <div className="space-y-1">
                            <span className="text-xs text-muted-foreground">Số tiền phải đóng</span>
                            <p className="text-lg font-bold text-primary">{formatCurrency(selectedThongTin.SoTienPhaiDong)}</p>
                          </div>
                          <div className="space-y-1">
                            <span className="text-xs text-muted-foreground">Số tiền còn lại</span>
                            <p className={cn(
                              "text-lg font-bold",
                              selectedThongTin.SoTienConLai > 0 ? "text-destructive" : "text-green-600 dark:text-green-500"
                            )}>
                              {formatCurrency(selectedThongTin.SoTienConLai)}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="p-5">
                        <h4 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-4">
                          Lịch sử phiếu thu
                        </h4>
                        
                        {isLoadingReceipts ? (
                          <div className="py-8 flex justify-center">
                            <Loader2 className="size-6 animate-spin text-primary/40" />
                          </div>
                        ) : selectedReceipts.length === 0 ? (
                          <div className="py-8 text-center bg-muted/30 rounded-lg border border-dashed border-border">
                            <p className="text-xs text-muted-foreground italic">Chưa có phiếu thu nào được ghi nhận cho phiếu đăng ký này</p>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {selectedReceipts.map((receipt) => (
                              <div 
                                key={receipt.maPhieu}
                                className="flex items-center justify-between p-3 rounded-lg border border-border bg-card shadow-sm"
                              >
                                <div className="space-y-1">
                                  <p className="text-sm font-bold font-mono text-primary">{receipt.maPhieu}</p>
                                  <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                                    <Calendar className="size-3" /> {formatDate(receipt.ngayLap)}
                                  </p>
                                </div>
                                <div className="text-right">
                                  <p className="text-sm font-bold">{formatCurrency(receipt.soTienThu)}</p>
                                  <Badge className="text-[8px] bg-green-100 text-green-700 hover:bg-green-100 border-none px-1.5 h-4">Đã thu</Badge>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="py-20 text-center space-y-3">
                      <div className="bg-muted rounded-full size-12 flex items-center justify-center mx-auto opacity-40">
                        <FileText className="size-6 text-muted-foreground" />
                      </div>
                      <p className="text-sm text-muted-foreground">Chọn một phiếu đăng ký để xem chi tiết học phí</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {selectedThongTin && selectedThongTin.SoTienConLai > 0 && (
                <div className="p-4 rounded-xl bg-destructive/5 border border-destructive/10 flex gap-3 items-start animate-in fade-in slide-in-from-top-2">
                  <Info className="size-5 text-destructive shrink-0 mt-0.5" />
                  <div className="text-xs font-medium leading-relaxed">
                    Bạn còn <span className="font-bold">{formatCurrency(selectedThongTin.SoTienConLai)}</span> chưa hoàn thành. Bạn vui lòng thanh toán học phí đúng hạn.
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* View 2: PhieuThuHocPhi Table */
          <Card className="shadow-sm border-primary/10 overflow-hidden">
            <CardHeader className="pb-3 border-b border-border bg-accent/5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <CardTitle className="text-xl flex items-center gap-2">
                    <Receipt className="size-5 text-primary" />
                    Lịch sử phiếu thu học phí
                  </CardTitle>
                  <CardDescription>
                    Danh sách tất cả các hóa đơn thanh toán đã được ghi nhận
                  </CardDescription>
                </div>
                <div className="relative w-full md:w-80">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                  <Input
                    placeholder="Tìm theo mã phiếu, mã sinh viên..."
                    className="pl-9 border-primary/20 focus-visible:ring-primary/30"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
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
                  <Button variant="outline" size="sm" onClick={fetchData}>
                    Thử lại
                  </Button>
                </div>
              ) : filteredPhieuThu.length === 0 ? (
                <div className="py-20 text-center">
                  <p className="text-muted-foreground italic">
                    {searchQuery ? "Không tìm thấy phiếu thu nào phù hợp" : "Bạn chưa có phiếu thu học phí nào"}
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs text-muted-foreground uppercase bg-accent/10 border-b border-border">
                      <tr>
                        <th className="px-6 py-4 font-bold">Mã phiếu thu</th>
                        <th className="px-6 py-4 font-bold">Mã phiếu ĐKHP</th>
                        <th className="px-6 py-4 font-bold">Ngày lập</th>
                        <th className="px-6 py-4 font-bold text-right">Số tiền thu</th>
                        <th className="px-6 py-4 font-bold text-center">Trạng thái</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredPhieuThu.map((receipt) => (
                        <tr key={receipt.maPhieu} className="bg-card hover:bg-accent/20 transition-colors group">
                          <td className="px-6 py-4 font-mono font-bold text-primary">{receipt.maPhieu}</td>
                          <td className="px-6 py-4 text-muted-foreground group-hover:text-foreground">{receipt.maPhieuDangKyHocPhan}</td>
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
        )}
      </div>
    </div>
  )
}

